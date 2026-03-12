const express = require('express');
const router = express.Router();
const {
  recordSelfieAttendance,
  getSelfieAttendance,
  verifySelfieAttendance,
  rejectSelfieAttendance,
  getSelfieAttendanceByRange
} = require('../controllers/selfieAttendanceController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.post('/', recordSelfieAttendance);
router.get('/', getSelfieAttendance);
router.get('/range', getSelfieAttendanceByRange);
router.put('/:id/verify', authorize('admin', 'hr'), verifySelfieAttendance);
router.put('/:id/reject', authorize('admin', 'hr'), rejectSelfieAttendance);

module.exports = router;
