/**
 * HR Analytics Controller
 * Provides HR workforce metrics, trends, and insights
 */

const Employee = require('../models/Employee');
const Leave = require('../models/Leave');
const Attendance = require('../models/Attendance');
const Payroll = require('../models/Payroll');
const AuditLog = require('../models/AuditLog');

/**
 * Get Workforce Summary
 */
exports.getWorkforceSummary = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { departmentId, month, year } = req.query;

    // Total employees
    const totalEmployees = await Employee.countDocuments({
      tenantId,
      status: { $ne: 'TERMINATED' },
      ...(departmentId && { department: departmentId }),
    });

    // New joiners (current month)
    const currentDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()));
    const newJoiners = await Employee.countDocuments({
      tenantId,
      dateOfJoining: {
        $gte: new Date(currentDate.getFullYear(), currentDate.getMonth(), 1),
        $lt: new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1),
      },
    });

    // Employees on probation
    const probabilityDate = new Date();
    probabilityDate.setMonth(probabilityDate.getMonth() - 6);
    const onProbation = await Employee.countDocuments({
      tenantId,
      dateOfJoining: { $gte: probabilityDate },
      employmentType: 'PROBATIONARY',
    });

    // Department distribution
    const departments = await Employee.aggregate([
      { $match: { tenantId, status: { $ne: 'TERMINATED' } } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
    ]);

    // Designation distribution
    const designations = await Employee.aggregate([
      { $match: { tenantId, status: { $ne: 'TERMINATED' } } },
      { $group: { _id: '$designation', count: { $sum: 1 } } },
    ]);

    // Employment type distribution
    const employmentTypes = await Employee.aggregate([
      { $match: { tenantId, status: { $ne: 'TERMINATED' } } },
      { $group: { _id: '$employmentType', count: { $sum: 1 } } },
    ]);

    res.json({
      success: true,
      summary: {
        totalEmployees,
        newJoiners,
        onProbation,
        activeEmployees: totalEmployees - onProbation,
      },
      departments,
      designations,
      employmentTypes,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Attrition Rate & Trends
 */
exports.getAttritionMetrics = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { months = 12 } = req.query;

    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    // Monthly attrition trend
    const attritionTrend = await Employee.aggregate([
      {
        $match: {
          tenantId,
          dateOfExit: { $gte: startDate, $lte: endDate },
          status: 'TERMINATED',
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$dateOfExit' },
            month: { $month: '$dateOfExit' },
          },
          exitCount: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Total employees at start
    const totalAtStart = await Employee.countDocuments({
      tenantId,
      dateOfJoining: { $lte: startDate },
    });

    // Total employees now
    const totalNow = await Employee.countDocuments({
      tenantId,
      status: { $ne: 'TERMINATED' },
    });

    // Attrition rate
    const totalExits = attritionTrend.reduce((sum, r) => sum + r.exitCount, 0);
    const attritionRate = totalAtStart > 0 ? ((totalExits / totalAtStart) * 100).toFixed(2) : 0;

    // Exits by reason
    const exitReasons = await Employee.aggregate([
      {
        $match: {
          tenantId,
          dateOfExit: { $gte: startDate, $lte: endDate },
          status: 'TERMINATED',
        },
      },
      { $group: { _id: '$exitReason', count: { $sum: 1 } } },
    ]);

    // Exits by department
    const exitsByDept = await Employee.aggregate([
      {
        $match: {
          tenantId,
          dateOfExit: { $gte: startDate, $lte: endDate },
          status: 'TERMINATED',
        },
      },
      { $group: { _id: '$department', count: { $sum: 1 } } },
    ]);

    res.json({
      success: true,
      attritionMetrics: {
        attritionRate: `${attritionRate}%`,
        totalExits,
        employeeCountAtStart: totalAtStart,
        employeeCountNow: totalNow,
      },
      attritionTrend,
      exitReasons,
      exitsByDepartment: exitsByDept,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Attendance Metrics
 */
exports.getAttendanceMetrics = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { month, year, departmentId } = req.query;

    const monthDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()) - 1);
    const startDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const endDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);

    // Attendance percentage by department
    const departmentAttendance = await Attendance.aggregate([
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
          as: 'employeeData',
        },
      },
      { $unwind: '$employeeData' },
      {
        $group: {
          _id: '$employeeData.department',
          present: {
            $sum: { $cond: [{ $eq: ['$status', 'PRESENT'] }, 1, 0] },
          },
          absent: {
            $sum: { $cond: [{ $eq: ['$status', 'ABSENT'] }, 1, 0] },
          },
          wfh: {
            $sum: { $cond: [{ $eq: ['$status', 'WFH'] }, 1, 0] },
          },
          total: { $sum: 1 },
        },
      },
      {
        $project: {
          department: '$_id',
          present: 1,
          absent: 1,
          wfh: 1,
          total: 1,
          attendancePercentage: { $round: [{ $multiply: [{ $divide: ['$present', '$total'] }, 100] }, 2] },
        },
      },
    ]);

    // Daily attendance trend
    const dailyTrend = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: { $gte: startDate, $lt: endDate },
        },
      },
      {
        $group: {
          _id: '$date',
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
      { $sort: { _id: 1 } },
    ]);

    // Employees with low attendance
    const lowAttendance = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: { $gte: startDate, $lt: endDate },
        },
      },
      {
        $group: {
          _id: '$employee',
          presentDays: {
            $sum: { $cond: [{ $eq: ['$status', 'PRESENT'] }, 1, 0] },
          },
          totalDays: { $sum: 1 },
        },
      },
      {
        $match: {
          $expr: {
            $lt: [{ $divide: ['$presentDays', '$totalDays'] }, 0.75],
          },
        },
      },
      {
        $lookup: {
          from: 'employees',
          localField: '_id',
          foreignField: '_id',
          as: 'employeeData',
        },
      },
      { $unwind: '$employeeData' },
      { $limit: 10 },
    ]);

    res.json({
      success: true,
      departmentAttendance,
      dailyTrend,
      lowAttendanceEmployees: lowAttendance,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Leave Analytics
 */
exports.getLeaveAnalytics = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { year, departmentId } = req.query;

    const startDate = new Date(`${year || new Date().getFullYear()}-01-01`);
    const endDate = new Date(parseInt(year || new Date().getFullYear()) + 1, 0, 1);

    // Leaves by type
    const leavesByType = await Leave.aggregate([
      {
        $match: {
          tenantId,
          fromDate: { $gte: startDate, $lt: endDate },
          status: 'APPROVED',
          ...(departmentId && { department: departmentId }),
        },
      },
      {
        $group: {
          _id: '$leaveType',
          count: { $sum: 1 },
          totalDays: { $sum: '$numberOfDays' },
        },
      },
    ]);

    // Leave approval rates
    const approvalRates = await Leave.aggregate([
      {
        $match: {
          tenantId,
          fromDate: { $gte: startDate, $lt: endDate },
        },
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    // Employees with most leaves
    const topLevelUsers = await Leave.aggregate([
      {
        $match: {
          tenantId,
          fromDate: { $gte: startDate, $lt: endDate },
          status: 'APPROVED',
        },
      },
      {
        $group: {
          _id: '$employee',
          leaveDays: { $sum: '$numberOfDays' },
          leaveCount: { $sum: 1 },
        },
      },
      { $sort: { leaveDays: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'employees',
          localField: '_id',
          foreignField: '_id',
          as: 'employeeData',
        },
      },
      { $unwind: '$employeeData' },
    ]);

    res.json({
      success: true,
      leavesByType,
      approvalRates,
      topLeaveUsers: topLevelUsers,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Payroll Analysis
 */
exports.getPayrollAnalysis = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { month, year, departmentId } = req.query;

    const monthDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()) - 1);

    // Payroll summary
    const payrollSummary = await Payroll.aggregate([
      {
        $match: {
          tenantId,
          month: monthDate.getMonth() + 1,
          year: monthDate.getFullYear(),
        },
      },
      {
        $group: {
          _id: null,
          totalGrossSalary: { $sum: '$grossSalary' },
          totalNetSalary: { $sum: '$netSalary' },
          totalPFDeduction: { $sum: '$pfDeduction' },
          totalESIDeduction: { $sum: '$esiDeduction' },
          totalIncomeTax: { $sum: '$incomeTax' },
          totalProfessionalTax: { $sum: '$professionalTax' },
          employeeCount: { $sum: 1 },
        },
      },
    ]);

    // Department-wise payroll
    const departmentPayroll = await Payroll.aggregate([
      {
        $match: {
          tenantId,
          month: monthDate.getMonth() + 1,
          year: monthDate.getFullYear(),
        },
      },
      {
        $lookup: {
          from: 'employees',
          localField: 'employee',
          foreignField: '_id',
          as: 'employeeData',
        },
      },
      { $unwind: '$employeeData' },
      {
        $group: {
          _id: '$employeeData.department',
          totalGrossSalary: { $sum: '$grossSalary' },
          totalNetSalary: { $sum: '$netSalary' },
          employeeCount: { $sum: 1 },
          avgGrossSalary: { $avg: '$grossSalary' },
        },
      },
    ]);

    // Cost analysis
    const costAnalysis = await Payroll.aggregate([
      {
        $match: {
          tenantId,
          month: monthDate.getMonth() + 1,
          year: monthDate.getFullYear(),
        },
      },
      {
        $group: {
          _id: null,
          salaryComponent: { $sum: '$basicSalary' },
          hraComponent: { $sum: '$hra' },
          allowancesComponent: { $sum: { $add: ['$specialAllowance', '$otherAllowances'] } },
          bonusComponent: { $sum: '$bonus' },
          deductionsTotal: { $sum: '$totalDeductions' },
        },
      },
    ]);

    res.json({
      success: true,
      payrollSummary: payrollSummary[0] || {},
      departmentPayroll,
      costAnalysis: costAnalysis[0] || {},
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Employee Demographics
 */
exports.getEmployeeDemographics = async (req, res) => {
  try {
    const { tenantId } = req.user;

    // Age distribution
    const ageDistribution = await Employee.aggregate([
      { $match: { tenantId, status: { $ne: 'TERMINATED' } } },
      {
        $addFields: {
          age: {
            $divide: [
              {
                $subtract: [new Date(), '$dateOfBirth'],
              },
              31536000000,
            ],
          },
        },
      },
      {
        $bucket: {
          groupBy: '$age',
          boundaries: [20, 30, 40, 50, 60],
          default: '60+',
          output: {
            count: { $sum: 1 },
          },
        },
      },
    ]);

    // Gender distribution
    const genderDistribution = await Employee.aggregate([
      { $match: { tenantId, status: { $ne: 'TERMINATED' } } },
      { $group: { _id: '$gender', count: { $sum: 1 } } },
    ]);

    // Location distribution
    const locationDistribution = await Employee.aggregate([
      { $match: { tenantId, status: { $ne: 'TERMINATED' } } },
      { $group: { _id: '$workLocation', count: { $sum: 1 } } },
    ]);

    // Qualification distribution
    const qualifications = await Employee.aggregate([
      { $match: { tenantId, status: { $ne: 'TERMINATED' } } },
      { $unwind: '$qualifications' },
      { $group: { _id: '$qualifications.qualification', count: { $sum: 1 } } },
    ]);

    res.json({
      success: true,
      ageDistribution,
      genderDistribution,
      locationDistribution,
      qualifications,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Hiring Metrics
 */
exports.getHiringMetrics = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { year, months = 12 } = req.query;

    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    // Monthly hiring trend
    const hiringTrend = await Employee.aggregate([
      {
        $match: {
          tenantId,
          dateOfJoining: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$dateOfJoining' },
            month: { $month: '$dateOfJoining' },
          },
          hires: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Hiring by employment type
    const hiringByType = await Employee.aggregate([
      {
        $match: {
          tenantId,
          dateOfJoining: { $gte: startDate, $lte: endDate },
        },
      },
      { $group: { _id: '$employmentType', count: { $sum: 1 } } },
    ]);

    // Hiring by department
    const hiringByDept = await Employee.aggregate([
      {
        $match: {
          tenantId,
          dateOfJoining: { $gte: startDate, $lte: endDate },
        },
      },
      { $group: { _id: '$department', count: { $sum: 1 } } },
    ]);

    res.json({
      success: true,
      hiringTrend,
      hiringByEmploymentType: hiringByType,
      hiringByDepartment: hiringByDept,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Compliance Metrics
 */
exports.getComplianceMetrics = async (req, res) => {
  try {
    const { tenantId } = req.user;

    // Employees with missing documents
    const incompleteProfiles = await Employee.countDocuments({
      tenantId,
      $or: [
        { bankAccount: { $exists: false } },
        { panNumber: { $exists: false } },
        { aadharNumber: { $exists: false } },
        { uanNumber: { $exists: false } },
      ],
    });

    // Upcoming renewals
    const upcomingRenewals = await Employee.aggregate([
      { $match: { tenantId } },
      { $unwind: '$documents' },
      {
        $match: {
          'documents.expiryDate': {
            $gte: new Date(),
            $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
        },
      },
      { $limit: 10 },
    ]);

    // Compliance issues
    const complianceIssues = {
      incompleteProfiles,
      upcomingRenewals,
      documentsNeedingRenewal: upcomingRenewals.length,
    };

    res.json({
      success: true,
      complianceMetrics: complianceIssues,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
