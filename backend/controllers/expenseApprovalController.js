const ExpenseClaim = require('../models/ExpenseClaim');
const ApprovalInstance = require('../models/ApprovalInstance');
const ApprovalWorkflow = require('../models/ApprovalWorkflow');
const Employee = require('../models/Employee');
const User = require('../models/User');
const { manualAuditLog } = require('../middleware/auditLogging');

/**
 * Submit expense claim for approval
 */
exports.submitExpenseClaim = async (req, res) => {
  try {
    const { expenseClaimId } = req.body;

    const expenseClaim = await ExpenseClaim.findById(expenseClaimId);
    if (!expenseClaim) {
      return res.status(404).json({ message: 'Expense claim not found' });
    }

    // Get approval workflow for expense
    const workflow = await ApprovalWorkflow.findOne({
      tenantId: req.user.tenantId,
      entityType: 'Expense',
      status: 'ACTIVE',
    });

    if (!workflow) {
      return res.status(400).json({ message: 'Approval workflow not configured for expenses' });
    }

    // Create approval instance
    const approvalInstance = new ApprovalInstance({
      tenantId: req.user.tenantId,
      workflowId: workflow._id,
      entityType: 'ExpenseClaim',
      entityId: expenseClaimId,
      submittedBy: req.user._id,
      submittedDate: new Date(),
      currentStep: 1,
      totalSteps: workflow.steps.length,
      status: 'PENDING',
    });

    // Get first step approver
    const firstStep = workflow.steps[0];
    let approverIds = firstStep.approverIds;

    // If approver is manager, get employee's manager
    if (firstStep.approverSelection === 'by_designation') {
      const employee = await Employee.findById(expenseClaim.employee);
      if (employee && employee.reportingManager) {
        approverIds = [employee.reportingManager];
      }
    }

    // Set deadline for approval
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + firstStep.daysToApprove);
    approvalInstance.deadline = deadline;

    // Initialize approval history
    approvalInstance.approvalHistory.push({
      stepNumber: 1,
      stepName: firstStep.stepName,
      assignedTo: approverIds[0],
      assignedRole: firstStep.approverRole,
      action: 'PENDING',
    });

    await approvalInstance.save();

    // Update expense claim status
    expenseClaim.status = 'PENDING_APPROVAL';
    expenseClaim.approvalInstance = approvalInstance._id;
    await expenseClaim.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'SUBMIT',
      'ExpenseClaim',
      expenseClaimId,
      null,
      `Submitted expense claim for approval`
    );

    res.json({
      message: 'Expense claim submitted for approval',
      data: approvalInstance,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting expense claim', error: error.message });
  }
};

/**
 * Approve expense claim at current step
 */
exports.approveExpenseClaim = async (req, res) => {
  try {
    const { approvalInstanceId, comments } = req.body;

    const approvalInstance = await ApprovalInstance.findById(approvalInstanceId);
    if (!approvalInstance) {
      return res.status(404).json({ message: 'Approval instance not found' });
    }

    // Update current step
    const currentHistoryIndex = approvalInstance.approvalHistory.length - 1;
    approvalInstance.approvalHistory[currentHistoryIndex].action = 'APPROVED';
    approvalInstance.approvalHistory[currentHistoryIndex].actionDate = new Date();
    approvalInstance.approvalHistory[currentHistoryIndex].comments = comments;

    // Check if this is final step
    if (approvalInstance.currentStep === approvalInstance.totalSteps) {
      // Final approval
      approvalInstance.status = 'APPROVED';
      approvalInstance.finallyApprovedBy = req.user._id;
      approvalInstance.finalApprovalDate = new Date();

      // Update expense claim
      const expenseClaim = await ExpenseClaim.findById(approvalInstance.entityId);
      expenseClaim.status = 'APPROVED';
      expenseClaim.approvedBy = req.user._id;
      expenseClaim.approvalDate = new Date();
      await expenseClaim.save();
    } else {
      // Move to next step
      approvalInstance.currentStep += 1;
      const nextStep = approvalInstance.workflowId; // Need to populate workflow

      // Add next step to approval history
      approvalInstance.approvalHistory.push({
        stepNumber: approvalInstance.currentStep,
        action: 'PENDING',
      });
    }

    await approvalInstance.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'APPROVE',
      'ExpenseClaim',
      approvalInstance.entityId,
      null,
      `Approved expense claim at step ${approvalInstance.currentStep}`
    );

    res.json({
      message: 'Expense claim approved',
      data: approvalInstance,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error approving expense claim' });
  }
};

/**
 * Reject expense claim
 */
exports.rejectExpenseClaim = async (req, res) => {
  try {
    const { approvalInstanceId, rejectionReason } = req.body;

    const approvalInstance = await ApprovalInstance.findById(approvalInstanceId);
    if (!approvalInstance) {
      return res.status(404).json({ message: 'Approval instance not found' });
    }

    approvalInstance.status = 'REJECTED';
    approvalInstance.rejectionReason = rejectionReason;
    approvalInstance.rejectedBy = req.user._id;
    approvalInstance.rejectionDate = new Date();

    await approvalInstance.save();

    // Update expense claim
    const expenseClaim = await ExpenseClaim.findById(approvalInstance.entityId);
    expenseClaim.status = 'REJECTED';
    await expenseClaim.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'REJECT',
      'ExpenseClaim',
      approvalInstance.entityId,
      { rejectionReason },
      `Rejected expense claim`
    );

    res.json({
      message: 'Expense claim rejected',
      data: approvalInstance,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error rejecting expense claim' });
  }
};

/**
 * Get pending approvals for current user
 */
exports.getPendingApprovals = async (req, res) => {
  try {
    const { limit = 10, skip = 0 } = req.query;

    const pendingApprovals = await ApprovalInstance.find({
      tenantId: req.user.tenantId,
      status: 'PENDING',
      'approvalHistory.assignedTo': req.user._id,
      'approvalHistory.action': 'PENDING',
    })
      .populate('entityId')
      .populate('submittedBy', 'name email')
      .sort({ deadline: 1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await ApprovalInstance.countDocuments({
      tenantId: req.user.tenantId,
      status: 'PENDING',
      'approvalHistory.assignedTo': req.user._id,
      'approvalHistory.action': 'PENDING',
    });

    res.json({
      data: pendingApprovals,
      total,
      limit: parseInt(limit),
      skip: parseInt(skip),
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching pending approvals' });
  }
};

/**
 * Get approval history for an entity
 */
exports.getApprovalHistory = async (req, res) => {
  try {
    const { entityId } = req.params;

    const approvalInstance = await ApprovalInstance.findOne({
      entityId,
      tenantId: req.user.tenantId,
    })
      .populate('submittedBy', 'name email')
      .populate('approvalHistory.assignedTo', 'name email')
      .populate('finallyApprovedBy', 'name email');

    if (!approvalInstance) {
      return res.status(404).json({ message: 'No approval history found' });
    }

    res.json({ data: approvalInstance });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching approval history' });
  }
};

/**
 * Get expense claim approval statistics
 */
exports.getApprovalStats = async (req, res) => {
  try {
    const stats = await ApprovalInstance.aggregate([
      { $match: { tenantId: req.user.tenantId, entityType: 'ExpenseClaim' } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const overdue = await ApprovalInstance.countDocuments({
      tenantId: req.user.tenantId,
      entityType: 'ExpenseClaim',
      status: 'PENDING',
      deadline: { $lt: new Date() },
    });

    res.json({
      data: {
        byStatus: stats,
        overdue,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching approval statistics' });
  }
};
