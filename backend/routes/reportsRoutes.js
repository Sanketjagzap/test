const express = require('express');
const router = express.Router();
const { 
  getEmployeeReport, 
  getAttendanceReport, 
  getLeaveReport, 
  getPayrollReport,
  getDepartmentReport,
  getAttritionReport,
  getStatutoryReport
} = require('../controllers/reportsController');
const { protect, authorize } = require('../middleware/auth');

router.get('/employees', protect, authorize('admin', 'hr', 'manager'), getEmployeeReport);
router.get('/attendance', protect, authorize('admin', 'hr', 'manager'), getAttendanceReport);
router.get('/leaves', protect, authorize('admin', 'hr', 'manager'), getLeaveReport);
router.get('/payroll', protect, authorize('admin', 'hr'), getPayrollReport);
router.get('/department-wise', protect, authorize('admin', 'hr'), getDepartmentReport);
router.get('/attrition', protect, authorize('admin', 'hr'), getAttritionReport);
router.get('/statutory', protect, authorize('admin', 'hr'), getStatutoryReport);

module.exports = router;
