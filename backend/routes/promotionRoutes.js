const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createPromotion, getPromotions, getPromotion, updatePromotion,
  approvePromotion, rejectPromotion, implementPromotion, deletePromotion
} = require('../controllers/promotionController');

router.use(protect);

router.route('/')
  .get(getPromotions)
  .post(authorize('admin', 'hr', 'manager'), createPromotion);

router.route('/:id')
  .get(getPromotion)
  .put(authorize('admin', 'hr', 'manager'), updatePromotion)
  .delete(authorize('admin', 'hr'), deletePromotion);

router.put('/:id/approve', authorize('admin', 'hr'), approvePromotion);
router.put('/:id/reject', authorize('admin', 'hr'), rejectPromotion);
router.put('/:id/implement', authorize('admin', 'hr'), implementPromotion);

module.exports = router;
