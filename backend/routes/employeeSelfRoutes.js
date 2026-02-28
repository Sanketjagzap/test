const express = require('express');
const router = express.Router();
const {
  getMyProfile,
  getMyDashboard,
  clockIn,
  clockOut,
  getMyAttendance,
  getMyLeaves,
  applyMyLeave,
  cancelMyLeave,
  getMyLeaveBalance,
  getMyPayslips,
  getMyPayslipDetail
} = require('../controllers/employeeSelfController');
const { protect } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Dashboard
router.get('/dashboard', getMyDashboard);

// Profile
router.get('/profile', getMyProfile);

// Attendance
router.post('/clock-in', clockIn);
router.post('/clock-out', clockOut);
router.get('/attendance', getMyAttendance);

// Leaves
router.get('/leave-balance', getMyLeaveBalance);
router.get('/leaves', getMyLeaves);
router.post('/leaves', applyMyLeave);
router.put('/leaves/:id/cancel', cancelMyLeave);

// Payslips
router.get('/payslips', getMyPayslips);
router.get('/payslips/:id', getMyPayslipDetail);

module.exports = router;
