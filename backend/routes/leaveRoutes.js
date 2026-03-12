const express = require('express');
const router = express.Router();
const { 
  applyLeave, 
  getLeaves, 
  approveLeaveManager, 
  approveLeaveHR,
  rejectLeave,
  cancelLeave, 
  getLeaveBalance, 
  getPendingCount,
  calculateEncashment
} = require('../controllers/leaveController');
const { protect, authorize } = require('../middleware/auth');

router.get('/pending-count', protect, getPendingCount);
router.get('/balance/:employeeId', protect, getLeaveBalance);
router.post('/encashment/calculate', protect, authorize('admin', 'hr'), calculateEncashment);
router.route('/')
  .get(protect, getLeaves)
  .post(protect, applyLeave);
router.put('/:id/approve-manager', protect, authorize('manager'), approveLeaveManager);
router.put('/:id/approve-hr', protect, authorize('admin', 'hr'), approveLeaveHR);
router.put('/:id/reject', protect, authorize('admin', 'hr', 'manager'), rejectLeave);
router.put('/:id/cancel', protect, cancelLeave);

module.exports = router;
