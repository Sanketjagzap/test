const mongoose = require('mongoose');

const skillMatrixSchema = new mongoose.Schema({
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant' },
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  // Skill details
  skillName: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['technical', 'soft-skill', 'domain', 'leadership', 'certification', 'language', 'tool'],
    default: 'technical'
  },
  proficiencyLevel: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced', 'expert'],
    default: 'beginner'
  },
  proficiencyScore: { type: Number, min: 1, max: 10, default: 1 },
  // Verification
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: { type: Date },
  isVerified: { type: Boolean, default: false },
  // Experience
  yearsOfExperience: { type: Number, default: 0 },
  lastUsed: { type: Date },
  // Training linkage
  linkedTraining: { type: mongoose.Schema.Types.ObjectId, ref: 'Training' },
  linkedCertification: { type: mongoose.Schema.Types.ObjectId, ref: 'Certification' },
  // Notes
  notes: { type: String },
  // Status
  status: {
    type: String,
    enum: ['active', 'outdated', 'learning'],
    default: 'active'
  }
}, {
  timestamps: true
});

skillMatrixSchema.index({ employee: 1, skillName: 1 }, { unique: true });
skillMatrixSchema.index({ tenantId: 1, category: 1 });
skillMatrixSchema.index({ tenantId: 1, skillName: 1 });

module.exports = mongoose.model('SkillMatrix', skillMatrixSchema);
