const mongoose = require('mongoose');

const approvalInstanceSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    // Link to workflow
    workflowId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ApprovalWorkflow',
      required: true,
    },
    // Entity being approved
    entityType: {
      type: String,
      required: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    submittedDate: {
      type: Date,
      default: Date.now,
    },
    // Approval chain
    currentStep: {
      type: Number,
      default: 1,
    },
    totalSteps: Number,
    // Approval tracking
    approvalHistory: [
      {
        stepNumber: Number,
        stepName: String,
        assignedTo: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        assignedRole: String,
        action: {
          type: String,
          enum: ['APPROVED', 'REJECTED', 'PENDING', 'DELEGATED'],
        },
        actionDate: Date,
        comments: String,
        delegatedTo: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
      },
    ],
    // Overall status
    status: {
      type: String,
      enum: [
        'PENDING',
        'IN_PROGRESS',
        'APPROVED',
        'REJECTED',
        'ESCALATED',
        'WITHDRAWN',
      ],
      default: 'PENDING',
      index: true,
    },
    // Final approval info
    finallyApprovedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    finalApprovalDate: Date,
    rejectionReason: String,
    rejectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    rejectionDate: Date,
    // Escalation tracking
    isEscalated: { type: Boolean, default: false },
    escalationDate: Date,
    escalatedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    // Deadline tracking
    deadline: Date,
    isOverdue: { type: Boolean, default: false },
    // Auto-approval (if no action taken within deadline)
    autoApprovedOn: Date,
    // Related comments thread
    comments: [
      {
        commentedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        comment: String,
        commentDate: Date,
      },
    ],
    // Attachments
    attachments: [
      {
        fileName: String,
        fileUrl: String,
        uploadDate: Date,
      },
    ],
  },
  { timestamps: true }
);

approvalInstanceSchema.index({ tenantId: 1, entityId: 1, entityType: 1 });
approvalInstanceSchema.index({ tenantId: 1, status: 1, createdAt: -1 });
approvalInstanceSchema.index({ tenantId: 1, submittedBy: 1, createdAt: -1 });
approvalInstanceSchema.index({ deadline: 1, status: 1 }); // For due approvals

module.exports = mongoose.model('ApprovalInstance', approvalInstanceSchema);
