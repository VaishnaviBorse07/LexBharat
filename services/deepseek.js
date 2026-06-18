/**
 * services/deepseek.js
 * Wrapper around the DeepSeek Chat API for LexBharat AI judgment summarizer.
 *
 * Model: deepseek-chat (DeepSeek V3)
 * Docs:  https://api.deepseek.com
 */

const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';
const DEEPSEEK_MODEL   = process.env.DEEPSEEK_MODEL || 'deepseek-chat';

// As of 2026-06-15, deepseek-chat maps to deepseek-v4-flash non-thinking mode.
// Keep these configurable because provider pricing can change.
const PRICING_PER_1M_TOKENS = {
  inputCacheHitUsd:  Number(process.env.DEEPSEEK_INPUT_CACHE_HIT_USD_PER_1M || 0.0028),
  inputCacheMissUsd: Number(process.env.DEEPSEEK_INPUT_CACHE_MISS_USD_PER_1M || 0.14),
  outputUsd:         Number(process.env.DEEPSEEK_OUTPUT_USD_PER_1M || 0.28),
};

// ── System prompts per format ────────────────────────────────────────

const SYSTEM_PROMPTS = {
  brief: `You are a senior Indian legal analyst. Summarise the given judgment in exactly 3 clear, precise sentences covering: (1) what the dispute was, (2) what the court decided, and (3) why it matters. Return ONLY a JSON object: {"summary": "<3 sentences>"}`,

  detailed: `You are a senior Indian legal analyst. Produce a comprehensive structured analysis of the judgment below. Return ONLY a JSON object:
{
  "summary": "<150-200 word overview>",
  "background": "<facts and procedural history>",
  "legalIssues": ["<issue 1>", "<issue 2>"],
  "courtReasoning": "<how the court reasoned>",
  "holding": "<precise ruling>",
  "significance": "<precedential value and impact>",
  "practicalImplications": "<what lawyers and businesses must do>"
}`,

  layman: `You are a plain-English legal explainer for Indian citizens who are not lawyers. Explain the judgment below in simple, everyday language that anyone can understand. Avoid jargon. Return ONLY a JSON object:
{
  "summary": "<3-4 simple sentences: what happened, what the court decided, what it means for ordinary people>",
  "keyPoints": ["<point 1 in plain English>", "<point 2>", "<point 3>", "<point 4>"],
  "practicalImplications": "<1-2 sentences: what does this mean for businesses, individuals, or daily life?>"
}`,
};

const MAX_TOKENS = { brief: 400, detailed: 2000, layman: 1200 };

function normalizeUsage(usage = {}) {
  const promptTokens = Number(usage.prompt_tokens || 0);
  const completionTokens = Number(usage.completion_tokens || 0);
  const promptCacheHitTokens = Number(usage.prompt_cache_hit_tokens || 0);
  const promptCacheMissTokens = Number(
    usage.prompt_cache_miss_tokens ?? Math.max(promptTokens - promptCacheHitTokens, 0)
  );

  return {
    promptTokens,
    completionTokens,
    totalTokens: Number(usage.total_tokens || promptTokens + completionTokens),
    promptCacheHitTokens,
    promptCacheMissTokens,
    reasoningTokens: Number(usage.completion_tokens_details?.reasoning_tokens || 0),
    raw: usage,
  };
}

function estimateCostUsd(usage = {}) {
  const normalized = normalizeUsage(usage);
  const cost =
    (normalized.promptCacheHitTokens / 1_000_000) * PRICING_PER_1M_TOKENS.inputCacheHitUsd +
    (normalized.promptCacheMissTokens / 1_000_000) * PRICING_PER_1M_TOKENS.inputCacheMissUsd +
    (normalized.completionTokens / 1_000_000) * PRICING_PER_1M_TOKENS.outputUsd;

  return {
    estimatedCostUsd: Number(cost.toFixed(8)),
    currency: 'USD',
    pricingPerMillionTokens: PRICING_PER_1M_TOKENS,
  };
}

/**
 * Build the user message sent to DeepSeek.
 * @param {Object} judgment  - Mongoose Judgment document (or plain object)
 * @returns {string}
 */
function buildUserMessage(judgment) {
  return `
JUDGMENT: ${judgment.title}
COURT: ${judgment.courtName || judgment.court}
DATE: ${judgment.date || 'N/A'}
CITATION: ${judgment.citation || 'N/A'}
BENCH: ${judgment.bench || 'N/A'}
PRACTICE AREA: ${judgment.area}
ACTS REFERRED: ${(judgment.acts || []).join('; ') || 'N/A'}

HOLDING:
${judgment.holding}

SIGNIFICANCE:
${judgment.significance || 'N/A'}
`.trim();
}

/**
 * Call the DeepSeek API and return parsed JSON response.
 *
 * @param {string} format   - 'brief' | 'detailed' | 'layman'
 * @param {Object} judgment - Judgment document
 * @returns {Promise<Object>} Parsed JSON, token usage, and estimated billing data
 */
async function summarize(format, judgment) {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY is not configured');

  const systemPrompt = SYSTEM_PROMPTS[format];
  if (!systemPrompt) throw new Error(`Unknown summary format: ${format}`);

  const body = {
    model:       DEEPSEEK_MODEL,
    temperature: 0.3,
    max_tokens:  MAX_TOKENS[format],
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user',   content: buildUserMessage(judgment) },
    ],
    response_format: { type: 'json_object' }, // Ensure JSON output
  };

  // Retry up to 2 times on transient errors
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(DEEPSEEK_API_URL, {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body:    JSON.stringify(body),
        signal:  AbortSignal.timeout(30_000), // 30 second timeout
      });

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`DeepSeek API error ${response.status}: ${errBody}`);
      }

      const data    = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content) throw new Error('Empty response from DeepSeek API');

      return {
        result: JSON.parse(content),
        usage: normalizeUsage(data.usage),
        billing: estimateCostUsd(data.usage),
        model: data.model || DEEPSEEK_MODEL,
        provider: 'DeepSeek',
      };

    } catch (err) {
      lastError = err;
      if (attempt < 3) {
        // Exponential backoff: 1s, 2s
        await new Promise(r => setTimeout(r, attempt * 1000));
      }
    }
  }

  throw lastError;
}

async function generateDailyFeed(promptText) {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY is not configured');

  const body = {
    model:       DEEPSEEK_MODEL,
    temperature: 0.7,
    max_tokens:  2000,
    messages: [
      { role: 'user', content: promptText },
    ],
  };

  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(DEEPSEEK_API_URL, {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body:    JSON.stringify(body),
        signal:  AbortSignal.timeout(30_000),
      });

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`DeepSeek API error ${response.status}: ${errBody}`);
      }

      const data    = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content) throw new Error('Empty response from DeepSeek API');

      return {
        content,
        usage: normalizeUsage(data.usage),
        billing: estimateCostUsd(data.usage),
      };
    } catch (err) {
      lastError = err;
      if (attempt < 3) await new Promise(r => setTimeout(r, attempt * 1000));
    }
  }
  throw lastError;
}

module.exports = { summarize, estimateCostUsd, normalizeUsage, PRICING_PER_1M_TOKENS, generateDailyFeed };
