import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', required: true },
  scratchNumberId: { type: mongoose.Schema.Types.ObjectId, ref: 'ScratchNumber', required: true, unique: true },
  number: { type: String, required: true },
  resultType: { type: String, enum: ['WIN', 'LOSE'], required: true },
  giftName: { type: String, default: null },
  staffId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  processedAt: { type: Date, default: Date.now }
}, { timestamps: true });
export default mongoose.model('Transaction', schema);
