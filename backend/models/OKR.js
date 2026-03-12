const mongoose = require('mongoose');

const okrSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  manager: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  objective: { type: String, required: true }, // What we want to achieve
  description: String,
  period: { type: String, default: 'quarterly' },
  keyResults: [{
    title: { type: String, required: true },
    targetValue: { type: Number, default: 100 },
    currentValue: { type: Number, default: 0 },
    unit: { type: String, default: '%' },
    weight: { type: Number, min: 0, max: 100 },
    status: { type: String, enum: ['not-started', 'in-progress', 'on-track', 'at-risk', 'completed'], default: 'not-started' }
  }],
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  overallStatus: { type: String, enum: ['draft', 'active', 'completed', 'archived'], default: 'draft' },
  overallAchievement: { type: Number, min: 0, max: 100 },
  alignedWith: { type: mongoose.Schema.Types.ObjectId, ref: 'OKR' }, // Parent OKR alignment
  review: {
    comments: String,
    rating: { type: Number, min: 1, max: 5 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    reviewedAt: Date
  }
}, { timestamps: true });

module.exports = mongoose.model('OKR', okrSchema);
