const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['leave', 'attendance', 'payroll', 'employee', 'system', 'alert'], 
    default: 'system' 
  },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // For specific user notifications
  forRole: { type: String, enum: ['admin', 'hr', 'manager', 'employee', 'all'], default: 'all' },
  isRead: { type: Boolean, default: false },
  link: String, // Optional link to navigate to
  metadata: mongoose.Schema.Types.Mixed // Additional data
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
