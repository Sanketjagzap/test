const express = require('express');
const router = express.Router();
const {
  createOnboarding,
  getOnboarding,
  getAllOnboarding,
  updateChecklistItem,
  completeOnboarding,
  deleteOnboarding
} = require('../controllers/onboardingController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getAllOnboarding)
  .post(authorize('admin', 'hr'), createOnboarding);

router.route('/:id')
  .get(getOnboarding)
  .delete(authorize('admin', 'hr'), deleteOnboarding);

router.put('/:id/items/:itemIndex', updateChecklistItem);
router.put('/:id/complete', authorize('admin', 'hr'), completeOnboarding);

module.exports = router;
