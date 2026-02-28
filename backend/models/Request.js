const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  type: {
    type: String,
    enum: ['wfh', 'attendance-correction', 'document'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },

  // WFH fields
  wfhDate: Date,
  wfhEndDate: Date,         // for multi-day WFH
  wfhReason: String,

  // Attendance Correction fields
  correctionDate: Date,
  currentClockIn: String,    // what system recorded
  currentClockOut: String,
  correctClockIn: String,    // what employee wants
  correctClockOut: String,
  correctionReason: String,

  // Document Request fields
  documentType: {
    type: String,
    enum: ['experience-letter', 'employment-certificate', 'salary-certificate', 'bonafide-letter', 'noc', 'other']
  },
  documentDescription: String,

  // Common
  remarks: String,           // employee's note
  adminRemarks: String,      // HR/manager response
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  processedAt: Date
}, { timestamps: true });

module.exports = mongoose.model('Request', requestSchema);
