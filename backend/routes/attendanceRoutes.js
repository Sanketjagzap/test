const express = require('express');
const router = express.Router();
const { clockIn, clockOut, getAttendance, getTodayAttendance, getMonthlySummary, bulkAttendance, getWeeklyAttendance } = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');

router.post('/clock-in', protect, clockIn);
router.post('/clock-out', protect, clockOut);
router.get('/today', protect, getTodayAttendance);
router.get('/weekly', protect, getWeeklyAttendance);
router.get('/monthly-summary/:employeeId', protect, getMonthlySummary);
router.post('/bulk', protect, authorize('admin', 'hr'), bulkAttendance);
router.get('/', protect, getAttendance);

module.exports = router;
