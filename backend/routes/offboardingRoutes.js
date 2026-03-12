const express = require('express');
const router = express.Router();
const {
  createOffboarding,
  getOffboarding,
  getAllOffboarding,
  approveOffboarding,
  updateOffboardingTask,
  calculateSettlement,
  completeOffboarding,
  deleteOffboarding
} = require('../controllers/offboardingController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getAllOffboarding)
  .post(authorize('admin', 'hr'), createOffboarding);

router.route('/:id')
  .get(getOffboarding)
  .delete(authorize('admin', 'hr'), deleteOffboarding);

router.put('/:id/approve', authorize('admin', 'hr'), approveOffboarding);
router.put('/:id/tasks/:taskIndex', updateOffboardingTask);
router.post('/:id/settlement', authorize('admin', 'hr'), calculateSettlement);
router.put('/:id/complete', authorize('admin', 'hr'), completeOffboarding);

module.exports = router;
