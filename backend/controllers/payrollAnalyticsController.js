/**
 * Payroll Analytics Controller
 * Detailed payroll cost analysis, trends, and insights
 */

const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');

/**
 * Get Payroll Cost Trends
 */
exports.getPayrollCostTrends = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { months = 12 } = req.query;

    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const trends = await Payroll.aggregate([
      {
        $match: {
          tenantId,
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          totalGrossSalary: { $sum: '$grossSalary' },
          totalNetSalary: { $sum: '$netSalary' },
          totalDeductions: { $sum: '$totalDeductions' },
          totalBonus: { $sum: '$bonus' },
          avgGrossSalary: { $avg: '$grossSalary' },
          employeeCount: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 1,
          totalGrossSalary: 1,
          totalNetSalary: 1,
          totalDeductions: 1,
          totalBonus: 1,
          avgGrossSalary: { $round: ['$avgGrossSalary', 2] },
          employeeCount: 1,
          costPerEmployee: { $round: [{ $divide: ['$totalGrossSalary', '$employeeCount'] }, 2] },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    res.json({
      success: true,
      payrollTrends: trends,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Salary Component Breakdown
 */
exports.getSalaryComponents = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { month, year } = req.query;

    const monthDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()) - 1);

    const components = await Payroll.aggregate([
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
          basicSalary: { $sum: '$basicSalary' },
          hra: { $sum: '$hra' },
          specialAllowance: { $sum: '$specialAllowance' },
          otherAllowances: { $sum: '$otherAllowances' },
          performanceBonus: { $sum: '$performanceBonus' },
          otherEarnings: { $sum: '$otherEarnings' },
          totalEarnings: { $sum: '$grossSalary' },
        },
      },
      {
        $project: {
          basicSalary: 1,
          hra: 1,
          specialAllowance: 1,
          otherAllowances: 1,
          performanceBonus: 1,
          otherEarnings: 1,
          totalEarnings: 1,
          basicPercentage: { $round: [{ $multiply: [{ $divide: ['$basicSalary', '$totalEarnings'] }, 100] }, 2] },
          hraPercentage: { $round: [{ $multiply: [{ $divide: ['$hra', '$totalEarnings'] }, 100] }, 2] },
          allowancesPercentage: { $round: [{ $multiply: [{ $divide: [{ $add: ['$specialAllowance', '$otherAllowances'] }, '$totalEarnings'] }, 100] }, 2] },
          bonusPercentage: { $round: [{ $multiply: [{ $divide: ['$performanceBonus', '$totalEarnings'] }, 100] }, 2] },
        },
      },
    ]);

    res.json({
      success: true,
      salaryComponents: components[0] || {},
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Deduction Analysis
 */
exports.getDeductionAnalysis = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { month, year } = req.query;

    const monthDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()) - 1);

    const deductions = await Payroll.aggregate([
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
          pfDeduction: { $sum: '$pfDeduction' },
          esiDeduction: { $sum: '$esiDeduction' },
          incomeTax: { $sum: '$incomeTax' },
          professionalTax: { $sum: '$professionalTax' },
          otherDeductions: { $sum: '$otherDeductions' },
          totalDeductions: { $sum: '$totalDeductions' },
          totalGrossSalary: { $sum: '$grossSalary' },
          employeeCount: { $sum: 1 },
        },
      },
      {
        $project: {
          pfDeduction: 1,
          esiDeduction: 1,
          incomeTax: 1,
          professionalTax: 1,
          otherDeductions: 1,
          totalDeductions: 1,
          totalGrossSalary: 1,
          employeeCount: 1,
          deductionPercentage: { $round: [{ $multiply: [{ $divide: ['$totalDeductions', '$totalGrossSalary'] }, 100] }, 2] },
          avgDeductionPerEmployee: { $round: [{ $divide: ['$totalDeductions', '$employeeCount'] }, 2] },
          pfPercentage: { $round: [{ $multiply: [{ $divide: ['$pfDeduction', '$totalDeductions'] }, 100] }, 2] },
          taxPercentage: { $round: [{ $multiply: [{ $divide: [{ $add: ['$incomeTax', '$professionalTax'] }, '$totalDeductions'] }, 100] }, 2] },
        },
      },
    ]);

    res.json({
      success: true,
      deductionAnalysis: deductions[0] || {},
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Tax Analysis
 */
exports.getTaxAnalysis = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { year } = req.query;

    // Monthly tax collection
    const monthlyTax = await Payroll.aggregate([
      {
        $match: {
          tenantId,
          year: parseInt(year || new Date().getFullYear()),
        },
      },
      {
        $group: {
          _id: '$month',
          incomeTax: { $sum: '$incomeTax' },
          professionalTax: { $sum: '$professionalTax' },
          pfDeduction: { $sum: '$pfDeduction' },
          esiDeduction: { $sum: '$esiDeduction' },
          cumulativeTax: { $sum: { $add: ['$incomeTax', '$professionalTax'] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Annual tax summary
    const taxSummary = await Payroll.aggregate([
      {
        $match: {
          tenantId,
          year: parseInt(year || new Date().getFullYear()),
        },
      },
      {
        $group: {
          _id: null,
          totalIncomeTax: { $sum: '$incomeTax' },
          totalProfessionalTax: { $sum: '$professionalTax' },
          totalPFDeduction: { $sum: '$pfDeduction' },
          totalESIDeduction: { $sum: '$esiDeduction' },
          totalGrossSalary: { $sum: '$grossSalary' },
          employeeCount: { $sum: 1 },
        },
      },
    ]);

    // Tax bracket distribution
    const taxBrackets = await Payroll.aggregate([
      {
        $match: {
          tenantId,
          year: parseInt(year || new Date().getFullYear()),
        },
      },
      {
        $addFields: {
          annualSalary: { $multiply: ['$grossSalary', 12] },
        },
      },
      {
        $bucket: {
          groupBy: '$annualSalary',
          boundaries: [300000, 500000, 750000, 1000000, 1500000, 2000000],
          default: '2000000+',
          output: {
            count: { $sum: 1 },
            totalTax: { $sum: '$incomeTax' },
          },
        },
      },
    ]);

    res.json({
      success: true,
      monthlyTax,
      taxSummary: taxSummary[0] || {},
      taxBrackets,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Salary Increase Impact Analysis
 */
exports.getSalaryIncreaseImpact = async (req, res) => {
  try {
    const { tenantId } = req.user;

    // Compare current vs previous year
    const currentYear = new Date().getFullYear();
    const previousYear = currentYear - 1;

    const currentYearPayroll = await Payroll.aggregate([
      {
        $match: { tenantId, year: currentYear },
      },
      {
        $group: {
          _id: null,
          totalGross: { $sum: '$grossSalary' },
          avgSalary: { $avg: '$grossSalary' },
          employeeCount: { $sum: 1 },
        },
      },
    ]);

    const previousYearPayroll = await Payroll.aggregate([
      {
        $match: { tenantId, year: previousYear },
      },
      {
        $group: {
          _id: null,
          totalGross: { $sum: '$grossSalary' },
          avgSalary: { $avg: '$grossSalary' },
          employeeCount: { $sum: 1 },
        },
      },
    ]);

    const current = currentYearPayroll[0] || { totalGross: 0, avgSalary: 0, employeeCount: 0 };
    const previous = previousYearPayroll[0] || { totalGross: 0, avgSalary: 0, employeeCount: 0 };

    const impact = {
      totalGrossChange: current.totalGross - previous.totalGross,
      avgSalaryChange: current.avgSalary - previous.avgSalary,
      percentageIncrease:
        previous.totalGross > 0
          ? (((current.totalGross - previous.totalGross) / previous.totalGross) * 100).toFixed(2)
          : 0,
      currentYear: current,
      previousYear: previous,
    };

    res.json({
      success: true,
      salaryIncreaseImpact: impact,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Overtime & Bonus Analysis
 */
exports.getOvertimeAndBonusAnalysis = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { month, year } = req.query;

    const monthDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()) - 1);

    // Payroll with overtime analysis
    const overtimeAnalysis = await Attendance.aggregate([
      {
        $match: {
          tenantId,
          date: {
            $gte: new Date(monthDate.getFullYear(), monthDate.getMonth(), 1),
            $lt: new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1),
          },
          status: 'OVERTIME',
        },
      },
      {
        $group: {
          _id: '$employee',
          overtimeHours: { $sum: '$overtimeHours' },
          overtimeDays: { $sum: 1 },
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
      {
        $project: {
          employeeId: '$employeeData.employeeId',
          employeeName: { $concat: ['$employeeData.firstName', ' ', '$employeeData.lastName'] },
          department: '$employeeData.department',
          overtimeHours: 1,
          overtimeDays: 1,
        },
      },
    ]);

    // Bonus analysis
    const bonusAnalysis = await Payroll.aggregate([
      {
        $match: {
          tenantId,
          month: monthDate.getMonth() + 1,
          year: monthDate.getFullYear(),
          bonus: { $gt: 0 },
        },
      },
      {
        $group: {
          _id: null,
          totalBonus: { $sum: '$bonus' },
          avgBonus: { $avg: '$bonus' },
          bonusCount: { $sum: 1 },
        },
      },
    ]);

    res.json({
      success: true,
      overtimeAnalysis,
      bonusAnalysis: bonusAnalysis[0] || {},
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Department-wise Payroll Comparison
 */
exports.getDepartmentPayrollComparison = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { month, year } = req.query;

    const monthDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()) - 1);

    const deptComparison = await Payroll.aggregate([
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
          avgGrossSalary: { $avg: '$grossSalary' },
          avgNetSalary: { $avg: '$netSalary' },
          employeeCount: { $sum: 1 },
          totalBonus: { $sum: '$bonus' },
        },
      },
      {
        $project: {
          department: '$_id',
          totalGrossSalary: 1,
          totalNetSalary: 1,
          avgGrossSalary: { $round: ['$avgGrossSalary', 2] },
          avgNetSalary: { $round: ['$avgNetSalary', 2] },
          employeeCount: 1,
          totalBonus: 1,
          costPerEmployee: { $round: [{ $divide: ['$totalGrossSalary', '$employeeCount'] }, 2] },
        },
      },
    ]);

    res.json({
      success: true,
      departmentComparison: deptComparison,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Payroll Variance Analysis
 */
exports.getPayrollVariance = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { month, year } = req.query;

    const monthDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()) - 1);

    // Employees with salary deviations
    const variance = await Payroll.aggregate([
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
        $match: {
          // Find employees with unusual deductions or adjustments
          $expr: {
            $gt: [{ $add: ['$otherDeductions', '$otherEarnings'] }, 5000],
          },
        },
      },
      {
        $project: {
          employeeId: '$employeeData.employeeId',
          employeeName: { $concat: ['$employeeData.firstName', ' ', '$employeeData.lastName'] },
          grossSalary: 1,
          netSalary: 1,
          adjustments: { $add: ['$otherDeductions', '$otherEarnings'] },
          variancePercentage: { $round: [{ $multiply: [{ $divide: [{ $subtract: ['$grossSalary', { $literal: 0 }] }, '$grossSalary'] }, 100] }, 2] },
        },
      },
    ]);

    res.json({
      success: true,
      payrollVariance: variance,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
