const express = require('express');
const router = express.Router();
const { generatePayroll, getPayroll, getPayslip, processPayroll, markPaid, getPayrollSummary, bulkProcess } = require('../controllers/payrollController');
const { protect, authorize } = require('../middleware/auth');

router.post('/generate', protect, authorize('admin', 'hr'), generatePayroll);
router.get('/summary', protect, authorize('admin', 'hr'), getPayrollSummary);
router.put('/bulk-process', protect, authorize('admin', 'hr'), bulkProcess);
router.get('/', protect, getPayroll);
router.get('/:id', protect, getPayslip);
router.put('/:id/process', protect, authorize('admin', 'hr'), processPayroll);
router.put('/:id/pay', protect, authorize('admin', 'hr'), markPaid);

module.exports = router;
