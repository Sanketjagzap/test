const mongoose = require('mongoose');

const tenantSchema = new mongoose.Schema(
  {
    tenantId: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    phone: {
      type: String,
    },
    // Organization Details
    organizationType: {
      type: String,
      enum: ['Private', 'Public', 'Government', 'NGO', 'Startup'],
      default: 'Private',
    },
    industry: {
      type: String,
      enum: [
        'IT',
        'ITES',
        'Healthcare',
        'Finance',
        'Manufacturing',
        'Retail',
        'Hospitality',
        'Education',
        'Logistics',
        'Other',
      ],
    },
    registrationNumber: {
      type: String,
    },
    taxId: {
      type: String,
    },
    // Address
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String,
    },
    // Configuration
    fiscalYearStart: {
      type: Number,
      default: 4, // April (1-12 for month)
    },
    currency: {
      type: String,
      default: 'INR',
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
    },
    // Feature Flags
    features: {
      multiLocation: { type: Boolean, default: false },
      multiDepartment: { type: Boolean, default: true },
      advancedLeavePolicy: { type: Boolean, default: false },
      performanceManagement: { type: Boolean, default: false },
      learningAndDevelopment: { type: Boolean, default: false },
      expenseManagement: { type: Boolean, default: false },
      assetManagement: { type: Boolean, default: false },
      benefitsManagement: { type: Boolean, default: false },
    },
    // Admin Contact
    adminEmail: {
      type: String,
      required: true,
    },
    adminPhone: {
      type: String,
    },
    // Integration Settings
    integrations: {
      emailProvider: {
        provider: String, // 'smtp', 'sendgrid', 'mailgun'
        config: mongoose.Schema.Types.Mixed,
      },
      smsProvider: {
        provider: String, // 'twilio', 'nexmo'
        config: mongoose.Schema.Types.Mixed,
      },
      paymentGateway: {
        provider: String,
        config: mongoose.Schema.Types.Mixed,
      },
    },
    // Subscription
    subscriptionStatus: {
      type: String,
      enum: ['TRIAL', 'ACTIVE', 'SUSPENDED', 'CANCELLED'],
      default: 'TRIAL',
    },
    subscriptionPlan: {
      type: String,
      enum: ['FREE', 'STARTER', 'PROFESSIONAL', 'ENTERPRISE'],
      default: 'FREE',
    },
    subscriptionEndDate: {
      type: Date,
    },
    // Employee Limit
    maxEmployees: {
      type: Number,
      default: 100,
    },
    currentEmployeeCount: {
      type: Number,
      default: 0,
    },
    // Status
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'ARCHIVED'],
      default: 'ACTIVE',
      index: true,
    },
    isApproved: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

tenantSchema.index({ status: 1, createdAt: -1 });
tenantSchema.index({ subscriptionStatus: 1 });

module.exports = mongoose.model('Tenant', tenantSchema);
