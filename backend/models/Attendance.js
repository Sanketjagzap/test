const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  date: { type: Date, required: true },
  checkIn: Date,
  checkOut: Date,
  status: { 
    type: String, 
    enum: ['present', 'absent', 'half-day', 'late', 'on-leave', 'holiday', 'week-off', 'wfh'],
    default: 'absent' 
  },
  workHours: { type: Number, default: 0 },
  overtime: { type: Number, default: 0 },
  lateMinutes: { type: Number, default: 0 },
  remarks: String,
  // For corrections
  correctionRequested: { type: Boolean, default: false },
  correctionStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  correctionRemark: String,
  // Geo location for WFH/Field
  location: {
    latitude: Number,
    longitude: Number,
    address: String
  }
}, { timestamps: true });

// Compound index for unique attendance per employee per day
attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
