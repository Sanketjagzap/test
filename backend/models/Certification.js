const mongoose = require('mongoose');

const certificationSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    certificationName: {
      type: String,
      required: true,
      trim: true,
    },
    certificationCode: {
      type: String,
      required: true,
      unique: true,
    },
    description: String,
    // Issuing body
    issuingBody: String,
    // Validity
    validityMonths: {
      type: Number,
      default: 36, // 3 years typically
    },
    requiresRenewal: { type: Boolean, default: true },
    // Mandatory for whom
    applicableToDesignations: [String],
    applicableToDepartments: [mongoose.Schema.Types.ObjectId],
    applicableToGrades: [String],
    // Related training
    linkedTraining: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Training',
      },
    ],
    // Cost
    examinationFee: Number,
    renewalFee: Number,
    // Status
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'DEPRECATED'],
      default: 'ACTIVE',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

certificationSchema.index({ tenantId: 1, certificationCode: 1 });
certificationSchema.index({ tenantId: 1, status: 1 });

module.exports = mongoose.model('Certification', certificationSchema);
