const PunchException = require('../models/PunchException');
const Attendance = require('../models/Attendance');
const { createNotification } = require('./notificationController');

// @desc    Create punch exception
// @route   POST /api/punch-exceptions
exports.createPunchException = async (req, res) => {
  try {
    const { employeeId, date, type, description, expectedCheckIn, expectedCheckOut, actualCheckIn, actualCheckOut } = req.body;

    const exception = await PunchException.create({
      employee: employeeId,
      date,
      type,
      description,
      expectedCheckIn,
      expectedCheckOut,
      actualCheckIn,
      actualCheckOut,
      proposedAction: `${type} exception on ${new Date(date).toLocaleDateString()}`
    });

    // Create notification for HR
    await createNotification({
      user: employeeId,
      type: 'punch_exception',
      title: 'Punch Exception Recorded',
      message: `A punch exception has been recorded: ${type}`,
      actionUrl: `/punch-exceptions/${exception._id}`
    });

    res.status(201).json(exception);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get punch exceptions
// @route   GET /api/punch-exceptions
exports.getPunchExceptions = async (req, res) => {
  try {
    const { employeeId, status, type, page = 1, limit = 10 } = req.query;
    let query = {};
    if (employeeId) query.employee = employeeId;
    if (status) query.status = status;
    if (type) query.type = type;

    const exceptions = await PunchException.find(query)
      .populate('employee', 'firstName lastName employeeCode')
      .populate('approvedBy', 'firstName lastName')
      .limit(limit * 1).skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const count = await PunchException.countDocuments(query);
    res.json({ 
      exceptions, 
      totalPages: Math.ceil(count / limit), 
      currentPage: page, 
      total: count 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single punch exception
// @route   GET /api/punch-exceptions/:id
exports.getPunchException = async (req, res) => {
  try {
    const exception = await PunchException.findById(req.params.id)
      .populate('employee')
      .populate('approvedBy', 'firstName lastName');
    
    if (!exception) return res.status(404).json({ message: 'Punch exception not found' });
    res.json(exception);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve punch exception
// @route   PUT /api/punch-exceptions/:id/approve
exports.approvePunchException = async (req, res) => {
  try {
    const { remarks } = req.body;
    const exception = await PunchException.findById(req.params.id);
    
    if (!exception) return res.status(404).json({ message: 'Punch exception not found' });

    exception.status = 'approved';
    exception.approvedBy = req.user._id;
    exception.approvalDate = new Date();
    if (remarks) exception.remarks = remarks;

    // Auto-correct attendance if needed
    if (exception.actualCheckIn || exception.actualCheckOut) {
      const attendance = await Attendance.findOne({
        employee: exception.employee,
        date: exception.date
      });

      if (attendance && exception.type === 'missed-punch') {
        if (exception.actualCheckIn) attendance.checkIn = exception.actualCheckIn;
        if (exception.actualCheckOut) attendance.checkOut = exception.actualCheckOut;
        exception.status = 'auto-corrected';
        await attendance.save();
      }
    }

    await exception.save();
    res.json(exception);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reject punch exception
// @route   PUT /api/punch-exceptions/:id/reject
exports.rejectPunchException = async (req, res) => {
  try {
    const { remarks } = req.body;
    const exception = await PunchException.findByIdAndUpdate(
      req.params.id,
      {
        status: 'rejected',
        approvedBy: req.user._id,
        approvalDate: new Date(),
        remarks
      },
      { new: true }
    );

    res.json(exception);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete punch exception
// @route   DELETE /api/punch-exceptions/:id
exports.deletePunchException = async (req, res) => {
  try {
    await PunchException.findByIdAndDelete(req.params.id);
    res.json({ message: 'Punch exception deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
