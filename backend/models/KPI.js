const mongoose = require('mongoose');

const kpiSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  manager: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  kpiName: { type: String, required: true },
  description: String,
  weight: { type: Number, min: 0, max: 100, required: true }, // Percentage weight
  targetValue: { type: mongoose.Schema.Types.Mixed, required: true }, // Could be number, string, etc.
  actualValue: mongoose.Schema.Types.Mixed,
  unit: String, // e.g., "units", "%", "count", etc.
  period: { type: String, enum: ['weekly', 'monthly', 'quarterly', 'yearly'], default: 'monthly' },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: { type: String, enum: ['not-started', 'in-progress', 'on-track', 'at-risk', 'completed'], default: 'not-started' },
  achievement: { type: Number, min: 0, max: 100 }, // Achievement percentage
  review: {
    comments: String,
    rating: { type: Number, min: 1, max: 5 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    reviewedAt: Date
  }
}, { timestamps: true });

module.exports = mongoose.model('KPI', kpiSchema);
