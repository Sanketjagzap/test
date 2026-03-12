const mongoose = require('mongoose');

const trainingSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    trainingName: {
      type: String,
      required: true,
      trim: true,
    },
    description: String,
    trainingType: {
      type: String,
      enum: [
        'MANDATORY_COMPLIANCE',
        'TECHNICAL',
        'SOFT_SKILLS',
        'ONBOARDING',
        'CERTIFICATION',
        'SAFETY',
        'CUSTOM',
      ],
      required: true,
    },
    // Provider info
    isInternal: { type: Boolean, default: false },
    externalProvider: String,
    trainingMode: {
      type: String,
      enum: ['CLASSROOM', 'ONLINE', 'HYBRID', 'WORKSHOP'],
      default: 'CLASSROOM',
    },
    // Dates
    trainingStartDate: Date,
    trainingEndDate: Date,
    duration: {
      value: Number,
      unit: {
        type: String,
        enum: ['HOURS', 'DAYS', 'WEEKS'],
      },
    },
    // Location
    location: String,
    // Trainer
    trainedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    // Eligibility & applicability
    applicableToDesignations: [String],
    applicableToDepartments: [mongoose.Schema.Types.ObjectId],
    applicableToGrades: [String],
    // Participants
    participants: [
      {
        employee: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Employee',
        },
        status: {
          type: String,
          enum: ['ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'ABSENT', 'FAILED'],
          default: 'ASSIGNED',
        },
        completionDate: Date,
        score: Number,
        remarks: String,
      },
    ],
    // Assessment
    hasAssessment: { type: Boolean, default: false },
    passingScore: Number,
    // Certification (if any)
    linkedCertification: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Certification',
    },
    certificateTemplate: String,
    // Renewal requirement
    requiresRenewal: { type: Boolean, default: false },
    renewalFrequency: {
      value: Number,
      unit: {
        type: String,
        enum: ['MONTHS', 'YEARS'],
      },
    },
    // Cost
    cost: Number,
    costPerParticipant: Number,
    // Status
    status: {
      type: String,
      enum: ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
      default: 'SCHEDULED',
    },
    maxParticipants: Number,
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

trainingSchema.index({ tenantId: 1, trainingStartDate: 1 });
trainingSchema.index({ tenantId: 1, status: 1 });
trainingSchema.index({ tenantId: 1, trainingType: 1 });

module.exports = mongoose.model('Training', trainingSchema);
