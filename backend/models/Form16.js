const mongoose = require('mongoose');

const form16Schema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  financialYear: { type: String, required: true }, // e.g., "2023-24"
  assessmentYear: { type: String, required: true }, // e.g., "2024"
  
  // Part A - Employee Information
  pan: String,
  employeeName: String,
  fatherName: String,
  dateOfBirth: Date,
  employerName: String,
  
  // Part B - Salary Details (Annual)
  grossSalary: Number,
  basicSalary: Number,
  hra: Number,
  conveyanceAllowance: Number,
  medicalAllowance: Number,
  otherAllowances: Number,
  totalEarnings: Number,
  
  // Deductions
  standardDeduction: Number,
  otherDeductions: Number,
  totalDeductions: Number,
  
  // Tax Details
  grossTotalIncome: Number,
  pfContribution: Number,
  lpgAllowance: Number,
  lifeInsurancePremium: Number,
  otherSection80CDeductions: Number,
  total80CDeductions: Number,
  
  taxableIncome: Number,
  incomeTax: Number,
  surcharge: Number,
  healthAndEducationCess: Number,
  totalTax: Number,
  
  // Half-year details
  halves: [{
    halfPeriod: { type: String, enum: ['April-Sep', 'Oct-Mar'] },
    salary: Number,
    tax: Number
  }],
  
  generatedDate: Date,
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  fileUrl: String, // PDF file path
  status: { type: String, enum: ['draft', 'generated', 'verified', 'sent'], default: 'draft' },
  sentDate: Date,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Form16', form16Schema);
