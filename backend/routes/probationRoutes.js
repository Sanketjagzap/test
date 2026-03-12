const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const probationController = require('../controllers/probationController');

// All routes require authentication
router.use(protect);

// Create new probation tracking
router.post('/', authorize('hr', 'admin'), probationController.createProbationTracking);

// Get all probation trackings
router.get('/', probationController.getProbationTrackings);

// Get probation tracking by ID
router.get('/:id', probationController.getProbationTrackingById);

// Add performance rating
router.post('/:id/rating', authorize('hr', 'manager'), probationController.addPerformanceRating);

// Add evaluation meeting
router.post('/:id/evaluation', authorize('hr', 'manager'), probationController.addEvaluationMeeting);

// Confirm probation
router.put('/:id/confirm', authorize('hr', 'admin'), probationController.confirmProbation);

// Extend probation
router.put('/:id/extend', authorize('hr', 'admin'), probationController.extendProbation);

// Terminate probation (during probation period)
router.put('/:id/terminate', authorize('hr', 'admin'), probationController.terminateProbation);

// Get upcoming confirmations (within next X days)
router.get('/upcoming/list', probationController.getUpcomingConfirmations);

module.exports = router;
