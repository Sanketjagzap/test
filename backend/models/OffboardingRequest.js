const mongoose = require('mongoose');

const offboardingRequestSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  resignationDate: { type: Date, required: true },
  lastWorkingDate: Date,
  noticePeriodDays: { type: Number, default: 30 },
  reason: String,
  status: { 
    type: String, 
    enum: ['initiated', 'approved', 'rejected', 'notice-period', 'completed'], 
    default: 'initiated' 
  },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvalDate: Date,
  rejectionReason: String,
  // Offboarding tasks
  offboardingTasks: [{
    task: String,
    category: { type: String, enum: ['asset-return', 'access-revocation', 'documentation', 'settlement', 'exit-interview'] },
    status: { type: String, enum: ['pending', 'completed', 'na'], default: 'pending' },
    completedDate: Date,
    remarks: String
  }],
  // Exit Interview
  exitInterview: {
    date: Date,
    interviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    feedback: String,
    rating: { type: Number, min: 1, max: 5 }
  },
  // Final Settlement
  fullAndFinalSettlement: {
    lastSalaryMonth: Number,
    lastSalaryYear: Number,
    outstandingBalance: { type: Number, default: 0 },
    gratuityAmount: { type: Number, default: 0 },
    settlementStatus: { type: String, enum: ['pending', 'processed', 'paid'], default: 'pending' },
    paidDate: Date,
    paidAmount: Number
  },
  // Documents
  relievingLetter: String, // File path
  experienceLetter: String, // File path
  settlementBreakup: String, // File path
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('OffboardingRequest', offboardingRequestSchema);
