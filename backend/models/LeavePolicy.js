const mongoose = require('mongoose');

const leavePolicySchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  leaveType: { 
    type: String, 
    enum: ['casual', 'sick', 'earned', 'unpaid', 'maternity', 'paternity', 'comp-off'],
    required: true 
  },
  maxDaysPerYear: { type: Number, required: true },
  minDaysPerRequest: { type: Number, default: 0.5 },
  maxDaysPerRequest: { type: Number },
  maxDaysPerMonth: { type: Number },
  carryForwardLimit: { type: Number, default: 0 },
  encashmentAllowed: { type: Boolean, default: false },
  encashmentAmount: { type: Number }, // Per day
  requiresAttachment: { type: Boolean, default: false },
  applicableEmployees: {
    byDesignation: [String],
    byGrade: [String],
    byDepartment: [mongoose.Schema.Types.ObjectId],
    all: { type: Boolean, default: false }
  },
  // Sandwich leave policy: consecutive leaves cannot exceed specified days
  sandwichLeaveMax: { type: Number },
  // Blackout dates when leave cannot be applied
  blackoutDates: [Date],
  // Gender-specific leaves (maternity/paternity)
  applicableGender: { type: String, enum: ['all', 'male', 'female'] },
  minExperienceMonths: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('LeavePolicy', leavePolicySchema);
