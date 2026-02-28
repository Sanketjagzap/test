const ExpenseClaim = require('../models/ExpenseClaim');
const Benefit = require('../models/Benefit');
const Employee = require('../models/Employee');
const User = require('../models/User');
const { createNotification } = require('./notificationController');

// ============================================================
// HELPER: Get linked employee for a user
// ============================================================
const getLinkedEmployee = async (userId) => {
  const user = await User.findById(userId);
  if (!user) return null;

  if (user.employeeId) {
    const emp = await Employee.findById(user.employeeId).populate('department');
    if (emp) return emp;
  }

  const employee = await Employee.findOne({ email: user.email }).populate('department');
  if (employee) {
    user.employeeId = employee._id;
    await user.save();
    return employee;
  }

  if (user.name) {
    const nameParts = user.name.trim().split(/\s+/);
    if (nameParts.length >= 2) {
      const emp = await Employee.findOne({
        firstName: new RegExp(`^${nameParts[0]}$`, 'i'),
        lastName: new RegExp(`^${nameParts[nameParts.length - 1]}$`, 'i')
      }).populate('department');
      if (emp) {
        user.employeeId = emp._id;
        await user.save();
        return emp;
      }
    }
  }

  return null;
};

// Helper: Get team member IDs for a manager
const getTeamMemberIds = async (managerEmployeeId) => {
  const teamMembers = await Employee.find({ reportingManager: managerEmployeeId }).select('_id');
  return teamMembers.map(m => m._id);
};

// ============================================================
// EMPLOYEE: My Expense Claims
// ============================================================

// @desc    Get my expense claims
// @route   GET /api/expenses/my-claims
exports.getMyClaims = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }

    const { status, claimType } = req.query;
    const filter = { employee: employee._id };
    if (status && status !== 'all') filter.status = status;
    if (claimType && claimType !== 'all') filter.claimType = claimType;

    const claims = await ExpenseClaim.find(filter)
      .sort({ createdAt: -1 })
      .populate('department', 'name');

    // Summary stats
    const allClaims = await ExpenseClaim.find({ employee: employee._id });
    const stats = {
      total: allClaims.length,
      totalAmount: allClaims.reduce((sum, c) => sum + c.amount, 0),
      pending: allClaims.filter(c => ['pending', 'manager-approved'].includes(c.status)).length,
      pendingAmount: allClaims.filter(c => ['pending', 'manager-approved'].includes(c.status)).reduce((sum, c) => sum + c.amount, 0),
      approved: allClaims.filter(c => c.status === 'hr-approved' || c.status === 'paid').length,
      approvedAmount: allClaims.filter(c => c.status === 'hr-approved' || c.status === 'paid').reduce((sum, c) => sum + c.amount, 0),
      rejected: allClaims.filter(c => c.status === 'rejected').length,
      paid: allClaims.filter(c => c.status === 'paid').length,
      paidAmount: allClaims.filter(c => c.status === 'paid').reduce((sum, c) => sum + c.amount, 0)
    };

    res.json({ claims, stats });
  } catch (error) {
    console.error('Get my claims error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Submit a new expense claim
// @route   POST /api/expenses/my-claims
exports.submitClaim = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }

    const { title, claimType, description, amount, billDate, billNumber, attachments } = req.body;

    const claim = await ExpenseClaim.create({
      employee: employee._id,
      title,
      claimType,
      description,
      amount,
      billDate,
      billNumber,
      attachments: attachments || [],
      status: 'pending',
      department: employee.department?._id || employee.department,
      submittedAt: new Date(),
      managerApproval: { status: 'pending' },
      hrApproval: { status: 'pending' }
    });

    // Notify manager
    if (employee.reportingManager) {
      const manager = await Employee.findById(employee.reportingManager);
      if (manager) {
        const managerUser = await User.findOne({ employeeId: manager._id });
        if (managerUser) {
          await createNotification({
            title: 'New Expense Claim',
            message: `${employee.firstName} ${employee.lastName} submitted an expense claim of ₹${amount} for ${claimType}`,
            forRole: 'manager',
            userId: managerUser._id,
            type: 'expense'
          });
        }
      }
    }

    // Also notify HR
    await createNotification({
      title: 'New Expense Claim',
      message: `${employee.firstName} ${employee.lastName} submitted an expense claim of ₹${amount} (${claimType})`,
      forRole: 'hr',
      type: 'expense'
    });

    res.status(201).json(claim);
  } catch (error) {
    console.error('Submit claim error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single claim detail
// @route   GET /api/expenses/my-claims/:id
exports.getMyClaimDetail = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }

    const claim = await ExpenseClaim.findOne({ _id: req.params.id, employee: employee._id })
      .populate('department', 'name')
      .populate('managerApproval.approvedBy', 'name')
      .populate('hrApproval.approvedBy', 'name');

    if (!claim) {
      return res.status(404).json({ message: 'Claim not found' });
    }

    res.json(claim);
  } catch (error) {
    console.error('Get claim detail error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Cancel my claim (only if still pending)
// @route   PUT /api/expenses/my-claims/:id/cancel
exports.cancelMyClaim = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }

    const claim = await ExpenseClaim.findOne({ _id: req.params.id, employee: employee._id });
    if (!claim) {
      return res.status(404).json({ message: 'Claim not found' });
    }

    if (claim.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending claims can be cancelled' });
    }

    await ExpenseClaim.findByIdAndDelete(claim._id);
    res.json({ message: 'Claim cancelled successfully' });
  } catch (error) {
    console.error('Cancel claim error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get my benefits
// @route   GET /api/expenses/my-benefits
exports.getMyBenefits = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }

    // Find benefits where employee's grade is eligible or grades list is empty (all eligible)
    const benefits = await Benefit.find({
      isActive: true,
      $or: [
        { eligibleGrades: { $size: 0 } },
        { eligibleGrades: employee.grade },
        { eligibleGrades: { $exists: false } }
      ]
    }).populate('eligibleDepartments', 'name');

    // Mark enrollment status for each benefit
    const enriched = benefits.map(b => {
      const enrollment = b.enrollments.find(e => e.employee.toString() === employee._id.toString());
      return {
        ...b.toObject(),
        myEnrollment: enrollment || null,
        isEnrolled: !!enrollment && enrollment.status === 'active'
      };
    });

    res.json(enriched);
  } catch (error) {
    console.error('Get my benefits error:', error);
    res.status(500).json({ message: error.message });
  }
};

// ============================================================
// MANAGER: Team Expense Claims
// ============================================================

// @desc    Get team expense claims (for manager)
// @route   GET /api/expenses/team-claims
exports.getTeamClaims = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }

    const teamIds = await getTeamMemberIds(employee._id);
    const { status } = req.query;
    const filter = { employee: { $in: teamIds } };
    if (status && status !== 'all') filter.status = status;

    const claims = await ExpenseClaim.find(filter)
      .sort({ createdAt: -1 })
      .populate({
        path: 'employee',
        select: 'firstName lastName employeeCode designation department',
        populate: { path: 'department', select: 'name' }
      });

    const pendingCount = await ExpenseClaim.countDocuments({
      employee: { $in: teamIds },
      status: 'pending'
    });

    // Stats
    const allTeam = await ExpenseClaim.find({ employee: { $in: teamIds } });
    const stats = {
      total: allTeam.length,
      pending: allTeam.filter(c => c.status === 'pending').length,
      pendingAmount: allTeam.filter(c => c.status === 'pending').reduce((s, c) => s + c.amount, 0),
      approved: allTeam.filter(c => ['manager-approved', 'hr-approved', 'paid'].includes(c.status)).length,
      rejected: allTeam.filter(c => c.status === 'rejected').length,
      totalAmount: allTeam.reduce((s, c) => s + c.amount, 0)
    };

    res.json({ claims, pendingCount, stats });
  } catch (error) {
    console.error('Get team claims error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Manager approve expense claim
// @route   PUT /api/expenses/team-claims/:id/approve
exports.managerApproveClaim = async (req, res) => {
  try {
    const { remarks } = req.body;
    const claim = await ExpenseClaim.findById(req.params.id).populate('employee', 'firstName lastName');
    if (!claim) {
      return res.status(404).json({ message: 'Claim not found' });
    }

    if (claim.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending claims can be approved' });
    }

    claim.managerApproval = {
      status: 'approved',
      approvedBy: req.user._id,
      approvedAt: new Date(),
      remarks: remarks || ''
    };
    claim.status = 'manager-approved';
    await claim.save();

    // Notify HR for final approval
    await createNotification({
      title: 'Expense Claim Manager Approved',
      message: `Expense claim ${claim.claimNumber} by ${claim.employee.firstName} ${claim.employee.lastName} (₹${claim.amount}) approved by manager. Awaiting HR approval.`,
      forRole: 'hr',
      type: 'expense'
    });

    // Notify employee
    const empUser = await User.findOne({ employeeId: claim.employee._id });
    if (empUser) {
      await createNotification({
        title: 'Expense Claim Update',
        message: `Your expense claim ${claim.claimNumber} has been approved by your manager. Awaiting HR approval.`,
        userId: empUser._id,
        type: 'expense'
      });
    }

    res.json({ message: 'Claim approved by manager', claim });
  } catch (error) {
    console.error('Manager approve claim error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Manager reject expense claim
// @route   PUT /api/expenses/team-claims/:id/reject
exports.managerRejectClaim = async (req, res) => {
  try {
    const { reason } = req.body;
    const claim = await ExpenseClaim.findById(req.params.id).populate('employee', 'firstName lastName');
    if (!claim) {
      return res.status(404).json({ message: 'Claim not found' });
    }

    if (claim.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending claims can be rejected' });
    }

    claim.managerApproval = {
      status: 'rejected',
      approvedBy: req.user._id,
      approvedAt: new Date(),
      remarks: reason || ''
    };
    claim.status = 'rejected';
    claim.rejectedBy = req.user._id;
    claim.rejectionReason = reason || 'Rejected by manager';
    claim.rejectedAt = new Date();
    await claim.save();

    // Notify employee
    const empUser = await User.findOne({ employeeId: claim.employee._id });
    if (empUser) {
      await createNotification({
        title: 'Expense Claim Rejected',
        message: `Your expense claim ${claim.claimNumber} has been rejected by your manager. Reason: ${reason || 'No reason given'}`,
        userId: empUser._id,
        type: 'expense'
      });
    }

    res.json({ message: 'Claim rejected', claim });
  } catch (error) {
    console.error('Manager reject claim error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get pending expense count for manager
// @route   GET /api/expenses/team-pending-count
exports.getTeamPendingExpenseCount = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) return res.json({ pendingCount: 0 });

    const teamIds = await getTeamMemberIds(employee._id);
    const pendingCount = await ExpenseClaim.countDocuments({
      employee: { $in: teamIds },
      status: 'pending'
    });

    res.json({ pendingCount });
  } catch (error) {
    res.json({ pendingCount: 0 });
  }
};

// ============================================================
// HR / ADMIN: All Expense Claims & Benefits Management
// ============================================================

// @desc    Get all expense claims (HR view)
// @route   GET /api/expenses/all-claims
exports.getAllClaims = async (req, res) => {
  try {
    const { status, claimType, department } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (claimType && claimType !== 'all') filter.claimType = claimType;
    if (department && department !== 'all') filter.department = department;

    const claims = await ExpenseClaim.find(filter)
      .sort({ createdAt: -1 })
      .populate({
        path: 'employee',
        select: 'firstName lastName employeeCode designation department grade',
        populate: { path: 'department', select: 'name' }
      })
      .populate('managerApproval.approvedBy', 'name')
      .populate('hrApproval.approvedBy', 'name');

    // Dashboard stats
    const allClaims = await ExpenseClaim.find({});
    const stats = {
      total: allClaims.length,
      totalAmount: allClaims.reduce((s, c) => s + c.amount, 0),
      pending: allClaims.filter(c => c.status === 'pending').length,
      pendingAmount: allClaims.filter(c => c.status === 'pending').reduce((s, c) => s + c.amount, 0),
      managerApproved: allClaims.filter(c => c.status === 'manager-approved').length,
      managerApprovedAmount: allClaims.filter(c => c.status === 'manager-approved').reduce((s, c) => s + c.amount, 0),
      hrApproved: allClaims.filter(c => c.status === 'hr-approved').length,
      hrApprovedAmount: allClaims.filter(c => c.status === 'hr-approved').reduce((s, c) => s + c.amount, 0),
      rejected: allClaims.filter(c => c.status === 'rejected').length,
      paid: allClaims.filter(c => c.status === 'paid').length,
      paidAmount: allClaims.filter(c => c.status === 'paid').reduce((s, c) => s + c.amount, 0)
    };

    res.json({ claims, stats });
  } catch (error) {
    console.error('Get all claims error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    HR approve expense claim (final approval)
// @route   PUT /api/expenses/all-claims/:id/approve
exports.hrApproveClaim = async (req, res) => {
  try {
    const { remarks } = req.body;
    const claim = await ExpenseClaim.findById(req.params.id).populate('employee', 'firstName lastName');
    if (!claim) {
      return res.status(404).json({ message: 'Claim not found' });
    }

    if (claim.status !== 'manager-approved' && claim.status !== 'pending') {
      return res.status(400).json({ message: 'Claim must be manager-approved or pending to approve' });
    }

    claim.hrApproval = {
      status: 'approved',
      approvedBy: req.user._id,
      approvedAt: new Date(),
      remarks: remarks || ''
    };
    // If manager hasn't approved yet, mark it as approved by HR directly
    if (claim.managerApproval.status === 'pending') {
      claim.managerApproval.status = 'approved';
      claim.managerApproval.approvedBy = req.user._id;
      claim.managerApproval.approvedAt = new Date();
      claim.managerApproval.remarks = 'Auto-approved by HR';
    }
    claim.status = 'hr-approved';
    await claim.save();

    // Notify employee
    const empUser = await User.findOne({ employeeId: claim.employee._id });
    if (empUser) {
      await createNotification({
        title: 'Expense Claim Approved',
        message: `Your expense claim ${claim.claimNumber} (₹${claim.amount}) has been fully approved by HR. It will be processed in payroll.`,
        userId: empUser._id,
        type: 'expense'
      });
    }

    res.json({ message: 'Claim approved by HR', claim });
  } catch (error) {
    console.error('HR approve claim error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    HR reject expense claim
// @route   PUT /api/expenses/all-claims/:id/reject
exports.hrRejectClaim = async (req, res) => {
  try {
    const { reason } = req.body;
    const claim = await ExpenseClaim.findById(req.params.id).populate('employee', 'firstName lastName');
    if (!claim) {
      return res.status(404).json({ message: 'Claim not found' });
    }

    if (claim.status === 'paid' || claim.status === 'rejected') {
      return res.status(400).json({ message: 'Cannot reject this claim' });
    }

    claim.hrApproval = {
      status: 'rejected',
      approvedBy: req.user._id,
      approvedAt: new Date(),
      remarks: reason || ''
    };
    claim.status = 'rejected';
    claim.rejectedBy = req.user._id;
    claim.rejectionReason = reason || 'Rejected by HR';
    claim.rejectedAt = new Date();
    await claim.save();

    // Notify employee
    const empUser = await User.findOne({ employeeId: claim.employee._id });
    if (empUser) {
      await createNotification({
        title: 'Expense Claim Rejected',
        message: `Your expense claim ${claim.claimNumber} has been rejected by HR. Reason: ${reason || 'No reason given'}`,
        userId: empUser._id,
        type: 'expense'
      });
    }

    res.json({ message: 'Claim rejected by HR', claim });
  } catch (error) {
    console.error('HR reject claim error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark expense claim as paid
// @route   PUT /api/expenses/all-claims/:id/mark-paid
exports.markClaimPaid = async (req, res) => {
  try {
    const { payrollMonth, payrollYear } = req.body;
    const claim = await ExpenseClaim.findById(req.params.id).populate('employee', 'firstName lastName');
    if (!claim) {
      return res.status(404).json({ message: 'Claim not found' });
    }

    if (claim.status !== 'hr-approved') {
      return res.status(400).json({ message: 'Only HR-approved claims can be marked as paid' });
    }

    claim.status = 'paid';
    claim.payrollAdjustment = {
      isLinked: true,
      payrollMonth: payrollMonth || new Date().getMonth() + 1,
      payrollYear: payrollYear || new Date().getFullYear(),
      paidOn: new Date()
    };
    await claim.save();

    // Notify employee
    const empUser = await User.findOne({ employeeId: claim.employee._id });
    if (empUser) {
      await createNotification({
        title: 'Expense Reimbursed',
        message: `Your expense claim ${claim.claimNumber} (₹${claim.amount}) has been processed for payment.`,
        userId: empUser._id,
        type: 'expense'
      });
    }

    res.json({ message: 'Claim marked as paid', claim });
  } catch (error) {
    console.error('Mark paid error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get expense reports / analytics
// @route   GET /api/expenses/reports
exports.getExpenseReports = async (req, res) => {
  try {
    const { period } = req.query; // 'month', 'quarter', 'year'
    const now = new Date();
    let dateFilter = {};

    if (period === 'month') {
      dateFilter = {
        createdAt: {
          $gte: new Date(now.getFullYear(), now.getMonth(), 1),
          $lte: new Date(now.getFullYear(), now.getMonth() + 1, 0)
        }
      };
    } else if (period === 'quarter') {
      const qStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
      dateFilter = { createdAt: { $gte: qStart } };
    } else if (period === 'year') {
      dateFilter = { createdAt: { $gte: new Date(now.getFullYear(), 0, 1) } };
    }

    const claims = await ExpenseClaim.find(dateFilter)
      .populate({
        path: 'employee',
        select: 'firstName lastName department',
        populate: { path: 'department', select: 'name' }
      });

    // By type
    const byType = {};
    claims.forEach(c => {
      if (!byType[c.claimType]) byType[c.claimType] = { count: 0, amount: 0 };
      byType[c.claimType].count++;
      byType[c.claimType].amount += c.amount;
    });

    // By department
    const byDept = {};
    claims.forEach(c => {
      const dept = c.employee?.department?.name || 'Unknown';
      if (!byDept[dept]) byDept[dept] = { count: 0, amount: 0 };
      byDept[dept].count++;
      byDept[dept].amount += c.amount;
    });

    // By status
    const byStatus = {};
    claims.forEach(c => {
      if (!byStatus[c.status]) byStatus[c.status] = { count: 0, amount: 0 };
      byStatus[c.status].count++;
      byStatus[c.status].amount += c.amount;
    });

    // Monthly trend (last 6 months)
    const monthlyTrend = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      const monthClaims = claims.filter(c => {
        const cd = new Date(c.createdAt);
        return cd >= d && cd <= monthEnd;
      });
      monthlyTrend.push({
        month: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        count: monthClaims.length,
        amount: monthClaims.reduce((s, c) => s + c.amount, 0)
      });
    }

    res.json({
      totalClaims: claims.length,
      totalAmount: claims.reduce((s, c) => s + c.amount, 0),
      byType: Object.entries(byType).map(([type, data]) => ({ type, ...data })),
      byDepartment: Object.entries(byDept).map(([dept, data]) => ({ department: dept, ...data })),
      byStatus: Object.entries(byStatus).map(([status, data]) => ({ status, ...data })),
      monthlyTrend
    });
  } catch (error) {
    console.error('Get expense reports error:', error);
    res.status(500).json({ message: error.message });
  }
};

// ============================================================
// HR / ADMIN: Benefits Management
// ============================================================

// @desc    Get all benefits
// @route   GET /api/expenses/benefits
exports.getAllBenefits = async (req, res) => {
  try {
    const benefits = await Benefit.find({})
      .sort({ createdAt: -1 })
      .populate('eligibleDepartments', 'name');

    // Enrich with enrollment count
    const enriched = benefits.map(b => ({
      ...b.toObject(),
      enrollmentCount: b.enrollments.filter(e => e.status === 'active').length
    }));

    res.json(enriched);
  } catch (error) {
    console.error('Get benefits error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a benefit
// @route   POST /api/expenses/benefits
exports.createBenefit = async (req, res) => {
  try {
    const benefit = await Benefit.create(req.body);
    res.status(201).json(benefit);
  } catch (error) {
    console.error('Create benefit error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a benefit
// @route   PUT /api/expenses/benefits/:id
exports.updateBenefit = async (req, res) => {
  try {
    const benefit = await Benefit.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!benefit) {
      return res.status(404).json({ message: 'Benefit not found' });
    }
    res.json(benefit);
  } catch (error) {
    console.error('Update benefit error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a benefit
// @route   DELETE /api/expenses/benefits/:id
exports.deleteBenefit = async (req, res) => {
  try {
    const benefit = await Benefit.findByIdAndDelete(req.params.id);
    if (!benefit) {
      return res.status(404).json({ message: 'Benefit not found' });
    }
    res.json({ message: 'Benefit deleted successfully' });
  } catch (error) {
    console.error('Delete benefit error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get benefit enrollments detail
// @route   GET /api/expenses/benefits/:id/enrollments
exports.getBenefitEnrollments = async (req, res) => {
  try {
    const benefit = await Benefit.findById(req.params.id)
      .populate({
        path: 'enrollments.employee',
        select: 'firstName lastName employeeCode designation department grade',
        populate: { path: 'department', select: 'name' }
      });

    if (!benefit) {
      return res.status(404).json({ message: 'Benefit not found' });
    }

    res.json(benefit);
  } catch (error) {
    console.error('Get enrollments error:', error);
    res.status(500).json({ message: error.message });
  }
};
