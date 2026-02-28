const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');

// @desc    Clock In
// @route   POST /api/attendance/clock-in
exports.clockIn = async (req, res) => {
  try {
    const { employeeId, location } = req.body;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let attendance = await Attendance.findOne({ employee: employeeId, date: today });
    if (attendance && attendance.checkIn) {
      return res.status(400).json({ message: 'Already clocked in today' });
    }
    const now = new Date();
    const shiftStart = new Date(); shiftStart.setHours(9, 0, 0, 0);
    const lateMinutes = now > shiftStart ? Math.floor((now - shiftStart) / 60000) : 0;
    const status = lateMinutes > 15 ? 'late' : 'present';
    if (attendance) {
      attendance.checkIn = now;
      attendance.status = status;
      attendance.lateMinutes = lateMinutes;
      attendance.location = location;
      await attendance.save();
    } else {
      attendance = await Attendance.create({
        employee: employeeId, date: today, checkIn: now,
        status, lateMinutes, location
      });
    }
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Clock Out
// @route   POST /api/attendance/clock-out
exports.clockOut = async (req, res) => {
  try {
    const { employeeId } = req.body;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const attendance = await Attendance.findOne({ employee: employeeId, date: today });
    if (!attendance || !attendance.checkIn) {
      return res.status(400).json({ message: 'Please clock in first' });
    }
    if (attendance.checkOut) {
      return res.status(400).json({ message: 'Already clocked out today' });
    }
    attendance.checkOut = new Date();
    attendance.workHours = Math.round((attendance.checkOut - attendance.checkIn) / 3600000 * 10) / 10;
    attendance.overtime = attendance.workHours > 9 ? Math.round((attendance.workHours - 9) * 10) / 10 : 0;
    await attendance.save();
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get attendance records
// @route   GET /api/attendance
exports.getAttendance = async (req, res) => {
  try {
    const { employeeId, month, year, date } = req.query;
    let query = {};
    if (employeeId) query.employee = employeeId;
    if (date) {
      const d = new Date(date); d.setHours(0, 0, 0, 0);
      query.date = d;
    } else if (month && year) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      query.date = { $gte: startDate, $lte: endDate };
    }
    const attendance = await Attendance.find(query).populate('employee', 'firstName lastName employeeCode department').sort({ date: -1 });
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get today's attendance summary
// @route   GET /api/attendance/today
exports.getTodayAttendance = async (req, res) => {
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const totalEmployees = await Employee.countDocuments({ status: { $in: ['active', 'probation'] } });
    const present = await Attendance.countDocuments({ date: today, status: { $in: ['present', 'late'] } });
    const late = await Attendance.countDocuments({ date: today, status: 'late' });
    const onLeave = await Attendance.countDocuments({ date: today, status: 'on-leave' });
    const wfh = await Attendance.countDocuments({ date: today, status: 'wfh' });
    const absent = totalEmployees - present - onLeave - wfh;
    const records = await Attendance.find({ date: today })
      .populate('employee', 'firstName lastName employeeCode department profileImage')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } });
    res.json({ totalEmployees, present, late, absent, onLeave, wfh, records });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get monthly attendance summary
// @route   GET /api/attendance/monthly-summary/:employeeId
exports.getMonthlySummary = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { month, year } = req.query;
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    const attendance = await Attendance.find({
      employee: employeeId, date: { $gte: startDate, $lte: endDate }
    });
    const summary = {
      totalDays: endDate.getDate(),
      present: attendance.filter(a => ['present', 'late'].includes(a.status)).length,
      absent: attendance.filter(a => a.status === 'absent').length,
      late: attendance.filter(a => a.status === 'late').length,
      halfDay: attendance.filter(a => a.status === 'half-day').length,
      onLeave: attendance.filter(a => a.status === 'on-leave').length,
      wfh: attendance.filter(a => a.status === 'wfh').length,
      totalWorkHours: attendance.reduce((sum, a) => sum + (a.workHours || 0), 0),
      totalOvertime: attendance.reduce((sum, a) => sum + (a.overtime || 0), 0)
    };
    res.json({ summary, records: attendance });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark bulk attendance
// @route   POST /api/attendance/bulk
exports.bulkAttendance = async (req, res) => {
  try {
    const { date, records } = req.body;
    const d = new Date(date); d.setHours(0, 0, 0, 0);
    const operations = records.map(record => ({
      updateOne: {
        filter: { employee: record.employeeId, date: d },
        update: { $set: { status: record.status, remarks: record.remarks } },
        upsert: true
      }
    }));
    await Attendance.bulkWrite(operations);
    res.json({ message: 'Attendance marked successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get weekly attendance summary (last 6 days)
// @route   GET /api/attendance/weekly
exports.getWeeklyAttendance = async (req, res) => {
  try {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const result = [];
    
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      
      const present = await Attendance.countDocuments({ date, status: 'present' });
      const late = await Attendance.countDocuments({ date, status: 'late' });
      const absent = await Attendance.countDocuments({ date, status: 'absent' });
      
      result.push({
        day: days[date.getDay()],
        present: present + late,
        late,
        absent
      });
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
