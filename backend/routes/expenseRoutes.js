const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  // Employee
  getMyClaims,
  submitClaim,
  getMyClaimDetail,
  cancelMyClaim,
  getMyBenefits,
  // Manager
  getTeamClaims,
  managerApproveClaim,
  managerRejectClaim,
  getTeamPendingExpenseCount,
  // HR/Admin
  getAllClaims,
  hrApproveClaim,
  hrRejectClaim,
  markClaimPaid,
  getExpenseReports,
  getAllBenefits,
  createBenefit,
  updateBenefit,
  deleteBenefit,
  getBenefitEnrollments
} = require('../controllers/expenseController');

// All routes need authentication
router.use(protect);

// ===== Employee self-service routes =====
router.get('/my-claims', getMyClaims);
router.post('/my-claims', submitClaim);
router.get('/my-claims/:id', getMyClaimDetail);
router.put('/my-claims/:id/cancel', cancelMyClaim);
router.get('/my-benefits', getMyBenefits);

// ===== Manager routes =====
router.get('/team-claims', authorize('manager', 'admin'), getTeamClaims);
router.put('/team-claims/:id/approve', authorize('manager', 'admin'), managerApproveClaim);
router.put('/team-claims/:id/reject', authorize('manager', 'admin'), managerRejectClaim);
router.get('/team-pending-count', authorize('manager', 'admin'), getTeamPendingExpenseCount);

// ===== HR / Admin routes =====
router.get('/all-claims', authorize('hr', 'admin'), getAllClaims);
router.put('/all-claims/:id/approve', authorize('hr', 'admin'), hrApproveClaim);
router.put('/all-claims/:id/reject', authorize('hr', 'admin'), hrRejectClaim);
router.put('/all-claims/:id/mark-paid', authorize('hr', 'admin'), markClaimPaid);
router.get('/reports', authorize('hr', 'admin'), getExpenseReports);

// Benefits management (HR/Admin only)
router.get('/benefits', authorize('hr', 'admin'), getAllBenefits);
router.post('/benefits', authorize('hr', 'admin'), createBenefit);
router.put('/benefits/:id', authorize('hr', 'admin'), updateBenefit);
router.delete('/benefits/:id', authorize('hr', 'admin'), deleteBenefit);
router.get('/benefits/:id/enrollments', authorize('hr', 'admin'), getBenefitEnrollments);

module.exports = router;
