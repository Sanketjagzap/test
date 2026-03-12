const express = require('express');
const router = express.Router();
const {
  createOKR,
  getOKRs,
  getOKR,
  updateOKR,
  updateKeyResult,
  reviewOKR,
  activateOKR,
  deleteOKR
} = require('../controllers/okrController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getOKRs)
  .post(authorize('admin', 'hr', 'manager'), createOKR);

router.route('/:id')
  .get(getOKR)
  .put(authorize('admin', 'hr', 'manager'), updateOKR)
  .delete(authorize('admin', 'hr'), deleteOKR);

router.put('/:id/key-results/:krIndex', updateKeyResult);
router.put('/:id/review', authorize('admin', 'hr', 'manager'), reviewOKR);
router.put('/:id/activate', authorize('admin', 'hr', 'manager'), activateOKR);

module.exports = router;
