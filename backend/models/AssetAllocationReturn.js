const mongoose = require('mongoose');

const assetAllocationReturnSchema = new mongoose.Schema({
  asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  allocationDate: { type: Date, required: true },
  returnDate: Date,
  returnStatus: { 
    type: String, 
    enum: ['allocated', 'return-requested', 'return-pending', 'returned', 'missing'], 
    default: 'allocated' 
  },
  returnedCondition: { type: String, enum: ['new', 'good', 'fair', 'poor', 'damaged'] },
  returnedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  acceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  accumulatedDepreciation: { type: Number, default: 0 },
  depreciationRate: { type: Number, default: 0 }, // Annual depreciation percentage
  comments: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('AssetAllocationReturn', assetAllocationReturnSchema);
