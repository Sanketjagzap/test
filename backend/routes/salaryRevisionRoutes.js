const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const salaryRevisionController = require('../controllers/salaryRevisionController');

router.use(protect);

// Request salary revision
router.post('/', authorize('hr', 'admin'), salaryRevisionController.createSalaryRevision);

// Get all salary revisions
router.get('/', salaryRevisionController.getSalaryRevisions);

// Approve salary revision
router.put('/:id/approve', authorize('finance', 'admin', 'hr'), salaryRevisionController.approveSalaryRevision);

// Reject salary revision
router.put('/:id/reject', authorize('finance', 'admin', 'hr'), salaryRevisionController.rejectSalaryRevision);

// Implement approved revision
router.put('/:id/implement', authorize('finance', 'admin'), salaryRevisionController.implementSalaryRevision);

module.exports = router;
