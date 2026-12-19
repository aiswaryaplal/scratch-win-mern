import mongoose from 'mongoose';
const giftSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  quantity: { type: Number, required: true, min: 0 },
  allocated: { type: Number, default: 0 },
  redeemed: { type: Number, default: 0 }
}, { _id: true });
const campaignSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  totalCards: { type: Number, required: true, min: 1 },
  winningCards: { type: Number, required: true, min: 0 },
  losingCards: { type: Number, required: true, min: 0 },
  gifts: [giftSchema],
  batchCount: { type: Number, default: 1 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
export default mongoose.model('Campaign', campaignSchema);
