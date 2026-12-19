import { Router } from 'express';
import Campaign from '../models/Campaign.js';
import ScratchNumber from '../models/ScratchNumber.js';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import { auth, allow } from '../middleware/auth.js';
const router = Router();
router.use(auth, allow('ADMIN'));

// Cross-campaign transaction, daily and staff reporting.
router.get('/analytics/transactions', async (req, res, next) => {
  try {
    const { from, to, staffId, campaignId } = req.query;
    const match = {};
    if (from || to) { match.processedAt = {}; if (from) match.processedAt.$gte = new Date(`${from}T00:00:00.000Z`); if (to) match.processedAt.$lte = new Date(`${to}T23:59:59.999Z`); }
    if (staffId) match.staffId = staffId;
    if (campaignId) match.campaignId = campaignId;
    const transactions = await Transaction.find(match).sort({ processedAt: -1 }).limit(1000)
      .populate('staffId', 'name email').populate('campaignId', 'name');
    const daily = await Transaction.aggregate([
      { $match: match },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$processedAt' } }, processed: { $sum: 1 }, winning: { $sum: { $cond: [{ $eq: ['$resultType', 'WIN'] }, 1, 0] } }, losing: { $sum: { $cond: [{ $eq: ['$resultType', 'LOSE'] }, 1, 0] } } } },
      { $sort: { _id: -1 } }, { $limit: 90 }
    ]);
    const staff = await Transaction.aggregate([
      { $match: match }, { $group: { _id: '$staffId', processed: { $sum: 1 }, winning: { $sum: { $cond: [{ $eq: ['$resultType', 'WIN'] }, 1, 0] } }, losing: { $sum: { $cond: [{ $eq: ['$resultType', 'LOSE'] }, 1, 0] } } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } }, { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      { $project: { name: '$user.name', email: '$user.email', processed: 1, winning: 1, losing: 1 } }, { $sort: { processed: -1 } }
    ]);
    res.json({ transactions, daily, staff });
  } catch (e) { next(e); }
});
router.get('/:campaignId', async (req, res, next) => {
  try {
    const campaign = await Campaign.findById(req.params.campaignId);
    if (!campaign) return res.status(404).json({ message: 'Campaign not found' });
    const [total, pending, winning, losing, redeemed, nonWinningProcessed, transactions, staff] = await Promise.all([
      ScratchNumber.countDocuments({ campaignId: campaign._id }),
      ScratchNumber.countDocuments({ campaignId: campaign._id, status: 'PENDING' }),
      ScratchNumber.countDocuments({ campaignId: campaign._id, resultType: 'WIN' }),
      ScratchNumber.countDocuments({ campaignId: campaign._id, resultType: 'LOSE' }),
      ScratchNumber.countDocuments({ campaignId: campaign._id, status: 'REDEEMED' }),
      ScratchNumber.countDocuments({ campaignId: campaign._id, status: 'PROCESSED' }),
      Transaction.find({ campaignId: campaign._id }).sort({ processedAt: -1 }).limit(1000).populate('staffId', 'name email'),
      Transaction.aggregate([{ $match: { campaignId: campaign._id } }, { $group: { _id: '$staffId', processed: { $sum: 1 }, redeemed: { $sum: { $cond: [{ $eq: ['$resultType', 'WIN'] }, 1, 0] } } } }, { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } }, { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } }, { $project: { name: '$user.name', email: '$user.email', processed: 1, redeemed: 1 } }])
    ]);
    const gifts = campaign.gifts.map(g => ({ id: g._id, name: g.name, quantity: g.quantity, allocated: g.allocated, redeemed: g.redeemed, remaining: g.quantity - g.redeemed }));
    res.json({ total, pending, processed: redeemed + nonWinningProcessed, winning, losing, redeemed, nonWinningProcessed, totalGiftsDistributed: redeemed, gifts, transactions, staff });
  } catch (e) { next(e); }
});
export default router;
