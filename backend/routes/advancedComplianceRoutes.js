const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const advancedComplianceController = require('../controllers/advancedComplianceController');

router.use(protect);

// Calculate compliance (PF, ESI, PT, TDS)
router.post(
  '/calculate',
  authorize('admin', 'finance', 'hr'),
  advancedComplianceController.calculateCompliance
);

// Get compliance records
router.get('/', advancedComplianceController.getComplianceRecords);

// Get compliance summary for month
router.get(
  '/summary/:month/:year',
  advancedComplianceController.getComplianceSummary
);

// Get annual compliance report
router.get(
  '/annual/:financialYear',
  advancedComplianceController.getAnnualComplianceReport
);

// Get annual compliance for specific employee
router.get(
  '/annual/:financialYear/:employeeId',
  advancedComplianceController.getAnnualComplianceReport
);

// Update tax configuration
router.put(
  '/config/update',
  authorize('admin', 'finance'),
  advancedComplianceController.updateTaxConfiguration
);

module.exports = router;
