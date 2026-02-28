const express = require('express');
const router = express.Router();
const { getDepartments, createDepartment, updateDepartment, deleteDepartment } = require('../controllers/departmentController');
const { protect, authorize } = require('../middleware/auth');

router.route('/')
  .get(protect, getDepartments)
  .post(protect, authorize('admin', 'hr'), createDepartment);
router.route('/:id')
  .put(protect, authorize('admin', 'hr'), updateDepartment)
  .delete(protect, authorize('admin'), deleteDepartment);

module.exports = router;
