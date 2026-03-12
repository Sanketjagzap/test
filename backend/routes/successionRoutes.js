const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createPlan, getPlans, getPlan, updatePlan,
  addSuccessor, updateSuccessor, removeSuccessor,
  deletePlan, getAnalytics
} = require('../controllers/successionController');

router.use(protect);

// Analytics
router.get('/analytics/summary', authorize('admin', 'hr'), getAnalytics);

// CRUD
router.route('/')
  .get(authorize('admin', 'hr', 'manager'), getPlans)
  .post(authorize('admin', 'hr'), createPlan);

router.route('/:id')
  .get(authorize('admin', 'hr', 'manager'), getPlan)
  .put(authorize('admin', 'hr'), updatePlan)
  .delete(authorize('admin', 'hr'), deletePlan);

// Successor management
router.post('/:id/successors', authorize('admin', 'hr'), addSuccessor);
router.put('/:id/successors/:successorId', authorize('admin', 'hr'), updateSuccessor);
router.delete('/:id/successors/:successorId', authorize('admin', 'hr'), removeSuccessor);

module.exports = router;
