const mongoose = require('mongoose');

const benefitSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Benefit name is required'],
    trim: true
  },
  benefitType: {
    type: String,
    enum: ['health-insurance', 'life-insurance', 'dental', 'vision', 'provident-fund', 'gratuity', 'meal-allowance', 'transport-allowance', 'mobile-allowance', 'internet-allowance', 'gym-membership', 'education-allowance', 'other'],
    required: [true, 'Benefit type is required']
  },
  description: {
    type: String,
    trim: true
  },
  // Eligibility by grade (from Employee.grade)
  eligibleGrades: [{
    type: String,
    trim: true
  }],
  // If empty, available to all departments
  eligibleDepartments: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department'
  }],
  // Insurance/benefit details
  provider: {
    name: String,
    policyNumber: String,
    contactInfo: String,
    website: String
  },
  coverage: {
    type: { type: String, enum: ['individual', 'family', 'individual+spouse', 'individual+children'], default: 'individual' },
    sumInsured: Number,
    premium: Number,
    premiumFrequency: { type: String, enum: ['monthly', 'quarterly', 'annually'], default: 'annually' },
    employeeContribution: { type: Number, default: 0 },
    employerContribution: { type: Number, default: 0 }
  },
  // Monetary benefit amount (for allowances)
  amount: {
    type: Number,
    default: 0
  },
  frequency: {
    type: String,
    enum: ['one-time', 'monthly', 'quarterly', 'annually'],
    default: 'monthly'
  },
  // Validity
  effectiveFrom: Date,
  effectiveTo: Date,
  isActive: {
    type: Boolean,
    default: true
  },
  // Employee enrollments
  enrollments: [{
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    enrolledAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['active', 'opted-out', 'expired'], default: 'active' },
    nomineeDetails: {
      name: String,
      relationship: String,
      contact: String
    }
  }]
}, {
  timestamps: true
});

benefitSchema.index({ benefitType: 1, isActive: 1 });
benefitSchema.index({ 'enrollments.employee': 1 });

module.exports = mongoose.model('Benefit', benefitSchema);
