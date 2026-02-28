const mongoose = require('mongoose');

const expenseClaimSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  claimNumber: {
    type: String,
    unique: true,
    sparse: true
  },
  title: {
    type: String,
    required: [true, 'Claim title is required'],
    trim: true
  },
  claimType: {
    type: String,
    enum: ['travel', 'food', 'internet', 'phone', 'medical', 'accommodation', 'transport', 'office-supplies', 'training', 'other'],
    required: [true, 'Claim type is required']
  },
  description: {
    type: String,
    trim: true
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [1, 'Amount must be at least 1']
  },
  currency: {
    type: String,
    default: 'INR'
  },
  billDate: {
    type: Date,
    required: [true, 'Bill date is required']
  },
  billNumber: {
    type: String,
    trim: true
  },
  // Multiple bills/receipts can be attached
  attachments: [{
    fileName: String,
    fileUrl: String,
    fileType: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  // Status flow: draft -> pending -> manager-approved -> hr-approved -> paid / rejected at any stage
  status: {
    type: String,
    enum: ['draft', 'pending', 'manager-approved', 'hr-approved', 'rejected', 'paid'],
    default: 'pending'
  },
  // Manager approval stage
  managerApproval: {
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt: Date,
    remarks: String
  },
  // HR approval stage
  hrApproval: {
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt: Date,
    remarks: String
  },
  // Payroll integration
  payrollAdjustment: {
    isLinked: { type: Boolean, default: false },
    payrollId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payroll' },
    payrollMonth: Number,
    payrollYear: Number,
    paidOn: Date
  },
  // Rejection details
  rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  rejectionReason: String,
  rejectedAt: Date,
  // Metadata
  submittedAt: Date,
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' }
}, {
  timestamps: true
});

// Auto-generate claim number before save
expenseClaimSchema.pre('save', async function(next) {
  if (!this.claimNumber) {
    const count = await mongoose.model('ExpenseClaim').countDocuments();
    const year = new Date().getFullYear().toString().slice(-2);
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    this.claimNumber = `EXP-${year}${month}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

// Indexes for common queries
expenseClaimSchema.index({ employee: 1, status: 1 });
expenseClaimSchema.index({ status: 1, createdAt: -1 });
expenseClaimSchema.index({ department: 1, status: 1 });

module.exports = mongoose.model('ExpenseClaim', expenseClaimSchema);
