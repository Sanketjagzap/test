const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createCycle, getCycles, getCycle, updateCycle, activateCycle, deleteCycle,
  getCycleRecords, getRecord, submitSelfReview, submitManagerReview, submitHRReview,
  acknowledgeAppraisal, getMyAppraisals, getTeamAppraisals,
  create360Feedback, get360Feedbacks, get360Summary
} = require('../controllers/appraisalController');

router.use(protect);

// Employee self-service
router.get('/my-appraisals', getMyAppraisals);

// Manager team appraisals
router.get('/team', authorize('admin', 'hr', 'manager'), getTeamAppraisals);

// 360° Feedback
router.route('/360-feedback')
  .get(authorize('admin', 'hr', 'manager'), get360Feedbacks)
  .post(authorize('admin', 'hr', 'manager'), create360Feedback);
router.get('/360-feedback/summary/:employeeId', authorize('admin', 'hr', 'manager'), get360Summary);

// Cycles
router.route('/cycles')
  .get(getCycles)
  .post(authorize('admin', 'hr'), createCycle);

router.route('/cycles/:id')
  .get(getCycle)
  .put(authorize('admin', 'hr'), updateCycle)
  .delete(authorize('admin', 'hr'), deleteCycle);

router.put('/cycles/:id/activate', authorize('admin', 'hr'), activateCycle);

// Cycle records
router.get('/cycles/:cycleId/records', authorize('admin', 'hr', 'manager'), getCycleRecords);

// Individual records
router.get('/records/:id', getRecord);
router.put('/records/:id/self-review', submitSelfReview);
router.put('/records/:id/manager-review', authorize('admin', 'hr', 'manager'), submitManagerReview);
router.put('/records/:id/hr-review', authorize('admin', 'hr'), submitHRReview);
router.put('/records/:id/acknowledge', acknowledgeAppraisal);

module.exports = router;
