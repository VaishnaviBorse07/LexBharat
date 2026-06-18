const express  = require('express');
const router   = express.Router();
const Judgment = require('../models/Judgment');
const Article  = require('../models/Article');
const { Act }  = require('../models/models');

// ── GET /api/search?q=...&type=all|judgments|articles|acts ──────────
router.get('/', async (req, res, next) => {
  try {
    const { q, type = 'all', limit = 5 } = req.query;
    if (!q || q.trim().length < 2) {
      return res.status(400).json({ success: false, error: 'Search query must be at least 2 characters' });
    }

    const n = Number(limit);
    const results = { query: q, type };

    const runJudgments = ['all', 'judgments'].includes(type);
    const runArticles  = ['all', 'articles'].includes(type);
    const runActs      = ['all', 'acts'].includes(type);

    const [judgments, articles, acts] = await Promise.all([
      runJudgments
        ? Judgment.find({ isPublished: true, $text: { $search: q } }, { score: { $meta: 'textScore' } })
            .sort({ score: { $meta: 'textScore' } })
            .limit(n)
            .select('judgmentId title court courtName date citation area')
        : [],
      runArticles
        ? Article.find({ isPublished: true, $text: { $search: q } }, { score: { $meta: 'textScore' } })
            .sort({ score: { $meta: 'textScore' } })
            .limit(n)
            .select('title slug category excerpt author publishedAt readTime')
        : [],
      runActs
        ? Act.find({ $text: { $search: q } }, { score: { $meta: 'textScore' } })
            .sort({ score: { $meta: 'textScore' } })
            .limit(n)
            .select('title shortTitle year category indiaCodeUrl')
        : [],
    ]);

    results.judgments = judgments;
    results.articles  = articles;
    results.acts      = acts;
    results.total     = judgments.length + articles.length + acts.length;

    res.json({ success: true, data: results });
  } catch (err) { next(err); }
});

// ── GET /api/search/autocomplete?q=... ─────────────────────────────
// Fast prefix search on titles only — for search-as-you-type
router.get('/autocomplete', async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) return res.json({ success: true, data: [] });

    const regex = new RegExp(q, 'i');
    const [judgments, articles] = await Promise.all([
      Judgment.find({ isPublished: true, title: regex }).limit(4).select('judgmentId title court').lean(),
      Article.find({ isPublished: true, title: regex }).limit(3).select('title slug category').lean(),
    ]);

    const suggestions = [
      ...judgments.map(j => ({ type: 'judgment', id: j.judgmentId, label: j.title, sub: j.court })),
      ...articles.map(a => ({ type: 'article', id: a.slug, label: a.title, sub: a.category })),
    ];

    res.json({ success: true, data: suggestions });
  } catch (err) { next(err); }
});

module.exports = router;
