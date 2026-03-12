const mongoose = require('mongoose');

const salaryRevisionSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    effectiveDate: {
      type: Date,
      required: true,
      index: true,
    },
    // Revision reference info
    revisionNumber: String,
    reason: {
      type: String,
      enum: [
        'PROMOTION',
        'INCREMENT',
        'MARKET_ADJUSTMENT',
        'PERFORMANCE_BASED',
        'DEMOTION',
        'POLICY_CHANGE',
        'CORRECTION',
      ],
      required: true,
    },
    // Previous Salary
    previousSalaryStructure: {
      basicSalary: Number,
      hra: Number,
      dearness: Number,
      conveyanceAllowance: Number,
      medicalAllowance: Number,
      specialAllowance: Number,
      otherAllowances: Number,
      totalEarnings: Number,
    },
    // New Salary
    newSalaryStructure: {
      basicSalary: Number,
      hra: Number,
      dearness: Number,
      conveyanceAllowance: Number,
      medicalAllowance: Number,
      specialAllowance: Number,
      otherAllowances: Number,
      totalEarnings: Number,
    },
    // CTC
    previousCTC: Number,
    newCTC: Number,
    percentageIncrease: Number,
    absoluteIncrease: Number,
    // Arrears calculation (if applicable)
    arrearsApplicable: { type: Boolean, default: false },
    arrearsFromDate: Date,
    arrearsAmount: Number,
    arrearsMonth: String, // "YYYY-MM"
    // Approval workflow
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'DRAFT'],
      default: 'PENDING',
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvalDate: Date,
    approvalComments: String,
    rejectionReason: String,
    // Implementation tracking
    implemented: { type: Boolean, default: false },
    implementationDate: Date,
    implementedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    // Linked revision
    linkedSettlement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payroll',
    },
    // Attachment
    document: {
      documentName: String,
      documentUrl: String,
    },
    // Notes & comments
    internalNotes: String,
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

salaryRevisionSchema.index({ tenantId: 1, employee: 1, effectiveDate: -1 });
salaryRevisionSchema.index({ tenantId: 1, approvalStatus: 1 });
salaryRevisionSchema.index({ tenantId: 1, effectiveDate: -1 });

module.exports = mongoose.model('SalaryRevision', salaryRevisionSchema);
