const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  getHRDashboard,
  getEmployees,
  addEmployee,
  updateEmployee,
  uploadDocuments,
  deleteDocument,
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
const { getAllRequests, requestAction } = require('../controllers/requestController');

// All routes require auth + HR or Admin role
router.use(protect, authorize('admin', 'hr'));

// Dashboard
router.get('/dashboard', getHRDashboard);

// Employee management
router.get('/employees', getEmployees);
router.post('/employees', upload.array('documents', 10), addEmployee);
router.put('/employees/:id', upload.array('documents', 10), updateEmployee);
router.post('/employees/:id/documents', upload.array('documents', 10), uploadDocuments);
router.delete('/employees/:id/documents/:docId', deleteDocument);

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

// Requests (WFH, Attendance Correction, Document)
router.get('/requests', getAllRequests);
router.put('/requests/:id/action', requestAction);

// Reports
router.get('/reports/:type', getReport);

module.exports = router;
