const mongoose = require('mongoose');

const probationTrackingSchema = new mongoose.Schema(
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
    probationStartDate: {
      type: Date,
      required: true,
    },
    probationEndDate: {
      type: Date,
      required: true,
    },
    probationDurationMonths: {
      type: Number,
      default: 3,
    },
    // Extended probation
    isExtended: { type: Boolean, default: false },
    extensionReason: String,
    extensionDuration: Number, // months
    newProbationEndDate: Date,
    extensionApprovedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    extensionApprovalDate: Date,
    // Performance tracking
    performanceRatings: [
      {
        month: Number,
        year: Number,
        rating: {
          type: Number,
          min: 1,
          max: 5,
        },
        feedback: String,
        ratedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        ratingDate: Date,
      },
    ],
    // Confirmation details
    confirmationStatus: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'EXTENDED', 'TERMINATED', 'ON_HOLD'],
      default: 'PENDING',
      index: true,
    },
    confirmationDate: Date,
    confirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    confirmationComments: String,
    // Termination during probation
    terminationReason: String,
    terminatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    terminationDate: Date,
    // Evaluation meetings
    evaluationMeetings: [
      {
        meetingDate: Date,
        evaluator: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        topics: [String],
        feedback: String,
        recommendations: [String],
        nextMeetingDate: Date,
      },
    ],
    // Linked documents
    documents: [
      {
        documentName: String,
        documentUrl: String,
        uploadDate: Date,
        uploadedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
      },
    ],
    // Status
    status: {
      type: String,
      enum: ['ACTIVE', 'COMPLETED', 'EXTENDED', 'TERMINATED'],
      default: 'ACTIVE',
    },
  },
  { timestamps: true }
);

probationTrackingSchema.index({ tenantId: 1, employee: 1 });
probationTrackingSchema.index({ tenantId: 1, confirmationStatus: 1 });
probationTrackingSchema.index({ probationEndDate: 1 }); // For upcoming confirmations

module.exports = mongoose.model('ProbationTracking', probationTrackingSchema);
