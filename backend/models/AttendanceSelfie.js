const mongoose = require('mongoose');

const attendanceSelfieSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  date: { type: Date, required: true },
  type: { type: String, enum: ['check-in', 'check-out'], required: true },
  selfieImagePath: { type: String, required: true },
  latitude: Number,
  longitude: Number,
  geofenceVerified: { type: Boolean, default: false },
  timestamp: { type: Date, default: Date.now },
  verified: { type: Boolean, default: false },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: Date
}, { timestamps: true });

module.exports = mongoose.model('AttendanceSelfie', attendanceSelfieSchema);
