const express = require('express');
const router = express.Router();
const {
  createPunchException,
  getPunchExceptions,
  getPunchException,
  approvePunchException,
  rejectPunchException,
  deletePunchException
} = require('../controllers/punchExceptionController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getPunchExceptions)
  .post(createPunchException);

router.route('/:id')
  .get(getPunchException)
  .delete(authorize('admin', 'hr'), deletePunchException);

router.put('/:id/approve', authorize('admin', 'hr'), approvePunchException);
router.put('/:id/reject', authorize('admin', 'hr'), rejectPunchException);

module.exports = router;
