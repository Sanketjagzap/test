const mongoose = require('mongoose');

const complianceCalculationSchema = new mongoose.Schema({
  payroll: { type: mongoose.Schema.Types.ObjectId, ref: 'Payroll', required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  month: { type: Number, required: true },
  year: { type: Number, required: true },
  
  // PF Calculation (Provident Fund - 12% of basic)
  pfCalculation: {
    applicableSalary: Number,
    employeeContribution: Number, // 12% of basic
    employerContribution: Number, // 12% of basic
    pensionContribution: Number, // 8.33% of employee contribution
    totalPFAmount: Number
  },
  
  // ESI Calculation (Employee State Insurance - 0.75% for employee, 3.25% for employer)
  esiCalculation: {
    applicableSalary: Number,
    employeeContribution: Number, // 0.75%
    employerContribution: Number, // 3.25%
    totalESIAmount: Number
  },
  
  // Professional Tax (State-wise)
  ptCalculation: {
    state: String,
    applicableSalary: Number,
    amount: Number,
    slabApplied: String
  },
  
  // TDS Calculation (Annual basis, monthly deduction)
  tdsCalculation: {
    financialYear: String,
    ctc: Number,
    basicDeduction: { type: Number, default: 250000 }, // Standard deduction India
    taxableIncome: Number,
    taxableAmount: Number,
    monthlyTDS: Number,
    cumulativeTDS: Number
  },
  
  // Income Tax Slabs
  incomeSlabs: [{
    slabRange: String,
    rate: Number,
    tax: Number
  }],
  
  // Surcharge and Cess
  surcharge: Number,
  healthAndEducationCess: Number,
  
  totalDeductible: Number,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('ComplianceCalculation', complianceCalculationSchema);
