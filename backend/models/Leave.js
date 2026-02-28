const mongoose = require('mongoose');

const leaveSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  leaveType: { 
    type: String, 
    enum: ['casual', 'sick', 'earned', 'unpaid', 'maternity', 'paternity', 'comp-off'],
    required: true 
  },
  fromDate: { type: Date, required: true },
  toDate: { type: Date, required: true },
  totalDays: { type: Number, required: true },
  reason: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['pending', 'approved', 'rejected', 'cancelled'],
    default: 'pending' 
  },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvalDate: Date,
  rejectionReason: String,
  // For half-day leaves
  isHalfDay: { type: Boolean, default: false },
  halfDayType: { type: String, enum: ['first-half', 'second-half'] },
  // Document attachment (medical certificate etc)
  attachment: String
}, { timestamps: true });

module.exports = mongoose.model('Leave', leaveSchema);
