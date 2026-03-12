const mongoose = require('mongoose');

const punchExceptionSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  date: { type: Date, required: true },
  type: { type: String, enum: ['missed-punch', 'duplicate-punch', 'late-checkin', 'early-checkout', 'mismatch'], required: true },
  description: String,
  expectedCheckIn: Date,
  expectedCheckOut: Date,
  actualCheckIn: Date,
  actualCheckOut: Date,
  proposedAction: String,
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'auto-corrected'], default: 'pending' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvalDate: Date,
  remarks: String,
  attachments: [String] // File paths for supporting documents
}, { timestamps: true });

module.exports = mongoose.model('PunchException', punchExceptionSchema);
