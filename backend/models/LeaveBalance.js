const mongoose = require('mongoose');

const leaveBalanceSchema = new mongoose.Schema(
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
    leavePolicy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeavePolicy',
      required: true,
    },
    leaveType: {
      type: String,
      required: true,
      index: true,
    },
    financialYear: {
      type: String, // "2024-2025" format
      required: true,
      index: true,
    },
    // Current balance
    totalAllocated: {
      type: Number,
      default: 0,
    },
    totalUsed: {
      type: Number,
      default: 0,
    },
    totalApproved: {
      type: Number,
      default: 0,
    },
    totalPending: {
      type: Number,
      default: 0,
    },
    totalRejected: {
      type: Number,
      default: 0,
    },
    // Calculated balance
    availableBalance: {
      type: Number,
      default: 0,
    },
    // Carry forward details
    carriedForwardDays: {
      type: Number,
      default: 0,
    },
    carriedForwardExpiryDate: Date,
    // Encashment tracking
    encashedDays: {
      type: Number,
      default: 0,
    },
    // Deduction tracking
    deductedDays: {
      type: Number,
      default: 0,
    },
    // Monthly breakdown (for accrual type leaves)
    monthlyAccrual: [
      {
        month: Number, // 1-12
        accrued: Number,
        used: Number,
      },
    ],
    // Leave usage details
    leaveUsageHistory: [
      {
        leaveRequestId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Leave',
        },
        fromDate: Date,
        toDate: Date,
        days: Number,
        status: String, // APPROVED, PENDING, REJECTED
        approvalDate: Date,
      },
    ],
    // Restrictions tracking
    sandwichLeaveUsedMonths: [String], // Months when sandwich leave used
    consecutiveAbsenceWarnings: {
      type: Number,
      default: 0,
    },
    // Last updated info
    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    lastUpdatedReason: String,
    // Probation status
    underProbation: {
      type: Boolean,
      default: false,
    },
    probationEndDate: Date,
    // Lock status (frozen after probation or year end)
    isLocked: {
      type: Boolean,
      default: false,
    },
    lockedDate: Date,
    lockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

leaveBalanceSchema.index({ tenantId: 1, employee: 1, financialYear: 1 });
leaveBalanceSchema.index({ tenantId: 1, leaveType: 1 });
leaveBalanceSchema.index({ tenantId: 1, isLocked: 1 });

module.exports = mongoose.model('LeaveBalance', leaveBalanceSchema);
