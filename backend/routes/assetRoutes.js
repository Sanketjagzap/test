const express = require('express');
const router = express.Router();
const {
  getAssets,
  getAssetStats,
  getAsset,
  createAsset,
  updateAsset,
  deleteAsset,
  allocateAsset,
  returnAsset,
  getEmployeeAssets,
  getAssetAuditReport
} = require('../controllers/assetController');
const { protect, authorize } = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(protect);
router.use(authorize('admin', 'hr'));

router.get('/stats', getAssetStats);
router.get('/report/audit', getAssetAuditReport);
router.get('/employee/:employeeId', getEmployeeAssets);
router.route('/').get(getAssets).post(createAsset);
router.route('/:id').get(getAsset).put(updateAsset).delete(deleteAsset);
router.post('/:id/allocate', allocateAsset);
router.post('/:id/return', returnAsset);

module.exports = router;
