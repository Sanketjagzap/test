const express = require('express');
const router = express.Router();
const {
  generateBankTransferFile,
  getBankTransferFiles,
  getBankTransferFile,
  submitBankTransferFile,
  processBankTransferFile,
  deleteBankTransferFile
} = require('../controllers/bankTransferController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.post('/generate', authorize('admin', 'hr'), generateBankTransferFile);
router.get('/', getBankTransferFiles);
router.get('/:id', getBankTransferFile);
router.put('/:id/submit', authorize('admin', 'hr'), submitBankTransferFile);
router.put('/:id/process', authorize('admin', 'hr'), processBankTransferFile);
router.delete('/:id', authorize('admin'), deleteBankTransferFile);

module.exports = router;
