const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    branchCode: {
      type: String,
      required: true,
      unique: true,
    },
    branchName: {
      type: String,
      required: true,
      trim: true,
    },
    description: String,
    // Address
    address: {
      street: String,
      city: {
        type: String,
        required: true,
      },
      state: {
        type: String,
        required: true,
      },
      zipCode: String,
      country: {
        type: String,
        default: 'India',
      },
    },
    // Contact info
    phoneNumber: String,
    email: String,
    // Operational details
    branchType: {
      type: String,
      enum: ['HEAD_OFFICE', 'REGIONAL_OFFICE', 'BRANCH', 'SERVICE_CENTER'],
      default: 'BRANCH',
    },
    // Manager
    branchManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
    },
    // HR Manager
    hrManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
    },
    // Holiday calendar for this branch
    holidayCalendar: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Holiday',
    },
    weeklyOffDay: {
      type: Number, // 0-6 (Sunday = 0)
      default: 0, // Sunday
    },
    // Geolocation
    geolocation: {
      latitude: Number,
      longitude: Number,
    },
    // Operating hours
    operatingHours: {
      openingTime: String, // HH:MM
      closingTime: String, // HH:MM
    },
    // Employee count
    headCount: { type: Number, default: 0 },
    // Bank details for payroll
    bankName: String,
    bankAccount: String,
    bankIFSC: String,
    bankBranch: String,
    // Status
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'ARCHIVED'],
      default: 'ACTIVE',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

branchSchema.index({ tenantId: 1, branchCode: 1 });
branchSchema.index({ tenantId: 1, status: 1 });
branchSchema.index({ tenantId: 1, branchType: 1 });

module.exports = mongoose.model('Branch', branchSchema);
