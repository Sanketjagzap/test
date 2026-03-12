const AttendanceSelfie = require('../models/AttendanceSelfie');
const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');

// Calculate distance between two coordinates using Haversine formula
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// @desc    Record selfie attendance (check-in/out)
// @route   POST /api/selfie-attendance
exports.recordSelfieAttendance = async (req, res) => {
  try {
    const { employeeId, type, selfieImagePath, latitude, longitude } = req.body;
    const employee = await Employee.findById(employeeId);

    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    // TODO: Check GPS coordinates against office location
    // For now, we'll just mark as unverified
    const geofenceVerified = false;

    const selfie = await AttendanceSelfie.create({
      employee: employeeId,
      date: new Date(),
      type,
      selfieImagePath,
      latitude,
      longitude,
      geofenceVerified,
      timestamp: new Date()
    });

    // Auto-create or update attendance record
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let attendance = await Attendance.findOne({
      employee: employeeId,
      date: today
    });

    if (!attendance) {
      attendance = await Attendance.create({
        employee: employeeId,
        date: today,
        status: 'present'
      });
    }

    if (type === 'check-in') {
      attendance.checkIn = new Date();
    } else if (type === 'check-out') {
      attendance.checkOut = new Date();
    }

    await attendance.save();

    res.status(201).json({
      selfie,
      attendance,
      message: 'Selfie attendance recorded successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get selfie attendance records
// @route   GET /api/selfie-attendance
exports.getSelfieAttendance = async (req, res) => {
  try {
    const { employeeId, date, type, page = 1, limit = 10 } = req.query;
    let query = {};
    
    if (employeeId) query.employee = employeeId;
    if (type) query.type = type;
    if (date) {
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      query.date = { $gte: startDate, $lte: endDate };
    }

    const selfies = await AttendanceSelfie.find(query)
      .populate('employee', 'firstName lastName employeeCode')
      .populate('verifiedBy', 'firstName lastName')
      .limit(limit * 1).skip((page - 1) * limit)
      .sort({ timestamp: -1 });

    const count = await AttendanceSelfie.countDocuments(query);
    res.json({ 
      selfies, 
      totalPages: Math.ceil(count / limit), 
      currentPage: page, 
      total: count 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Verify selfie attendance
// @route   PUT /api/selfie-attendance/:id/verify
exports.verifySelfieAttendance = async (req, res) => {
  try {
    const selfie = await AttendanceSelfie.findByIdAndUpdate(
      req.params.id,
      {
        verified: true,
        verifiedBy: req.user._id,
        verifiedAt: new Date()
      },
      { new: true }
    ).populate('employee').populate('verifiedBy', 'firstName lastName');

    res.json(selfie);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reject selfie attendance
// @route   PUT /api/selfie-attendance/:id/reject
exports.rejectSelfieAttendance = async (req, res) => {
  try {
    const selfie = await AttendanceSelfie.findById(req.params.id);
    
    if (!selfie) return res.status(404).json({ message: 'Selfie attendance not found' });

    // Remove associated punch exception if any
    await AttendanceSelfie.findByIdAndDelete(req.params.id);
    
    res.json({ message: 'Selfie attendance record deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get selfie attendance by date range
// @route   GET /api/selfie-attendance/range
exports.getSelfieAttendanceByRange = async (req, res) => {
  try {
    const { employeeId, startDate, endDate } = req.query;
    let query = { employee: employeeId };

    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const selfies = await AttendanceSelfie.find(query)
      .populate('employee')
      .sort({ date: -1 });

    res.json(selfies);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
