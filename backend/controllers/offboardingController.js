const OffboardingRequest = require('../models/OffboardingRequest');
const Employee = require('../models/Employee');
const Payroll = require('../models/Payroll');
const { createNotification } = require('./notificationController');

// @desc    Create offboarding request
// @route   POST /api/offboarding
exports.createOffboarding = async (req, res) => {
  try {
    const { employeeId, resignationDate, reason } = req.body;
    const employee = await Employee.findById(employeeId);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    // Calculate notice period end date
    const noticePeriodDays = 30; // Default
    const lastWorkingDate = new Date(resignationDate);
    lastWorkingDate.setDate(lastWorkingDate.getDate() + noticePeriodDays);

    const offboarding = await OffboardingRequest.create({
      employee: employeeId,
      resignationDate,
      lastWorkingDate,
      noticePeriodDays,
      reason,
      offboardingTasks: [
        { task: 'Collect employee ID card', category: 'documentation' },
        { task: 'Revoke system access', category: 'access-revocation' },
        { task: 'Retrieve company assets', category: 'asset-return' },
        { task: 'Conduct exit interview', category: 'exit-interview' },
        { task: 'Process settlement', category: 'settlement' }
      ]
    });

    // Update employee status
    employee.status = 'on-notice';
    await employee.save();

    // Create notification
    await createNotification({
      user: employee._id,
      type: 'offboarding',
      title: 'Offboarding Process Initiated',
      message: `Your offboarding process has been initiated. Notice period ends on ${lastWorkingDate.toLocaleDateString()}`,
      actionUrl: `/offboarding/${offboarding._id}`
    });

    await offboarding.populate('employee');
    res.status(201).json(offboarding);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get offboarding request
// @route   GET /api/offboarding/:id
exports.getOffboarding = async (req, res) => {
  try {
    const offboarding = await OffboardingRequest.findById(req.params.id)
      .populate('employee')
      .populate('approvedBy', 'firstName lastName');
    
    if (!offboarding) return res.status(404).json({ message: 'Offboarding request not found' });
    res.json(offboarding);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all offboarding requests
// @route   GET /api/offboarding
exports.getAllOffboarding = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    let query = {};
    if (status) query.status = status;

    const offboardings = await OffboardingRequest.find(query)
      .populate('employee', 'firstName lastName employeeCode')
      .populate('approvedBy', 'firstName lastName')
      .limit(limit * 1).skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const count = await OffboardingRequest.countDocuments(query);
    res.json({ 
      offboardings, 
      totalPages: Math.ceil(count / limit), 
      currentPage: page, 
      total: count 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve offboarding request
// @route   PUT /api/offboarding/:id/approve
exports.approveOffboarding = async (req, res) => {
  try {
    const offboarding = await OffboardingRequest.findByIdAndUpdate(
      req.params.id,
      {
        status: 'approved',
        approvedBy: req.user._id,
        approvalDate: new Date()
      },
      { new: true }
    ).populate('employee');

    res.json(offboarding);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update offboarding task
// @route   PUT /api/offboarding/:id/tasks/:taskIndex
exports.updateOffboardingTask = async (req, res) => {
  try {
    const { taskIndex } = req.params;
    const { status, remarks } = req.body;
    const offboarding = await OffboardingRequest.findById(req.params.id);
    
    if (!offboarding) return res.status(404).json({ message: 'Offboarding request not found' });
    if (!offboarding.offboardingTasks[taskIndex]) return res.status(400).json({ message: 'Task not found' });

    offboarding.offboardingTasks[taskIndex].status = status;
    if (remarks) offboarding.offboardingTasks[taskIndex].remarks = remarks;

    await offboarding.save();
    res.json(offboarding);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Calculate full and final settlement
// @route   POST /api/offboarding/:id/settlement
exports.calculateSettlement = async (req, res) => {
  try {
    const offboarding = await OffboardingRequest.findById(req.params.id).populate('employee');
    if (!offboarding) return res.status(404).json({ message: 'Offboarding request not found' });

    const employee = offboarding.employee;
    const lastWorkingDate = offboarding.lastWorkingDate;

    // Get last salary month
    const lastPayroll = await Payroll.findOne({
      employee: employee._id,
      status: { $in: ['processed', 'approved', 'paid'] }
    }).sort({ year: -1, month: -1 });

    // Calculate gratuity (15 days for each completed year)
    const joiningDate = new Date(employee.joiningDate);
    const yearsOfService = (lastWorkingDate - joiningDate) / (1000 * 60 * 60 * 24 * 365);
    const gratuityDays = Math.floor(yearsOfService) * 15;
    const gratuityAmount = (employee.basicSalary / 30) * gratuityDays;

    offboarding.fullAndFinalSettlement = {
      lastSalaryMonth: lastPayroll?.month,
      lastSalaryYear: lastPayroll?.year,
      gratuityAmount,
      settlementStatus: 'pending'
    };

    await offboarding.save();
    res.json(offboarding);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Complete offboarding
// @route   PUT /api/offboarding/:id/complete
exports.completeOffboarding = async (req, res) => {
  try {
    const offboarding = await OffboardingRequest.findByIdAndUpdate(
      req.params.id,
      { 
        status: 'completed',
        'fullAndFinalSettlement.paidDate': new Date()
      },
      { new: true }
    ).populate('employee');

    // Update employee status to exited
    const employee = await Employee.findByIdAndUpdate(
      offboarding.employee._id,
      { status: 'exited' },
      { new: true }
    );

    res.json(offboarding);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete offboarding request
// @route   DELETE /api/offboarding/:id
exports.deleteOffboarding = async (req, res) => {
  try {
    await OffboardingRequest.findByIdAndDelete(req.params.id);
    res.json({ message: 'Offboarding request deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
