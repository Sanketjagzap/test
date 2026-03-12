/**
 * Analytics Routes
 * HR, Payroll, and Attendance analytics endpoints
 */

const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const hrAnalyticsController = require('../controllers/hrAnalyticsController');
const payrollAnalyticsController = require('../controllers/payrollAnalyticsController');
const attendanceAnalyticsController = require('../controllers/attendanceAnalyticsController');

// All analytics routes require authentication and HR/Admin authorization
router.use(protect, authorize('HR', 'ADMIN', 'MANAGER'));

// HR Analytics Routes
router.get('/hr/workforce-summary', hrAnalyticsController.getWorkforceSummary);
router.get('/hr/attrition-metrics', hrAnalyticsController.getAttritionMetrics);
router.get('/hr/attendance-metrics', hrAnalyticsController.getAttendanceMetrics);
router.get('/hr/leave-analytics', hrAnalyticsController.getLeaveAnalytics);
router.get('/hr/employee-demographics', hrAnalyticsController.getEmployeeDemographics);
router.get('/hr/hiring-metrics', hrAnalyticsController.getHiringMetrics);
router.get('/hr/compliance-metrics', hrAnalyticsController.getComplianceMetrics);
router.get('/hr/payroll-analysis', hrAnalyticsController.getPayrollAnalysis);

// Payroll Analytics Routes
router.get('/payroll/cost-trends', payrollAnalyticsController.getPayrollCostTrends);
router.get('/payroll/salary-components', payrollAnalyticsController.getSalaryComponents);
router.get('/payroll/deduction-analysis', payrollAnalyticsController.getDeductionAnalysis);
router.get('/payroll/tax-analysis', payrollAnalyticsController.getTaxAnalysis);
router.get('/payroll/salary-increase-impact', payrollAnalyticsController.getSalaryIncreaseImpact);
router.get('/payroll/overtime-bonus-analysis', payrollAnalyticsController.getOvertimeAndBonusAnalysis);
router.get('/payroll/department-comparison', payrollAnalyticsController.getDepartmentPayrollComparison);
router.get('/payroll/variance-analysis', payrollAnalyticsController.getPayrollVariance);

// Attendance Analytics Routes
router.get('/attendance/absenteeism', attendanceAnalyticsController.getAbsenteeismAnalysis);
router.get('/attendance/on-time-arrival', attendanceAnalyticsController.getOnTimeArrivalMetrics);
router.get('/attendance/shift-utilization', attendanceAnalyticsController.getShiftUtilization);
router.get('/attendance/wfh-analysis', attendanceAnalyticsController.getWFHAnalysis);
router.get('/attendance/overtime-analysis', attendanceAnalyticsController.getOvertimeAnalysis);
router.get('/attendance/compliance', attendanceAnalyticsController.getAttendanceCompliance);

module.exports = router;
