const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    userName: {
      type: String,
      required: true,
    },
    userRole: {
      type: String,
      enum: ['admin', 'hr', 'manager', 'employee'],
      required: true,
    },
    action: {
      type: String,
      enum: [
        'CREATE',
        'READ',
        'UPDATE',
        'DELETE',
        'APPROVE',
        'REJECT',
        'SUBMIT',
        'EXPORT',
        'UPLOAD',
        'DOWNLOAD',
        'DOWNLOAD_PAYSLIP',
        'DOWNLOAD_FORM16',
      ],
      required: true,
      index: true,
    },
    entityType: {
      type: String,
      required: true,
      enum: [
        'Employee',
        'Leave',
        'Attendance',
        'Payroll',
        'Complaint',
        'Asset',
        'Expense',
        'Settlement',
        'Policy',
        'User',
        'Settings',
        'Notification',
        'Request',
        'WFHRequest',
        'PerformanceFeedback',
        'OnboardingChecklist',
        'OffboardingRequest',
        'KPI',
        'OKR',
      ],
      index: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    entityName: {
      type: String,
    },
    changes: {
      before: mongoose.Schema.Types.Mixed,
      after: mongoose.Schema.Types.Mixed,
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILED'],
      default: 'SUCCESS',
    },
    errorMessage: {
      type: String,
      sparse: true,
    },
    ipAddress: {
      type: String,
    },
    userAgent: {
      type: String,
    },
    description: {
      type: String,
    },
    metadata: {
      module: String,
      endpoint: String,
      method: String,
      responseTime: Number,
    },
  },
  { timestamps: true }
);

// Compound indexes for efficient querying
auditLogSchema.index({ tenantId: 1, createdAt: -1 });
auditLogSchema.index({ tenantId: 1, userId: 1, createdAt: -1 });
auditLogSchema.index({ tenantId: 1, entityType: 1, entityId: 1 });
auditLogSchema.index({ tenantId: 1, action: 1, createdAt: -1 });
auditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 }); // 90 days TTL

module.exports = mongoose.model('AuditLog', auditLogSchema);
