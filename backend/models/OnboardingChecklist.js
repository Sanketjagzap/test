const mongoose = require('mongoose');

const onboardingChecklistSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  checklistItems: [{
    task: { type: String, required: true }, // e.g., "ID Card Issued", "Equipment Allocation"
    category: { type: String, enum: ['documents', 'equipment', 'training', 'access', 'compliance', 'other'] },
    description: String,
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['pending', 'in-progress', 'completed', 'skipped'], default: 'pending' },
    completedDate: Date,
    completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    remarks: String
  }],
  overallStatus: { type: String, enum: ['pending', 'in-progress', 'completed'], default: 'pending' },
  startDate: { type: Date, required: true },
  targetCompletionDate: Date,
  completionDate: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('OnboardingChecklist', onboardingChecklistSchema);
