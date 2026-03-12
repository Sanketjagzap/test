const mongoose = require('mongoose');

const approvalStepSchema = new mongoose.Schema(
  {
    stepNumber: {
      type: Number,
      required: true,
    },
    approverRole: {
      type: String,
      enum: ['manager', 'hr', 'finance', 'director', 'admin'],
      required: true,
    },
    approverIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    // Dynamic approver selection
    approverSelection: {
      type: String,
      enum: ['fixed', 'by_designation', 'by_department', 'dynamic'],
      default: 'fixed',
    },
    approverDesignations: [String],
    approverDepartments: [mongoose.Schema.Types.ObjectId],
    // Step details
    stepName: String,
    description: String,
    canReject: { type: Boolean, default: true },
    canApprove: { type: Boolean, default: true },
    canDelegate: { type: Boolean, default: false },
    parallelApproval: { type: Boolean, default: false }, // All approvers must approve or just one?
    mustComment: { type: Boolean, default: false },
    // Time limits
    daysToApprove: {
      type: Number,
      default: 3,
    },
    autoApproveIfNoAction: { type: Boolean, default: false },
    // Notifications
    sendNotification: { type: Boolean, default: true },
    notificationTemplate: String,
  },
  { _id: true }
);

const approvalWorkflowSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    workflowName: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
    },
    // Workflow scope
    entityType: {
      type: String,
      enum: [
        'Leave',
        'Expense',
        'PurchaseRequest',
        'Settlement',
        'Promotion',
        'Resignation',
        'AssetReturn',
        'Document',
      ],
      required: true,
      index: true,
    },
    // Conditional triggers
    applicableOn: {
      amountRange: {
        min: Number,
        max: Number,
      },
      department: [mongoose.Schema.Types.ObjectId],
      designation: [String],
      leaveType: [String], // For leave workflows
      expenseCategory: [String], // For expense workflows
    },
    // Workflow steps
    steps: [approvalStepSchema],
    // Initial status
    initialStatus: {
      type: String,
      default: 'PENDING',
    },
    // Status mapping
    approvedStatus: {
      type: String,
      default: 'APPROVED',
    },
    rejectedStatus: {
      type: String,
      default: 'REJECTED',
    },
    // Escalation
    escalationEnabled: { type: Boolean, default: true },
    escalationStepDays: {
      type: Number,
      default: 2,
    },
    escalationToRole: {
      type: String,
      enum: ['manager', 'hr', 'finance', 'director'],
      default: 'hr',
    },
    // Status
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'ARCHIVED'],
      default: 'ACTIVE',
    },
    version: {
      type: Number,
      default: 1,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    modifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

approvalWorkflowSchema.index({ tenantId: 1, entityType: 1, status: 1 });
approvalWorkflowSchema.index({ tenantId: 1, workflowName: 1 });

module.exports = mongoose.model('ApprovalWorkflow', approvalWorkflowSchema);
