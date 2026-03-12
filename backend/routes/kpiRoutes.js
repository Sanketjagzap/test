const express = require('express');
const router = express.Router();
const {
  createKPI,
  getKPIs,
  getKPI,
  updateKPI,
  updateKPIActual,
  reviewKPI,
  deleteKPI
} = require('../controllers/kpiController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getKPIs)
  .post(authorize('admin', 'hr', 'manager'), createKPI);

router.route('/:id')
  .get(getKPI)
  .put(authorize('admin', 'hr', 'manager'), updateKPI)
  .delete(authorize('admin', 'hr'), deleteKPI);

router.put('/:id/actual', updateKPIActual);
router.put('/:id/review', authorize('admin', 'hr', 'manager'), reviewKPI);

module.exports = router;
