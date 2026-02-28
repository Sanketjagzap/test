const Leave = require('../models/Leave');
const Employee = require('../models/Employee');
const { createNotification } = require('./notificationController');

// @desc    Apply for leave
// @route   POST /api/leaves
exports.applyLeave = async (req, res) => {
  try {
    const { employee, leaveType, fromDate, toDate, reason, isHalfDay, halfDayType } = req.body;
    // Calculate total days
    const from = new Date(fromDate);
    const to = new Date(toDate);
    let totalDays = Math.ceil((to - from) / (1000 * 60 * 60 * 24)) + 1;
    if (isHalfDay) totalDays = 0.5;
    // Check leave balance
    const emp = await Employee.findById(employee);
    if (!emp) return res.status(404).json({ message: 'Employee not found' });
    if (emp.leaveBalance[leaveType] < totalDays && leaveType !== 'unpaid') {
      return res.status(400).json({ message: 'Insufficient leave balance' });
    }
    const leave = await Leave.create({
      employee, leaveType, fromDate: from, toDate: to, totalDays, reason, isHalfDay, halfDayType
    });
    
    // Create notification for leave request
    createNotification({
      title: 'Leave request pending',
      message: `${emp.firstName} ${emp.lastName} requested ${totalDays} day${totalDays > 1 ? 's' : ''} ${leaveType} leave`,
      type: 'leave',
      forRole: 'hr'
    });
    
    res.status(201).json(leave);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get leaves
// @route   GET /api/leaves
exports.getLeaves = async (req, res) => {
  try {
    const { employee, status, month, year } = req.query;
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
      .populate('employee', 'firstName lastName employeeCode department')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } })
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });
    res.json(leaves);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve/Reject leave
// @route   PUT /api/leaves/:id/approve
exports.approveLeave = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;
    const leave = await Leave.findById(req.params.id);
    if (!leave) return res.status(404).json({ message: 'Leave not found' });
    if (leave.status !== 'pending') {
      return res.status(400).json({ message: 'Leave already processed' });
    }
    leave.status = status;
    leave.approvedBy = req.user._id;
    leave.approvalDate = new Date();
    if (status === 'rejected') leave.rejectionReason = rejectionReason;
    // Deduct leave balance if approved
    if (status === 'approved') {
      await Employee.findByIdAndUpdate(leave.employee, {
        $inc: { [`leaveBalance.${leave.leaveType}`]: -leave.totalDays }
      });
    }
    await leave.save();
    res.json(leave);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Cancel leave
// @route   PUT /api/leaves/:id/cancel
exports.cancelLeave = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);
    if (!leave) return res.status(404).json({ message: 'Leave not found' });
    // Restore leave balance if was approved
    if (leave.status === 'approved') {
      await Employee.findByIdAndUpdate(leave.employee, {
        $inc: { [`leaveBalance.${leave.leaveType}`]: leave.totalDays }
      });
    }
    leave.status = 'cancelled';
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
    const employee = await Employee.findById(req.params.employeeId).select('leaveBalance firstName lastName');
    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    res.json(employee);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get pending leaves count
// @route   GET /api/leaves/pending-count
exports.getPendingCount = async (req, res) => {
  try {
    const count = await Leave.countDocuments({ status: 'pending' });
    res.json({ pendingCount: count });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
