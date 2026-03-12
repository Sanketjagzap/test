const Leave = require('../models/Leave');
const LeavePolicy = require('../models/LeavePolicy');
const LeaveBalance = require('../models/LeaveBalance');
const Employee = require('../models/Employee');
const Holiday = require('../models/Holiday');
const ShiftTemplate = require('../models/ShiftTemplate');
const ProbationTracking = require('../models/ProbationTracking');

// Utility function to get financial year
const getFinancialYear = (date) => {
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  if (month >= 4) {
    return `${year}-${year + 1}`;
  }
  return `${year - 1}-${year}`;
};

// Utility to count working days between two dates (excluding weekends and holidays)
const countWorkingDays = async (startDate, endDate, tenantId, branchId) => {
  let count = 0;
  let current = new Date(startDate);

  // Get defaults (Mon-Fri)
  const workingDays = [1, 2, 3, 4, 5]; // Default Monday-Friday

  // Get holidays for the period
  const holidays = await Holiday.findOne({ tenantId, year: startDate.getFullYear() });
  const holidayDates = new Set();

  if (holidays) {
    holidays.holidays.forEach((h) => {
      if (!h.applicableBranches || h.applicableBranches.length === 0 || h.applicableBranches.includes(branchId)) {
        holidayDates.add(new Date(h.date).toDateString());
      }
    });
  }

  while (current <= endDate) {
    const dayOfWeek = current.getDay();
    const dateString = current.toDateString();

    // Count if it's a working day and not a holiday
    if (workingDays.includes(dayOfWeek) && !holidayDates.has(dateString)) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }

  return count;
};

// Validate leave request against policy
exports.validateLeaveRequest = async (req, res) => {
  try {
    const { employeeId, leaveTypeId, fromDate, toDate, reason } = req.body;
    const { tenantId } = req;

    // Fetch employee
    const employee = await Employee.findOne({ _id: employeeId, tenantId });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Fetch leave policy
    const leavePolicy = await LeavePolicy.findOne({
      tenantId,
      _id: leaveTypeId,
    });

    if (!leavePolicy) {
      return res.status(404).json({ message: 'Leave policy not found' });
    }

    // Validation result object
    const validations = {
      canApply: true,
      violations: [],
      warnings: [],
      leaveBalance: null,
      workingDays: 0,
    };

    // Check 1: Probation restriction
    if (leavePolicy.restrictAfterProbation) {
      const probation = await ProbationTracking.findOne({
        tenantId,
        employee: employeeId,
        status: 'PENDING',
      });

      if (probation) {
        const probationEndDate = new Date(probation.probationEndDate);
        if (new Date(fromDate) < probationEndDate) {
          validations.canApply = false;
          validations.violations.push(
            `Employee is under probation until ${probationEndDate.toDateString()}. Cannot apply for leave.`
          );
        }
      }
    }

    // Check 2: Check leave balance
    const fy = getFinancialYear(new Date(fromDate));
    const leaveBalance = await LeaveBalance.findOne({
      tenantId,
      employee: employeeId,
      leavePolicy: leaveTypeId,
      financialYear: fy,
    });

    if (!leaveBalance) {
      validations.violations.push('No leave balance found for this leave type in this financial year');
      validations.canApply = false;
    } else {
      validations.leaveBalance = {
        allocated: leaveBalance.totalAllocated,
        used: leaveBalance.totalUsed,
        available: leaveBalance.availableBalance,
        carried: leaveBalance.carriedForwardDays,
      };
    }

    // Check 3: Count working days
    const workingDays = await countWorkingDays(
      new Date(fromDate),
      new Date(toDate),
      tenantId,
      employee.branch
    );
    validations.workingDays = workingDays;

    // Check 4: Negative balance
    if (leaveBalance && !leavePolicy.allowNegativeBalance) {
      if (leaveBalance.availableBalance < workingDays) {
        validations.canApply = false;
        validations.violations.push(
          `Insufficient leave balance. Available: ${leaveBalance.availableBalance}, Required: ${workingDays}`
        );
      }
    }

    // Check 5: Maximum consecutive days
    if (leavePolicy.maxConsecutiveDays > 0 && workingDays > leavePolicy.maxConsecutiveDays) {
      validations.canApply = false;
      validations.violations.push(
        `Cannot apply for more than ${leavePolicy.maxConsecutiveDays} consecutive days`
      );
    }

    // Check 6: Minimum gap between leaves
    if (leavePolicy.minGapBetweenLeaves > 0) {
      const lastLeave = await Leave.findOne({
        tenantId,
        employee: employeeId,
        status: 'APPROVED',
        toDate: { $lte: new Date(fromDate) },
      }).sort({ toDate: -1 });

      if (lastLeave) {
        const gapDays = Math.floor((new Date(fromDate) - new Date(lastLeave.toDate)) / (1000 * 60 * 60 * 24));
        if (gapDays < leavePolicy.minGapBetweenLeaves) {
          validations.canApply = false;
          validations.violations.push(
            `Minimum ${leavePolicy.minGapBetweenLeaves} days gap required between leaves`
          );
        }
      }
    }

    // Check 7: Sandwich leave rules
    if (!leavePolicy.sandwichLeave.allowed) {
      // Check if there are holidays/weekends between approval and resumption
      const isSandwich = await checkSandwichLeave(
        new Date(fromDate),
        new Date(toDate),
        tenantId,
        employee.branch
      );

      if (isSandwich) {
        if (leavePolicy.sandwichLeave.requiresApproval) {
          validations.warnings.push('This appears to be a sandwich leave and requires special approval');
        } else {
          validations.canApply = false;
          validations.violations.push('Sandwich leaves are not allowed under this policy');
        }
      }
    }

    // Check 8: Seasonal restrictions
    const month = new Date(fromDate).getMonth() + 1;
    const monthRestriction = leavePolicy.restrictions.find((r) => r.month === month);
    if (monthRestriction) {
      const monthLeaves = await Leave.countDocuments({
        tenantId,
        employee: employeeId,
        status: 'APPROVED',
        fromDate: {
          $gte: new Date(new Date(fromDate).getFullYear(), month - 1, 1),
          $lt: new Date(new Date(fromDate).getFullYear(), month, 0),
        },
      });

      if (monthLeaves >= monthRestriction.maxLeavesAllowed) {
        validations.canApply = false;
        validations.violations.push(
          `Maximum ${monthRestriction.maxLeavesAllowed} leaves allowed in ${month} - ${monthRestriction.reason}`
        );
      }
    }

    res.json(validations);
  } catch (error) {
    console.error('Error validating leave request:', error);
    res.status(500).json({ message: 'Error validating leave request', error: error.message });
  }
};

// Apply for leave (create leave request with validation)
exports.applyForLeave = async (req, res) => {
  try {
    const { employeeId, leaveTypeId, fromDate, toDate, reason, supportingDocument } = req.body;
    const { tenantId } = req;
    const userId = req.user.id;

    // Validate first
    const validations = await validateLeaveInternal(
      tenantId,
      employeeId,
      leaveTypeId,
      fromDate,
      toDate
    );

    if (!validations.canApply) {
      return res.status(400).json({
        message: 'Leave request cannot be applied',
        violations: validations.violations,
      });
    }

    // Create leave request
    const leaveRequest = new Leave({
      tenantId,
      employee: employeeId,
      leaveType: leaveTypeId,
      fromDate: new Date(fromDate),
      toDate: new Date(toDate),
      reason,
      duration: validations.workingDays,
      status: 'PENDING',
      supportingDocument,
      appliedBy: userId,
      appliedDate: new Date(),
    });

    await leaveRequest.save();

    // Update leave balance (pending count)
    const fy = getFinancialYear(new Date(fromDate));
    await LeaveBalance.updateOne(
      {
        tenantId,
        employee: employeeId,
        leavePolicy: leaveTypeId,
        financialYear: fy,
      },
      {
        $inc: { totalPending: validations.workingDays },
      }
    );

    // Log audit
    const auditLog = require('./auditLoggingHelper');
    await auditLog.manualAuditLog({
      tenantId,
      entityType: 'Leave',
      entityId: leaveRequest._id,
      action: 'CREATE',
      oldData: {},
      newData: leaveRequest.toObject(),
      userId,
      description: `Applied for leave from ${fromDate} to ${toDate}`,
    });

    res.status(201).json({
      message: 'Leave request submitted successfully',
      data: leaveRequest,
      validation: validations,
    });
  } catch (error) {
    console.error('Error applying for leave:', error);
    res.status(500).json({ message: 'Error applying for leave', error: error.message });
  }
};

// Internal validation function
async function validateLeaveInternal(tenantId, employeeId, leaveTypeId, fromDate, toDate) {
  const employee = await Employee.findOne({ _id: employeeId, tenantId });
  const leavePolicy = await LeavePolicy.findOne({ tenantId, _id: leaveTypeId });

  const validations = {
    canApply: true,
    violations: [],
    workingDays: 0,
  };

  // Simple balance check
  const fy = getFinancialYear(new Date(fromDate));
  const leaveBalance = await LeaveBalance.findOne({
    tenantId,
    employee: employeeId,
    leavePolicy: leaveTypeId,
    financialYear: fy,
  });

  const workingDays = await countWorkingDays(
    new Date(fromDate),
    new Date(toDate),
    tenantId,
    employee.branch
  );
  validations.workingDays = workingDays;

  if (!leaveBalance || leaveBalance.availableBalance < workingDays) {
    validations.canApply = false;
    validations.violations.push('Insufficient leave balance');
  }

  return validations;
}

// Approve leave request
exports.approveLeave = async (req, res) => {
  try {
    const { leaveId } = req.params;
    const { tenantId } = req;
    const userId = req.user.id;

    const leave = await Leave.findOne({ _id: leaveId, tenantId });
    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    if (leave.status !== 'PENDING') {
      return res.status(400).json({ message: `Cannot approve leave with status: ${leave.status}` });
    }

    // Update leave status
    leave.status = 'APPROVED';
    leave.approvedBy = userId;
    leave.approvalDate = new Date();
    await leave.save();

    // Update leave balance
    const fy = getFinancialYear(leave.fromDate);
    await LeaveBalance.updateOne(
      {
        tenantId,
        employee: leave.employee,
        leavePolicy: leave.leaveType,
        financialYear: fy,
      },
      {
        $inc: {
          totalPending: -leave.duration,
          totalApproved: leave.duration,
          totalUsed: leave.duration,
          availableBalance: -leave.duration,
        },
      }
    );

    // Deduct from salary if loss of pay
    const leavePolicy = await LeavePolicy.findOne({ _id: leave.leaveType });
    if (leavePolicy && leavePolicy.lossOfPay) {
      // Mark salary deduction needed (handled separately in payroll)
      leave.salaryDeductionRequired = true;
      await leave.save();
    }

    // Log audit
    const auditLog = require('./auditLoggingHelper');
    await auditLog.manualAuditLog({
      tenantId,
      entityType: 'Leave',
      entityId: leaveId,
      action: 'APPROVE',
      oldData: { status: 'PENDING' },
      newData: { status: 'APPROVED' },
      userId,
      description: `Approved leave request`,
    });

    res.json({
      message: 'Leave approved successfully',
      data: leave,
    });
  } catch (error) {
    console.error('Error approving leave:', error);
    res.status(500).json({ message: 'Error approving leave', error: error.message });
  }
};

// Reject leave request
exports.rejectLeave = async (req, res) => {
  try {
    const { leaveId } = req.params;
    const { tenantId } = req;
    const userId = req.user.id;
    const { reason } = req.body;

    const leave = await Leave.findOne({ _id: leaveId, tenantId });
    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    leave.status = 'REJECTED';
    leave.rejectionReason = reason;
    leave.rejectedBy = userId;
    leave.rejectionDate = new Date();
    await leave.save();

    // Update leave balance (remove pending)
    const fy = getFinancialYear(leave.fromDate);
    await LeaveBalance.updateOne(
      {
        tenantId,
        employee: leave.employee,
        leavePolicy: leave.leaveType,
        financialYear: fy,
      },
      {
        $inc: {
          totalPending: -leave.duration,
          totalRejected: leave.duration,
        },
      }
    );

    // Log audit
    const auditLog = require('./auditLoggingHelper');
    await auditLog.manualAuditLog({
      tenantId,
      entityType: 'Leave',
      entityId: leaveId,
      action: 'REJECT',
      oldData: { status: 'PENDING' },
      newData: { status: 'REJECTED' },
      userId,
      description: `Rejected leave request. Reason: ${reason}`,
    });

    res.json({
      message: 'Leave rejected successfully',
      data: leave,
    });
  } catch (error) {
    console.error('Error rejecting leave:', error);
    res.status(500).json({ message: 'Error rejecting leave', error: error.message });
  }
};

// Get employee leave balance
exports.getLeaveBalance = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { tenantId } = req;
    const { financialYear } = req.query;

    const fy = financialYear || getFinancialYear(new Date());

    const balances = await LeaveBalance.find({
      tenantId,
      employee: employeeId,
      financialYear: fy,
    }).populate('leavePolicy', 'name code leaveType');

    const summary = {
      financialYear: fy,
      leaveTypesSummary: balances.map((b) => ({
        leaveType: b.leaveType,
        policyName: b.leavePolicy?.name,
        allocated: b.totalAllocated,
        used: b.totalUsed,
        approved: b.totalApproved,
        pending: b.totalPending,
        available: b.availableBalance,
        carried: b.carriedForwardDays,
      })),
      totalAllocated: balances.reduce((sum, b) => sum + b.totalAllocated, 0),
      totalUsed: balances.reduce((sum, b) => sum + b.totalUsed, 0),
      totalAvailable: balances.reduce((sum, b) => sum + b.availableBalance, 0),
    };

    res.json({ data: balances, summary });
  } catch (error) {
    console.error('Error fetching leave balance:', error);
    res.status(500).json({ message: 'Error fetching leave balance', error: error.message });
  }
};

// Initialize leave balance for financial year
exports.initializeLeaveBalance = async (req, res) => {
  try {
    const { tenantId } = req;
    const userId = req.user.id;

    // Get all employees
    const employees = await Employee.find({ tenantId });
    const policies = await LeavePolicy.find({ tenantId, status: 'ACTIVE' });
    const fy = getFinancialYear(new Date());

    let created = 0;
    const errors = [];

    for (const employee of employees) {
      for (const policy of policies) {
        // Check if balance exists
        const existing = await LeaveBalance.findOne({
          tenantId,
          employee: employee._id,
          leavePolicy: policy._id,
          financialYear: fy,
        });

        if (!existing) {
          try {
            await LeaveBalance.create({
              tenantId,
              employee: employee._id,
              leavePolicy: policy._id,
              leaveType: policy.leaveType,
              financialYear: fy,
              totalAllocated: policy.leavesPerYear,
              availableBalance: policy.leavesPerYear,
              totalUsed: 0,
              totalApproved: 0,
              totalPending: 0,
              lastUpdatedBy: userId,
              lastUpdatedReason: 'Financial year initialization',
            });
            created++;
          } catch (error) {
            errors.push(`Failed for employee ${employee._id}: ${error.message}`);
          }
        }
      }
    }

    res.json({
      message: `Leave balances initialized. Created: ${created}, Errors: ${errors.length}`,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('Error initializing leave balance:', error);
    res.status(500).json({ message: 'Error initializing leave balance', error: error.message });
  }
};

// Helper to check sandwich leave
async function checkSandwichLeave(fromDate, toDate, tenantId, branchId) {
  // Get all holidays between dates
  const holidays = await Holiday.findOne({ tenantId, year: fromDate.getFullYear() });
  if (!holidays) return false;

  // Check if there are holidays/weekends
  let current = new Date(fromDate);
  const workingDays = [1, 2, 3, 4, 5];

  while (current <= toDate) {
    const dayOfWeek = current.getDay();
    if (!workingDays.includes(dayOfWeek)) return true;

    current.setDate(current.getDate() + 1);
  }

  return false;
}

// Carry forward unclaimed leaves
exports.carryForwardLeaves = async (req, res) => {
  try {
    const { tenantId } = req;
    const userId = req.user.id;

    const leaveBalances = await LeaveBalance.find({
      tenantId,
      financialYear: '2023-2024', // Previous FY
      isLocked: false,
    });

    let carried = 0;

    for (const balance of leaveBalances) {
      const policy = await LeavePolicy.findOne({ _id: balance.leavePolicy });

      if (policy.carryForward.allowed && balance.availableBalance > 0) {
        const carryForwardDays = policy.carryForward.maxCarryForwardDays > 0
          ? Math.min(balance.availableBalance, policy.carryForward.maxCarryForwardDays)
          : balance.availableBalance;

        // Create new balance for next FY
        const currentFY = getFinancialYear(new Date());
        const newBalance = await LeaveBalance.create({
          tenantId,
          employee: balance.employee,
          leavePolicy: balance.leavePolicy,
          leaveType: balance.leaveType,
          financialYear: currentFY,
          totalAllocated: policy.leavesPerYear + carryForwardDays,
          carriedForwardDays: carryForwardDays,
          availableBalance: policy.leavesPerYear + carryForwardDays,
          lastUpdatedBy: userId,
          lastUpdatedReason: 'Carry forward from previous FY',
        });

        carried++;
      }
    }

    res.json({
      message: `Carried forward leaves for ${carried} employee-policy combinations`,
    });
  } catch (error) {
    console.error('Error carrying forward leaves:', error);
    res.status(500).json({ message: 'Error carrying forward leaves', error: error.message });
  }
};
