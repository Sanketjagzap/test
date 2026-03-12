const express = require('express');
const router = express.Router();
const {
  requestAssetReturn,
  processAssetReturn,
  markAssetMissing,
  getAssetReturns,
  getDepreciationReport,
  getAssetReturn
} = require('../controllers/assetReturnController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.post('/request', requestAssetReturn);
router.get('/', getAssetReturns);
router.get('/depreciation/report', authorize('admin', 'hr'), getDepreciationReport);
router.get('/:id', getAssetReturn);
router.put('/:id/process', authorize('admin', 'hr'), processAssetReturn);
router.put('/:id/mark-missing', authorize('admin', 'hr'), markAssetMissing);

module.exports = router;
