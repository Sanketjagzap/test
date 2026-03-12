const mongoose = require('mongoose');

const bankTransferFileSchema = new mongoose.Schema({
  payrollRun: { type: mongoose.Schema.Types.ObjectId, ref: 'Payroll' },
  month: { type: Number, required: true },
  year: { type: Number, required: true },
  fileFormat: { type: String, enum: ['NEFT', 'RTGS', 'IMPS'], default: 'NEFT' },
  fileName: String,
  filePath: String,
  totalRecords: Number,
  totalAmount: Number,
  
  paymentDetails: [{
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    employeeName: String,
    bankAccountNumber: String,
    ifscCode: String,
    bankName: String,
    amount: Number,
    transactionId: String,
    status: { type: String, enum: ['pending', 'submitted', 'processed', 'failed'], default: 'pending' }
  }],
  
  status: { type: String, enum: ['draft', 'generated', 'submitted', 'processed', 'failed'], default: 'draft' },
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  generatedAt: Date,
  submittedAt: Date,
  processedAt: Date,
  remarks: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('BankTransferFile', bankTransferFileSchema);
