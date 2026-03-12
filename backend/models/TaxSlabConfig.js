const mongoose = require('mongoose');

const taxSlabConfigSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    financialYear: {
      type: String, // e.g., "2023-2024"
      required: true,
    },
    // TDS Configuration
    tds: {
      slabs: [
        {
          minAmount: Number,
          maxAmount: Number,
          taxRate: Number, // percentage
          order: Number,
        },
      ],
      standardDeduction: {
        type: Number,
        default: 250000,
      },
      surcharge: {
        applicableAbove: Number, // 1000000000 (1 Cr)
        rate: Number, // 15
      },
      healthEducationCess: {
        rate: Number, // 4
        applicableOn: String, // "taxAfterSurcharge"
      },
    },
    // PF Configuration
    pf: {
      employeeContributionRate: {
        type: Number,
        default: 12,
      },
      employerContributionRate: {
        type: Number,
        default: 12,
      },
      pensionContributionRate: {
        type: Number,
        default: 8.33,
      },
      adminChargeRate: {
        type: Number,
        default: 0.5,
      },
      insuranceChargeRate: {
        type: Number,
        default: 0.3,
      },
    },
    // ESI Configuration
    esi: {
      employeeContributionRate: {
        type: Number,
        default: 0.75,
      },
      employerContributionRate: {
        type: Number,
        default: 3.25,
      },
      salaryLimit: {
        type: Number,
        default: 21000,
      },
      applicability: {
        type: String,
        enum: ['MANDATORY', 'VOLUNTARY'],
        default: 'MANDATORY',
      },
    },
    // Professional Tax Configuration (State-wise)
    professionalTax: [
      {
        state: {
          type: String,
          required: true,
        },
        slabs: [
          {
            minAmount: Number,
            maxAmount: Number,
            taxAmount: Number,
          },
        ],
      },
    ],
    // Deduction Configuration
    deductions: {
      section80C: Number, // LIC, PPF, etc.
      section80D: Number, // Medical insurance
      section80E: Number, // Education loan interest
      section80G: Number, // Donations
      section80TTA: Number, // Bank interest
    },
    // Version tracking
    version: {
      type: Number,
      default: 1,
    },
    isActive: { type: Boolean, default: true },
    effectiveFrom: Date,
    effectiveTo: Date,
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvalDate: Date,
  },
  { timestamps: true }
);

taxSlabConfigSchema.index({ tenantId: 1, financialYear: 1, isActive: 1 });
taxSlabConfigSchema.index({ tenantId: 1, effectiveFrom: 1 });

module.exports = mongoose.model('TaxSlabConfig', taxSlabConfigSchema);
