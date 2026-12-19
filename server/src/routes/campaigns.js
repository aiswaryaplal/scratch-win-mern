import { Router } from 'express';
import mongoose from 'mongoose';
import Campaign from '../models/Campaign.js';
import ScratchNumber from '../models/ScratchNumber.js';
import { auth, allow } from '../middleware/auth.js';
import { shuffle, makeNumbers } from '../utils/generateCards.js';
const router = Router();
router.use(auth, allow('ADMIN'));

router.get('/', async (_req, res, next) => {
  try { res.json(await Campaign.find().sort({ createdAt: -1 })); } catch (e) { next(e); }
});
router.post('/', async (req, res, next) => {
  try {
    const { name, totalCards, winningCards, gifts = [] } = req.body;
    const total = Number(totalCards), wins = Number(winningCards);
    if (!name?.trim() || !Number.isInteger(total) || !Number.isInteger(wins) || total < 1 || wins < 0 || wins > total)
      return res.status(400).json({ message: 'Enter a campaign name and valid total/winning card counts.' });
    const cleanGifts = gifts.map(g => ({ name: String(g.name || '').trim(), quantity: Number(g.quantity) }))
      .filter(g => g.name && Number.isInteger(g.quantity) && g.quantity > 0);
    if (wins > 0 && cleanGifts.reduce((s, g) => s + g.quantity, 0) < wins)
      return res.status(400).json({ message: 'Gift quantities must cover all winning cards.' });
    if (wins === 0 && cleanGifts.length) return res.status(400).json({ message: 'Remove gifts when there are no winning cards.' });
    const campaign = await Campaign.create({ name: name.trim(), totalCards: total, winningCards: wins, losingCards: total - wins, gifts: cleanGifts, createdBy: req.user._id });
    const ids = cleanGifts.flatMap((g, gi) => Array.from({ length: g.quantity }, () => gi));
    const giftOrder = shuffle(ids).slice(0, wins);
    const results = shuffle([...Array(wins).fill('WIN'), ...Array(total - wins).fill('LOSE')]);
    const numbers = makeNumbers(total);
    const cards = results.map((resultType, i) => {
      const gi = resultType === 'WIN' ? giftOrder.pop() : null;
      return { campaignId: campaign._id, batchId: 'BATCH-001', number: numbers[i], resultType,
        giftId: gi === null ? null : campaign.gifts[gi]._id, status: 'PENDING' };
    });
    await ScratchNumber.insertMany(cards, { ordered: true });
    campaign.gifts.forEach(g => { g.allocated = cards.filter(c => String(c.giftId) === String(g._id)).length; });
    await campaign.save();
    res.status(201).json({ campaign, generatedCards: cards.length });
  } catch (e) { next(e); }
});
router.get('/:id/cards', async (req, res, next) => {
  try {
    const { status, resultType, search = '' } = req.query;
    const filter = { campaignId: req.params.id };
    if (status) filter.status = status;
    if (resultType) filter.resultType = resultType;
    if (search) filter.number = { $regex: search, $options: 'i' };
    const cards = await ScratchNumber.find(filter).sort({ number: 1 }).limit(1000);
    res.json(cards);
  } catch (e) { next(e); }
});
router.post('/:id/batches', async (req, res, next) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) return res.status(404).json({ message: 'Campaign not found' });
    const total = Number(req.body.totalCards), wins = Number(req.body.winningCards);
    const gifts = (req.body.gifts || []).map(g => ({ name: String(g.name || '').trim(), quantity: Number(g.quantity) }))
      .filter(g => g.name && Number.isInteger(g.quantity) && g.quantity > 0);
    if (!Number.isInteger(total) || total < 1 || !Number.isInteger(wins) || wins < 0 || wins > total)
      return res.status(400).json({ message: 'Invalid batch card counts' });
    if (wins && gifts.reduce((s, g) => s + g.quantity, 0) < wins) return res.status(400).json({ message: 'Batch gift quantities must cover winning cards' });
    const existing = await ScratchNumber.countDocuments({ campaignId: campaign._id });
    if (existing + total > 999) return res.status(400).json({ message: 'Maximum 999 cards per campaign in this version' });
    for (const g of gifts) campaign.gifts.push({ ...g, allocated: 0, redeemed: 0 });
    campaign.totalCards += total; campaign.winningCards += wins; campaign.losingCards += total - wins; campaign.batchCount += 1;
    await campaign.save();
    const batchId = `BATCH-${String(campaign.batchCount).padStart(3, '0')}`;
    const giftIndexes = gifts.flatMap((g, i) => Array.from({ length: g.quantity }, () => campaign.gifts.length - gifts.length + i));
    const giftOrder = shuffle(giftIndexes).slice(0, wins);
    const results = shuffle([...Array(wins).fill('WIN'), ...Array(total - wins).fill('LOSE')]);
    const numbers = makeNumbers(total).map(n => String(Number(n) + existing).padStart(3, '0'));
    const cards = results.map((resultType, i) => {
      const gi = resultType === 'WIN' ? giftOrder.pop() : null;
      return { campaignId: campaign._id, batchId, number: numbers[i], resultType,
        giftId: gi === null ? null : campaign.gifts[gi]._id, status: 'PENDING' };
    });
    await ScratchNumber.insertMany(cards);
    campaign.gifts.forEach(g => { g.allocated = cards.filter(c => String(c.giftId) === String(g._id)).length + (g.allocated || 0); });
    await campaign.save();
    res.status(201).json({ campaign, generatedCards: cards.length, batchId });
  } catch (e) { next(e); }
});
export default router;
