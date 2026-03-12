const Attendance = require('../models/Attendance');
const AttendancePolicy = require('../models/AttendancePolicy');
const Employee = require('../models/Employee');
const LeaveBalance = require('../models/LeaveBalance');
const Leave = require('../models/Leave');
const Holiday = require('../models/Holiday');

// Get attendance policy for employee
exports.getAttendancePolicyForEmployee = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { tenantId } = req;

    const employee = await Employee.findOne({ _id: employeeId, tenantId });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Find applicable policy
    const policy = await AttendancePolicy.findOne({
      tenantId,
      status: 'ACTIVE',
      $or: [
        { applicableToGrades: { $size: 0 } },
        { applicableToGrades: employee.grade },
      ],
    });

    if (!policy) {
      return res.status(404).json({ message: 'No applicable attendance policy found' });
    }

    res.json({ data: policy });
  } catch (error) {
    console.error('Error fetching attendance policy:', error);
    res.status(500).json({ message: 'Error fetching policy', error: error.message });
  }
};

// Validate and mark attendance
exports.markAttendance = async (req, res) => {
  try {
    const { employeeId, date, checkInTime, checkOutTime, source } = req.body;
    const { tenantId } = req;
    const userId = req.user.id;

    const employee = await Employee.findOne({ _id: employeeId, tenantId });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const attendanceDate = new Date(date);

    // Check if already marked
    const existing = await Attendance.findOne({
      tenantId,
      employee: employeeId,
      date: attendanceDate,
    });

    if (existing) {
      return res.status(400).json({ message: 'Attendance already marked for this date' });
    }

    // Get policy
    const policy = await AttendancePolicy.findOne({
      tenantId,
      status: 'ACTIVE',
    });

    // Check if holiday or weekly off
    let isHoliday = false;
    let isWeeklyOff = false;

    const dayOfWeek = attendanceDate.getDay();
    if (!policy.workingDaysPerWeek.includes(dayOfWeek)) {
      isWeeklyOff = true;
    }

    // Check holidays
    const holidays = await Holiday.findOne({ tenantId, year: attendanceDate.getFullYear() });
    if (holidays) {
      const holidayFound = holidays.holidays.find(
        (h) => new Date(h.date).toDateString() === attendanceDate.toDateString()
      );
      if (holidayFound) {
        isHoliday = true;
      }
    }

    if (isHoliday && policy.treatHolidayAsPresent) {
      return res.status(400).json({
        message: 'This is a holiday. No attendance marking required.',
      });
    }

    if (isWeeklyOff && policy.treatWeeklyOffAsPresent) {
      return res.status(400).json({
        message: 'This is a weekly off. No attendance marking required.',
      });
    }

    // Calculate attendance status
    let status = 'PRESENT';
    let lateArrival = 0;
    let earlyDeparture = 0;
    let remarks = '';

    // Check for leave
    const appliedLeave = await Leave.findOne({
      tenantId,
      employee: employeeId,
      status: 'APPROVED',
      fromDate: { $lte: attendanceDate },
      toDate: { $gte: attendanceDate },
    });

    if (appliedLeave) {
      status = 'ON_LEAVE';
      remarks = `On ${appliedLeave.leaveType}`;
    } else {
      // Check check-in time
      if (checkInTime) {
        const checkInDate = new Date(`${date}T${checkInTime}`);
        const policyCheckInDate = new Date(`${date}T${policy.defaultCheckInTime}`);
        const lateMinutes = Math.floor(
          (checkInDate - policyCheckInDate) / (1000 * 60)
        );

        if (lateMinutes > 0) {
          lateArrival = lateMinutes;

          if (lateMinutes > policy.lateGracePeriod) {
            // Apply late action
            if (policy.lateAttendanceAction === 'MARK_HALF_DAY') {
              status = 'HALF_DAY';
              remarks = `Late by ${lateMinutes} minutes`;
            } else if (policy.lateAttendanceAction === 'MARK_ABSENT') {
              status = 'ABSENT';
              remarks = `Marked absent - Late by ${lateMinutes} minutes`;
            } else if (policy.lateAttendanceAction === 'DEDUCT_FROM_LEAVE') {
              status = 'PRESENT';
              remarks = `Leave deducted due to late arrival of ${lateMinutes} minutes`;
            }
          }
        }
      }

      // Check check-out time (if marked present or half-day)
      if ((status === 'PRESENT' || status === 'HALF_DAY') && checkOutTime) {
        const checkOutDate = new Date(`${date}T${checkOutTime}`);
        const policyCheckOutDate = new Date(`${date}T${policy.defaultCheckOutTime}`);
        const earlyMinutes = Math.floor(
          (policyCheckOutDate - checkOutDate) / (1000 * 60)
        );

        if (earlyMinutes > policy.earlyDepartureGrace && earlyMinutes > 0) {
          earlyDeparture = earlyMinutes;
          if (policy.earlyDepartureAction === 'MARK_HALF_DAY' && status !== 'HALF_DAY') {
            status = 'HALF_DAY';
            remarks = `Early departure by ${earlyMinutes} minutes`;
          }
        }
      }
    }

    // Create attendance record
    const attendance = new Attendance({
      tenantId,
      employee: employeeId,
      date: attendanceDate,
      checkInTime,
      checkOutTime,
      status,
      lateArrival,
      earlyDeparture,
      source: source || 'MANUAL',
      remarks,
      markedBy: userId,
    });

    await attendance.save();

    // If deduct from leave, update leave balance
    if (remarks.includes('Leave deducted')) {
      const fy = getFinancialYear(attendanceDate);
      const policy = await AttendancePolicy.findOne({ tenantId });

      if (policy && policy.deductLeaveOnAbsence) {
        const leaveBalance = await LeaveBalance.findOne({
          tenantId,
          employee: employeeId,
          leaveType: policy.leaveTypeToDeduct,
          financialYear: fy,
        });

        if (leaveBalance) {
          leaveBalance.availableBalance -= 0.5; // Half day
          leaveBalance.deductedDays += 0.5;
          await leaveBalance.save();
        }
      }
    }

    // Log audit
    const auditLog = require('./auditLoggingHelper');
    await auditLog.manualAuditLog({
      tenantId,
      entityType: 'Attendance',
      entityId: attendance._id,
      action: 'CREATE',
      oldData: {},
      newData: attendance.toObject(),
      userId,
      description: `Marked attendance as ${status}`,
    });

    res.status(201).json({
      message: 'Attendance marked successfully',
      data: attendance,
      policyAction: {
        status,
        remarks,
      },
    });
  } catch (error) {
    console.error('Error marking attendance:', error);
    res.status(500).json({ message: 'Error marking attendance', error: error.message });
  }
};

// Get daily attendance report
exports.getDailyAttendanceReport = async (req, res) => {
  try {
    const { tenantId } = req;
    const { date, departmentId } = req.query;

    const attendanceDate = new Date(date || new Date());

    const query = { tenantId, date: attendanceDate };

    const attendances = await Attendance.find(query)
      .populate('employee', 'firstName lastName email designation department')
      .sort({ checkInTime: 1 });

    // Group by status
    const summary = {
      totalEmployees: 0,
      present: 0,
      absent: 0,
      halfDay: 0,
      onLeave: 0,
      holiday: 0,
      weeklyOff: 0,
    };

    attendances.forEach((a) => {
      summary.totalEmployees++;
      summary[a.status.toLowerCase().replace('_', '')] = (summary[a.status.toLowerCase().replace('_', '')] || 0) + 1;
    });

    res.json({
      date: attendanceDate,
      summary,
      data: attendances,
    });
  } catch (error) {
    console.error('Error fetching attendance report:', error);
    res.status(500).json({ message: 'Error fetching report', error: error.message });
  }
};

// Get employee attendance summary
exports.getEmployeeAttendanceSummary = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { tenantId } = req;
    const { startDate, endDate } = req.query;

    const query = {
      tenantId,
      employee: employeeId,
    };

    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    const attendances = await Attendance.find(query).sort({ date: 1 });

    // Calculate summary
    const summary = {
      totalDays: attendances.length,
      present: 0,
      absent: 0,
      halfDay: 0,
      onLeave: 0,
      presentPercentage: 0,
      totalLateArrivals: 0,
      averageLateMinutes: 0,
    };

    let totalLateMinutes = 0;
    let lateArrivalCount = 0;

    attendances.forEach((a) => {
      if (a.status === 'PRESENT') summary.present++;
      if (a.status === 'ABSENT') summary.absent++;
      if (a.status === 'HALF_DAY') summary.halfDay++;
      if (a.status === 'ON_LEAVE') summary.onLeave++;

      if (a.lateArrival > 0) {
        summary.totalLateArrivals++;
        totalLateMinutes += a.lateArrival;
        lateArrivalCount++;
      }
    });

    if (summary.totalDays > 0) {
      summary.presentPercentage = Math.round(
        ((summary.present + summary.halfDay * 0.5) / summary.totalDays) * 100
      );
    }

    if (lateArrivalCount > 0) {
      summary.averageLateMinutes = Math.round(totalLateMinutes / lateArrivalCount);
    }

    res.json({
      data: attendances,
      summary,
    });
  } catch (error) {
    console.error('Error fetching attendance summary:', error);
    res.status(500).json({
      message: 'Error fetching attendance summary',
      error: error.message,
    });
  }
};

// Check for absenteeism and trigger action
exports.checkAbsenteeism = async (req, res) => {
  try {
    const { tenantId } = req;
    const userId = req.user.id;

    const policy = await AttendancePolicy.findOne({ tenantId });
    if (!policy) {
      return res.status(404).json({ message: 'No attendance policy found' });
    }

    // Get all employees
    const employees = await Employee.find({ tenantId });
    const absenteeismList = [];

    for (const employee of employees) {
      // Check last N days for consecutive absences
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - policy.consecutiveAbsenceDays);

      const attendances = await Attendance.find({
        tenantId,
        employee: employee._id,
        date: { $gte: startDate },
      }).sort({ date: -1 });

      // Count consecutive ABSENT records
      let consecutiveAbsent = 0;
      for (const att of attendances) {
        if (att.status === 'ABSENT') {
          consecutiveAbsent++;
        } else {
          break;
        }
      }

      if (consecutiveAbsent >= policy.consecutiveAbsenceDays) {
        absenteeismList.push({
          employeeId: employee._id,
          employeeName: `${employee.firstName} ${employee.lastName}`,
          consecutiveAbsentDays: consecutiveAbsent,
          action: policy.absenteeismAction,
          lastAbsenceDate: attendances[0].date,
        });

        // TODO: Trigger action (warning, suspension, etc.)
      }
    }

    // Log audit
    const auditLog = require('./auditLoggingHelper');
    await auditLog.manualAuditLog({
      tenantId,
      entityType: 'AttendancePolicy',
      entityId: policy._id,
      action: 'UPDATE',
      oldData: {},
      newData: { absenteeismCheck: true },
      userId,
      description: `Checked absenteeism. Found ${absenteeismList.length} violations`,
    });

    res.json({
      message: `Absenteeism check completed. Found ${absenteeismList.length} employees`,
      violations: absenteeismList,
    });
  } catch (error) {
    console.error('Error checking absenteeism:', error);
    res.status(500).json({ message: 'Error checking absenteeism', error: error.message });
  }
};

// Grant compensation off (comp-off)
exports.grantCompOff = async (req, res) => {
  try {
    const { employeeId, days, earnedOn, reason } = req.body;
    const { tenantId } = req;
    const userId = req.user.id;

    const employee = await Employee.findOne({ _id: employeeId, tenantId });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const policy = await AttendancePolicy.findOne({ tenantId });
    if (!policy || !policy.compOffEligible) {
      return res.status(400).json({ message: 'Comp-off is not eligible under current policy' });
    }

    // Create comp-off as a leave type
    const compOffLeave = new Leave({
      tenantId,
      employee: employeeId,
      leaveType: 'COMP_OFF',
      fromDate: new Date(earnedOn),
      toDate: new Date(earnedOn),
      reason: `Comp-off earned on ${earnedOn}. ${reason || ''}`,
      duration: days,
      status: 'APPROVED',
      approvedBy: userId,
      approvalDate: new Date(),
      source: 'SYSTEM',
    });

    await compOffLeave.save();

    res.status(201).json({
      message: 'Comp-off granted successfully',
      data: compOffLeave,
    });
  } catch (error) {
    console.error('Error granting comp-off:', error);
    res.status(500).json({ message: 'Error granting comp-off', error: error.message });
  }
};

// Get overtime report
exports.getOvertimeReport = async (req, res) => {
  try {
    const { tenantId } = req;
    const { startDate, endDate } = req.query;

    const query = { tenantId };
    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    const attendances = await Attendance.find({
      ...query,
      $expr: { $gt: [{ $subtract: ['$workingHours', 8] }, 0] },
    })
      .populate('employee', 'firstName lastName email')
      .sort({ date: -1 });

    const summary = {
      totalOvertimeHours: 0,
      totalEligibleDays: 0,
      employeeSummary: {},
    };

    attendances.forEach((a) => {
      const overtimeHours = a.workingHours - 8;
      summary.totalOvertimeHours += overtimeHours;
      summary.totalEligibleDays++;

      const empId = a.employee._id.toString();
      if (!summary.employeeSummary[empId]) {
        summary.employeeSummary[empId] = {
          name: `${a.employee.firstName} ${a.employee.lastName}`,
          overtimeHours: 0,
          compOffEligible: 0,
        };
      }

      summary.employeeSummary[empId].overtimeHours += overtimeHours;

      const policy = AttendancePolicy.findOne({ tenantId });
      if (policy && policy.compOffEligible) {
        summary.employeeSummary[empId].compOffEligible += Math.floor(
          overtimeHours / 8
        );
      }
    });

    res.json({
      data: attendances,
      summary,
    });
  } catch (error) {
    console.error('Error fetching overtime report:', error);
    res.status(500).json({ message: 'Error fetching overtime report', error: error.message });
  }
};

// Helper function
function getFinancialYear(date) {
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  if (month >= 4) {
    return `${year}-${year + 1}`;
  }
  return `${year - 1}-${year}`;
}
