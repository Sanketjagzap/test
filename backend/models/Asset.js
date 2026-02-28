const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  // ─── Asset Basic Info ─────────────────────────────────────────────
  assetCode: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  category: {
    type: String,
    required: true,
    enum: ['laptop', 'desktop', 'phone', 'tablet', 'id-card', 'access-card', 'monitor', 'keyboard', 'mouse', 'headset', 'charger', 'bag', 'furniture', 'vehicle', 'other']
  },
  brand: { type: String, default: '' },
  model: { type: String, default: '' },
  serialNumber: { type: String, default: '' },
  description: { type: String, default: '' },

  // ─── Purchase Info ────────────────────────────────────────────────
  purchaseDate: Date,
  purchasePrice: { type: Number, default: 0 },
  vendor: { type: String, default: '' },
  invoiceNumber: { type: String, default: '' },

  // ─── Warranty / AMC ──────────────────────────────────────────────
  warrantyExpiry: Date,
  amcExpiry: Date,
  amcVendor: { type: String, default: '' },

  // ─── Allocation ──────────────────────────────────────────────────
  status: {
    type: String,
    enum: ['available', 'allocated', 'in-repair', 'disposed', 'lost'],
    default: 'available'
  },
  allocatedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
  allocatedDate: Date,
  expectedReturnDate: Date,

  // ─── Allocation History ──────────────────────────────────────────
  allocationHistory: [{
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    employeeName: String,
    allocatedDate: Date,
    returnedDate: Date,
    condition: { type: String, enum: ['good', 'damaged', 'fair'], default: 'good' },
    remarks: { type: String, default: '' }
  }],

  // ─── Condition ───────────────────────────────────────────────────
  condition: { type: String, enum: ['new', 'good', 'fair', 'poor', 'damaged'], default: 'new' },
  location: { type: String, default: '' },
  notes: { type: String, default: '' }

}, { timestamps: true });

// Auto-generate asset code before save
assetSchema.pre('save', async function(next) {
  if (!this.assetCode || this.isNew) {
    const count = await mongoose.model('Asset').countDocuments();
    this.assetCode = `AST-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Asset', assetSchema);
