const express = require('express');
const router = express.Router();
const { 
  getSettings, 
  updateOrganization, 
  updateAttendance, 
  updateLeave, 
  updatePayroll,
  updateNotifications,
  getHolidays,
  addHoliday,
  deleteHoliday
} = require('../controllers/settingsController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', protect, getSettings);
router.put('/organization', protect, authorize('admin'), updateOrganization);
router.put('/attendance', protect, authorize('admin', 'hr'), updateAttendance);
router.put('/leave', protect, authorize('admin', 'hr'), updateLeave);
router.put('/payroll', protect, authorize('admin', 'hr'), updatePayroll);
router.put('/notifications', protect, authorize('admin'), updateNotifications);

router.route('/holidays')
  .get(protect, getHolidays)
  .post(protect, authorize('admin', 'hr'), addHoliday);
router.delete('/holidays/:id', protect, authorize('admin', 'hr'), deleteHoliday);

module.exports = router;
