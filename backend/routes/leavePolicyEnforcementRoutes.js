const express = require('express');
const router = express.Router();
const leavePolicyEnforcementController = require('../controllers/leavePolicyEnforcementController');
const { protect, authorize } = require('../middleware/auth');

// Protect all routes
router.use(protect);

// Validate leave request
router.post(
  '/validate',
  authorize('EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'),
  leavePolicyEnforcementController.validateLeaveRequest
);

// Apply for leave
router.post(
  '/apply',
  authorize('EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'),
  leavePolicyEnforcementController.applyForLeave
);

// Approve leave
router.put(
  '/:leaveId/approve',
  authorize('MANAGER', 'HR', 'ADMIN'),
  leavePolicyEnforcementController.approveLeave
);

// Reject leave
router.put(
  '/:leaveId/reject',
  authorize('MANAGER', 'HR', 'ADMIN'),
  leavePolicyEnforcementController.rejectLeave
);

// Get leave balance for employee
router.get(
  '/balance/:employeeId',
  authorize('EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'),
  leavePolicyEnforcementController.getLeaveBalance
);

// Initialize leave balance for financial year
router.post(
  '/initialize-balance',
  authorize('HR', 'ADMIN'),
  leavePolicyEnforcementController.initializeLeaveBalance
);

// Carry forward leaves
router.post(
  '/carry-forward',
  authorize('HR', 'ADMIN'),
  leavePolicyEnforcementController.carryForwardLeaves
);

module.exports = router;
