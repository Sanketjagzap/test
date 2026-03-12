const mongoose = require('mongoose');

const appraisalCycleSchema = new mongoose.Schema({
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant' },
  // Cycle info
  name: { type: String, required: true }, // e.g., "FY 2025-26 Annual Appraisal"
  type: {
    type: String,
    enum: ['annual', 'half-yearly', 'quarterly', 'probation', 'ad-hoc'],
    default: 'annual'
  },
  period: {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true }
  },
  // Status
  status: {
    type: String,
    enum: ['draft', 'active', 'self-review', 'manager-review', 'hr-review', 'calibration', 'completed', 'cancelled'],
    default: 'draft'
  },
  // Deadlines
  selfReviewDeadline: { type: Date },
  managerReviewDeadline: { type: Date },
  hrReviewDeadline: { type: Date },
  calibrationDeadline: { type: Date },
  // Configuration
  ratingScale: { type: Number, default: 5 }, // 1-5 scale
  includeGoals: { type: Boolean, default: true },
  include360Feedback: { type: Boolean, default: false },
  includeSkillAssessment: { type: Boolean, default: false },
  // Weightage
  weightage: {
    goals: { type: Number, default: 40 },
    competencies: { type: Number, default: 30 },
    values: { type: Number, default: 15 },
    feedback360: { type: Number, default: 15 }
  },
  // Applicable to
  applicableDepartments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Department' }],
  applicableDesignations: [{ type: String }],
  excludeEmployees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Employee' }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  notes: { type: String }
}, {
  timestamps: true
});

// Individual appraisal record per employee per cycle
const appraisalRecordSchema = new mongoose.Schema({
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant' },
  cycle: { type: mongoose.Schema.Types.ObjectId, ref: 'AppraisalCycle', required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  manager: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  // Self Review
  selfReview: {
    goalRating: { type: Number, min: 1, max: 5 },
    competencyRating: { type: Number, min: 1, max: 5 },
    achievements: { type: String },
    challenges: { type: String },
    developmentNeeds: { type: String },
    careerAspirations: { type: String },
    comments: { type: String },
    submittedAt: { type: Date }
  },
  // Manager Review
  managerReview: {
    goalRating: { type: Number, min: 1, max: 5 },
    competencyRating: { type: Number, min: 1, max: 5 },
    strengths: { type: String },
    areasOfImprovement: { type: String },
    promotionRecommendation: {
      type: String,
      enum: ['not-recommended', 'consider', 'strongly-recommend'],
      default: 'not-recommended'
    },
    incrementRecommendation: { type: Number }, // percentage
    comments: { type: String },
    submittedAt: { type: Date }
  },
  // HR Review (calibration)
  hrReview: {
    finalRating: { type: Number, min: 1, max: 5 },
    calibratedRating: { type: Number, min: 1, max: 5 },
    promotionDecision: {
      type: String,
      enum: ['no', 'deferred', 'approved'],
      default: 'no'
    },
    incrementPercentage: { type: Number },
    comments: { type: String },
    submittedAt: { type: Date }
  },
  // Computed scores
  overallRating: { type: Number, min: 1, max: 5 },
  performanceBand: {
    type: String,
    enum: ['outstanding', 'exceeds-expectations', 'meets-expectations', 'needs-improvement', 'unsatisfactory']
  },
  // Status
  status: {
    type: String,
    enum: ['pending', 'self-review', 'manager-review', 'hr-review', 'completed', 'acknowledged'],
    default: 'pending'
  },
  acknowledgedAt: { type: Date },
  acknowledgedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  // Linked
  linkedPromotionRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'PromotionRequest' },
  linkedSalaryRevision: { type: mongoose.Schema.Types.ObjectId, ref: 'SalaryRevision' }
}, {
  timestamps: true
});

appraisalCycleSchema.index({ tenantId: 1, status: 1 });
appraisalRecordSchema.index({ tenantId: 1, cycle: 1, employee: 1 }, { unique: true });
appraisalRecordSchema.index({ employee: 1, status: 1 });
appraisalRecordSchema.index({ manager: 1, status: 1 });

const AppraisalCycle = mongoose.model('AppraisalCycle', appraisalCycleSchema);
const AppraisalRecord = mongoose.model('AppraisalRecord', appraisalRecordSchema);

module.exports = { AppraisalCycle, AppraisalRecord };
