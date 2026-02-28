const mongoose = require('mongoose');

const performanceFeedbackSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  reviewer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  reviewerUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  // Review period
  period: {
    type: String,
    enum: ['monthly', 'quarterly', 'half-yearly', 'annual', 'ad-hoc'],
    default: 'quarterly'
  },
  periodLabel: { type: String }, // e.g., "Q1 2026", "Jan 2026"
  reviewMonth: { type: Number },
  reviewYear: { type: Number },
  // Ratings (1-5 scale)
  ratings: {
    productivity: { type: Number, min: 1, max: 5, default: 3 },
    quality: { type: Number, min: 1, max: 5, default: 3 },
    communication: { type: Number, min: 1, max: 5, default: 3 },
    teamwork: { type: Number, min: 1, max: 5, default: 3 },
    initiative: { type: Number, min: 1, max: 5, default: 3 },
    punctuality: { type: Number, min: 1, max: 5, default: 3 },
    leadership: { type: Number, min: 1, max: 5 },
    technicalSkills: { type: Number, min: 1, max: 5 }
  },
  overallRating: { type: Number, min: 1, max: 5 },
  // Detailed feedback
  strengths: { type: String },
  areasOfImprovement: { type: String },
  goals: { type: String },
  managerComments: { type: String },
  // Status
  status: {
    type: String,
    enum: ['draft', 'submitted', 'acknowledged'],
    default: 'draft'
  },
  acknowledgedAt: { type: Date },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' }
}, {
  timestamps: true
});

performanceFeedbackSchema.index({ employee: 1, reviewYear: 1, reviewMonth: 1 });
performanceFeedbackSchema.index({ reviewer: 1, status: 1 });

module.exports = mongoose.model('PerformanceFeedback', performanceFeedbackSchema);
