const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getHRDashboard,
  getEmployees,
  addEmployee,
  updateEmployee,
  getLeaves,
  leaveAction,
  getAttendance,
  bulkAttendance,
  getPayroll,
  generatePayroll,
  processPayroll,
  getDepartments,
  addDepartment,
  updateDepartment,
  deleteDepartment,
  getReport
} = require('../controllers/hrController');

// All routes require auth + HR or Admin role
router.use(protect, authorize('admin', 'hr'));

// Dashboard
router.get('/dashboard', getHRDashboard);

// Employee management
router.route('/employees')
  .get(getEmployees)
  .post(addEmployee);
router.put('/employees/:id', updateEmployee);

// Leave management
router.get('/leaves', getLeaves);
router.put('/leaves/:id/action', leaveAction);

// Attendance
router.get('/attendance', getAttendance);
router.post('/attendance/bulk', bulkAttendance);

// Payroll
router.get('/payroll', getPayroll);
router.post('/payroll/generate', generatePayroll);
router.put('/payroll/:id/process', processPayroll);

// Departments
router.route('/departments')
  .get(getDepartments)
  .post(addDepartment);
router.route('/departments/:id')
  .put(updateDepartment)
  .delete(deleteDepartment);

// Reports
router.get('/reports/:type', getReport);

module.exports = router;
