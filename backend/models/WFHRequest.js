const mongoose = require('mongoose');

const wfhRequestSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  requestType: {
    type: String,
    enum: ['wfh', 'attendance-correction'],
    required: true
  },
  // WFH fields
  fromDate: { type: Date },
  toDate: { type: Date },
  totalDays: { type: Number, default: 1 },
  wfhReason: { type: String },
  // Attendance correction fields
  correctionDate: { type: Date },
  originalCheckIn: { type: Date },
  originalCheckOut: { type: Date },
  correctedCheckIn: { type: Date },
  correctedCheckOut: { type: Date },
  correctedStatus: {
    type: String,
    enum: ['present', 'half-day', 'late', 'wfh', 'on-leave']
  },
  correctionReason: { type: String },
  // Attendance record reference (for corrections)
  attendanceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Attendance' },
  // Approval
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvalDate: { type: Date },
  approvalRemarks: { type: String },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' }
}, {
  timestamps: true
});

wfhRequestSchema.index({ employee: 1, status: 1 });
wfhRequestSchema.index({ status: 1, requestType: 1 });
wfhRequestSchema.index({ department: 1, status: 1 });

module.exports = mongoose.model('WFHRequest', wfhRequestSchema);
