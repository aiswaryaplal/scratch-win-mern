import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', required: true, index: true },
  batchId: { type: String, required: true, default: 'BATCH-001' },
  number: { type: String, required: true },
  resultType: { type: String, enum: ['WIN', 'LOSE'], required: true },
  giftId: { type: mongoose.Schema.Types.ObjectId, default: null },
  status: { type: String, enum: ['PENDING', 'REDEEMED', 'PROCESSED'], default: 'PENDING' },
  processedAt: { type: Date, default: null },
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true });
schema.index({ campaignId: 1, number: 1 }, { unique: true });
export default mongoose.model('ScratchNumber', schema);
