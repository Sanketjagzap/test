const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const holidayController = require('../controllers/holidayController');

router.use(protect);

// Create holiday
router.post('/', authorize('admin', 'hr'), holidayController.createHoliday);

// Get all holidays
router.get('/', holidayController.getHolidays);

// Get holidays by year
router.get('/year/:year', holidayController.getHolidaysByYear);

// Get holidays for specific branch and year
router.get('/branch/:branchId/year/:year', holidayController.getHolidaysBranch);

// Update holiday
router.put('/:id', authorize('admin', 'hr'), holidayController.updateHoliday);

// Cancel holiday
router.put('/:id/cancel', authorize('admin', 'hr'), holidayController.cancelHoliday);

// Delete holiday
router.delete('/:id', authorize('admin'), holidayController.deleteHoliday);

module.exports = router;
