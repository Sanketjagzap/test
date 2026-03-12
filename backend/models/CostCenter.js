const mongoose = require('mongoose');

const costCenterSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    costCenterCode: {
      type: String,
      required: true,
      unique: true,
    },
    costCenterName: {
      type: String,
      required: true,
      trim: true,
    },
    description: String,
    // Organization hierarchy
    parentCostCenter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CostCenter',
      sparse: true,
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
    },
    // Budget allocation
    budgetYear: Number,
    allocatedBudget: Number,
    spentAmount: { type: Number, default: 0 },
    remainingBudget: Number,
    // Manager
    costCenterManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
    },
    // Status
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'ARCHIVED'],
      default: 'ACTIVE',
    },
    // Employee count
    assignedEmployeeCount: { type: Number, default: 0 },
    // Financial reporting
    isRevenueCenter: { type: Boolean, default: false },
    revenueTarget: Number,
    actualRevenue: Number,
    // Approval routing (for expenses under this cost center)
    autoApprovalLimit: {
      type: Number,
      default: 5000,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

costCenterSchema.index({ tenantId: 1, costCenterCode: 1 });
costCenterSchema.index({ tenantId: 1, branch: 1 });
costCenterSchema.index({ tenantId: 1, status: 1 });

module.exports = mongoose.model('CostCenter', costCenterSchema);
