/**
 * routes/ai.js
 * AI-powered judgment summarizer powered by DeepSeek.
 *
 * Endpoints:
 *   POST   /api/ai/summarize/:judgmentId          — Summarize (uses cache)
 *   POST   /api/ai/summarize/:judgmentId?force=1  — Force re-generate (editor+)
 *   DELETE /api/ai/cache/:judgmentId              — Clear cached summaries (admin)
 */

const express      = require('express');
const router       = express.Router();
const rateLimit    = require('express-rate-limit');
const Judgment     = require('../models/Judgment');
const AiUsage      = require('../models/AiUsage');
const { summarize } = require('../services/deepseek');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

// ── AI-specific rate limiter — 5 requests / minute per IP ────────────
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { success: false, error: 'Too many AI requests — please wait a moment before trying again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// How many hours a cached summary is valid before being regenerated
const CACHE_HOURS = Number(process.env.AI_SUMMARY_CACHE_HOURS || 168); // default 7 days

/**
 * Check whether a cached summary for a given format is still fresh.
 * @param {Object} aiSummary  - judgment.aiSummary sub-document
 * @param {string} format     - 'brief' | 'detailed' | 'layman'
 * @returns {boolean}
 */
function isCacheValid(aiSummary, format) {
  if (!aiSummary?.[format]?.generatedAt) return false;
  const ageMs  = Date.now() - new Date(aiSummary[format].generatedAt).getTime();
  const maxMs  = CACHE_HOURS * 60 * 60 * 1000;
  return ageMs < maxMs;
}

function cachedBilling(cached) {
  return {
    requestEstimatedCostUsd: 0,
    originalGenerationEstimatedCostUsd: cached?.billing?.estimatedCostUsd ?? null,
    currency: cached?.billing?.currency || 'USD',
    pricingPerMillionTokens: cached?.billing?.pricingPerMillionTokens,
  };
}

function liveBilling(billing) {
  return {
    requestEstimatedCostUsd: billing?.estimatedCostUsd ?? 0,
    originalGenerationEstimatedCostUsd: billing?.estimatedCostUsd ?? 0,
    currency: billing?.currency || 'USD',
    pricingPerMillionTokens: billing?.pricingPerMillionTokens,
  };
}

// ── POST /api/ai/summarize/:judgmentId ────────────────────────────────
/**
 * @query  format  'brief' | 'detailed' | 'layman'  (default: layman)
 * @query  force   '1' | 'true'  — admin/editor can bypass cache
 */
router.post(
  '/summarize/:judgmentId',
  aiLimiter,
  optionalAuth,
  async (req, res, next) => {
    try {
      const { judgmentId } = req.params;
      const format = ['brief', 'detailed', 'layman'].includes(req.body?.format || req.query?.format)
        ? (req.body?.format || req.query?.format)
        : 'layman';

      const forceRegen =
        (req.query.force === '1' || req.query.force === 'true') &&
        req.user &&
        ['editor', 'admin'].includes(req.user.role);

      // Load judgment
      const judgment = await Judgment.findOne({
        $or: [{ judgmentId }, { _id: judgmentId.match(/^[a-f\d]{24}$/i) ? judgmentId : null }],
        isPublished: true,
      });

      if (!judgment) {
        return res.status(404).json({ success: false, error: 'Judgment not found' });
      }

      // Return cached summary if available and not forcing
      if (!forceRegen && isCacheValid(judgment.aiSummary, format)) {
        const cached = judgment.aiSummary[format];
        return res.json({
          success: true,
          cached: true,
          data: {
            judgmentId: judgment.judgmentId,
            title:      judgment.title,
            court:      judgment.courtName || judgment.court,
            format,
            generatedAt: cached.generatedAt,
            provider: cached.provider,
            model: cached.model,
            usage: cached.usage || null,
            billing: cachedBilling(cached),
            ...(format === 'layman'
              ? { summary: cached.text, keyPoints: cached.keyPoints, practicalImplications: cached.practicalImplications }
              : { summary: cached.text }
            ),
          },
        });
      }

      // ── Call DeepSeek ─────────────────────────────────────────────
      const aiResponse = await summarize(format, judgment);
      const aiResult = aiResponse.result;
      const generatedAt = new Date();
      const summaryMeta = {
        provider:    aiResponse.provider,
        model:       aiResponse.model,
        usage:       aiResponse.usage,
        billing:     aiResponse.billing,
        generatedAt,
      };

      // Persist result into judgment document (cache it)
      if (!judgment.aiSummary) judgment.aiSummary = {};
      if (format === 'layman') {
        judgment.aiSummary.layman = {
          text:                  aiResult.summary || '',
          keyPoints:             aiResult.keyPoints || [],
          practicalImplications: aiResult.practicalImplications || '',
          ...summaryMeta,
        };
      } else if (format === 'brief') {
        judgment.aiSummary.brief = {
          text:        aiResult.summary || '',
          ...summaryMeta,
        };
      } else if (format === 'detailed') {
        judgment.aiSummary.detailed = {
          text:        JSON.stringify(aiResult), // store full structured result as JSON string
          ...summaryMeta,
        };
      }

      await judgment.save({ validateBeforeSave: false });

      try {
        await AiUsage.create({
          provider:       aiResponse.provider,
          model:          aiResponse.model,
          operation:      'judgment_summary',
          format,
          targetType:     'judgment',
          targetId:       judgment.judgmentId,
          targetObjectId: judgment._id,
          userId:         req.user?._id,
          userRole:       req.user?.role,
          ip:             req.ip,
          usage:          aiResponse.usage,
          billing:        aiResponse.billing,
        });
      } catch (usageErr) {
        console.error('Failed to record DeepSeek usage:', usageErr.message);
      }

      // ── Build response ───────────────────────────────────────────
      let responseData = {
        judgmentId:  judgment.judgmentId,
        title:       judgment.title,
        court:       judgment.courtName || judgment.court,
        citation:    judgment.citation,
        area:        judgment.area,
        format,
        generatedAt,
        provider:    aiResponse.provider,
        model:       aiResponse.model,
        usage:       aiResponse.usage,
        billing:     liveBilling(aiResponse.billing),
      };

      if (format === 'layman') {
        responseData.summary              = aiResult.summary;
        responseData.keyPoints            = aiResult.keyPoints;
        responseData.practicalImplications = aiResult.practicalImplications;
      } else if (format === 'brief') {
        responseData.summary = aiResult.summary;
      } else {
        // detailed — return the full structured object
        Object.assign(responseData, aiResult);
      }

      res.json({ success: true, cached: false, data: responseData });

    } catch (err) {
      if (err.message?.includes('DeepSeek API error')) {
        return res.status(502).json({ success: false, error: `AI service error: ${err.message}` });
      }
      next(err);
    }
  }
);

// ── DELETE /api/ai/cache/:judgmentId ──────────────────────────────────
// Clears all cached AI summaries for a judgment (admin only)
router.delete(
  '/cache/:judgmentId',
  protect,
  authorize('admin'),
  async (req, res, next) => {
    try {
      const judgment = await Judgment.findOne({ judgmentId: req.params.judgmentId });
      if (!judgment) return res.status(404).json({ success: false, error: 'Judgment not found' });

      judgment.aiSummary = { brief: {}, detailed: {}, layman: {} };
      await judgment.save({ validateBeforeSave: false });

      res.json({ success: true, message: `AI summary cache cleared for ${req.params.judgmentId}` });
    } catch (err) { next(err); }
  }
);

// ── GET /api/ai/health ───────────────────────────────────────────────
// Quick ping to confirm DeepSeek key is configured (no actual API call)
router.get('/health', (req, res) => {
  const configured = !!process.env.DEEPSEEK_API_KEY;
  res.json({
    success: true,
    ai: {
      provider:    'DeepSeek',
      model:       'deepseek-chat',
      configured,
      cacheHours:  CACHE_HOURS,
    },
  });
});

// ── POST /api/ai/daily-summaries ───────────────────────────────────────────
// Generates AI judgment summaries used as fallback when DB is empty.
// Accessible without auth (rate-limited); production auth can be added via env flag.
router.post('/daily-summaries', aiLimiter, async (req, res, next) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ success: false, error: 'Prompt is required' });

    const { generateDailyFeed } = require('../services/deepseek');
    const aiResponse = await generateDailyFeed(prompt);

    const raw = (aiResponse.content || '').replace(/```json|```/g,'').trim();
    const match = raw.match(/\[[\s\S]*\]/);
    if (!match) throw new Error('No JSON array in response');
    const arr = JSON.parse(match[0]);

    res.json(arr);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
