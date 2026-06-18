const mongoose = require('mongoose');
const Judgment = require('../models/Judgment');
const PlatformStat = require('../models/PlatformStat');

// Map of LexBharat court names to IndianKanoon doctypes
const IK_COURT_MAPPING = {
  'SC': 'supremecourt',
  'Delhi HC': 'delhi',
  'Bombay HC': 'bombay',
  'Madras HC': 'madras',
  'Calcutta HC': 'calcutta',
  'Karnataka HC': 'karnataka',
  'Kerala HC': 'kerala',
  'Gujarat HC': 'gujarat',
  'Allahabad HC': 'allahabad',
  'Punjab & Haryana HC': 'punjab',
  'Rajasthan HC': 'rajasthan',
  'Madhya Pradesh HC': 'madhyapradesh',
  'Patna HC': 'patna',
  'Gauhati HC': 'gauhati',
  'Chhattisgarh HC': 'chattisgarh',
  'Jharkhand HC': 'jharkhand',
  'Orissa HC': 'orissa',
  'Himachal Pradesh HC': 'himachal_pradesh',
  'Uttarakhand HC': 'uttarakhand',
  'J&K HC': 'jammu',
  'Manipur HC': 'manipur',
  'Meghalaya HC': 'meghalaya',
  'Tripura HC': 'tripura',
  'Sikkim HC': 'sikkim',
  'Andhra Pradesh HC': 'andhra',
  'Telangana HC': 'telangana',
  'NCLAT': 'nclat',
  'NCLT': 'nclt',
  'NGT': 'ngt',
  'SAT': 'sat',
  'ITAT': 'itat'
};

const IK_API_BASE = 'https://api.indiankanoon.org';

async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchFromIK(courtCode) {
  const token = process.env.IK_API_TOKEN;
  if (!token) throw new Error('IK_API_TOKEN is not set in environment variables');

  const url = `${IK_API_BASE}/search/?formInput=` +
    encodeURIComponent(`judgment doctypes:${courtCode} fromdate: 01-01-2024`) + `&sortby=mostrecent`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Token ${token}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  });

  if (!response.ok) {
    throw new Error(`IndianKanoon API returned ${response.status} ${response.statusText}`);
  }
  return await response.json();
}

async function fetchWithRetry(courtCode, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fetchFromIK(courtCode);
    } catch (err) {
      if (i === retries - 1) throw err;
      const backoff = Math.pow(2, i) * 1000;
      console.warn(`Retry ${i + 1}/${retries} for court ${courtCode} after ${backoff}ms...`);
      await delay(backoff);
    }
  }
}

async function updatePlatformStats() {
  const totalJudgments = await Judgment.countDocuments();
  await PlatformStat.findOneAndUpdate(
    { key: 'judgments_indexed' },
    { value: totalJudgments },
    { upsert: true, new: true }
  );
  console.log(`Updated platform stats: judgments_indexed = ${totalJudgments}`);
}

function generateUniqueId() {
  return 'j' + Math.random().toString(36).substr(2, 8);
}

// ─────────────────────────────────────────────────────────────────────
// Auto-summarize: run DeepSeek on a saved judgment and write the
// result back to holding + significance + aiSummary.layman fields.
// This means the frontend immediately displays real AI content.
// ─────────────────────────────────────────────────────────────────────
async function autoSummarize(judgment) {
  if (!process.env.DEEPSEEK_API_KEY) {
    console.warn('[autoSummarize] DEEPSEEK_API_KEY not set — skipping');
    return;
  }
  try {
    const { summarize } = require('./deepseek');

    // Feed IndiaKanoon headline + title to DeepSeek as the source material
    const sourceText = judgment.headline_summary || judgment.title || '';
    const judgmentForAI = {
      title:      judgment.title,
      courtName:  judgment.courtName || judgment.court,
      court:      judgment.court,
      date:       judgment.date,
      citation:   judgment.citation,
      bench:      judgment.bench,
      area:       judgment.area,
      acts:       judgment.acts || [],
      holding:    sourceText,   // IK headline as input text
      significance: '',
    };

    const aiResponse = await summarize('layman', judgmentForAI);
    const result = aiResponse.result;
    const generatedAt = new Date();

    // Write AI output back to MongoDB judgment document
    judgment.holding     = result.summary || sourceText;
    judgment.significance = result.practicalImplications || '';
    if (!judgment.aiSummary) judgment.aiSummary = {};
    judgment.aiSummary.layman = {
      text:                  result.summary || '',
      keyPoints:             result.keyPoints || [],
      practicalImplications: result.practicalImplications || '',
      generatedAt,
      model:    aiResponse.model,
      provider: 'DeepSeek',
      usage:    aiResponse.usage,
      billing:  aiResponse.billing,
    };
    judgment.is_ai_summary = true;

    await judgment.save({ validateBeforeSave: false });
    console.log(`[autoSummarize] ✓ ${judgment.judgmentId}: ${judgment.title.substring(0, 55)}...`);
  } catch (err) {
    console.error(`[autoSummarize] ✗ ${judgment.judgmentId}: ${err.message}`);
    // Non-fatal — judgment still saved with IK headline as holding
  }
}

// ─────────────────────────────────────────────────────────────────────
// Main aggregator: fetch from IndiaKanoon + auto-summarize each new doc
// ─────────────────────────────────────────────────────────────────────
async function fetchAndSummarizeNews() {
  console.log(`[${new Date().toISOString()}] Starting IndianKanoon Aggregator...`);

  if (!process.env.IK_API_TOKEN) {
    console.error('FATAL: IK_API_TOKEN is missing. Aborting.');
    return;
  }

  let totalInserted = 0;
  let totalSkipped  = 0;
  let failedCourts  = 0;

  for (const [courtName, courtCode] of Object.entries(IK_COURT_MAPPING)) {
    console.log(`Fetching latest for ${courtName} (${courtCode})...`);
    try {
      const data = await fetchWithRetry(courtCode);

      if (!data || !data.docs) {
        console.warn(`No docs returned for ${courtName}`);
        continue;
      }

      const latestDocs = data.docs.slice(0, 10);

      for (const doc of latestDocs) {
        // Deduplication
        const exists = await Judgment.exists({ ik_docid: doc.tid.toString() });
        if (exists) { totalSkipped++; continue; }

        const dateDecided = new Date(doc.publishdate);
        let dateDisplay = doc.publishdate;
        try {
          if (!isNaN(dateDecided)) {
            dateDisplay = dateDecided.toLocaleDateString('en-IN', {
              day: 'numeric', month: 'long', year: 'numeric',
            });
          }
        } catch(e) {}

        // Use IK headline as the initial holding (before AI runs)
        const ikHeadline = doc.headline || doc.title || '';

        const judgment = await Judgment.create({
          judgmentId:       generateUniqueId(),
          ik_docid:         doc.tid.toString(),
          court:            courtName,
          courtName:        courtName,
          title:            doc.title || 'Untitled',
          date:             dateDisplay,
          dateISO:          dateDecided,
          date_decided:     dateDecided,
          citation:         doc.citation || '',
          bench:            doc.author || '',
          headline_summary: ikHeadline,
          holding:          ikHeadline || 'AI summary being generated...',
          sourceUrl:        `https://indiankanoon.org/doc/${doc.tid}/`,
          indianKanoonUrl:  `https://indiankanoon.org/doc/${doc.tid}/`,
          fetched_at:       new Date(),
          is_ai_summary:    false,
          area:             'Other',
          isPublished:      true,
          viewCount:        0,
        });

        totalInserted++;

        // Auto-run DeepSeek summarization immediately
        // 2s delay between calls to stay within API rate limits
        await delay(2000);
        await autoSummarize(judgment);
      }

      await delay(1500); // polite delay between courts
    } catch (err) {
      console.error(`Error fetching for ${courtName}:`, err.message);
      failedCourts++;
    }
  }

  if (failedCourts > 5) {
    console.error(`ALERT: ${failedCourts} courts failed — check API token and status.`);
  }

  console.log(`[${new Date().toISOString()}] Aggregator complete.`);
  console.log(`Inserted: ${totalInserted} | Skipped: ${totalSkipped} | Failed courts: ${failedCourts}`);

  await updatePlatformStats();
}

// ─────────────────────────────────────────────────────────────────────
// Re-summarize a single existing judgment (called from admin API)
// ─────────────────────────────────────────────────────────────────────
async function resummarizeJudgment(judgmentId) {
  const judgment = await Judgment.findOne({ judgmentId });
  if (!judgment) throw new Error('Judgment not found: ' + judgmentId);
  await autoSummarize(judgment);
  return judgment;
}

module.exports = { fetchAndSummarizeNews, resummarizeJudgment };
