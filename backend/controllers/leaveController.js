const Leave = require('../models/Leave');
const Employee = require('../models/Employee');
const LeavePolicy = require('../models/LeavePolicy');
const { createNotification } = require('./notificationController');

// @desc    Apply for leave
// @route   POST /api/leaves
exports.applyLeave = async (req, res) => {
  try {
    const { employee, leaveType, fromDate, toDate, reason, isHalfDay, halfDayType, attachment } = req.body;
    
    const empData = await Employee.findById(employee);
    if (!empData) return res.status(404).json({ message: 'Employee not found' });

    // Get leave policy
    const policy = await LeavePolicy.findOne({ leaveType, active: true });
    
    // Calculate total days
    const from = new Date(fromDate);
    const to = new Date(toDate);
    let totalDays = Math.ceil((to - from) / (1000 * 60 * 60 * 24)) + 1;
    if (isHalfDay) totalDays = 0.5;

    // Validate against policy
    if (policy) {
      // Check if employee is eligible
      if (policy.minExperienceMonths) {
        const joiningDate = new Date(empData.joiningDate);
        const monthsEmployed = (new Date() - joiningDate) / (1000 * 60 * 60 * 24 * 30);
        if (monthsEmployed < policy.minExperienceMonths) {
          return res.status(400).json({ message: `Employee is not eligible for ${leaveType} leave yet` });
        }
      }

      // Check blackout dates
      const hasBlackoutConflict = policy.blackoutDates.some(blackoutDate => {
        return from <= new Date(blackoutDate) && new Date(blackoutDate) <= to;
      });
      if (hasBlackoutConflict) {
        return res.status(400).json({ message: 'Leave application falls on blackout dates' });
      }

      // Check max days per request
      if (policy.maxDaysPerRequest && totalDays > policy.maxDaysPerRequest) {
        return res.status(400).json({ message: `Cannot apply for more than ${policy.maxDaysPerRequest} days at once` });
      }

      // Validate attachments if required
      if (policy.requiresAttachment && !attachment) {
        return res.status(400).json({ message: 'This leave type requires document attachment' });
      }
    }

    // Check leave balance
    if (empData.leaveBalance[leaveType] < totalDays && leaveType !== 'unpaid') {
      return res.status(400).json({ message: `Insufficient ${leaveType} leave balance. Available: ${empData.leaveBalance[leaveType]}` });
    }

    const leave = await Leave.create({
      employee, 
      leaveType, 
      fromDate: from, 
      toDate: to, 
      totalDays, 
      reason, 
      isHalfDay, 
      halfDayType,
      attachment,
      status: 'pending'
    });
    
    // Create notification for manager
    const manager = empData.reportingManager || null;
    if (manager) {
      await createNotification({
        user: manager,
        type: 'leave_approval',
        title: 'Leave Request Pending Approval',
        message: `${empData.firstName} ${empData.lastName} requested ${totalDays} day(s) of ${leaveType} leave`,
        actionUrl: `/leaves/${leave._id}`
      });
    }
    
    res.status(201).json(leave);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get leaves
// @route   GET /api/leaves
exports.getLeaves = async (req, res) => {
  try {
    const { employee, status, month, year, page = 1, limit = 10 } = req.query;
    let query = {};
    if (employee) query.employee = employee;
    if (status) query.status = status;
    if (month && year) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      query.fromDate = { $lte: endDate };
      query.toDate = { $gte: startDate };
    }
    
    const leaves = await Leave.find(query)
      .populate('employee', 'firstName lastName employeeCode')
      .populate('approvedBy', 'firstName lastName')
      .limit(limit * 1).skip((page - 1) * limit)
      .sort({ createdAt: -1 });
    
    const count = await Leave.countDocuments(query);
    res.json({ 
      leaves, 
      totalPages: Math.ceil(count / limit), 
      currentPage: page,
      total: count 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve leave (Manager level)
// @route   PUT /api/leaves/:id/approve-manager
exports.approveLeaveManager = async (req, res) => {
  try {
    const { comments } = req.body;
    const leave = await Leave.findById(req.params.id);
    
    if (!leave) return res.status(404).json({ message: 'Leave not found' });
    if (leave.status !== 'pending') {
      return res.status(400).json({ message: 'Leave already processed' });
    }

    // Multi-level approval: first level is manager
    leave.status = 'manager-approved';
    leave.approvedBy = req.user._id;
    leave.approvalDate = new Date();
    if (comments) leave.remarks = comments;

    await leave.save();
    
    // Notify HR for further approval
    await createNotification({
      type: 'leave_hr_approval',
      title: 'Leave Approved by Manager',
      message: `Manager approved ${leave.totalDays} days of leave. Pending HR approval.`,
      actionUrl: `/leaves/${leave._id}`
    });

    res.json(leave);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve leave (HR level) - Final approval
// @route   PUT /api/leaves/:id/approve-hr
exports.approveLeaveHR = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id).populate('employee');
    
    if (!leave) return res.status(404).json({ message: 'Leave not found' });
    if (!['pending', 'manager-approved'].includes(leave.status)) {
      return res.status(400).json({ message: 'Leave cannot be approved at this stage' });
    }

    leave.status = 'approved';
    leave.approvedBy = req.user._id;
    leave.approvalDate = new Date();

    // Deduct leave balance
    const updateObj = { $inc: {} };
    updateObj.$inc[`leaveBalance.${leave.leaveType}`] = -leave.totalDays;
    
    await Employee.findByIdAndUpdate(leave.employee._id, updateObj);
    await leave.save();

    // Notify employee
    await createNotification({
      user: leave.employee._id,
      type: 'leave_approved',
      title: 'Leave Approved',
      message: `Your ${leave.totalDays}-day ${leave.leaveType} leave from ${new Date(leave.fromDate).toLocaleDateString()} has been approved`,
      actionUrl: `/my-leaves/${leave._id}`
    });

    res.json(leave);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reject leave
// @route   PUT /api/leaves/:id/reject
exports.rejectLeave = async (req, res) => {
  try {
    const { rejectionReason } = req.body;
    const leave = await Leave.findById(req.params.id).populate('employee');
    
    if (!leave) return res.status(404).json({ message: 'Leave not found' });
    if (leave.status === 'approved' || leave.status === 'cancelled') {
      return res.status(400).json({ message: 'Cannot reject already approved or cancelled leave' });
    }

    leave.status = 'rejected';
    leave.rejectionReason = rejectionReason;
    leave.approvedBy = req.user._id;
    leave.approvalDate = new Date();

    await leave.save();

    // Notify employee
    await createNotification({
      user: leave.employee._id,
      type: 'leave_rejected',
      title: 'Leave Request Rejected',
      message: `Your ${leave.leaveType} leave request has been rejected. Reason: ${rejectionReason}`,
      actionUrl: `/my-leaves/${leave._id}`
    });

    res.json(leave);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Cancel leave
// @route   PUT /api/leaves/:id/cancel
exports.cancelLeave = async (req, res) => {
  try {
    const { cancellationReason } = req.body;
    const leave = await Leave.findById(req.params.id).populate('employee');
    
    if (!leave) return res.status(404).json({ message: 'Leave not found' });
    if (leave.status !== 'approved') {
      return res.status(400).json({ message: 'Can only cancel approved leaves' });
    }

    // Check if cancellation can be charged
    const daysUntilLeave = (new Date(leave.fromDate) - new Date()) / (1000 * 60 * 60 * 24);
    let cancellationCharge = 0;
    
    if (daysUntilLeave < 7) {
      // Early cancellation charge: 2 days of salary
      cancellationCharge = (leave.employee.basicSalary / 30) * 2;
    }

    // Restore leave balance
    const updateObj = { $inc: {} };
    updateObj.$inc[`leaveBalance.${leave.leaveType}`] = leave.totalDays;
    
    await Employee.findByIdAndUpdate(leave.employee._id, updateObj);

    leave.status = 'cancelled';
    leave.cancellationReason = cancellationReason;
    leave.cancellationCharge = cancellationCharge;

    await leave.save();

    res.json(leave);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get leave balance
// @route   GET /api/leaves/balance/:employeeId
exports.getLeaveBalance = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.employeeId)
      .select('leaveBalance firstName lastName employeeCode');
    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    
    // Get leave policies to show max available
    const policies = await LeavePolicy.find({ active: true });
    const policyMap = {};
    policies.forEach(p => {
      policyMap[p.leaveType] = p.maxDaysPerYear;
    });

    res.json({
      employee,
      currentBalance: employee.leaveBalance,
      maxAllowance: policyMap
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Calculate leave encashment
// @route   POST /api/leaves/encashment/calculate
exports.calculateEncashment = async (req, res) => {
  try {
    const { employeeId, leaveType, days } = req.body;
    const employee = await Employee.findById(employeeId);
    const policy = await LeavePolicy.findOne({ leaveType, active: true });

    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    if (!policy) return res.status(400).json({ message: 'Leave policy not found' });
    if (!policy.encashmentAllowed) {
      return res.status(400).json({ message: `${leaveType} leave cannot be encashed` });
    }

    const encashmentAmount = policy.encashmentAmount * days;

    res.json({
      employee: `${employee.firstName} ${employee.lastName}`,
      leaveType,
      days,
      ratePerDay: policy.encashmentAmount,
      totalEncashmentAmount: encashmentAmount,
      netAmount: encashmentAmount * 0.85 // After tax
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get pending leaves count
// @route   GET /api/leaves/pending-count
exports.getPendingCount = async (req, res) => {
  try {
    const pendingCount = await Leave.countDocuments({ status: 'pending' });
    const managerApprovedCount = await Leave.countDocuments({ status: 'manager-approved' });
    
    res.json({ 
      pending: pendingCount,
      managerApproved: managerApprovedCount,
      total: pendingCount + managerApprovedCount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
