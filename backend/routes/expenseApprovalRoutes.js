const express = require('express');
const router = express.Router();
const expenseApprovalController = require('../controllers/expenseApprovalController');
const { protect, authorize } = require('../middleware/auth');

// Protect all routes
router.use(protect);

// Submit expense for approval
router.post('/submit', authorize('EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'), expenseApprovalController.submitExpenseClaim);

// Get pending approvals for user
router.get('/pending', authorize('MANAGER', 'FINANCE', 'HR', 'ADMIN'), expenseApprovalController.getPendingApprovals);



// Approve expense
router.put('/:expenseId/approve', authorize('MANAGER', 'FINANCE', 'HR', 'ADMIN'), expenseApprovalController.approveExpenseClaim);

// Reject expense with reason
router.put('/:expenseId/reject', authorize('MANAGER', 'FINANCE', 'HR', 'ADMIN'), expenseApprovalController.rejectExpenseClaim);

// Get approval history for expense
router.get('/:expenseId/history', authorize('EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'), expenseApprovalController.getApprovalHistory);



// Get approval metrics/dashboard
router.get('/metrics/dashboard', authorize('MANAGER', 'FINANCE', 'HR', 'ADMIN'), expenseApprovalController.getApprovalStats);



module.exports = router;
