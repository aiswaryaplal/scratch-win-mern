import { Router } from 'express';
import Campaign from '../models/Campaign.js';
import ScratchNumber from '../models/ScratchNumber.js';
import Transaction from '../models/Transaction.js';
import { auth, allow } from '../middleware/auth.js';
const router = Router();
router.use(auth, allow('COUNTER'));
router.get('/campaigns', async (_req, res, next) => {
  try { res.json(await Campaign.find().select('name totalCards winningCards losingCards')); } catch (e) { next(e); }
});
router.post('/check', async (req, res, next) => {
  try {
    const { campaignId, number } = req.body;
    const card = await ScratchNumber.findOne({ campaignId, number: String(number || '').trim().padStart(3, '0') });
    if (!card) return res.status(404).json({ message: 'Number not found in this campaign. Check the card number.' });
    const campaign = await Campaign.findById(campaignId);
    const gift = card.giftId ? campaign.gifts.id(card.giftId) : null;
    res.json({ card: { id: card._id, number: card.number, resultType: card.resultType, status: card.status },
      gift: gift ? { id: gift._id, name: gift.name } : null });
  } catch (e) { next(e); }
});
router.post('/process', async (req, res, next) => {
  try {
    const { campaignId, number } = req.body;
    const normalized = String(number || '').trim().padStart(3, '0');
    const card = await ScratchNumber.findOne({ campaignId, number: normalized });
    if (!card) return res.status(404).json({ message: 'Scratch number not found' });
    if (card.status !== 'PENDING') return res.status(409).json({ message: `This card is already ${card.status.toLowerCase()}. No second processing is allowed.` });
    const campaign = await Campaign.findById(campaignId);
    if (!campaign) return res.status(404).json({ message: 'Campaign not found' });
    const gift = card.giftId ? campaign.gifts.id(card.giftId) : null;
    if (card.resultType === 'WIN' && !gift) return res.status(409).json({ message: 'Gift assignment is missing. Ask admin to check this card.' });

    // Conditional atomic update: only one counter can move this card out of PENDING.
    const newStatus = card.resultType === 'WIN' ? 'REDEEMED' : 'PROCESSED';
    const updated = await ScratchNumber.findOneAndUpdate(
      { _id: card._id, status: 'PENDING' },
      { $set: { status: newStatus, processedAt: new Date(), processedBy: req.user._id } },
      { new: true }
    );
    console.log('CARD ID:', card._id);
console.log('UPDATED CARD:', updated);
    if (!updated) return res.status(409).json({ message: 'This card was just processed by another staff member.' });

    try {
      await Transaction.create({ campaignId, scratchNumberId: updated._id, number: updated.number,
        resultType: updated.resultType, giftName: gift?.name || null, staffId: req.user._id });
      if (gift) {
        const giftDoc = campaign.gifts.id(gift._id);
        giftDoc.redeemed += 1;
        await campaign.save();
      }
    } catch (err) {
      // Restore pending status if transaction persistence fails.
      await ScratchNumber.updateOne({ _id: updated._id, status: newStatus }, { $set: { status: 'PENDING', processedAt: null, processedBy: null } });
      throw err;
    }
    res.json({ message: updated.resultType === 'WIN' ? 'Gift redemption recorded successfully.' : 'Non-winning card processed successfully.',
      status: newStatus, number: updated.number, gift: gift?.name || null });
  } catch (e) { next(e); }
});
export default router;
