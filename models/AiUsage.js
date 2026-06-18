const mongoose = require('mongoose');

const TokenUsageSchema = new mongoose.Schema({
  promptTokens: { type: Number, default: 0 },
  completionTokens: { type: Number, default: 0 },
  totalTokens: { type: Number, default: 0 },
  promptCacheHitTokens: { type: Number, default: 0 },
  promptCacheMissTokens: { type: Number, default: 0 },
  reasoningTokens: { type: Number, default: 0 },
  raw: { type: mongoose.Schema.Types.Mixed },
}, { _id: false });

const BillingSchema = new mongoose.Schema({
  estimatedCostUsd: { type: Number, default: 0 },
  currency: { type: String, default: 'USD' },
  pricingPerMillionTokens: {
    inputCacheHitUsd: { type: Number, default: 0 },
    inputCacheMissUsd: { type: Number, default: 0 },
    outputUsd: { type: Number, default: 0 },
  },
}, { _id: false });

const AiUsageSchema = new mongoose.Schema({
  provider: { type: String, default: 'DeepSeek', index: true },
  model: { type: String, required: true, index: true },
  operation: {
    type: String,
    enum: ['judgment_summary'],
    required: true,
    index: true,
  },
  format: {
    type: String,
    enum: ['brief', 'detailed', 'layman'],
    required: true,
    index: true,
  },
  targetType: { type: String, default: 'judgment', index: true },
  targetId: { type: String, required: true, index: true },
  targetObjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Judgment' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userRole: { type: String },
  ip: { type: String },
  usage: TokenUsageSchema,
  billing: BillingSchema,
}, { timestamps: true });

AiUsageSchema.index({ createdAt: -1 });
AiUsageSchema.index({ operation: 1, createdAt: -1 });
AiUsageSchema.index({ targetId: 1, createdAt: -1 });

module.exports = mongoose.model('AiUsage', AiUsageSchema);
