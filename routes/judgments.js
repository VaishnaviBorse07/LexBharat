const express = require('express');
const router  = express.Router();
const Judgment = require('../models/Judgment');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { resummarizeJudgment, fetchAndSummarizeNews } = require('../services/aggregator');

// ── GET /api/judgments ──────────────────────────────────────────────
// Query params: court, area, q (text search), page, limit, sort, from, to
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { court, area, q, page = 1, limit = 20, sort = '-dateISO', from, to } = req.query;

    const filter = { isPublished: true };
    if (court) filter.court = court;
    if (area)  filter.area  = area;
    const { days } = req.query;
    if (days && days !== 'all') {
      filter.dateISO = filter.dateISO || {};
      filter.dateISO.$gte = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000);
    }
    if (from || to) {
      filter.dateISO = filter.dateISO || {};
      if (from) filter.dateISO.$gte = new Date(from);
      if (to)   filter.dateISO.$lte = new Date(to);
    }

    let queryBuilder;
    if (q) {
      filter.$text = { $search: q };
      queryBuilder = Judgment.find(filter, { score: { $meta: 'textScore' } })
        .sort({ score: { $meta: 'textScore' }, dateISO: -1 });
    } else {
      queryBuilder = Judgment.find(filter).sort(sort);
    }

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await Judgment.countDocuments(filter);
    const judgments = await queryBuilder.skip(skip).limit(Number(limit)).select('-__v');

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      count: judgments.length,
      data: judgments,
    });
  } catch (err) { next(err); }
});

// ── GET /api/judgments/featured ─────────────────────────────────────
router.get('/featured', async (req, res, next) => {
  try {
    const judgments = await Judgment.find({ isPublished: true, isFeatured: true })
      .sort('-dateISO').limit(8).select('-__v -holding');
    res.json({ success: true, count: judgments.length, data: judgments });
  } catch (err) { next(err); }
});

// ── GET /api/judgments/acts-index ───────────────────────────────────
// Returns { actRef: [{ judgmentId, title, court, date }] }
router.get('/acts-index', async (req, res, next) => {
  try {
    const { q } = req.query;
    const filter = { isPublished: true };
    if (q) filter.acts = { $regex: q, $options: 'i' };

    const judgments = await Judgment.find(filter)
      .select('judgmentId title court courtName date acts citation').lean();

    const index = {};
    judgments.forEach(j => {
      (j.acts || []).forEach(act => {
        if (!index[act]) index[act] = { totalCites: 0, judgments: [] };
        index[act].totalCites++;
        index[act].judgments.push({
          judgmentId: j.judgmentId,
          title: j.title,
          court: j.court,
          courtName: j.courtName,
          date: j.date,
          citation: j.citation,
        });
      });
    });

    const sorted = Object.entries(index)
      .sort((a, b) => b[1].totalCites - a[1].totalCites)
      .reduce((acc, [k, v]) => { acc[k] = v; return acc; }, {});

    res.json({ success: true, totalActs: Object.keys(sorted).length, data: sorted });
  } catch (err) { next(err); }
});

// ── GET /api/judgments/:id ──────────────────────────────────────────
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const judgment = await Judgment.findOne({
      $or: [{ judgmentId: req.params.id }, { _id: req.params.id.match(/^[a-f\d]{24}$/i) ? req.params.id : null }],
      isPublished: true,
    });
    if (!judgment) return res.status(404).json({ success: false, error: 'Judgment not found' });

    // Increment view count asynchronously
    judgment.incrementView().catch(() => {});

    res.json({ success: true, data: judgment });
  } catch (err) { next(err); }
});

// ── POST /api/judgments ─────────────────────────────────────────────
router.post('/', protect, authorize('editor', 'admin'), async (req, res, next) => {
  try {
    const judgment = await Judgment.create(req.body);
    res.status(201).json({ success: true, data: judgment });
  } catch (err) { next(err); }
});

// ── PUT /api/judgments/:id ──────────────────────────────────────────
router.put('/:id', protect, authorize('editor', 'admin'), async (req, res, next) => {
  try {
    const judgment = await Judgment.findOneAndUpdate(
      { judgmentId: req.params.id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!judgment) return res.status(404).json({ success: false, error: 'Judgment not found' });
    res.json({ success: true, data: judgment });
  } catch (err) { next(err); }
});

// ── DELETE /api/judgments/:id ───────────────────────────────────────
router.delete('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const judgment = await Judgment.findOneAndDelete({ judgmentId: req.params.id });
    if (!judgment) return res.status(404).json({ success: false, error: 'Judgment not found' });
    res.json({ success: true, message: 'Judgment deleted', data: {} });
  } catch (err) { next(err); }
});

// ── POST /api/judgments/:id/resummarize ──────────────────────────────────────
// Re-run DeepSeek AI on a saved judgment and update holding/significance/aiSummary
router.post('/:id/resummarize', protect, authorize('admin'), async (req, res, next) => {
  try {
    const judgment = await resummarizeJudgment(req.params.id);
    res.json({
      success: true,
      message: `AI summary regenerated for ${req.params.id}`,
      data: {
        holding:     judgment.holding,
        significance: judgment.significance,
        aiSummary:   judgment.aiSummary,
      },
    });
  } catch (err) { next(err); }
});

// ── POST /api/judgments/run-aggregator ───────────────────────────────────────
// Manually trigger a fresh IndiaKanoon fetch (admin only)
router.post('/run-aggregator', protect, authorize('admin'), async (req, res) => {
  // Run in background — don't await
  fetchAndSummarizeNews().catch(e => console.error('Manual aggregator error:', e.message));
  res.json({ success: true, message: 'Aggregator started in background. Check server logs.' });
});

module.exports = router;
