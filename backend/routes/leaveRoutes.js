const express = require('express');
const router = express.Router();
const { applyLeave, getLeaves, approveLeave, cancelLeave, getLeaveBalance, getPendingCount } = require('../controllers/leaveController');
const { protect, authorize } = require('../middleware/auth');

router.get('/pending-count', protect, getPendingCount);
router.get('/balance/:employeeId', protect, getLeaveBalance);
router.route('/')
  .get(protect, getLeaves)
  .post(protect, applyLeave);
router.put('/:id/approve', protect, authorize('admin', 'hr', 'manager'), approveLeave);
router.put('/:id/cancel', protect, cancelLeave);

module.exports = router;
