const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const shiftController = require('../controllers/shiftController');

router.use(protect);

// Create shift template
router.post('/', authorize('admin', 'hr'), shiftController.createShiftTemplate);

// Get all shifts
router.get('/', shiftController.getShiftTemplates);

// Get shift details with assigned employees
router.get('/:id', shiftController.getShiftDetails);

// Update shift template
router.put('/:id', authorize('admin', 'hr'), shiftController.updateShiftTemplate);

// Delete shift template
router.delete('/:id', authorize('admin'), shiftController.deleteShiftTemplate);

// Assign shift to employee
router.post(
  '/assign/employee',
  authorize('admin', 'hr'),
  shiftController.assignShiftToEmployee
);

module.exports = router;
