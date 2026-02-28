const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Payroll = require('../models/Payroll');
const User = require('../models/User');
const { createNotification } = require('./notificationController');

// Helper: Get the linked employee for the logged-in user (same pattern as employeeSelfController)
const getLinkedEmployee = async (userId) => {
  const user = await User.findById(userId);
  if (!user) return null;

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

// Helper: Get team member IDs for a manager
const getTeamMemberIds = async (managerEmployeeId) => {
  const teamMembers = await Employee.find({ reportingManager: managerEmployeeId }).select('_id');
  return teamMembers.map(m => m._id);
};

// ==========================================
// MANAGER DASHBOARD
// ==========================================

// @desc    Get manager dashboard data (team overview + own stats)
// @route   GET /api/manager/dashboard
exports.getManagerDashboard = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      // Return minimal dashboard with user info so page doesn't crash
      return res.json({
        employee: {
          _id: null,
          firstName: req.user.name || 'Manager',
          lastName: '',
          employeeCode: '-',
          designation: 'Manager',
          department: null,
          profileImage: null,
          joiningDate: null,
          email: req.user.email
        },
        notLinked: true,
        todayAttendance: null,
        ownAttendanceSummary: { present: 0, absent: 0, late: 0, totalWorkHours: 0 },
        leaveBalance: { casual: 0, sick: 0, earned: 0, unpaid: 0 },
        ownPendingLeaves: 0,
        teamAttendanceSummary: { totalTeam: 0, present: 0, absent: 0, late: 0, onLeave: 0, wfh: 0 },
        teamAttendanceToday: [],
        pendingLeaves: [],
        pendingLeaveCount: 0,
        teamMemberCount: 0
      });
    }

    const managerId = employee._id;
    const fullEmployee = await Employee.findById(managerId).populate('department', 'name');

    // Get team members
    const teamMembers = await Employee.find({ reportingManager: managerId })
      .populate('department', 'name')
      .select('firstName lastName employeeCode designation department status profileImage');

    const teamMemberIds = teamMembers.map(m => m._id);

    // Today's date
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Manager's own attendance today
    const todayAttendance = await Attendance.findOne({ employee: managerId, date: today });

    // Team attendance today
    const teamAttendanceToday = await Attendance.find({
      employee: { $in: teamMemberIds },
      date: today
    }).populate('employee', 'firstName lastName profileImage');

    const teamAttendanceSummary = {
      totalTeam: teamMembers.length,
      present: teamAttendanceToday.filter(a => ['present', 'late'].includes(a.status)).length,
      absent: teamMembers.length - teamAttendanceToday.filter(a => ['present', 'late', 'wfh', 'half-day'].includes(a.status)).length,
      late: teamAttendanceToday.filter(a => a.status === 'late').length,
      onLeave: teamAttendanceToday.filter(a => a.status === 'on-leave').length,
      wfh: teamAttendanceToday.filter(a => a.status === 'wfh').length
    };

    // Pending leave requests from team
    const pendingLeaves = await Leave.find({
      employee: { $in: teamMemberIds },
      status: 'pending'
    })
    .populate('employee', 'firstName lastName employeeCode profileImage designation')
    .sort({ createdAt: -1 })
    .limit(5);

    const pendingLeaveCount = await Leave.countDocuments({
      employee: { $in: teamMemberIds },
      status: 'pending'
    });

    // Manager's own month summary
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const monthAttendance = await Attendance.find({
      employee: managerId,
      date: { $gte: startOfMonth, $lte: endOfMonth }
    });

    const ownAttendanceSummary = {
      present: monthAttendance.filter(a => ['present', 'late'].includes(a.status)).length,
      absent: monthAttendance.filter(a => a.status === 'absent').length,
      late: monthAttendance.filter(a => a.status === 'late').length,
      totalWorkHours: Math.round(monthAttendance.reduce((sum, a) => sum + (a.workHours || 0), 0) * 10) / 10
    };

    // Manager's own pending leaves
    const ownPendingLeaves = await Leave.countDocuments({ employee: managerId, status: 'pending' });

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
      ownAttendanceSummary,
      leaveBalance: fullEmployee.leaveBalance,
      ownPendingLeaves,
      teamAttendanceSummary,
      teamAttendanceToday,
      pendingLeaves,
      pendingLeaveCount,
      teamMemberCount: teamMembers.length
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// MY TEAM
// ==========================================

// @desc    Get all team members reporting to this manager
// @route   GET /api/manager/team
exports.getMyTeam = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.json([]);
    }

    const teamMembers = await Employee.find({ reportingManager: employee._id })
      .populate('department', 'name')
      .sort({ firstName: 1 });

    // Get today's attendance for each team member
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const teamMemberIds = teamMembers.map(m => m._id);
    const todayAttendance = await Attendance.find({
      employee: { $in: teamMemberIds },
      date: today
    });

    const attendanceMap = {};
    todayAttendance.forEach(a => {
      attendanceMap[a.employee.toString()] = a;
    });

    // Get pending leave count per member
    const pendingLeaves = await Leave.aggregate([
      { $match: { employee: { $in: teamMemberIds }, status: 'pending' } },
      { $group: { _id: '$employee', count: { $sum: 1 } } }
    ]);

    const pendingMap = {};
    pendingLeaves.forEach(p => {
      pendingMap[p._id.toString()] = p.count;
    });

    const teamData = teamMembers.map(member => ({
      _id: member._id,
      firstName: member.firstName,
      lastName: member.lastName,
      employeeCode: member.employeeCode,
      email: member.email,
      phone: member.phone,
      designation: member.designation,
      department: member.department,
      status: member.status,
      joiningDate: member.joiningDate,
      profileImage: member.profileImage,
      shift: member.shift,
      todayAttendance: attendanceMap[member._id.toString()] || null,
      pendingLeaves: pendingMap[member._id.toString()] || 0
    }));

    res.json(teamData);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get a specific team member's profile
// @route   GET /api/manager/team/:id
exports.getTeamMemberProfile = async (req, res) => {
  try {
    const manager = await getLinkedEmployee(req.user._id);
    if (!manager) {
      return res.status(404).json({ message: 'Manager profile not linked. Please ask admin to link your employee profile.' });
    }

    const member = await Employee.findById(req.params.id)
      .populate('department', 'name')
      .populate('reportingManager', 'firstName lastName');

    if (!member) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Verify this employee reports to this manager
    if (!member.reportingManager || member.reportingManager._id.toString() !== manager._id.toString()) {
      return res.status(403).json({ message: 'This employee is not in your team' });
    }

    res.json(member);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// TEAM ATTENDANCE
// ==========================================

// @desc    Get team attendance for a given date range
// @route   GET /api/manager/team-attendance
exports.getTeamAttendance = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.json({ records: [], teamMembers: [], summary: { totalRecords: 0, present: 0, absent: 0, late: 0, onLeave: 0, wfh: 0, halfDay: 0 } });
    }

    const teamMemberIds = await getTeamMemberIds(employee._id);

    const { month, year, date } = req.query;

    let query = { employee: { $in: teamMemberIds } };

    if (date) {
      // Single date view
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      const nextDay = new Date(d);
      nextDay.setDate(nextDay.getDate() + 1);
      query.date = { $gte: d, $lt: nextDay };
    } else if (month && year) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      query.date = { $gte: startDate, $lte: endDate };
    } else {
      // Default: current month
      const now = new Date();
      const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      query.date = { $gte: startDate, $lte: endDate };
    }

    const attendance = await Attendance.find(query)
      .populate('employee', 'firstName lastName employeeCode designation profileImage')
      .sort({ date: -1, 'employee.firstName': 1 });

    // Team members for reference
    const teamMembers = await Employee.find({ reportingManager: employee._id })
      .select('firstName lastName employeeCode designation profileImage')
      .sort({ firstName: 1 });

    // Summary
    const summary = {
      totalRecords: attendance.length,
      present: attendance.filter(a => ['present', 'late'].includes(a.status)).length,
      absent: attendance.filter(a => a.status === 'absent').length,
      late: attendance.filter(a => a.status === 'late').length,
      onLeave: attendance.filter(a => a.status === 'on-leave').length,
      wfh: attendance.filter(a => a.status === 'wfh').length,
      halfDay: attendance.filter(a => a.status === 'half-day').length
    };

    res.json({ records: attendance, teamMembers, summary });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// LEAVE APPROVALS
// ==========================================

// @desc    Get pending leave requests from team
// @route   GET /api/manager/team-leaves
exports.getTeamLeaves = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.json({ leaves: [], pendingCount: 0 });
    }

    const teamMemberIds = await getTeamMemberIds(employee._id);

    const { status } = req.query;
    let query = { employee: { $in: teamMemberIds } };
    if (status) query.status = status;

    const leaves = await Leave.find(query)
      .populate('employee', 'firstName lastName employeeCode designation profileImage department')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } })
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });

    const pendingCount = await Leave.countDocuments({
      employee: { $in: teamMemberIds },
      status: 'pending'
    });

    res.json({ leaves, pendingCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve a team member's leave
// @route   PUT /api/manager/team-leaves/:id/approve
exports.approveTeamLeave = async (req, res) => {
  try {
    const manager = await getLinkedEmployee(req.user._id);
    if (!manager) {
      return res.status(400).json({ message: 'Manager profile not linked. Please ask admin to link your employee profile.' });
    }

    const teamMemberIds = await getTeamMemberIds(manager._id);

    const leave = await Leave.findById(req.params.id);
    if (!leave) return res.status(404).json({ message: 'Leave request not found' });

    // Verify the leave belongs to a team member
    if (!teamMemberIds.some(id => id.toString() === leave.employee.toString())) {
      return res.status(403).json({ message: 'This leave request is not from your team' });
    }

    if (leave.status !== 'pending') {
      return res.status(400).json({ message: `Leave is already ${leave.status}` });
    }

    leave.status = 'approved';
    leave.approvedBy = req.user._id;
    leave.approvalDate = new Date();
    await leave.save();

    // Deduct leave balance
    if (leave.leaveType !== 'unpaid') {
      await Employee.findByIdAndUpdate(leave.employee, {
        $inc: { [`leaveBalance.${leave.leaveType}`]: -leave.totalDays }
      });
    }

    // Notify the employee
    const emp = await Employee.findById(leave.employee);
    if (emp) {
      createNotification({
        title: 'Leave Approved',
        message: `Your ${leave.leaveType} leave (${leave.totalDays} day${leave.totalDays > 1 ? 's' : ''}) has been approved by ${manager.firstName} ${manager.lastName}`,
        type: 'leave',
        forRole: 'employee',
        userId: leave.employee
      });
    }

    const updatedLeave = await Leave.findById(leave._id)
      .populate('employee', 'firstName lastName employeeCode designation profileImage')
      .populate('approvedBy', 'name');

    res.json(updatedLeave);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reject a team member's leave
// @route   PUT /api/manager/team-leaves/:id/reject
exports.rejectTeamLeave = async (req, res) => {
  try {
    const manager = await getLinkedEmployee(req.user._id);
    if (!manager) {
      return res.status(400).json({ message: 'Manager profile not linked. Please ask admin to link your employee profile.' });
    }

    const teamMemberIds = await getTeamMemberIds(manager._id);

    const leave = await Leave.findById(req.params.id);
    if (!leave) return res.status(404).json({ message: 'Leave request not found' });

    if (!teamMemberIds.some(id => id.toString() === leave.employee.toString())) {
      return res.status(403).json({ message: 'This leave request is not from your team' });
    }

    if (leave.status !== 'pending') {
      return res.status(400).json({ message: `Leave is already ${leave.status}` });
    }

    leave.status = 'rejected';
    leave.approvedBy = req.user._id;
    leave.approvalDate = new Date();
    leave.rejectionReason = req.body.reason || 'Rejected by manager';
    await leave.save();

    // Notify the employee
    const emp = await Employee.findById(leave.employee);
    if (emp) {
      createNotification({
        title: 'Leave Rejected',
        message: `Your ${leave.leaveType} leave (${leave.totalDays} day${leave.totalDays > 1 ? 's' : ''}) has been rejected. Reason: ${leave.rejectionReason}`,
        type: 'leave',
        forRole: 'employee',
        userId: leave.employee
      });
    }

    const updatedLeave = await Leave.findById(leave._id)
      .populate('employee', 'firstName lastName employeeCode designation profileImage')
      .populate('approvedBy', 'name');

    res.json(updatedLeave);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get pending leave count for manager's team
// @route   GET /api/manager/pending-leave-count
exports.getPendingLeaveCount = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.json({ pendingCount: 0 });
    }

    const teamMemberIds = await getTeamMemberIds(employee._id);
    const pendingCount = await Leave.countDocuments({
      employee: { $in: teamMemberIds },
      status: 'pending'
    });

    res.json({ pendingCount });
  } catch (error) {
    res.json({ pendingCount: 0 });
  }
};

// ==========================================
// TEAM REPORTS / STATS
// ==========================================

// @desc    Get team monthly summary
// @route   GET /api/manager/team-summary
exports.getTeamSummary = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) {
      return res.json({ month: new Date().getMonth() + 1, year: new Date().getFullYear(), memberSummaries: [] });
    }

    const teamMemberIds = await getTeamMemberIds(employee._id);
    const { month, year } = req.query;

    const m = month ? parseInt(month) : new Date().getMonth() + 1;
    const y = year ? parseInt(year) : new Date().getFullYear();

    const startDate = new Date(y, m - 1, 1);
    const endDate = new Date(y, m, 0);

    const teamMembers = await Employee.find({ reportingManager: employee._id })
      .select('firstName lastName employeeCode designation profileImage');

    const memberSummaries = await Promise.all(
      teamMembers.map(async (member) => {
        const attendance = await Attendance.find({
          employee: member._id,
          date: { $gte: startDate, $lte: endDate }
        });

        return {
          employee: member,
          present: attendance.filter(a => ['present', 'late'].includes(a.status)).length,
          absent: attendance.filter(a => a.status === 'absent').length,
          late: attendance.filter(a => a.status === 'late').length,
          onLeave: attendance.filter(a => a.status === 'on-leave').length,
          wfh: attendance.filter(a => a.status === 'wfh').length,
          totalWorkHours: Math.round(attendance.reduce((sum, a) => sum + (a.workHours || 0), 0) * 10) / 10,
          totalOvertime: Math.round(attendance.reduce((sum, a) => sum + (a.overtime || 0), 0) * 10) / 10
        };
      })
    );

    res.json({ month: m, year: y, memberSummaries });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
