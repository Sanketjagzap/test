const mongoose = require('mongoose');

const attendancePolicySchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    // Basic details
    name: {
      type: String,
      required: true,
    },
    code: {
      type: String,
      unique: true,
      sparse: true,
    },
    description: String,
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'DRAFT'],
      default: 'ACTIVE',
    },
    // Applicability
    applicableToGrades: [String], // If empty, applies to all
    applicableToDepartments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
      },
    ],
    applicableEmployeeTypes: [String], // Permanent, Contract, etc.
    effectiveFrom: Date,
    effectiveTo: Date,
    // Working days and hours
    workingDaysPerWeek: {
      type: [Number], // 0=Sunday, 1=Monday, ..., 6=Saturday
      default: [1, 2, 3, 4, 5], // Mon-Fri
    },
    workingHoursPerDay: {
      type: Number,
      default: 8,
    },
    // Check-in / Check-out
    defaultCheckInTime: {
      type: String, // HH:MM format
      default: '09:00',
    },
    defaultCheckOutTime: {
      type: String,
      default: '18:00',
    },
    // Late arrival grace period
    lateGracePeriod: {
      type: Number,
      default: 15, // Minutes
    },
    // Actions after grace period
    lateAttendanceAction: {
      type: String,
      enum: ['MARK_PRESENT', 'MARK_HALF_DAY', 'MARK_ABSENT', 'DEDUCT_FROM_LEAVE'],
      default: 'MARK_HALF_DAY',
    },
    // Early departure grace period
    earlyDepartureGrace: {
      type: Number,
      default: 15,
    },
    earlyDepartureAction: {
      type: String,
      enum: ['MARK_PRESENT', 'MARK_HALF_DAY', 'MARK_ABSENT'],
      default: 'MARK_PRESENT',
    },
    // Absenteeism rules
    consecutiveAbsenceDays: {
      type: Number,
      default: 3, // Days before action is triggered
    },
    absenteeismAction: {
      type: String,
      enum: ['WARNING', 'SUSPENSION', 'TERMINATION', 'SALARY_DEDUCTION'],
      default: 'WARNING',
    },
    salaryDeductionPercentage: {
      type: Number,
      default: 0, // If salary deduction action
    },
    // Mandatory attendance day
    mandatoryPresenceDate: [String], // Dates when 100% attendance mandatory
    // Biometric/Location
    biometricCheckRequired: {
      type: Boolean,
      default: false,
    },
    geoFencingRequired: {
      type: Boolean,
      default: false,
    },
    officeGeoFenceRadius: {
      type: Number,
      default: 100, // Meters
    },
    // Shift flexibility
    shiftSwapAllowed: {
      type: Boolean,
      default: false,
    },
    swapApprovalRequired: {
      type: Boolean,
      default: true,
    },
    // Remote/WFH policies
    workFromHomeAllowed: {
      type: Boolean,
      default: false,
    },
    wfhPercentagePerMonth: {
      type: Number,
      default: 0, // Percentage of days
    },
    wfhApprovalRequired: {
      type: Boolean,
      default: true,
    },
    // Leaves deduction on absence
    deductLeaveOnAbsence: {
      type: Boolean,
      default: true,
    },
    leaveTypeToDeduct: {
      type: String, // CASUAL, SICK, etc.
      default: 'CASUAL',
    },
    // Late remediation
    lateRedemption: {
      allowed: { type: Boolean, default: false },
      maxRedemptionMinutes: { type: Number, default: 120 }, // Minutes per week
      redemptionRule: String, // "2_hours_late_=_30_min_early" or similar
    },
    // Overtime policies
    overtimeAllowed: {
      type: Boolean,
      default: true,
    },
    overtimeCompOffAllowed: {
      type: Boolean,
      default: true,
    },
    overtimePayMultiplier: {
      type: Number,
      default: 1.5, // 1.5x salary
    },
    maxOvertimePerDay: {
      type: Number,
      default: 4, // Hours
    },
    maxOvertimePerWeek: {
      type: Number,
      default: 20,
    },
    // Roster/Shift assignment
    requiresRosterPlanning: {
      type: Boolean,
      default: false,
    },
    rosterPlanDaysInAdvance: {
      type: Number,
      default: 30,
    },
    // Compliance and rules
    treatHolidayAsPresent: {
      type: Boolean,
      default: true,
    },
    treatWeeklyOffAsPresent: {
      type: Boolean,
      default: true,
    },
    // Compensation leave/Comp-off
    compOffEligible: {
      type: Boolean,
      default: true,
    },
    compOffValidityDays: {
      type: Number,
      default: 180,
    },
    // Notifications and alerts
    notifyManagerLateArrival: {
      type: Boolean,
      default: false,
    },
    notifyHRAbsenteeism: {
      type: Boolean,
      default: true,
    },
    // Metadata
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    modifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

attendancePolicySchema.index({ tenantId: 1, status: 1 });
attendancePolicySchema.index({ tenantId: 1, applicableToGrades: 1 });

module.exports = mongoose.model('AttendancePolicy', attendancePolicySchema);
