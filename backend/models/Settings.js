const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  // Organization Settings
  organization: {
    name: { type: String, default: 'Vanavya Technologies' },
    email: String,
    phone: String,
    website: String,
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
      country: { type: String, default: 'India' }
    },
    logo: String,
    gst: String,
    pan: String,
    cin: String
  },
  // Attendance Settings
  attendance: {
    shiftStartTime: { type: String, default: '09:00' },
    shiftEndTime: { type: String, default: '18:00' },
    graceTime: { type: Number, default: 15 }, // minutes
    halfDayHours: { type: Number, default: 4 },
    fullDayHours: { type: Number, default: 8 },
    overtimeRate: { type: Number, default: 1.5 }, // multiplier
    weeklyOff: { type: [String], default: ['Sunday'] },
    allowWFH: { type: Boolean, default: true },
    allowGeoTracking: { type: Boolean, default: false }
  },
  // Leave Settings
  leave: {
    casualLeave: { type: Number, default: 12 },
    sickLeave: { type: Number, default: 12 },
    earnedLeave: { type: Number, default: 15 },
    maternityLeave: { type: Number, default: 180 },
    paternityLeave: { type: Number, default: 15 },
    carryForwardLimit: { type: Number, default: 5 },
    encashmentAllowed: { type: Boolean, default: true },
    sandwichPolicy: { type: Boolean, default: true }, // Count weekends between leaves
    minLeaveForApproval: { type: Number, default: 3 } // Days requiring manager approval
  },
  // Payroll Settings
  payroll: {
    paymentDay: { type: Number, default: 1 }, // Day of month
    pfEnabled: { type: Boolean, default: true },
    pfPercentage: { type: Number, default: 12 },
    pfLimit: { type: Number, default: 15000 }, // Basic salary limit for PF
    esiEnabled: { type: Boolean, default: true },
    esiEmployeePercentage: { type: Number, default: 0.75 },
    esiEmployerPercentage: { type: Number, default: 3.25 },
    esiLimit: { type: Number, default: 21000 }, // Gross salary limit for ESI
    ptEnabled: { type: Boolean, default: true },
    ptAmount: { type: Number, default: 200 },
    tdsEnabled: { type: Boolean, default: true },
    currency: { type: String, default: 'INR' }
  },
  // Notification Settings
  notifications: {
    emailEnabled: { type: Boolean, default: true },
    smsEnabled: { type: Boolean, default: false },
    whatsappEnabled: { type: Boolean, default: false },
    leaveApprovalNotify: { type: Boolean, default: true },
    attendanceAlertNotify: { type: Boolean, default: true },
    payrollNotify: { type: Boolean, default: true },
    birthdayNotify: { type: Boolean, default: true }
  },
  // Holiday Calendar
  holidays: [{
    name: String,
    date: Date,
    type: { type: String, enum: ['national', 'regional', 'optional'], default: 'national' }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Settings', settingsSchema);
