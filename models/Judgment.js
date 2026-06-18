const mongoose = require('mongoose');

const AiTokenUsageSchema = new mongoose.Schema({
  promptTokens: { type: Number, default: 0 },
  completionTokens: { type: Number, default: 0 },
  totalTokens: { type: Number, default: 0 },
  promptCacheHitTokens: { type: Number, default: 0 },
  promptCacheMissTokens: { type: Number, default: 0 },
  reasoningTokens: { type: Number, default: 0 },
  raw: { type: mongoose.Schema.Types.Mixed },
}, { _id: false });

const AiBillingSchema = new mongoose.Schema({
  estimatedCostUsd: { type: Number, default: 0 },
  currency: { type: String, default: 'USD' },
  pricingPerMillionTokens: {
    inputCacheHitUsd: { type: Number, default: 0 },
    inputCacheMissUsd: { type: Number, default: 0 },
    outputUsd: { type: Number, default: 0 },
  },
}, { _id: false });

const JudgmentSchema = new mongoose.Schema({
  // Identifier (e.g. j001, j102 — matches existing frontend IDs)
  judgmentId: {
    type: String,
    unique: true,
    required: [true, 'Judgment ID is required'],
    trim: true,
  },

  // Court
  court: {
    type: String,
    required: [true, 'Court is required'],
    enum: ['SC', 'Delhi HC', 'Bombay HC', 'Madras HC', 'Calcutta HC',
           'Karnataka HC', 'Gujarat HC', 'Allahabad HC', 'Kerala HC',
           'Rajasthan HC', 'Andhra Pradesh HC', 'Telangana HC',
           'Punjab & Haryana HC', 'Himachal Pradesh HC',
           'Gauhati HC', 'Patna HC', 'Jharkhand HC', 'Chhattisgarh HC',
           'Madhya Pradesh HC', 'Orissa HC', 'Manipur HC', 'Meghalaya HC',
           'Sikkim HC', 'Tripura HC', 'Uttarakhand HC', 'J&K HC',
           'NCLAT', 'NCLT', 'NGT', 'SAT', 'ITAT', 'CESTAT', 'Other'],
    trim: true,
  },
  courtName: { type: String, trim: true }, // Full display name

  // Classification
  area: {
    type: String,
    required: [true, 'Practice area is required'],
    enum: ['Constitutional', 'Criminal', 'IBC', 'Tax', 'Property',
           'Arbitration', 'Corporate', 'Labour', 'Family', 'Environment',
           'FEMA', 'IP', 'Consumer', 'Banking', 'Securities', 'Competition',
           'Data Protection', 'Telecom', 'Media', 'Healthcare', 'Other'],
  },

  // Core content
  date: { type: String, trim: true },
  dateISO: { type: Date }, // Parsed date for sorting/filtering
  date_decided: { type: Date }, // Actual date from IK
  title: { type: String, required: [true, 'Title is required'], trim: true },
  citation: { type: String, trim: true },
  bench: { type: String, trim: true },
  holding: { type: String, trim: true }, // Not strictly required anymore if we only have IK headline
  headline_summary: { type: String, trim: true }, // IK headline or AI summary
  significance: { type: String, trim: true },

  // Acts and citations
  acts: [{ type: String, trim: true }],
  tags: [{ type: String, trim: true }],
  citedCases: [{ type: String, trim: true }], // keys into LANDMARK_CASES

  // Links
  sourceUrl: { type: String, trim: true },
  indianKanoonUrl: { type: String, trim: true },

  // Metadata
  ik_docid: { type: String, unique: true, sparse: true, trim: true },
  fetched_at: { type: Date, default: Date.now },
  is_ai_summary: { type: Boolean, default: false },
  viewCount: { type: Number, default: 0 },
  isFeatured: { type: Boolean, default: false },
  isPublished: { type: Boolean, default: true },

  publishedAt: { type: Date, default: Date.now },

  // ── AI Summaries (cached from DeepSeek) ─────────────────────────
  aiSummary: {
    brief: {
      text:        { type: String },
      generatedAt: { type: Date },
      model:       { type: String },
      provider:    { type: String },
      usage:       AiTokenUsageSchema,
      billing:     AiBillingSchema,
    },
    detailed: {
      text:        { type: String },
      generatedAt: { type: Date },
      model:       { type: String },
      provider:    { type: String },
      usage:       AiTokenUsageSchema,
      billing:     AiBillingSchema,
    },
    layman: {
      text:                   { type: String },
      keyPoints:              [{ type: String }],
      practicalImplications:  { type: String },
      generatedAt:            { type: Date },
      model:                  { type: String },
      provider:               { type: String },
      usage:                  AiTokenUsageSchema,
      billing:                AiBillingSchema,
    },
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// ── Full-text search index ───────────────────────────────────────────
JudgmentSchema.index({
  title: 'text',
  holding: 'text',
  significance: 'text',
  citation: 'text',
  bench: 'text',
}, { weights: { title: 10, citation: 8, holding: 5, significance: 3 } });

// ── Regular indexes ──────────────────────────────────────────────────
JudgmentSchema.index({ court: 1, area: 1, dateISO: -1 });
JudgmentSchema.index({ isPublished: 1, dateISO: -1 });
JudgmentSchema.index({ acts: 1 });
JudgmentSchema.index({ tags: 1 });
JudgmentSchema.index({ isFeatured: 1, dateISO: -1 });

// ── Static methods ───────────────────────────────────────────────────
JudgmentSchema.statics.search = function(query, filters = {}) {
  const q = { isPublished: true, ...filters };
  if (query) q.$text = { $search: query };
  return this.find(q)
    .sort(query ? { score: { $meta: 'textScore' }, dateISO: -1 } : { dateISO: -1 })
    .select('-__v');
};

JudgmentSchema.statics.byActsReferred = function(actRef) {
  return this.find({
    isPublished: true,
    acts: { $regex: actRef, $options: 'i' },
  }).sort({ dateISO: -1 }).select('judgmentId title court courtName date citation acts');
};

// ── Instance methods ─────────────────────────────────────────────────
JudgmentSchema.methods.incrementView = function() {
  this.viewCount += 1;
  return this.save({ validateBeforeSave: false });
};

module.exports = mongoose.model('Judgment', JudgmentSchema);
