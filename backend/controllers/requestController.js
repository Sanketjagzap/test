const Request = require('../models/Request');
const Employee = require('../models/Employee');
const User = require('../models/User');
const { createNotification } = require('./notificationController');

// Helper: get linked employee
const getLinkedEmployee = async (userId) => {
  const user = await User.findById(userId);
  if (!user) return null;
  if (user.employeeId) {
    const emp = await Employee.findById(user.employeeId);
    if (emp) return emp;
  }
  const emp = await Employee.findOne({ email: user.email });
  if (emp) { user.employeeId = emp._id; await user.save(); return emp; }
  return null;
};

// ─────────────── EMPLOYEE SIDE ───────────────

// @desc    Get my requests
// @route   GET /api/employee-self/requests
exports.getMyRequests = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) return res.status(404).json({ message: 'Employee profile not found' });

    const { type, status } = req.query;
    let query = { employee: employee._id };
    if (type) query.type = type;
    if (status) query.status = status;

    const requests = await Request.find(query).sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a new request
// @route   POST /api/employee-self/requests
exports.createRequest = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) return res.status(404).json({ message: 'Employee profile not found' });

    const data = { ...req.body, employee: employee._id };
    const request = await Request.create(data);

    // Notify HR
    const typeLabels = { wfh: 'WFH', 'attendance-correction': 'Attendance Correction', document: 'Document' };
    try {
      await createNotification({
        title: `New ${typeLabels[data.type] || ''} Request`,
        message: `${employee.firstName} ${employee.lastName} raised a ${typeLabels[data.type]} request`,
        type: 'request',
        forRole: 'hr'
      });
    } catch (e) {}

    res.status(201).json(request);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Cancel my request (only if pending)
// @route   PUT /api/employee-self/requests/:id/cancel
exports.cancelRequest = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) return res.status(404).json({ message: 'Employee profile not found' });

    const request = await Request.findOne({ _id: req.params.id, employee: employee._id });
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.status !== 'pending') return res.status(400).json({ message: 'Only pending requests can be cancelled' });

    await Request.findByIdAndDelete(req.params.id);
    res.json({ message: 'Request cancelled' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─────────────── HR / ADMIN SIDE ───────────────

// @desc    Get all requests (HR view)
// @route   GET /api/hr/requests
exports.getAllRequests = async (req, res) => {
  try {
    const { type, status, page = 1, limit = 20 } = req.query;
    let query = {};
    if (type) query.type = type;
    if (status) query.status = status;

    const requests = await Request.find(query)
      .populate('employee', 'firstName lastName employeeCode department designation')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Request.countDocuments(query);
    const pendingCount = await Request.countDocuments({ status: 'pending' });

    res.json({ requests, total, pendingCount, totalPages: Math.ceil(total / limit), currentPage: page });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve / Reject request
// @route   PUT /api/hr/requests/:id/action
exports.requestAction = async (req, res) => {
  try {
    const { action, adminRemarks } = req.body;
    const request = await Request.findById(req.params.id).populate('employee', 'firstName lastName');
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.status !== 'pending') return res.status(400).json({ message: 'Request already processed' });

    request.status = action; // 'approved' or 'rejected'
    request.adminRemarks = adminRemarks || '';
    request.processedBy = req.user._id;
    request.processedAt = new Date();
    await request.save();

    const typeLabels = { wfh: 'WFH', 'attendance-correction': 'Attendance Correction', document: 'Document' };
    try {
      await createNotification({
        title: `${typeLabels[request.type]} Request ${action === 'approved' ? 'Approved' : 'Rejected'}`,
        message: `Your ${typeLabels[request.type]} request has been ${action}`,
        type: 'request',
        userId: request.employee._id
      });
    } catch (e) {}

    res.json(request);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
