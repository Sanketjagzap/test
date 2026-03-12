const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const bankTransferFileController = require('../controllers/bankTransferFileController');

router.use(protect);

// Generate bank transfer file
router.post(
  '/generate',
  authorize('admin', 'finance'),
  bankTransferFileController.generateBankTransferFile
);

// Get all bank transfer files
router.get('/', bankTransferFileController.getBankTransferFiles);

// Get bank transfer file by ID
router.get('/:id', bankTransferFileController.getBankTransferFileById);

// Submit bank transfer file
router.put(
  '/:id/submit',
  authorize('admin', 'finance'),
  bankTransferFileController.submitBankTransferFile
);

// Process bank transfer file (after bank confirms)
router.put(
  '/:id/process',
  authorize('admin', 'finance'),
  bankTransferFileController.processBankTransferFile
);

// Download bank transfer file
router.get('/:id/download', bankTransferFileController.downloadBankTransferFile);

// Get summary for month/year
router.get(
  '/summary/:month/:year',
  bankTransferFileController.getBankTransferSummary
);

module.exports = router;
