const express = require('express');
const router = express.Router();
const {
  createLeavePolicy,
  getLeavePolicies,
  getLeavePolicy,
  updateLeavePolicy,
  deleteLeavePolicy,
  addBlackoutDates,
  removeBlackoutDates
} = require('../controllers/leavePolicyController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getLeavePolicies)
  .post(authorize('admin', 'hr'), createLeavePolicy);

router.route('/:id')
  .get(getLeavePolicy)
  .put(authorize('admin', 'hr'), updateLeavePolicy)
  .delete(authorize('admin'), deleteLeavePolicy);

router.post('/:id/blackout-dates', authorize('admin', 'hr'), addBlackoutDates);
router.put('/:id/remove-blackout-dates', authorize('admin', 'hr'), removeBlackoutDates);

module.exports = router;
