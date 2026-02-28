const mongoose = require('mongoose');

const payrollSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  month: { type: Number, required: true }, // 1-12
  year: { type: Number, required: true },
  // Earnings
  basicSalary: { type: Number, default: 0 },
  hra: { type: Number, default: 0 },
  conveyanceAllowance: { type: Number, default: 0 },
  medicalAllowance: { type: Number, default: 0 },
  specialAllowance: { type: Number, default: 0 },
  overtimePay: { type: Number, default: 0 },
  bonus: { type: Number, default: 0 },
  otherEarnings: { type: Number, default: 0 },
  grossEarnings: { type: Number, default: 0 },
  // Deductions
  pf: { type: Number, default: 0 }, // Provident Fund (12% of basic)
  esi: { type: Number, default: 0 }, // ESI (0.75% for employee)
  professionalTax: { type: Number, default: 0 }, // State wise (typically 200)
  tds: { type: Number, default: 0 }, // Tax Deducted at Source
  loanDeduction: { type: Number, default: 0 },
  lop: { type: Number, default: 0 }, // Loss of Pay
  otherDeductions: { type: Number, default: 0 },
  totalDeductions: { type: Number, default: 0 },
  // Net Pay
  netSalary: { type: Number, default: 0 },
  // Attendance Summary for this month
  workingDays: { type: Number, default: 0 },
  presentDays: { type: Number, default: 0 },
  absentDays: { type: Number, default: 0 },
  leavesTaken: { type: Number, default: 0 },
  lopDays: { type: Number, default: 0 },
  overtimeHours: { type: Number, default: 0 },
  // Status
  status: { 
    type: String, 
    enum: ['draft', 'processed', 'approved', 'paid'],
    default: 'draft' 
  },
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  processedAt: Date,
  paidAt: Date,
  paymentMode: { type: String, enum: ['bank-transfer', 'cheque', 'cash'], default: 'bank-transfer' },
  transactionId: String,
  remarks: String
}, { timestamps: true });

// Compound index for unique payroll per employee per month
payrollSchema.index({ employee: 1, month: 1, year: 1 }, { unique: true });

// Calculate before save
payrollSchema.pre('save', function(next) {
  this.grossEarnings = this.basicSalary + this.hra + this.conveyanceAllowance + 
    this.medicalAllowance + this.specialAllowance + this.overtimePay + 
    this.bonus + this.otherEarnings;
  
  this.totalDeductions = this.pf + this.esi + this.professionalTax + 
    this.tds + this.loanDeduction + this.lop + this.otherDeductions;
  
  this.netSalary = this.grossEarnings - this.totalDeductions;
  next();
});

module.exports = mongoose.model('Payroll', payrollSchema);
