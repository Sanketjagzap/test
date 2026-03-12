const mongoose = require('mongoose');

const holidaySchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    holidayName: {
      type: String,
      required: true,
      trim: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    holidayType: {
      type: String,
      enum: [
        'NATIONAL',
        'REGIONAL',
        'RELIGIOUS',
        'OPTIONAL',
        'RESTRICTED',
        'WEEKLY_OFF',
      ],
      default: 'NATIONAL',
    },
    // Applicability
    applicableTo: {
      type: String,
      enum: ['ALL', 'SPECIFIC_BRANCHES', 'SPECIFIC_DEPARTMENTS'],
      default: 'ALL',
    },
    applicableBranches: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Branch',
      },
    ],
    applicableDepartments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
      },
    ],
    // For optional holidays
    isOptional: { type: Boolean, default: false },
    maxEmployeesCanTake: Number,
    employeesTookLeave: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
      },
    ],
    // Description
    description: String,
    // Year
    year: {
      type: Number,
      required: true,
      index: true,
    },
    // Status
    status: {
      type: String,
      enum: ['ACTIVE', 'CANCELLED'],
      default: 'ACTIVE',
    },
    cancellationReason: String,
    // Compensatory work day (if applicable)
    compensatoryDate: Date,
    isCompensatory: { type: Boolean, default: false },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

holidaySchema.index({ tenantId: 1, year: 1 });
holidaySchema.index({ tenantId: 1, date: 1 });
holidaySchema.index({ tenantId: 1, applicableTo: 1 });

module.exports = mongoose.model('Holiday', holidaySchema);
