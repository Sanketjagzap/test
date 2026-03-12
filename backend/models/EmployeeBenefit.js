const mongoose = require('mongoose');

const employeeBenefitSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    benefit: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Benefit',
      required: true,
    },
    benefitName: String,
    benefitType: String,
    // Enrollment details
    enrollmentDate: {
      type: Date,
      required: true,
    },
    enrollmentStatus: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'CANCELLED'],
      default: 'ACTIVE',
      index: true,
    },
    // Coverage details
    coverageType: {
      type: String,
      enum: ['INDIVIDUAL', 'FAMILY', 'DEPENDENT'],
    },
    dependents: [
      {
        name: String,
        relation: String, // Spouse, Child, Parent
        dateOfBirth: Date,
        aadhar: String,
        coveredUnder: Boolean,
      },
    ],
    // Premium/Cost
    monthlyPremium: Number,
    employeeContribution: Number,
    employerContribution: Number,
    totalCost: Number,
    // Coverage period
    coverageStartDate: Date,
    coverageEndDate: Date,
    renewalDate: Date,
    // Claims
    claimsAvailed: [
      {
        claimNumber: String,
        claimDate: Date,
        claimAmount: Number,
        status: String,
      },
    ],
    totalClaimsAvailed: {
      type: Number,
      default: 0,
    },
    remainingBalance: Number,
    // Approval
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvalDate: Date,
    // Deductions
    deductFromPayroll: { type: Boolean, default: true },
    // Status
    status: {
      type: String,
      enum: ['PENDING', 'ACTIVE', 'EXPIRED', 'TERMINATED'],
      default: 'PENDING',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

employeeBenefitSchema.index({ tenantId: 1, employee: 1 });
employeeBenefitSchema.index({ tenantId: 1, enrollmentStatus: 1 });
employeeBenefitSchema.index({ renewalDate: 1 }); // For renewal tracking

module.exports = mongoose.model('EmployeeBenefit', employeeBenefitSchema);
