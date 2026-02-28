const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  employeeCode: { type: String, required: true, unique: true },

  // ─── 1. Personal Details ───────────────────────────────────────────
  firstName: { type: String, required: true },
  middleName: { type: String, default: '' },
  lastName: { type: String, required: true },
  email: { type: String, required: true, unique: true },       // Official email
  personalEmail: { type: String, default: '' },                  // Personal email
  phone: { type: String, required: true },
  dateOfBirth: Date,
  gender: { type: String, enum: ['male', 'female', 'other'] },

  // Present Address
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    country: { type: String, default: 'India' }
  },
  // Permanent Address (if different from present)
  permanentAddress: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    country: { type: String, default: 'India' }
  },
  sameAsPresent: { type: Boolean, default: true },

  // Emergency Contact
  emergencyContact: {
    name: String,
    relation: String,
    phone: String
  },

  // ─── 2. Identity Details (Encrypted in production) ─────────────────
  aadhaar: String,
  pan: String,

  // ─── 3. Bank Details ───────────────────────────────────────────────
  bankDetails: {
    accountNumber: String,
    ifscCode: String,
    bankName: String,
    branch: String,
    accountHolderName: String
  },

  // ─── 4. Employment Details ─────────────────────────────────────────
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  designation: { type: String, required: true },
  grade: String,
  reportingManager: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  joiningDate: { type: Date, required: true },
  employmentType: { type: String, enum: ['full-time', 'part-time', 'contract', 'intern'], default: 'full-time' },
  probationPeriod: { type: Number, default: 6 },  // in months
  confirmationDate: Date,
  status: { type: String, enum: ['active', 'on-notice', 'exited', 'probation'], default: 'active' },

  // Shift & Location
  shift: { type: String, default: 'General' },
  branch: String,

  // ─── 5. Salary ─────────────────────────────────────────────────────
  ctc: { type: Number, default: 0 },
  basicSalary: { type: Number, default: 0 },
  hra: { type: Number, default: 0 },
  allowances: { type: Number, default: 0 },

  // ─── 6. Leave Balances ─────────────────────────────────────────────
  leaveBalance: {
    casual: { type: Number, default: 12 },
    sick: { type: Number, default: 12 },
    earned: { type: Number, default: 15 },
    unpaid: { type: Number, default: 0 }
  },

  // ─── 7. Documents ──────────────────────────────────────────────────
  documents: [{
    name: String,
    type: { type: String, enum: [
      'offer-letter', 'appointment-letter', 'aadhaar', 'pan-card',
      'educational-certificate', 'experience-letter', 'address-proof',
      'photo', 'other'
    ]},
    url: String,
    uploadedAt: { type: Date, default: Date.now }
  }],

  profileImage: String,

  // ─── 8. Additional / Optional Fields ───────────────────────────────
  bloodGroup: { type: String, enum: ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], default: '' },
  maritalStatus: { type: String, enum: ['', 'single', 'married', 'divorced', 'widowed'], default: '' },
  fatherName: { type: String, default: '' },
  motherName: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Employee', employeeSchema);
