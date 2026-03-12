/**
 * Attendance Analytics Controller
 * Attendance patterns, compliance, and shift analysis
 */

const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const AttendancePolicy = require('../models/AttendancePolicy');

/**
 * Get Absenteeism Analysis
 */
exports.getAbsenteeismAnalysis = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { month, year, departmentId } = req.query;

    const monthDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()) - 1);
    const startDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const endDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);

    // Absenteeism rate
    const absenteeism = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: { $gte: startDate, $lt: endDate },
          ...(departmentId && { department: departmentId }),
        },
      },
      {
        $group: {
          _id: null,
          totalRecords: { $sum: 1 },
          absentCount: {
            $sum: { $cond: [{ $eq: ['$status', 'ABSENT'] }, 1, 0] },
          },
          presentCount: {
            $sum: { $cond: [{ $eq: ['$status', 'PRESENT'] }, 1, 0] },
          },
          wfhCount: {
            $sum: { $cond: [{ $eq: ['$status', 'WFH'] }, 1, 0] },
          },
          leaveCount: {
            $sum: { $cond: [{ $eq: ['$status', 'LEAVE'] }, 1, 0] },
          },
        },
      },
      {
        $project: {
          totalRecords: 1,
          absentCount: 1,
          presentCount: 1,
          wfhCount: 1,
          leaveCount: 1,
          absenteeismRate: { $round: [{ $multiply: [{ $divide: ['$absentCount', '$totalRecords'] }, 100] }, 2] },
          presenteeismRate: { $round: [{ $multiply: [{ $divide: ['$presentCount', '$totalRecords'] }, 100] }, 2] },
        },
      },
    ]);

    // Department-wise absenteeism
    const deptAbsenteeism = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: { $gte: startDate, $lt: endDate },
        },
      },
      {
        $lookup: {
          from: 'employees',
          localField: 'employee',
          foreignField: '_id',
          as: 'empData',
        },
      },
      { $unwind: '$empData' },
      {
        $group: {
          _id: '$empData.department',
          totalRecords: { $sum: 1 },
          absentCount: {
            $sum: { $cond: [{ $eq: ['$status', 'ABSENT'] }, 1, 0] },
          },
        },
      },
      {
        $project: {
          department: '$_id',
          absenteeismRate: { $round: [{ $multiply: [{ $divide: ['$absentCount', '$totalRecords'] }, 100] }, 2] },
        },
      },
    ]);

    // Habitual absentees
    const habituialAbsentees = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: { $gte: startDate, $lt: endDate },
          status: 'ABSENT',
        },
      },
      {
        $group: {
          _id: '$employee',
          absentDays: { $sum: 1 },
        },
      },
      { $match: { absentDays: { $gte: 3 } } },
      {
        $lookup: {
          from: 'employees',
          localField: '_id',
          foreignField: '_id',
          as: 'empData',
        },
      },
      { $unwind: '$empData' },
      {
        $project: {
          employeeId: '$empData.employeeId',
          employeeName: { $concat: ['$empData.firstName', ' ', '$empData.lastName'] },
          department: '$empData.department',
          absentDays: 1,
        },
      },
      { $sort: { absentDays: -1 } },
    ]);

    res.json({
      success: true,
      absenteeismMetrics: absenteeism[0] || {},
      departmentAbsenteeism: deptAbsenteeism,
      habituialAbsentees,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get On-Time Arrival Metrics
 */
exports.getOnTimeArrivalMetrics = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { month, year } = req.query;

    const monthDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()) - 1);
    const startDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const endDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);

    // On-time arrival rate
    const onTimeMetrics = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: { $gte: startDate, $lt: endDate },
          status: 'PRESENT',
        },
      },
      {
        $group: {
          _id: null,
          totalPresent: { $sum: 1 },
          onTimeCount: {
            $sum: { $cond: [{ $eq: ['$isLate', false] }, 1, 0] },
          },
          lateCount: {
            $sum: { $cond: [{ $eq: ['$isLate', true] }, 1, 0] },
          },
          avgLateMinutes: { $avg: { $cond: ['$lateMinutes', '$lateMinutes', 0] } },
        },
      },
      {
        $project: {
          totalPresent: 1,
          onTimeCount: 1,
          lateCount: 1,
          avgLateMinutes: { $round: ['$avgLateMinutes', 2] },
          onTimePercentage: { $round: [{ $multiply: [{ $divide: ['$onTimeCount', '$totalPresent'] }, 100] }, 2] },
        },
      },
    ]);

    // Frequent late comers
    const frequentLateComers = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: { $gte: startDate, $lt: endDate },
          isLate: true,
        },
      },
      {
        $group: {
          _id: '$employee',
          lateDays: { $sum: 1 },
          totalLateMinutes: { $sum: '$lateMinutes' },
        },
      },
      { $match: { lateDays: { $gte: 2 } } },
      {
        $lookup: {
          from: 'employees',
          localField: '_id',
          foreignField: '_id',
          as: 'empData',
        },
      },
      { $unwind: '$empData' },
      {
        $project: {
          employeeId: '$empData.employeeId',
          employeeName: { $concat: ['$empData.firstName', ' ', '$empData.lastName'] },
          department: '$empData.department',
          lateDays: 1,
          avgLateness: { $round: [{ $divide: ['$totalLateMinutes', '$lateDays'] }, 2] },
        },
      },
      { $sort: { lateDays: -1 } },
    ]);

    res.json({
      success: true,
      onTimeMetrics: onTimeMetrics[0] || {},
      frequentLateComers,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Shift Utilization Analysis
 */
exports.getShiftUtilization = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { month, year } = req.query;

    const monthDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()) - 1);
    const startDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const endDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);

    // Shift-wise attendance
    const shiftUtilization = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: { $gte: startDate, $lt: endDate },
        },
      },
      {
        $group: {
          _id: '$shift',
          totalRecords: { $sum: 1 },
          present: {
            $sum: { $cond: [{ $eq: ['$status', 'PRESENT'] }, 1, 0] },
          },
          absent: {
            $sum: { $cond: [{ $eq: ['$status', 'ABSENT'] }, 1, 0] },
          },
          wfh: {
            $sum: { $cond: [{ $eq: ['$status', 'WFH'] }, 1, 0] },
          },
        },
      },
      {
        $project: {
          shift: '$_id',
          totalRecords: 1,
          present: 1,
          absent: 1,
          wfh: 1,
          utilizationRate: { $round: [{ $multiply: [{ $divide: [{ $add: ['$present', '$wfh'] }, '$totalRecords'] }, 100] }, 2] },
        },
      },
    ]);

    res.json({
      success: true,
      shiftUtilization,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get WFH (Work From Home) Analysis
 */
exports.getWFHAnalysis = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { month, year, departmentId } = req.query;

    const monthDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()) - 1);
    const startDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const endDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);

    // Overall WFH statistics
    const wfhStats = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: { $gte: startDate, $lt: endDate },
          status: 'WFH',
        },
      },
      {
        $group: {
          _id: null,
          totalWFHDays: { $sum: 1 },
          averageWFHDaysPerEmployee: { $avg: 1 },
        },
      },
    ]);

    // Department-wise WFH
    const deptWFH = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: { $gte: startDate, $lt: endDate },
          status: 'WFH',
        },
      },
      {
        $lookup: {
          from: 'employees',
          localField: 'employee',
          foreignField: '_id',
          as: 'empData',
        },
      },
      { $unwind: '$empData' },
      {
        $group: {
          _id: '$empData.department',
          wfhCount: { $sum: 1 },
        },
      },
    ]);

    // High WFH users
    const highWFHUsers = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: { $gte: startDate, $lt: endDate },
          status: 'WFH',
        },
      },
      {
        $group: {
          _id: '$employee',
          wfhDays: { $sum: 1 },
        },
      },
      { $sort: { wfhDays: -1 } },
      { $limit: 15 },
      {
        $lookup: {
          from: 'employees',
          localField: '_id',
          foreignField: '_id',
          as: 'empData',
        },
      },
      { $unwind: '$empData' },
      {
        $project: {
          employeeId: '$empData.employeeId',
          employeeName: { $concat: ['$empData.firstName', ' ', '$empData.lastName'] },
          department: '$empData.department',
          wfhDays: 1,
        },
      },
    ]);

    res.json({
      success: true,
      wfhStatistics: wfhStats[0] || { totalWFHDays: 0 },
      departmentWFH: deptWFH,
      highWFHUsers,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Overtime Analysis
 */
exports.getOvertimeAnalysis = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { month, year, departmentId } = req.query;

    const monthDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()) - 1);
    const startDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const endDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);

    // Overall overtime statistics
    const overtimeStats = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: { $gte: startDate, $lt: endDate },
          status: 'OVERTIME',
        },
      },
      {
        $group: {
          _id: null,
          totalOvertimeDays: { $sum: 1 },
          totalOvertimeHours: { $sum: '$overtimeHours' },
          avgOvertimePerDay: { $avg: '$overtimeHours' },
        },
      },
    ]);

    // High overtime workers
    const highOvertimeWorkers = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: { $gte: startDate, $lt: endDate },
          status: 'OVERTIME',
        },
      },
      {
        $group: {
          _id: '$employee',
          overtimeDays: { $sum: 1 },
          totalOvertimeHours: { $sum: '$overtimeHours' },
        },
      },
      { $sort: { totalOvertimeHours: -1 } },
      { $limit: 15 },
      {
        $lookup: {
          from: 'employees',
          localField: '_id',
          foreignField: '_id',
          as: 'empData',
        },
      },
      { $unwind: '$empData' },
      {
        $project: {
          employeeId: '$empData.employeeId',
          employeeName: { $concat: ['$empData.firstName', ' ', '$empData.lastName'] },
          department: '$empData.department',
          overtimeDays: 1,
          totalOvertimeHours: 1,
          avgPerDay: { $round: [{ $divide: ['$totalOvertimeHours', '$overtimeDays'] }, 2] },
        },
      },
    ]);

    res.json({
      success: true,
      overtimeStatistics: overtimeStats[0] || { totalOvertimeDays: 0, totalOvertimeHours: 0 },
      highOvertimeWorkers,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Attendance Compliance Report
 */
exports.getAttendanceCompliance = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { month, year } = req.query;

    const monthDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()) - 1);
    const startDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const endDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);

    // Overall compliance
    const complianceMetrics = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: { $gte: startDate, $lt: endDate },
        },
      },
      {
        $facet: {
          absenteeismAnalysis: [
            {
              $group: {
                _id: null,
                absentRecords: { $sum: { $cond: [{ $eq: ['$status', 'ABSENT'] }, 1, 0] } },
                totalRecords: { $sum: 1 },
              },
            },
            {
              $project: {
                absenteeismRate: { $round: [{ $multiply: [{ $divide: ['$absentRecords', '$totalRecords'] }, 100] }, 2] },
              },
            },
          ],
          latenessAnalysis: [
            {
              $match: { isLate: true },
            },
            {
              $group: {
                _id: null,
                lateRecords: { $sum: 1 },
              },
            },
          ],
          attendanceAccuracy: [
            {
              $match: { markedByManager: false },
            },
            {
              $group: {
                _id: null,
                selfMarkedRecords: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]);

    res.json({
      success: true,
      complianceMetrics: {
        absenteeismRate: complianceMetrics[0]?.absenteeismAnalysis[0]?.absenteeismRate || 0,
        lateRecords: complianceMetrics[0]?.latenessAnalysis[0]?.lateRecords || 0,
        selfMarkedRecords: complianceMetrics[0]?.attendanceAccuracy[0]?.selfMarkedRecords || 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
