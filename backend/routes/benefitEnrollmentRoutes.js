const express = require('express');
const router = express.Router();
const benefitEnrollmentController = require('../controllers/benefitEnrollmentController');
const { protect, authorize } = require('../middleware/auth');

// Protect all routes
router.use(protect);

// Enroll employee in a benefit
router.post('/enroll', authorize('EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'), benefitEnrollmentController.enrollBenefit);

// Get employee's benefits
router.get('/employee/:employeeId', authorize('EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'), benefitEnrollmentController.getEmployeeBenefits);

// Get available benefits for an employee
router.get('/available/:employeeId', authorize('EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'), benefitEnrollmentController.getAvailableBenefitsForEmployee);

// Get enrollments for a specific benefit
router.get('/benefit/:benefitId', authorize('HR', 'ADMIN'), benefitEnrollmentController.getEnrollmentsByBenefit);

// Approve benefit enrollment
router.put('/:enrollmentId/approve', authorize('HR', 'ADMIN'), benefitEnrollmentController.approveBenefitEnrollment);

// Terminate benefit
router.put('/:enrollmentId/terminate', authorize('MANAGER', 'HR', 'ADMIN'), benefitEnrollmentController.terminateBenefit);

// Record benefit claim
router.post('/:enrollmentId/claim', authorize('EMPLOYEE', 'HR', 'ADMIN'), benefitEnrollmentController.recordBenefitClaim);

// Update dependent information
router.put('/:enrollmentId/dependents', authorize('EMPLOYEE', 'HR', 'ADMIN'), benefitEnrollmentController.updateDependents);

// Get enrollment summary report
router.get('/reports/summary', authorize('HR', 'FINANCE', 'ADMIN'), benefitEnrollmentController.getEnrollmentSummary);

module.exports = router;
