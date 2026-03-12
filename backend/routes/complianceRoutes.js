const express = require('express');
const router = express.Router();
const {
  calculateCompliance,
  getCompliance,
  getComplianceById,
  auditCompliance
} = require('../controllers/complianceController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.post('/calculate', authorize('admin', 'hr'), calculateCompliance);
router.get('/', getCompliance);
router.get('/audit', authorize('admin', 'hr'), auditCompliance);
router.get('/:id', getComplianceById);

module.exports = router;
