const mongoose = require('mongoose');

const successionPlanSchema = new mongoose.Schema({
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant' },
  // Critical role
  position: { type: String, required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  currentHolder: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  // Risk assessment
  riskLevel: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  vacancyRisk: {
    type: String,
    enum: ['none', 'retirement', 'attrition', 'promotion', 'restructuring'],
    default: 'none'
  },
  expectedVacancyDate: { type: Date },
  // Successors
  successors: [{
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    readiness: {
      type: String,
      enum: ['ready-now', 'ready-1-year', 'ready-2-years', 'development-needed'],
      default: 'development-needed'
    },
    priority: { type: Number, default: 1 }, // 1 = top choice
    strengths: { type: String },
    developmentAreas: { type: String },
    developmentPlan: { type: String },
    // Assessments
    performanceScore: { type: Number, min: 1, max: 5 },
    potentialScore: { type: Number, min: 1, max: 5 },
    overallFit: { type: Number, min: 1, max: 100 },
    notes: { type: String }
  }],
  // Status
  status: {
    type: String,
    enum: ['active', 'archived', 'filled', 'review-needed'],
    default: 'active'
  },
  lastReviewedDate: { type: Date },
  nextReviewDate: { type: Date },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  notes: { type: String }
}, {
  timestamps: true
});

successionPlanSchema.index({ tenantId: 1, department: 1 });
successionPlanSchema.index({ tenantId: 1, status: 1 });
successionPlanSchema.index({ 'successors.employee': 1 });

module.exports = mongoose.model('SuccessionPlan', successionPlanSchema);
