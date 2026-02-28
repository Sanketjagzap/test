const express = require('express');
const router = express.Router();
const { getEmployees, getEmployee, createEmployee, updateEmployee, deleteEmployee, getEmployeeStats } = require('../controllers/employeeController');
const { protect, authorize, checkPermission } = require('../middleware/auth');

router.get('/stats', protect, getEmployeeStats);
router.route('/')
  .get(protect, getEmployees)
  .post(protect, authorize('admin', 'hr'), createEmployee);
router.route('/:id')
  .get(protect, getEmployee)
  .put(protect, authorize('admin', 'hr'), updateEmployee)
  .delete(protect, authorize('admin'), deleteEmployee);

module.exports = router;
