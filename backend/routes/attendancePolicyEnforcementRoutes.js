const express = require('express');
const router = express.Router();
const attendancePolicyEnforcementController = require('../controllers/attendancePolicyEnforcementController');
const { protect, authorize } = require('../middleware/auth');

// Protect all routes
router.use(protect);

// Get attendance policy for employee
router.get(
  '/policy/:employeeId',
  authorize('EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'),
  attendancePolicyEnforcementController.getAttendancePolicyForEmployee
);

// Mark attendance
router.post(
  '/mark',
  authorize('EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'),
  attendancePolicyEnforcementController.markAttendance
);

// Get daily attendance report
router.get(
  '/report/daily',
  authorize('MANAGER', 'HR', 'ADMIN'),
  attendancePolicyEnforcementController.getDailyAttendanceReport
);

// Get employee attendance summary
router.get(
  '/summary/:employeeId',
  authorize('EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'),
  attendancePolicyEnforcementController.getEmployeeAttendanceSummary
);

// Check for absenteeism
router.post(
  '/check-absenteeism',
  authorize('HR', 'ADMIN'),
  attendancePolicyEnforcementController.checkAbsenteeism
);

// Grant comp-off
router.post(
  '/grant-comp-off',
  authorize('MANAGER', 'HR', 'ADMIN'),
  attendancePolicyEnforcementController.grantCompOff
);

// Get overtime report
router.get(
  '/report/overtime',
  authorize('MANAGER', 'HR', 'ADMIN'),
  attendancePolicyEnforcementController.getOvertimeReport
);

module.exports = router;
