const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const form16Controller = require('../controllers/form16Controller');

router.use(protect);

// Generate Form 16
router.post(
  '/generate',
  authorize('admin', 'hr', 'finance'),
  form16Controller.generateForm16
);

// Get all Form 16 records
router.get('/', form16Controller.getForm16Records);

// Get Form 16 for specific employee and FY
router.get(
  '/:employeeId/:financialYear',
  form16Controller.getForm16ByEmployeeAndFY
);

// Download Form 16 PDF
router.get('/download/:id', form16Controller.downloadForm16);

// Regenerate Form 16 (delete and recreate)
router.delete('/:id/regenerate', authorize('admin', 'finance'), form16Controller.regenerateForm16);

module.exports = router;
