const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Payroll = require('../models/Payroll');
const User = require('../models/User');
const { createNotification } = require('./notificationController');

// Helper: Get the linked employee for the logged-in user
// Auto-links by email, name (full/partial) if employeeId is not set yet
const getLinkedEmployee = async (userId) => {
  const user = await User.findById(userId);
  if (!user) return null;

  // If already linked, return the employee
  if (user.employeeId) {
    const emp = await Employee.findById(user.employeeId);
    if (emp) return emp;
  }

  // Try to auto-link by matching email
  const employee = await Employee.findOne({ email: user.email });
  if (employee) {
    user.employeeId = employee._id;
    await user.save();
    return employee;
  }

  // Try matching by name
  if (user.name) {
    const nameParts = user.name.trim().split(/\s+/);

    // Try matching by firstName + lastName
    if (nameParts.length >= 2) {
      const emp = await Employee.findOne({
        firstName: new RegExp(`^${nameParts[0]}$`, 'i'),
        lastName: new RegExp(`^${nameParts[nameParts.length - 1]}$`, 'i')
      });
      if (emp) {
        user.employeeId = emp._id;
        await user.save();
        return emp;
      }
    }

    // Try matching by single name (firstName OR lastName)
    if (nameParts.length === 1) {
      const emp = await Employee.findOne({
        $or: [
          { firstName: new RegExp(`^${nameParts[0]}$`, 'i') },
          { lastName: new RegExp(`^${nameParts[0]}$`, 'i') }
        ]
      });
      if (emp) {
        user.employeeId = emp._id;
        await user.save();
        return emp;
      }
    }

    // Try partial/fuzzy match on firstName
    const fuzzyEmp = await Employee.findOne({
      firstName: new RegExp(nameParts[0], 'i')
    });
    if (fuzzyEmp) {
      user.employeeId = fuzzyEmp._id;
      await user.save();
      return fuzzyEmp;
    }
  }

  return null;
};

// @desc    Get employee's own profile
// @route   GET /api/employee-self/profile
exports.getMyProfile = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }
    const fullEmployee = await Employee.findById(employee._id)
      .populate('department', 'name')
      .populate('reportingManager', 'firstName lastName');
    res.json(fullEmployee);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get employee dashboard stats
// @route   GET /api/employee-self/dashboard
exports.getMyDashboard = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }

    const empId = employee._id;
    const fullEmployee = await Employee.findById(empId).populate('department', 'name');

    // Today's attendance
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayAttendance = await Attendance.findOne({ employee: empId, date: today });

    // Current month attendance summary
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const monthAttendance = await Attendance.find({
      employee: empId,
      date: { $gte: startOfMonth, $lte: endOfMonth }
    });

    const attendanceSummary = {
      present: monthAttendance.filter(a => ['present', 'late'].includes(a.status)).length,
      absent: monthAttendance.filter(a => a.status === 'absent').length,
      late: monthAttendance.filter(a => a.status === 'late').length,
      onLeave: monthAttendance.filter(a => a.status === 'on-leave').length,
      wfh: monthAttendance.filter(a => a.status === 'wfh').length,
      totalWorkHours: Math.round(monthAttendance.reduce((sum, a) => sum + (a.workHours || 0), 0) * 10) / 10
    };

    // Pending leave requests
    const pendingLeaves = await Leave.countDocuments({ employee: empId, status: 'pending' });

    // Recent leaves
    const recentLeaves = await Leave.find({ employee: empId })
      .sort({ createdAt: -1 })
      .limit(5);

    // Latest payslip
    const latestPayslip = await Payroll.findOne({ employee: empId })
      .sort({ year: -1, month: -1 })
      .limit(1);

    res.json({
      employee: {
        _id: fullEmployee._id,
        firstName: fullEmployee.firstName,
        lastName: fullEmployee.lastName,
        employeeCode: fullEmployee.employeeCode,
        designation: fullEmployee.designation,
        department: fullEmployee.department,
        profileImage: fullEmployee.profileImage,
        joiningDate: fullEmployee.joiningDate,
        email: fullEmployee.email
      },
      todayAttendance,
      attendanceSummary,
      leaveBalance: fullEmployee.leaveBalance,
      pendingLeaves,
      recentLeaves,
      latestPayslip
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Employee clock in
// @route   POST /api/employee-self/clock-in
exports.clockIn = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }
    const empId = employee._id;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let attendance = await Attendance.findOne({ employee: empId, date: today });

    if (attendance && attendance.checkIn) {
      return res.status(400).json({ message: 'Already clocked in today' });
    }

    const now = new Date();
    const shiftStart = new Date();
    shiftStart.setHours(9, 0, 0, 0);
    const lateMinutes = now > shiftStart ? Math.floor((now - shiftStart) / 60000) : 0;
    const status = lateMinutes > 15 ? 'late' : 'present';

    if (attendance) {
      attendance.checkIn = now;
      attendance.status = status;
      attendance.lateMinutes = lateMinutes;
      await attendance.save();
    } else {
      attendance = await Attendance.create({
        employee: empId,
        date: today,
        checkIn: now,
        status,
        lateMinutes
      });
    }

    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Employee clock out
// @route   POST /api/employee-self/clock-out
exports.clockOut = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }
    const empId = employee._id;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const attendance = await Attendance.findOne({ employee: empId, date: today });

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

// @desc    Get my attendance records
// @route   GET /api/employee-self/attendance
exports.getMyAttendance = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }
    const empId = employee._id;

    const { month, year } = req.query;
    let query = { employee: empId };

    if (month && year) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      query.date = { $gte: startDate, $lte: endDate };
    }

    const attendance = await Attendance.find(query).sort({ date: -1 });

    // Calculate summary
    const summary = {
      present: attendance.filter(a => ['present', 'late'].includes(a.status)).length,
      absent: attendance.filter(a => a.status === 'absent').length,
      late: attendance.filter(a => a.status === 'late').length,
      halfDay: attendance.filter(a => a.status === 'half-day').length,
      onLeave: attendance.filter(a => a.status === 'on-leave').length,
      wfh: attendance.filter(a => a.status === 'wfh').length,
      totalWorkHours: Math.round(attendance.reduce((sum, a) => sum + (a.workHours || 0), 0) * 10) / 10,
      totalOvertime: Math.round(attendance.reduce((sum, a) => sum + (a.overtime || 0), 0) * 10) / 10
    };

    res.json({ records: attendance, summary });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get my leaves
// @route   GET /api/employee-self/leaves
exports.getMyLeaves = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }
    const empId = employee._id;

    const { status } = req.query;
    let query = { employee: empId };
    if (status) query.status = status;

    const leaves = await Leave.find(query)
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });

    res.json(leaves);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Apply for leave (self)
// @route   POST /api/employee-self/leaves
exports.applyMyLeave = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }
    const empId = employee._id;

    const { leaveType, fromDate, toDate, reason, isHalfDay, halfDayType } = req.body;

    const from = new Date(fromDate);
    const to = new Date(toDate);
    let totalDays = Math.ceil((to - from) / (1000 * 60 * 60 * 24)) + 1;
    if (isHalfDay) totalDays = 0.5;

    const emp = await Employee.findById(empId);
    if (!emp) return res.status(404).json({ message: 'Employee not found' });

    if (emp.leaveBalance[leaveType] < totalDays && leaveType !== 'unpaid') {
      return res.status(400).json({ message: 'Insufficient leave balance' });
    }

    const leave = await Leave.create({
      employee: empId,
      leaveType,
      fromDate: from,
      toDate: to,
      totalDays,
      reason,
      isHalfDay,
      halfDayType
    });

    // Notify HR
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

// @desc    Cancel my leave
// @route   PUT /api/employee-self/leaves/:id/cancel
exports.cancelMyLeave = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }
    const empId = employee._id;

    const leave = await Leave.findById(req.params.id);
    if (!leave) return res.status(404).json({ message: 'Leave not found' });

    // Verify employee owns this leave
    if (leave.employee.toString() !== empId.toString()) {
      return res.status(403).json({ message: 'Not authorized to cancel this leave' });
    }

    if (leave.status === 'approved') {
      // Restore leave balance
      await Employee.findByIdAndUpdate(empId, {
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

// @desc    Get my leave balance
// @route   GET /api/employee-self/leave-balance
exports.getMyLeaveBalance = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }

    const emp = await Employee.findById(employee._id).select('leaveBalance firstName lastName');
    if (!emp) return res.status(404).json({ message: 'Employee not found' });

    res.json(emp);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get my payslips
// @route   GET /api/employee-self/payslips
exports.getMyPayslips = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }
    const empId = employee._id;

    const { year } = req.query;
    let query = { employee: empId };
    if (year) query.year = parseInt(year);

    const payslips = await Payroll.find(query)
      .populate('employee', 'firstName lastName employeeCode department designation bankDetails')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } })
      .sort({ year: -1, month: -1 });

    res.json(payslips);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single payslip detail
// @route   GET /api/employee-self/payslips/:id
exports.getMyPayslipDetail = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not linked. Contact HR.' });
    }
    const empId = employee._id;

    const payslip = await Payroll.findById(req.params.id)
      .populate('employee', 'firstName lastName employeeCode department designation bankDetails pan joiningDate')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } });

    if (!payslip) return res.status(404).json({ message: 'Payslip not found' });

    // Verify employee owns this payslip
    if (payslip.employee._id.toString() !== empId.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this payslip' });
    }

    res.json(payslip);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
