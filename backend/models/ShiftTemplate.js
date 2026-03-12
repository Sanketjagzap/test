const mongoose = require('mongoose');

const shiftTemplateSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    shiftName: {
      type: String,
      required: true,
      trim: true,
    },
    shiftCode: {
      type: String,
      required: true,
      unique: true,
    },
    description: {
      type: String,
    },
    // Shift timing
    shiftType: {
      type: String,
      enum: ['FIXED', 'ROTATING', 'FLEXIBLE'],
      default: 'FIXED',
    },
    // For FIXED shifts
    checkInTime: {
      type: String, // HH:MM format
      required: true,
    },
    checkOutTime: {
      type: String, // HH:MM format
      required: true,
    },
    workingHours: {
      type: Number, // 8, 9, 10 etc
      default: 8,
    },
    // Grace period for late check-in
    lateGracePeriodMinutes: {
      type: Number,
      default: 5,
    },
    // Early checkout tolerance
    earlyCheckoutGraceMinutes: {
      type: Number,
      default: 5,
    },
    // Lunch break
    hasMandatoryLunch: { type: Boolean, default: true },
    mandatoryLunchDuration: {
      type: Number,
      default: 60, // minutes
    },
    lunchBreakStart: String, // HH:MM
    lunchBreakEnd: String, // HH:MM
    // Applicable days
    applicableDays: [
      {
        dayOfWeek: {
          type: Number, // 0-6 (Sun-Sat)
          required: true,
        },
        isWorkingDay: Boolean,
        checkInTime: String,
        checkOutTime: String,
      },
    ],
    // For ROTATING shifts
    rotationPattern: {
      type: String, // e.g., "Morning-Evening-Night"
      sparse: true,
    },
    rotationCycleDays: {
      type: Number,
      sparse: true,
    },
    // For FLEXIBLE shifts
    minHoursPerDay: {
      type: Number,
      sparse: true,
    },
    minHoursPerWeek: {
      type: Number,
      sparse: true,
    },
    // OT Policy for this shift
    overtimeAllowed: { type: Boolean, default: true },
    overtimeAfterHours: {
      type: Number,
      default: 8,
    },
    doublePayAfterHours: {
      type: Number,
      default: 10,
    },
    // Attendance rules
    requiresGeolocation: { type: Boolean, default: false },
    geofenceRadius: {
      type: Number, // meters
      default: 100,
    },
    requiresPhotography: { type: Boolean, default: false },
    // Status
    isDefault: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE'],
      default: 'ACTIVE',
    },
    // Assigned employees count
    assignedEmployeeCount: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

shiftTemplateSchema.index({ tenantId: 1, status: 1 });
shiftTemplateSchema.index({ tenantId: 1, shiftCode: 1 });

module.exports = mongoose.model('ShiftTemplate', shiftTemplateSchema);
