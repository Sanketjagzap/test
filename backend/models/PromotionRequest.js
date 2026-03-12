const mongoose = require('mongoose');

const promotionRequestSchema = new mongoose.Schema({
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant' },
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  // Current position
  currentDesignation: { type: String, required: true },
  currentDepartment: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  currentGrade: { type: String },
  // Proposed position
  proposedDesignation: { type: String, required: true },
  proposedDepartment: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  proposedGrade: { type: String },
  // Type
  type: {
    type: String,
    enum: ['promotion', 'lateral-transfer', 'demotion', 'role-change'],
    default: 'promotion'
  },
  // Salary
  currentCTC: { type: Number },
  proposedCTC: { type: Number },
  incrementPercentage: { type: Number },
  // Justification
  reason: { type: String, required: true },
  performanceRating: { type: Number, min: 1, max: 5 },
  yearsInCurrentRole: { type: Number },
  achievements: { type: String },
  // Dates
  effectiveDate: { type: Date, required: true },
  // Approval
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  approvalStatus: {
    type: String,
    enum: ['draft', 'pending', 'approved', 'rejected', 'on-hold'],
    default: 'pending'
  },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvalDate: { type: Date },
  rejectionReason: { type: String },
  approvalChain: [{
    approver: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['pending', 'approved', 'rejected'] },
    comments: { type: String },
    actionDate: { type: Date }
  }],
  // Implementation
  implemented: { type: Boolean, default: false },
  implementedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  implementedAt: { type: Date },
  // Linked revision
  linkedSalaryRevision: { type: mongoose.Schema.Types.ObjectId, ref: 'SalaryRevision' },
  // Documents
  documents: [{ type: String }],
  notes: { type: String }
}, {
  timestamps: true
});

promotionRequestSchema.index({ tenantId: 1, employee: 1 });
promotionRequestSchema.index({ tenantId: 1, approvalStatus: 1 });
promotionRequestSchema.index({ requestedBy: 1 });

module.exports = mongoose.model('PromotionRequest', promotionRequestSchema);
