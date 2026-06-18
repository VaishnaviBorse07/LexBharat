// ─────────────────────────────────────────────────────────────────────────────
//  routes/content.js — Articles, Events, Deadlines, Acts
// ─────────────────────────────────────────────────────────────────────────────
const express  = require('express');
const router   = express.Router();
const Article  = require('../models/Article');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

// GET /api/articles
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { category, q, page = 1, limit = 12, featured } = req.query;
    const filter = { isPublished: true };
    if (category) filter.category = category;
    if (featured === 'true') filter.isFeatured = true;
    if (q) filter.$text = { $search: q };

    const total   = await Article.countDocuments(filter);
    const articles = await Article.find(filter)
      .sort(q ? { score: { $meta: 'textScore' } } : '-publishedAt')
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .select('-content -__v')
      .populate('relatedJudgments', 'judgmentId title court date');

    res.json({ success: true, total, page: Number(page), pages: Math.ceil(total / Number(limit)), data: articles });
  } catch (err) { next(err); }
});

// GET /api/articles/:slug
router.get('/:slug', optionalAuth, async (req, res, next) => {
  try {
    const article = await Article.findOne({ slug: req.params.slug, isPublished: true })
      .populate('relatedJudgments', 'judgmentId title court date citation');
    if (!article) return res.status(404).json({ success: false, error: 'Article not found' });
    article.viewCount++;
    await article.save({ validateBeforeSave: false });
    res.json({ success: true, data: article });
  } catch (err) { next(err); }
});

// POST /api/articles
router.post('/', protect, authorize('editor', 'admin'), async (req, res, next) => {
  try {
    const article = await Article.create(req.body);
    res.status(201).json({ success: true, data: article });
  } catch (err) { next(err); }
});

// PUT /api/articles/:slug
router.put('/:slug', protect, authorize('editor', 'admin'), async (req, res, next) => {
  try {
    const article = await Article.findOneAndUpdate({ slug: req.params.slug }, req.body, { new: true, runValidators: true });
    if (!article) return res.status(404).json({ success: false, error: 'Article not found' });
    res.json({ success: true, data: article });
  } catch (err) { next(err); }
});

// DELETE /api/articles/:slug
router.delete('/:slug', protect, authorize('admin'), async (req, res, next) => {
  try {
    await Article.findOneAndDelete({ slug: req.params.slug });
    res.json({ success: true, data: {} });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────────────────────
//  routes/events.js
// ─────────────────────────────────────────────────────────────────────────────
const evRouter  = express.Router();
const { Event } = require('../models/models');

// GET /api/events  (upcoming by default)
evRouter.get('/', async (req, res, next) => {
  try {
    const { type, past = 'false', limit = 10 } = req.query;
    const now = new Date();
    const filter = {
      isPublished: true,
      eventDate: past === 'true' ? { $lt: now } : { $gte: now },
    };
    if (type) filter.type = type;
    const events = await Event.find(filter)
      .sort(past === 'true' ? '-eventDate' : 'eventDate')
      .limit(Number(limit));
    res.json({ success: true, count: events.length, data: events });
  } catch (err) { next(err); }
});

// POST /api/events
evRouter.post('/', protect, authorize('editor', 'admin'), async (req, res, next) => {
  try {
    const event = await Event.create(req.body);
    res.status(201).json({ success: true, data: event });
  } catch (err) { next(err); }
});

// PUT /api/events/:id
evRouter.put('/:id', protect, authorize('editor', 'admin'), async (req, res, next) => {
  try {
    const event = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!event) return res.status(404).json({ success: false, error: 'Event not found' });
    res.json({ success: true, data: event });
  } catch (err) { next(err); }
});

// DELETE /api/events/:id
evRouter.delete('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    res.json({ success: true, data: {} });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────────────────────
//  routes/deadlines.js
// ─────────────────────────────────────────────────────────────────────────────
const dlRouter   = express.Router();
const { Deadline } = require('../models/models');

// GET /api/deadlines
dlRouter.get('/', async (req, res, next) => {
  try {
    const { category, urgency, days = 120 } = req.query;
    const now     = new Date();
    const cutoff  = new Date(now.getTime() + Number(days) * 86400000);
    const filter  = { isActive: true, dueDate: { $gte: now, $lte: cutoff } };
    if (category) filter.category = category;
    if (urgency)  filter.urgency  = urgency;
    const deadlines = await Deadline.find(filter).sort('dueDate');
    // Add daysAhead computed field
    const data = deadlines.map(d => ({
      ...d.toObject(),
      daysAhead: Math.ceil((d.dueDate - now) / 86400000),
    }));
    res.json({ success: true, count: data.length, data });
  } catch (err) { next(err); }
});

// POST /api/deadlines
dlRouter.post('/', protect, authorize('editor', 'admin'), async (req, res, next) => {
  try {
    const dl = await Deadline.create(req.body);
    res.status(201).json({ success: true, data: dl });
  } catch (err) { next(err); }
});

// PUT /api/deadlines/:id
dlRouter.put('/:id', protect, authorize('editor', 'admin'), async (req, res, next) => {
  try {
    const dl = await Deadline.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!dl) return res.status(404).json({ success: false, error: 'Deadline not found' });
    res.json({ success: true, data: dl });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────────────────────
//  routes/acts.js
// ─────────────────────────────────────────────────────────────────────────────
const actRouter = express.Router();
const { Act }   = require('../models/models');

// GET /api/acts
actRouter.get('/', async (req, res, next) => {
  try {
    const { category, year, q, featured, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (year)     filter.year     = Number(year);
    if (featured === 'true') filter.isFeatured = true;
    if (q) filter.$text = { $search: q };

    const acts = await Act.find(filter)
      .sort(q ? { score: { $meta: 'textScore' } } : '-year')
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .select('-sections -__v'); // exclude sections in list view

    const total = await Act.countDocuments(filter);
    res.json({ success: true, total, data: acts });
  } catch (err) { next(err); }
});

// GET /api/acts/:id  (includes sections)
actRouter.get('/:id', async (req, res, next) => {
  try {
    const act = await Act.findById(req.params.id);
    if (!act) return res.status(404).json({ success: false, error: 'Act not found' });
    res.json({ success: true, data: act });
  } catch (err) { next(err); }
});

// POST /api/acts
actRouter.post('/', protect, authorize('editor', 'admin'), async (req, res, next) => {
  try {
    const act = await Act.create(req.body);
    res.status(201).json({ success: true, data: act });
  } catch (err) { next(err); }
});

// PUT /api/acts/:id
actRouter.put('/:id', protect, authorize('editor', 'admin'), async (req, res, next) => {
  try {
    const act = await Act.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!act) return res.status(404).json({ success: false, error: 'Act not found' });
    res.json({ success: true, data: act });
  } catch (err) { next(err); }
});

module.exports = { articleRouter: router, evRouter, dlRouter, actRouter };
