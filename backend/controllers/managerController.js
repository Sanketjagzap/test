const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Payroll = require('../models/Payroll');
const User = require('../models/User');
const WFHRequest = require('../models/WFHRequest');
const PerformanceFeedback = require('../models/PerformanceFeedback');
const ExpenseClaim = require('../models/ExpenseClaim');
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

// ==========================================
// WFH & ATTENDANCE CORRECTION REQUESTS
// ==========================================

// @desc    Get team WFH/correction requests
// @route   GET /api/manager/team-requests
exports.getTeamRequests = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) return res.json({ requests: [], pendingCount: 0 });

    const teamMemberIds = await getTeamMemberIds(employee._id);
    const { status, requestType } = req.query;
    const filter = { employee: { $in: teamMemberIds } };
    if (status && status !== 'all') filter.status = status;
    if (requestType && requestType !== 'all') filter.requestType = requestType;

    const requests = await WFHRequest.find(filter)
      .sort({ createdAt: -1 })
      .populate({
        path: 'employee',
        select: 'firstName lastName employeeCode designation department profileImage',
        populate: { path: 'department', select: 'name' }
      })
      .populate('approvedBy', 'name');

    const pendingCount = await WFHRequest.countDocuments({
      employee: { $in: teamMemberIds },
      status: 'pending'
    });

    res.json({ requests, pendingCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve WFH/correction request
// @route   PUT /api/manager/team-requests/:id/approve
exports.approveTeamRequest = async (req, res) => {
  try {
    const manager = await getLinkedEmployee(req.user._id);
    if (!manager) return res.status(400).json({ message: 'Manager profile not linked' });

    const teamMemberIds = await getTeamMemberIds(manager._id);
    const request = await WFHRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (!teamMemberIds.some(id => id.toString() === request.employee.toString())) {
      return res.status(403).json({ message: 'Not your team member' });
    }
    if (request.status !== 'pending') {
      return res.status(400).json({ message: `Request already ${request.status}` });
    }

    request.status = 'approved';
    request.approvedBy = req.user._id;
    request.approvalDate = new Date();
    request.approvalRemarks = req.body.remarks || '';
    await request.save();

    // If WFH, mark attendance records as WFH
    if (request.requestType === 'wfh' && request.fromDate && request.toDate) {
      const from = new Date(request.fromDate);
      const to = new Date(request.toDate);
      for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
        const dayDate = new Date(d);
        dayDate.setHours(0, 0, 0, 0);
        await Attendance.findOneAndUpdate(
          { employee: request.employee, date: dayDate },
          { $set: { status: 'wfh', remarks: 'WFH approved by manager' } },
          { upsert: true }
        );
      }
    }

    // If attendance correction, update the attendance record
    if (request.requestType === 'attendance-correction' && request.attendanceId) {
      const updateData = { correctionStatus: 'approved', correctionRequested: false };
      if (request.correctedCheckIn) updateData.checkIn = request.correctedCheckIn;
      if (request.correctedCheckOut) updateData.checkOut = request.correctedCheckOut;
      if (request.correctedStatus) updateData.status = request.correctedStatus;
      await Attendance.findByIdAndUpdate(request.attendanceId, { $set: updateData });
    }

    // Notify employee
    const emp = await Employee.findById(request.employee);
    if (emp) {
      const empUser = await User.findOne({ employeeId: emp._id });
      if (empUser) {
        await createNotification({
          title: request.requestType === 'wfh' ? 'WFH Approved' : 'Correction Approved',
          message: `Your ${request.requestType === 'wfh' ? 'WFH' : 'attendance correction'} request has been approved by ${manager.firstName} ${manager.lastName}`,
          userId: empUser._id,
          type: 'attendance'
        });
      }
    }

    res.json({ message: 'Request approved', request });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reject WFH/correction request
// @route   PUT /api/manager/team-requests/:id/reject
exports.rejectTeamRequest = async (req, res) => {
  try {
    const manager = await getLinkedEmployee(req.user._id);
    if (!manager) return res.status(400).json({ message: 'Manager profile not linked' });

    const teamMemberIds = await getTeamMemberIds(manager._id);
    const request = await WFHRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (!teamMemberIds.some(id => id.toString() === request.employee.toString())) {
      return res.status(403).json({ message: 'Not your team member' });
    }
    if (request.status !== 'pending') {
      return res.status(400).json({ message: `Request already ${request.status}` });
    }

    request.status = 'rejected';
    request.approvedBy = req.user._id;
    request.approvalDate = new Date();
    request.approvalRemarks = req.body.reason || 'Rejected by manager';
    await request.save();

    // If attendance correction, update correction status
    if (request.requestType === 'attendance-correction' && request.attendanceId) {
      await Attendance.findByIdAndUpdate(request.attendanceId, {
        $set: { correctionStatus: 'rejected', correctionRequested: false }
      });
    }

    // Notify employee
    const emp = await Employee.findById(request.employee);
    if (emp) {
      const empUser = await User.findOne({ employeeId: emp._id });
      if (empUser) {
        await createNotification({
          title: request.requestType === 'wfh' ? 'WFH Rejected' : 'Correction Rejected',
          message: `Your ${request.requestType === 'wfh' ? 'WFH' : 'attendance correction'} request was rejected. Reason: ${request.approvalRemarks}`,
          userId: empUser._id,
          type: 'attendance'
        });
      }
    }

    res.json({ message: 'Request rejected', request });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get pending request count (WFH + corrections)
// @route   GET /api/manager/pending-request-count
exports.getPendingRequestCount = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) return res.json({ pendingCount: 0 });
    const teamMemberIds = await getTeamMemberIds(employee._id);
    const pendingCount = await WFHRequest.countDocuments({
      employee: { $in: teamMemberIds },
      status: 'pending'
    });
    res.json({ pendingCount });
  } catch (error) {
    res.json({ pendingCount: 0 });
  }
};

// ==========================================
// PERFORMANCE FEEDBACK
// ==========================================

// @desc    Get all performance feedback given by this manager
// @route   GET /api/manager/performance
exports.getPerformanceFeedbacks = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) return res.json([]);

    const { status, year } = req.query;
    const filter = { reviewer: employee._id };
    if (status && status !== 'all') filter.status = status;
    if (year) filter.reviewYear = parseInt(year);

    const feedbacks = await PerformanceFeedback.find(filter)
      .sort({ createdAt: -1 })
      .populate({
        path: 'employee',
        select: 'firstName lastName employeeCode designation department profileImage grade',
        populate: { path: 'department', select: 'name' }
      });

    res.json(feedbacks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create / submit performance feedback
// @route   POST /api/manager/performance
exports.createPerformanceFeedback = async (req, res) => {
  try {
    const manager = await getLinkedEmployee(req.user._id);
    if (!manager) return res.status(400).json({ message: 'Manager profile not linked' });

    const teamMemberIds = await getTeamMemberIds(manager._id);
    const { employeeId, ...feedbackData } = req.body;

    // Verify team member
    if (!teamMemberIds.some(id => id.toString() === employeeId)) {
      return res.status(403).json({ message: 'This employee is not in your team' });
    }

    const emp = await Employee.findById(employeeId).populate('department', 'name');
    if (!emp) return res.status(404).json({ message: 'Employee not found' });

    // Calculate overall rating
    const r = feedbackData.ratings || {};
    const ratingValues = [r.productivity, r.quality, r.communication, r.teamwork, r.initiative, r.punctuality, r.leadership, r.technicalSkills].filter(v => v && v > 0);
    const overallRating = ratingValues.length > 0 ? Math.round((ratingValues.reduce((s, v) => s + v, 0) / ratingValues.length) * 10) / 10 : 3;

    const feedback = await PerformanceFeedback.create({
      employee: employeeId,
      reviewer: manager._id,
      reviewerUser: req.user._id,
      ...feedbackData,
      overallRating,
      department: emp.department?._id || emp.department
    });

    // Notify employee if submitted
    if (feedbackData.status === 'submitted') {
      const empUser = await User.findOne({ employeeId: emp._id });
      if (empUser) {
        await createNotification({
          title: 'Performance Feedback',
          message: `${manager.firstName} ${manager.lastName} has submitted a performance review for ${feedbackData.periodLabel || 'recent period'}`,
          userId: empUser._id,
          type: 'performance'
        });
      }
    }

    res.status(201).json(feedback);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update performance feedback
// @route   PUT /api/manager/performance/:id
exports.updatePerformanceFeedback = async (req, res) => {
  try {
    const manager = await getLinkedEmployee(req.user._id);
    if (!manager) return res.status(400).json({ message: 'Manager profile not linked' });

    const feedback = await PerformanceFeedback.findById(req.params.id);
    if (!feedback) return res.status(404).json({ message: 'Feedback not found' });
    if (feedback.reviewer.toString() !== manager._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to edit this feedback' });
    }

    const updates = req.body;
    // Recalculate overall
    if (updates.ratings) {
      const r = updates.ratings;
      const ratingValues = [r.productivity, r.quality, r.communication, r.teamwork, r.initiative, r.punctuality, r.leadership, r.technicalSkills].filter(v => v && v > 0);
      updates.overallRating = ratingValues.length > 0 ? Math.round((ratingValues.reduce((s, v) => s + v, 0) / ratingValues.length) * 10) / 10 : feedback.overallRating;
    }

    const updated = await PerformanceFeedback.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
      .populate({
        path: 'employee',
        select: 'firstName lastName employeeCode designation department profileImage grade',
        populate: { path: 'department', select: 'name' }
      });

    // Notify employee if now submitted
    if (updates.status === 'submitted' && feedback.status === 'draft') {
      const empUser = await User.findOne({ employeeId: feedback.employee });
      if (empUser) {
        await createNotification({
          title: 'Performance Feedback',
          message: `Your manager has submitted a performance review for ${updated.periodLabel || 'recent period'}`,
          userId: empUser._id,
          type: 'performance'
        });
      }
    }

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete performance feedback (draft only)
// @route   DELETE /api/manager/performance/:id
exports.deletePerformanceFeedback = async (req, res) => {
  try {
    const manager = await getLinkedEmployee(req.user._id);
    if (!manager) return res.status(400).json({ message: 'Manager profile not linked' });

    const feedback = await PerformanceFeedback.findById(req.params.id);
    if (!feedback) return res.status(404).json({ message: 'Feedback not found' });
    if (feedback.reviewer.toString() !== manager._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    if (feedback.status !== 'draft') {
      return res.status(400).json({ message: 'Only drafts can be deleted' });
    }

    await PerformanceFeedback.findByIdAndDelete(req.params.id);
    res.json({ message: 'Feedback deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// COMPREHENSIVE TEAM REPORTS
// ==========================================

// @desc    Get comprehensive team reports
// @route   GET /api/manager/team-reports
exports.getTeamReports = async (req, res) => {
  try {
    const employee = await getLinkedEmployee(req.user._id);
    if (!employee) return res.json({});

    const teamMemberIds = await getTeamMemberIds(employee._id);
    const { month, year } = req.query;
    const m = month ? parseInt(month) : new Date().getMonth() + 1;
    const y = year ? parseInt(year) : new Date().getFullYear();
    const startDate = new Date(y, m - 1, 1);
    const endDate = new Date(y, m, 0);

    const teamMembers = await Employee.find({ reportingManager: employee._id })
      .populate('department', 'name')
      .select('firstName lastName employeeCode designation department grade profileImage status');

    // Attendance data
    const attendance = await Attendance.find({
      employee: { $in: teamMemberIds },
      date: { $gte: startDate, $lte: endDate }
    });

    // Leave data
    const leaves = await Leave.find({
      employee: { $in: teamMemberIds },
      $or: [
        { fromDate: { $gte: startDate, $lte: endDate } },
        { toDate: { $gte: startDate, $lte: endDate } }
      ]
    });

    // Expense claims
    const expenses = await ExpenseClaim.find({
      employee: { $in: teamMemberIds },
      createdAt: { $gte: startDate, $lte: endDate }
    });

    // WFH/Correction requests
    const wfhRequests = await WFHRequest.find({
      employee: { $in: teamMemberIds },
      createdAt: { $gte: startDate, $lte: endDate }
    });

    // Performance feedback
    const feedbacks = await PerformanceFeedback.find({
      employee: { $in: teamMemberIds },
      reviewer: employee._id,
      reviewYear: y
    });

    // Build member-level report
    const memberReports = teamMembers.map(member => {
      const mid = member._id.toString();
      const memberAtt = attendance.filter(a => a.employee.toString() === mid);
      const memberLeaves = leaves.filter(l => l.employee.toString() === mid);
      const memberExp = expenses.filter(e => e.employee.toString() === mid);
      const memberWfh = wfhRequests.filter(w => w.employee.toString() === mid);
      const memberFeedback = feedbacks.find(f => f.employee.toString() === mid);

      return {
        employee: member,
        attendance: {
          present: memberAtt.filter(a => ['present', 'late'].includes(a.status)).length,
          absent: memberAtt.filter(a => a.status === 'absent').length,
          late: memberAtt.filter(a => a.status === 'late').length,
          wfh: memberAtt.filter(a => a.status === 'wfh').length,
          onLeave: memberAtt.filter(a => a.status === 'on-leave').length,
          totalHours: Math.round(memberAtt.reduce((s, a) => s + (a.workHours || 0), 0) * 10) / 10,
          avgHours: memberAtt.length > 0 ? Math.round((memberAtt.reduce((s, a) => s + (a.workHours || 0), 0) / memberAtt.length) * 10) / 10 : 0,
          overtime: Math.round(memberAtt.reduce((s, a) => s + (a.overtime || 0), 0) * 10) / 10
        },
        leaves: {
          total: memberLeaves.length,
          approved: memberLeaves.filter(l => l.status === 'approved').length,
          pending: memberLeaves.filter(l => l.status === 'pending').length,
          totalDays: memberLeaves.filter(l => l.status === 'approved').reduce((s, l) => s + l.totalDays, 0)
        },
        expenses: {
          total: memberExp.length,
          totalAmount: memberExp.reduce((s, e) => s + e.amount, 0),
          pending: memberExp.filter(e => e.status === 'pending').length,
          approved: memberExp.filter(e => ['manager-approved', 'hr-approved', 'paid'].includes(e.status)).length
        },
        wfhRequests: {
          total: memberWfh.filter(w => w.requestType === 'wfh').length,
          corrections: memberWfh.filter(w => w.requestType === 'attendance-correction').length
        },
        performance: memberFeedback ? {
          overallRating: memberFeedback.overallRating,
          period: memberFeedback.periodLabel,
          status: memberFeedback.status
        } : null
      };
    });

    // Aggregated stats
    const totals = {
      teamSize: teamMembers.length,
      totalPresent: attendance.filter(a => ['present', 'late'].includes(a.status)).length,
      totalAbsent: attendance.filter(a => a.status === 'absent').length,
      totalLate: attendance.filter(a => a.status === 'late').length,
      totalWfh: attendance.filter(a => a.status === 'wfh').length,
      totalLeaves: leaves.filter(l => l.status === 'approved').length,
      totalLeaveDays: leaves.filter(l => l.status === 'approved').reduce((s, l) => s + l.totalDays, 0),
      pendingLeaves: leaves.filter(l => l.status === 'pending').length,
      totalExpenses: expenses.reduce((s, e) => s + e.amount, 0),
      pendingExpenses: expenses.filter(e => e.status === 'pending').length,
      avgAttendanceRate: teamMembers.length > 0 && endDate.getDate() > 0
        ? Math.round((attendance.filter(a => ['present', 'late', 'wfh'].includes(a.status)).length / (teamMembers.length * endDate.getDate())) * 100)
        : 0,
      avgWorkHours: attendance.length > 0
        ? Math.round((attendance.reduce((s, a) => s + (a.workHours || 0), 0) / attendance.length) * 10) / 10
        : 0
    };

    res.json({ month: m, year: y, totals, memberReports });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
