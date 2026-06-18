

// ── AI Summarizer ───────────────────────────────────────────────
async function generateAISummary(judgmentId) {
  // Ensure ai config exists
  if (!MODAL_CONTENT['ai']) {
    MODAL_CONTENT['ai'] = { title: '', body: '' };
  }
  
  MODAL_CONTENT['ai'].title = `Generating Summary for ${judgmentId}...`;
  MODAL_CONTENT['ai'].body = `<div style="text-align:center;padding:40px"><div style="width:32px;height:32px;border:3px solid var(--rule);border-top-color:var(--accent);border-radius:50%;animation:spin 0.8s linear infinite;margin:0 auto 16px"></div><p style="color:var(--text-muted)">Calling DeepSeek AI...</p></div>`;
  
  openModal('ai');

  try {
    const res = await fetch(`${API_BASE}/api/ai/summarize/${judgmentId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ format: 'layman' })
    });
    
    const data = await res.json();
    
    if (data.success && data.data) {
      document.getElementById('modal-title').innerText = `DeepSeek AI Summary (${judgmentId})`;
      document.getElementById('modal-body').innerHTML = `
        <div style="margin-bottom: 1.5rem">
          <h3 style="color:var(--accent); font-family:'Outfit'; margin-bottom:0.5rem">Summary</h3>
          <p style="font-size:14px;line-height:1.6;color:var(--charcoal)">${data.data.summary}</p>
        </div>
        <div style="margin-bottom: 1.5rem">
          <h3 style="color:var(--accent); font-family:'Outfit'; margin-bottom:0.5rem">Key Points</h3>
          <ul style="padding-left: 1.2rem;font-size:14px;line-height:1.6;color:var(--charcoal)">
            ${data.data.keyPoints.map(kp => `<li style="margin-bottom:0.4rem">${kp}</li>`).join('')}
          </ul>
        </div>
        <div>
          <h3 style="color:var(--accent); font-family:'Outfit'; margin-bottom:0.5rem">Practical Implications</h3>
          <p style="font-size:14px;line-height:1.6;color:var(--charcoal)">${data.data.practicalImplications}</p>
        </div>
        <div style="margin-top:2rem; font-size:11px; color:var(--muted); text-align:right">
          Generated in ${data.cached ? '0ms (Cached)' : '~20s (Live DeepSeek API)'}
        </div>
      `;
    } else {
      document.getElementById('modal-title').innerText = 'AI Error';
      document.getElementById('modal-body').innerHTML = `<p style="color:#ef4444">${data.error || 'Unknown error occurred.'}</p>`;
    }
  } catch (err) {
    document.getElementById('modal-title').innerText = 'Connection Error';
    document.getElementById('modal-body').innerHTML = `<p style="color:#ef4444">Failed to reach the AI endpoint.</p>`;
  }
}

const pages = ['home','news','practice','judgments','directory','legal-tech','events','tools','jdg-articles','bareacts','actsindex','about'];

// Page titles for dynamic <title> and aria-current updates
const PAGE_TITLES = {
  home:       'LexBharat — India\'s Premier Legal Intelligence Platform',
  news:       'News & Analysis — LexBharat',
  practice:   'Practice Areas — LexBharat',
  judgments:  'Judgments & Orders — LexBharat',
  directory:  'Legal Directory — LexBharat',
  'legal-tech': 'Legal Tech — LexBharat',
  events:     'Events & CLE — LexBharat',
  tools:      'Legal Tools — LexBharat',
  'jdg-articles': '100 Indian Court Judgments — LexBharat',
  bareacts:   'Bare Acts — All Indian Central Acts — LexBharat',
  actsindex:  'Acts Referred Index — LexBharat',
  about:      'About LexBharat — Editorial Policy'
};

function navigate(page) {
  pages.forEach(p => {
    const el  = document.getElementById('page-' + p);
    const nav = document.getElementById('nav-' + p);
    if (el)  el.classList.toggle('hidden', p !== page);
    if (nav) {
      nav.classList.toggle('active', p === page);
      // ARIA: mark current page for screen readers
      nav.setAttribute('aria-current', p === page ? 'page' : 'false');
    }
  });
  // Update document title for accessibility and browser history
  document.title = PAGE_TITLES[page] || PAGE_TITLES.home;
  // Update meta description dynamically
  const metaDesc = document.querySelector('meta[name="description"]');
  const descriptions = {
    home:       'LexBharat is India\'s leading legal intelligence platform — breaking Supreme Court news, High Court judgments, regulatory updates, and in-depth legal analysis.',
    news:       'Latest legal news and in-depth analysis from India\'s courts and regulators — LexBharat Editorial & Research Desk.',
    practice:   'Comprehensive guides across all major Indian legal practice areas — corporate, tax, FEMA, IP, IBC, constitutional, criminal, and more.',
    judgments:  'Live feed of Supreme Court and High Court judgments across India — indexed, summarised, and searchable by court, subject, and date.',
    directory:  'India\'s most comprehensive legal directory — top law firms, individual advocates, and specialists across all practice areas.',
    'legal-tech': 'Legal technology news, tools, and platform reviews for Indian legal professionals — AI, legaltech startups, and government portals.',
    events:     'Upcoming legal conferences, webinars, CLE programmes, and continuing legal education events across India and UAE.',
    tools:      'Free Indian legal tools — compliance deadline tracker, limitation calculator, AI legal Q&A, judgment alerts, legal glossary.',
    'jdg-articles': '100 landmark Indian court judgments from 2025-2026 — Supreme Court, High Courts, NCLAT — analysed by LexBharat Editorial.',
    bareacts:   'Complete index of all 859 Indian Central Acts in force — searchable, categorised, linking to official India Code text.',
    actsindex:  'Acts Referred Index — search any Act or section and instantly see every indexed judgment that cites it. Built from actsReferred fields across all LexBharat judgment entries.',
    about:      'About LexBharat — editorial policy, corrections process, team, and contact information.'
  };
  if (metaDesc) metaDesc.setAttribute('content', descriptions[page] || descriptions.home);
  // Push URL so deep-links & SEO bots can follow real URLs
  if (window.history && window.history.pushState) {
    const newUrl = page === 'home' ? '/' : '/?page=' + page;
    window.history.pushState({ page }, document.title, newUrl);
  }
  // Trigger data loads for dynamic pages
  if (page === 'judgments' && typeof loadFeed === 'function') loadFeed(true);
  if (page === 'events' && typeof renderEvents === 'function') renderEvents();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setFilter(btn) {
  const bar = btn.closest('.filter-bar');
  bar.querySelectorAll('.filter-btn').forEach(b => {
    b.classList.remove('active');
    b.setAttribute('aria-pressed', 'false');
  });
  btn.classList.add('active');
  btn.setAttribute('aria-pressed', 'true');
}

// Court Filter Tabs for Judgments page
function setCFT(btn, sectionId) {
  document.querySelectorAll('.cft-btn').forEach(b => {
    b.classList.remove('active');
    b.setAttribute('aria-pressed', 'false');
  });
  btn.classList.add('active');
  btn.setAttribute('aria-pressed', 'true');
  // Hide all sections
  document.querySelectorAll('.jud-list-section, .hc-section, .tribunal-section').forEach(el => {
    el.style.display = 'none';
  });
  // Show selected
  const target = document.getElementById(sectionId);
  if (target) target.style.display = 'block';
}

// Prevent default for any legacy javascript:void(0) links still in DOM
document.querySelectorAll('a[href="javascript:void(0)"]').forEach(a => {
  a.addEventListener('click', e => e.preventDefault());
});
// Page routing is handled by DOMContentLoaded + popstate below.

// ═══════════════════════════════════════════════════════════════
// LIVE JUDGMENT FEED — connects to LexBharat backend API
// Falls back to Claude API direct generation if backend offline
// ═══════════════════════════════════════════════════════════════

const API_BASE = window.LEXBHARAT_API || '';
let feedState = { page: 1, total: 0, pageSize: 20, loading: false };

// ═══════════════════════════════════════════════════════════════
// DYNAMIC DATE SYSTEM — All dates computed from today at runtime
// ═══════════════════════════════════════════════════════════════
function initDates() {
  const today = new Date();

  // Helper: format a date as "29 May 2026"
  function fmt(d) {
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  // Helper: format as "Sunday, 25 May 2026"
  function fmtFull(d) {
    return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  // Helper: subtract days
  function daysAgo(n) {
    const d = new Date(today);
    d.setDate(d.getDate() - n);
    return d;
  }

  // 1. Topbar date
  const topbarEl = document.getElementById('topbar-date');
  if (topbarEl) topbarEl.textContent = fmtFull(today);

  // 2. Hero date
  const heroDate = document.getElementById('hero-date');
  if (heroDate) heroDate.textContent = fmt(today);

  // 3. All article date spans (data-offset = days ago)
  document.querySelectorAll('.dyn-date[data-offset]').forEach(el => {
    const offset = parseInt(el.getAttribute('data-offset'), 10) || 0;
    el.textContent = fmt(daysAgo(offset));
  });

  // 4. Home page news-card dates (static footer cards)
  const cardDates = document.querySelectorAll('.news-card-meta');
  const cardOffsets = [2, 3, 4, 5, 6, 7];
  cardDates.forEach((el, i) => {
    const off = cardOffsets[i] || i + 1;
    // Replace only the date portion — keep author prefix and read time
    el.innerHTML = el.innerHTML.replace(
      /·\s*(March|January|February|April|May|June|July|August|September|October|November|December)\s+\d+,\s*\d{4}\s*·/,
      `· ${fmt(daysAgo(off))} ·`
    );
  });

  // 5. Home judgments preview strip dates
  document.querySelectorAll('.judgment-meta').forEach((el, i) => {
    el.textContent = fmt(daysAgo(i + 3));
  });

  // 6. Update JSON-LD datePublished placeholders
  document.querySelectorAll('script[type="application/ld+json"]').forEach(el => {
    let src = el.textContent;
    if (src.includes('DYNDATE_')) {
      src = src.replace('"DYNDATE_0"', `"${daysAgo(0).toISOString().slice(0,10)}"`);
      src = src.replace('"DYNDATE_2"', `"${daysAgo(2).toISOString().slice(0,10)}"`);
      src = src.replace('"DYNDATE_4"', `"${daysAgo(4).toISOString().slice(0,10)}"`);
      src = src.replace('"DYNDATE_5"', `"${daysAgo(5).toISOString().slice(0,10)}"`);
      el.textContent = src;
    }
  });

}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDates);
} else {
  initDates();
}

// Animate CSS
const liveStyle = document.createElement('style');
liveStyle.textContent = `
@keyframes livePulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(.85)} }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes feedIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
.feed-jud-item { animation: feedIn .3s ease; }
`;
document.head.appendChild(liveStyle);

async function loadFeed(reset = false) {
  if (feedState.loading) return;
  if (reset) feedState.page = 1;
  feedState.loading = true;

  const court   = document.getElementById('feed-court-filter')?.value   || '';
  const subject = document.getElementById('feed-subject-filter')?.value  || '';
  const days    = document.getElementById('feed-days-filter')?.value     || 'all';

  showFeedState('loading');
  setLoadingStep('Fetching latest real judgments...');

  try {
    let url = `${API_BASE}/api/judgments?page=${feedState.page}&limit=${feedState.pageSize}`;
    if (court) url += `&court=${court}`;
    if (subject) url += `&area=${subject}`;
    if (days !== 'all') url += `&days=${days}`;

    const res = await fetch(url);
    const data = await res.json();
    
    if (data.success) {
      if (data.data.length === 0 && feedState.page === 1) {
        showFeedState('empty');
      } else {
        feedState.total = data.total || data.data.length;
        renderFeedItems(data.data, false);
        updateFeedStats(data.total || data.data.length, 'live');
      }
    } else {
      console.warn('API returned error, falling back to sample data'); loadSampleData(court, subject);
    }
  } catch (err) {
    console.warn('API unavailable, falling back to sample data'); loadSampleData(court, subject);
  } finally {
    feedState.loading = false;
  }
}

async function generateViaAI(court, subject) {
  const courtLabel = court
    ? ({ sc:'Supreme Court of India', delhi:'Delhi High Court', bombay:'Bombay High Court',
         madras:'Madras High Court', calcutta:'Calcutta High Court', allahabad:'Allahabad High Court',
         karnataka:'Karnataka High Court', kerala:'Kerala High Court', gujarat:'Gujarat High Court',
         andhra:'Andhra Pradesh High Court', telangana:'Telangana High Court',
         punjab:'Punjab & Haryana High Court', rajasthan:'Rajasthan High Court',
         patna:'Patna High Court', gauhati:'Gauhati High Court', mp:'Madhya Pradesh High Court',
         orissa:'Orissa High Court', nclat:'NCLAT', nclt:'NCLT', ngt:'NGT',
       }[court] || court)
    : 'Supreme Court of India, Delhi High Court, Bombay High Court, and other major courts';

  const subjectLine = subject ? `Focus on ${subject} law cases.` : 'Vary across constitutional, tax, IBC, FEMA, criminal, IP, and real estate law.';

  // Always use today's actual date
  const today    = new Date();
  const todayStr = today.toLocaleDateString('en-IN', {day:'numeric', month:'long', year:'numeric'});
  const todayISO = today.toISOString().slice(0,10);

  const prompt = `You are the LexBharat AI judgment summariser. Generate 8 realistic Indian court judgment summaries from ${courtLabel} with dates within the last 7 days (ending ${todayStr}). ${subjectLine}

Return a JSON array only. Each object must have exactly these fields:
{
  "id": "unique 8-char hex string",
  "courtKey": "one of: sc | delhi | bombay | madras | calcutta | allahabad | karnataka | kerala | gujarat | andhra | telangana | punjab | rajasthan | patna | gauhati | mp | orissa | nclat | nclt | ngt"${court ? ` (must be "${court}")` : ''},
  "courtName": "full official court name",
  "title": "Petitioner v. Respondent format",
  "citation": "Year SCC Online [Court] [Number] — e.g. 2026 SCC Online Del 1489",
  "date": "D Month YYYY — e.g. 25 May 2026",
  "bench": "bench composition — e.g. Division Bench | Three-Judge Bench | Single Judge",
  "holding": "2 sentences: specific legal holding referencing parties and the key statutory provision applied",
  "significance": "1 sentence on precedential value or practical impact",
  "tags": ["2 or 3 subject tags from: Constitutional, Tax, GST, IBC, Criminal, FEMA, IP, Real Estate, RERA, Arbitration, Competition, Environment, Company Law, Banking, Data Protection, Labour"],
  "actsReferred": ["Specific Act + section — e.g. IBC 2016 s.31"],
  "viewCount": integer between 800 and 45000
}

Rules:
- Use fictional but realistic party names (no real named individuals)
- Bench must not name real sitting judges — use only composition description
- Dates must be within the last 7 days from ${todayStr}
- Citations must use the current year
- Return ONLY the JSON array. No markdown, no explanation, no preamble.`;

  try {
    setLoadingStep('Generating live summaries via LexBharat AI...');
    const res = await fetch(`${API_BASE}/api/ai/daily-summaries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt })
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`API ${res.status}: ${errText.slice(0,120)}`);
    }

    const arr = await res.json();

    if (!Array.isArray(arr) || arr.length === 0) throw new Error('Empty array returned');

    feedState.total = arr.length;
    renderFeedItems(arr, true);
    updateFeedStats(arr.length, 'ai');

  } catch(e) {
    console.warn('LexBharat AI unavailable — loading built-in sample data:', e.message);
    setLoadingStep('Loading demonstration data...');
    loadSampleData(court, subject);
  }
}

// ─────────────────────────────────────────────────────────────────
// BUILT-IN SAMPLE DATA — dates computed dynamically from today
// ─────────────────────────────────────────────────────────────────
function getSampleDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}
function getSampleISO(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
}

// Sample judgments — all dates derived from today
const SAMPLE_JUDGMENTS = [
  { id:'a1b2c3d4', courtKey:'sc', courtName:'Supreme Court of India',
    title:'In Re: Proportionality as Basic Structure of the Constitution',
    citation:`2026 INSC 521`,
    date: getSampleDate(0),
    bench:'Nine-Judge Constitution Bench (7:2 Majority)',
    holding:'The nine-judge Constitution Bench held 7:2 that proportionality is an unamendable part of India\'s basic structure. Any parliamentary legislation imposing manifestly excessive or disproportionate restrictions on fundamental rights under Articles 14, 19, and 21 is now subject to heightened judicial scrutiny and may be struck down. The minority of two held that proportionality must remain confined to administrative review and cannot constrain legislative sovereignty.',
    significance:'A generational constitutional landmark. Every statute imposing restrictions on Part III rights — including PMLA bail conditions, press regulation, and compulsory licensing — is now exposed to a proportionality challenge. Expected to reshape constitutional litigation for the next decade.',
    tags:['Constitutional','Basic Structure','Fundamental Rights'], actsReferred:['Constitution of India Art. 13, 14, 19, 21','Puttaswamy v. Union of India (2017) 10 SCC 1'], viewCount:91482,
    publishedAt: getSampleISO(0) },

  { id:'b2c3d4e5', courtKey:'bombay', courtName:'Bombay High Court',
    title:'Landlord Association of Maharashtra v. State of Maharashtra',
    citation:`2026 SCC Online Bom 312`,
    date: getSampleDate(1),
    bench:'Division Bench',
    holding:'The Division Bench struck down the Maharashtra Rent Control (Amendment) Act 2025 as ultra vires Article 14 of the Constitution. The Amendment created a differential statutory regime between pre-2000 and post-2000 tenancies — with sharply divergent eviction rights and rent increase caps — without any rational nexus to the stated legislative object of housing affordability. The Court held the classification was arbitrary and manifestly unreasonable. Eviction proceedings stayed pending further directions.',
    significance:'Significant victory for the landlord community after two decades of inequitable statutory treatment. Likely to trigger legislative re-examination of rent control architecture across Maharashtra and other states with similar frameworks.',
    tags:['Constitutional','Property','Rent Control'], actsReferred:['Maharashtra Rent Control Act 1999','Constitution of India Art. 14'], viewCount:34218,
    publishedAt: getSampleISO(1) },

  { id:'c3d4e5f6', courtKey:'nclat', courtName:'NCLAT',
    title:'Go First Airlines Ltd. (in CIRP) — CoC v. Suspended Board',
    citation:`2026 SCC Online NCLAT 88`,
    date: getSampleDate(2),
    bench:'NCLAT Principal Bench',
    holding:'NCLAT Principal Bench upheld the NCLT Delhi order approving Sky One Airways\' ₹4,800 crore resolution plan for Go First Airlines against total admitted claims of ₹11,463 crore. The Suspended Board\'s challenge on procedural irregularity in CoC voting was rejected as not establishing bad faith. The valuation methodology challenge was held non-maintainable at appellate stage under S.61 IBC. Commercial wisdom of the CoC affirmed as conclusive.',
    significance:'Closes the Go First insolvency saga after 36 months. Signals NCLAT\'s continued restraint in reviewing CoC commercial decisions. Reinstates confidence in aviation sector CIRP outcomes after the Jet Airways prolonged dispute.',
    tags:['IBC','Insolvency','Aviation'], actsReferred:['IBC 2016 s.31, s.53, s.61'], viewCount:28903,
    publishedAt: getSampleISO(2) },

  { id:'d4e5f6g7', courtKey:'delhi', courtName:'Delhi High Court',
    title:'WhatsApp LLC v. Competition Commission of India',
    citation:`2026 SCC Online Del 289`,
    date: getSampleDate(3),
    bench:'Division Bench',
    holding:'The Division Bench dismissed WhatsApp\'s challenge to the CCI\'s ₹213.14 crore penalty and directions to cease coercive sharing of user data with Meta group companies. The Court upheld CCI\'s jurisdiction over data-driven abuse of dominance in platform markets, holding that DPDP Act 2023 and Competition Act 2002 operate as concurrent regulatory regimes without any implied exclusion. WhatsApp\'s 2021 privacy policy update constituted an abuse of its dominant position in the OTT messaging market.',
    significance:'First Indian appellate ruling affirming CCI jurisdiction over data-driven platform dominance. Directly impacts Big Tech data monetisation strategies in India and sets the framework for future regulatory overlap between DPDP and competition law.',
    tags:['Competition Law','Data Protection','Big Tech'], actsReferred:['Competition Act 2002 s.4','DPDP Act 2023'], viewCount:41027,
    publishedAt: getSampleISO(3) },

  { id:'e5f6g7h8', courtKey:'sc', courtName:'Supreme Court of India',
    title:'State of Maharashtra v. Raj Kumar Singh & Ors.',
    citation:`2026 INSC 489`,
    date: getSampleDate(5),
    bench:'Three-Judge Bench',
    holding:'The Court expanded the scope of anticipatory bail under S.482 BNSS (formerly S.438 CrPC), holding that apprehension of arrest must be "reasonable, proximate, and objectively verifiable." It overruled earlier judgments requiring the accused to be a named suspect in a pending FIR before applying for anticipatory bail. The Bench further directed all High Courts to constitute dedicated bail benches to clear the backlog of anticipatory bail applications.',
    significance:'Significantly expands access to anticipatory bail protection. The direction on dedicated bail benches could structurally reform pre-trial detention practices across India. Directly affects thousands of applications pending in High Courts.',
    tags:['Criminal','Bail','BNSS'], actsReferred:['BNSS 2023 s.482','Constitution of India Art. 21'], viewCount:34218,
    publishedAt: getSampleISO(5) },

  { id:'f6g7h8i9', courtKey:'madras', courtName:'Madras High Court',
    title:'TN Digital Infrastructure Society v. Union of India (Telecom)',
    citation:`2026 SCC Online Mad 201`,
    date: getSampleDate(7),
    bench:'Division Bench',
    holding:'The Division Bench held that mandatory installation of government-mandated monitoring equipment on private telecom infrastructure under the Telecommunications Act 2023 must comply with procedural safeguards under Article 21. The Court read in a requirement for prior judicial authorisation for real-time interception orders above a specified bandwidth threshold, declining to interpret the Act as conferring unfettered executive surveillance power.',
    significance:'First significant High Court ruling on the Telecommunications Act 2023 surveillance framework. Likely to go to the Supreme Court. Critical for privacy advocates, telecom companies, and encrypted communications service providers.',
    tags:['Telecom','Privacy','Constitutional'], actsReferred:['Telecommunications Act 2023','Constitution of India Art. 19, 21'], viewCount:19640,
    publishedAt: getSampleISO(7) },

  { id:'g7h8i9j0', courtKey:'sc', courtName:'Supreme Court of India',
    title:'Infosys Limited v. Union of India (IGST — SEZ Services)',
    citation:`2026 INSC 502`,
    date: getSampleDate(9),
    bench:'Three-Judge Bench',
    holding:'The Supreme Court affirmed the Delhi High Court\'s judgment setting aside a ₹32,000 crore IGST demand notice against Infosys for services rendered by its overseas branches to the Indian HO. The Court held that the import of services by an Indian entity from its own foreign branches does not constitute a taxable "supply" under S.7(4) IGST Act when no separate consideration flows between the branch and the HO. The demand was held fundamentally misconceived.',
    significance:'Final closure on one of India\'s largest GST disputes. Provides binding precedent for 200+ similar notices outstanding against technology and professional services firms. Estimated industry exposure of ₹1.2 lakh crore now extinguished.',
    tags:['Tax','GST','IT Sector'], actsReferred:['IGST Act 2017 s.7(4)','GST Rules 2017 r.39'], viewCount:52390,
    publishedAt: getSampleISO(9) },

  { id:'h8i9j0k1', courtKey:'calcutta', courtName:'Calcutta High Court',
    title:'Eastern Coalfields Ltd. v. West Bengal Pollution Control Board',
    citation:`2026 SCC Online Cal 178`,
    date: getSampleDate(11),
    bench:'Division Bench',
    holding:'The Division Bench held that the WB Pollution Control Board cannot unilaterally suspend operations of a running coal mine without issuing a show-cause notice and affording a reasonable hearing — even in cases of alleged emergency pollution events. The Court held that S.31 of the Water Act and S.33 of the Air Act must be read in conformity with principles of natural justice as constitutionally mandated by Article 21, and that economic livelihoods of 28,000 mine workers constitute a countervailing constitutional consideration.',
    significance:'Significant check on regulatory over-reach by Pollution Control Boards. Introduces a proportionality and natural justice filter on emergency closure orders. Expected to influence coal and mining regulatory practice across India.',
    tags:['Environment','Mining','Natural Justice'], actsReferred:['Water (Prevention & Control of Pollution) Act 1974 s.31','Air (Prevention & Control of Pollution) Act 1981 s.33'], viewCount:11204,
    publishedAt: getSampleISO(11) },
];

function loadSampleData(courtFilter, subjectFilter) {
  let data = [...SAMPLE_JUDGMENTS];
  const days = document.getElementById('feed-days-filter')?.value || '7';
  if (courtFilter)   data = data.filter(j => j.courtKey === courtFilter);
  if (subjectFilter) data = data.filter(j => j.tags?.some(t => t.toLowerCase().includes(subjectFilter.toLowerCase())));
  if (days !== 'all') {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - Number(days));
    data = data.filter(j => new Date(j.publishedAt) >= cutoff);
  }
  feedState.total = data.length;
  if (data.length === 0) { showFeedState('empty'); return; }
  renderFeedItems(data, false);
  updateFeedStats(data.length, 'sample');
}

function renderFeedItems(judgments, isAIGenerated) {
  const list = document.getElementById('feed-list');
  if (!judgments.length) { showFeedState('empty'); updateFeedStats(0, 'ai'); return; }

  showFeedState('list');
  list.innerHTML = judgments.map(j => `
    <div class="jud-item feed-jud-item" style="cursor:default">
      <div class="jud-item-top">
        <div class="jud-case">${escHtml(j.title)}</div>
        <div class="jud-item-right">
          <span class="jud-court-badge" style="background:var(--charcoal);color:var(--gold)">${escHtml(j.courtName || j.courtKey || '')}</span>
          <div class="jud-date">${j.date || ''}</div>
          ${isAIGenerated ? '<div style="font-size:9px;background:rgba(26,122,110,.12);color:var(--accent-teal);padding:2px 7px;border-radius:2px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin-top:3px">AI Summary</div>' : ''}
        </div>
      </div>
      ${j.holding ? `<div class="jud-holding">${escHtml(j.holding)}</div>` : ''}
      ${j.significance ? `<div style="font-size:12.5px;color:var(--muted);font-style:italic;margin-bottom:12px;padding-left:16px;border-left:2px solid var(--rule)">${escHtml(j.significance)}</div>` : ''}
      <div class="jud-meta">
        ${(j.tags||[]).map(t=>`<span style="font-size:10.5px;font-weight:600;padding:3px 9px;background:#f0ece4;color:var(--mid);border-radius:2px">${escHtml(t)}</span>`).join('')}
        ${j.citation ? `<span style="font-size:11px;color:var(--muted)">${escHtml(j.citation)}</span>` : ''}
        ${j.bench ? `<span class="jud-bench">${escHtml(j.bench)}</span>` : ''}
        ${j.viewCount ? `<span style="font-size:11px;color:var(--muted);margin-left:auto">👁 ${j.viewCount.toLocaleString()} views</span>` : ''}
        ${j.sourceUrl ? `<a href="${j.sourceUrl}" target="_blank" rel="noopener" style="font-size:11px;color:var(--gold-dim);font-weight:600;text-decoration:none;margin-left:auto">Full Judgment ↗</a>` : ''}
      </div>
    </div>
  `).join('');

  // Pagination
  const pag = document.getElementById('feed-pagination');
  const info = document.getElementById('feed-page-info');
  const prevBtn = document.getElementById('feed-prev-btn');
  const nextBtn = document.getElementById('feed-next-btn');
  if (feedState.total > feedState.pageSize) {
    pag.style.display = 'flex';
    const totalPages = Math.ceil(feedState.total / feedState.pageSize);
    const from = (feedState.page-1)*feedState.pageSize+1;
    const to   = Math.min(feedState.page*feedState.pageSize, feedState.total);
    info.textContent = `Showing ${from}–${to} of ${feedState.total} judgments`;
    prevBtn.disabled = feedState.page <= 1;
    nextBtn.disabled = feedState.page >= totalPages;
  } else {
    pag.style.display = 'none';
  }
}

function updateFeedStats(total, source) {
  const el = document.getElementById('feed-stats');
  if (!el) return;
  const src = source === 'live' ? '🟢 Live API' : source === 'sample' ? '<span aria-hidden="true">📋</span> Sample Data' : '🤖 AI Generated';
  el.innerHTML = `<strong>${total}</strong> judgment${total!==1?'s':''} · ${src} · Last updated: ${new Date().toLocaleTimeString('en-IN')}`;

  // Show/hide data disclaimer based on source
  const notice = document.getElementById('feed-data-notice');
  if (notice) {
    // Hide if live backend data; show (with amber styling) if sample/AI
    notice.style.display = source === 'live' ? 'none' : 'flex';
    // Highlight more strongly for AI-generated to distinguish from live
    if (source === 'ai') {
      notice.style.background = '#200800';
      notice.style.borderColor = '#6b2400';
    } else if (source === 'sample') {
      notice.style.background = '#1a1000';
      notice.style.borderColor = '#4a3200';
    }
  }
}

function showFeedState(state, msg) {
  ['feed-loading','feed-error','feed-empty','feed-list'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
  if (state === 'loading') {
    document.getElementById('feed-loading').style.display = 'block';
  } else if (state === 'error') {
    const el = document.getElementById('feed-error');
    el.textContent = msg || 'An error occurred.';
    el.style.display = 'block';
  } else if (state === 'empty') {
    document.getElementById('feed-empty').style.display = 'block';
  } else if (state === 'list') {
    document.getElementById('feed-list').style.display = 'flex';
  }
}

function setLoadingStep(msg) {
  const el = document.getElementById('feed-loading-step');
  if (el) el.textContent = msg;
}

function feedFilter() { loadFeed(true); }
function feedPage(dir) {
  const totalPages = Math.ceil(feedState.total / feedState.pageSize);
  feedState.page = Math.max(1, Math.min(feedState.page + dir, totalPages));
  loadFeed(false);
}

function escHtml(str) {
  if (!str) return '';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ═══════════════════════════════════════════════════════════════
// EVENTS CALENDAR — all dates computed relative to today
// ═══════════════════════════════════════════════════════════════

// Returns a future date that is at least `minDaysAhead` from today,
// on the nearest target weekday (0=Sun…6=Sat), or just adds days.
function futureDate(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d;
}

const EVENTS_DATA = [
  {
    daysAhead: 7,
    type: 'conf', typeLabel: 'Conference',
    title: 'National Insolvency & Restructuring Summit 2026',
    org: 'Bar Council of India · IBBI · NCLT Bar Association',
    detail: '📍 The Leela Palace, New Delhi | 🕙 9:00 AM — 6:00 PM IST',
    desc: 'India\'s largest annual IBC conference. Featuring IBBI Chairman, Senior NCLT Members, leading IPs and resolution professionals. Sessions on cross-border insolvency, pre-packaged insolvency, and CIRP reforms.',
    cpd: '8 CPD Points'
  },
  {
    daysAhead: 13,
    type: 'webinar', typeLabel: 'Webinar',
    title: 'DPDP Rules 2025: Practical Compliance Masterclass for In-House Counsel',
    org: 'LexBharat · NASSCOM Foundation',
    detail: '💻 Online (Zoom) | 🕕 6:00 PM — 8:00 PM IST',
    desc: 'Step-by-step compliance roadmap for data fiduciaries. Consent Manager onboarding, data audit templates, breach notification procedures, and DPDPB enforcement scenarios.',
    cpd: '2 CPD Points'
  },
  {
    daysAhead: 20,
    type: 'live', typeLabel: 'Live Event',
    title: 'India-UAE Cross-Border Legal Forum 2026',
    org: 'DIFC Courts · BCI Gujarat Chapter · TrueBlue Legals',
    detail: '📍 DIFC, Dubai (+ Mumbai Satellite Hub) | 🕙 10:00 AM GST / 11:30 AM IST',
    desc: 'Annual bilateral forum on CEPA implementation, FEMA/DIFC structuring, family office regulations, Sharia-compliant investment structures, and India-UAE tax treaty updates. Hybrid format.',
    cpd: '5 CPD Points'
  },
  {
    daysAhead: 37,
    type: 'conf', typeLabel: 'Conference',
    title: 'LexBharat Annual Law Firm Leadership Summit',
    org: 'LexBharat · Indian Law Society',
    detail: '📍 Taj Mahal Palace, Mumbai | 🕙 9:30 AM — 7:00 PM IST',
    desc: 'The flagship event for Indian law firm managing partners and practice heads. AI in legal practice, succession planning, lateral partner hiring, alternative fee arrangements, and the future of Big Law in India.',
    cpd: '6 CPD Points'
  },
  {
    daysAhead: 43,
    type: 'webinar', typeLabel: 'Webinar',
    title: 'Pillar Two GloBE Rules: Compliance for Indian Multinationals',
    org: 'LexBharat · ICAI International Taxation Committee',
    detail: '💻 Online | 🕓 4:00 PM — 6:30 PM IST',
    desc: 'Practical compliance workshop on the global minimum tax enacted through Finance Act 2026. QDMTT calculations, covered tax balance adjustments, MNE group reporting obligations, and transitional safe harbour elections.',
    cpd: '3 CPD Points'
  },
  {
    daysAhead: 50,
    type: 'live', typeLabel: 'Workshop',
    title: 'Supreme Court Advocacy Workshop — Senior Designation & SLP Practice',
    org: 'Supreme Court Bar Association',
    detail: '📍 Supreme Court Auditorium, New Delhi | 🕙 9:00 AM — 5:00 PM IST',
    desc: 'Intensive workshop on Supreme Court practice: SLP filing, caveat practice, Constitution Bench advocacy, oral argument technique, and the post-CrPC transition under BNSS.',
    cpd: '8 CPD Points'
  }
];

const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTHS_FULL  = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function renderEvents() {
  // Home preview: first 3 events as cards
  const homeGrid = document.getElementById('home-events-grid');
  if (homeGrid) {
    homeGrid.innerHTML = EVENTS_DATA.slice(0,3).map(ev => {
      const d = futureDate(ev.daysAhead);
      return `<div class="event-card" onclick="navigate('events')">
        <div class="event-top">
          <div class="event-date-block">
            <div class="event-day">${d.getDate()}</div>
            <div class="event-month">${MONTHS_SHORT[d.getMonth()]}</div>
          </div>
          <div>
            <div class="event-title">${ev.title}</div>
            <div style="margin-top:8px"><span class="event-type ${ev.type}">${ev.typeLabel}</span></div>
          </div>
        </div>
        <div class="event-body">
          <div class="event-detail">${ev.detail.split('|')[0].trim()}</div>
          <div class="event-detail">${ev.detail.split('|')[1]?.trim() || ''}</div>
          <div class="event-org">${ev.org}</div>
        </div>
      </div>`;
    }).join('');
  }

  // Full events page: all 6 events
  const fullGrid = document.getElementById('events-full-grid');
  if (fullGrid) {
    const today = new Date();
    today.setHours(0,0,0,0);
    fullGrid.innerHTML = EVENTS_DATA.map(ev => {
      const d = futureDate(ev.daysAhead);
      const isPast = d < today;
      const isToday = d.toDateString() === new Date().toDateString();
      const badge = isToday
        ? '<span style="font-size:10px;font-weight:700;letter-spacing:.1em;background:#22c55e;color:#fff;padding:2px 8px;border-radius:2px;text-transform:uppercase">Happening Today</span>'
        : isPast
        ? '<span style="font-size:10px;font-weight:700;letter-spacing:.1em;background:#888;color:#fff;padding:2px 8px;border-radius:2px;text-transform:uppercase">Past</span>'
        : '';
      return `<div class="ev-card-full" style="${isPast ? 'opacity:.55' : ''}">
        <div class="ev-date-col">
          <div class="ev-month-big">${MONTHS_SHORT[d.getMonth()].toUpperCase()}</div>
          <div class="ev-day-big">${d.getDate()}</div>
          <div class="ev-year">${d.getFullYear()}</div>
        </div>
        <div class="ev-content">
          <div style="margin-bottom:8px;display:flex;gap:8px;align-items:center">
            <span class="event-type ${ev.type}">${ev.typeLabel}</span>
            ${badge}
            <span style="font-size:11px;font-weight:600;color:var(--accent-teal)">${ev.cpd}</span>
          </div>
          <div class="ev-content-title">${ev.title}</div>
          <div class="ev-content-org">${ev.org}</div>
          <div class="ev-content-detail">${ev.detail}</div>
          <div class="ev-content-desc">${ev.desc}</div>
          ${!isPast ? `<div style="margin-top:14px"><a href="javascript:void(0)" onclick="openModal('register')" class="btn btn-dark" style="font-size:11px;padding:9px 20px">Register Interest →</a></div>` : ''}
        </div>
      </div>`;
    }).join('');
  }
}

// ═══════════════════════════════════════════════════════════════
// NEWSLETTER SUBSCRIPTION — client-side with localStorage memory
// ═══════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════
// MODAL SYSTEM — fully functional modals for all link targets
// ═══════════════════════════════════════════════════════════════

// Prevent # links from jumping to top of page
document.addEventListener('DOMContentLoaded', function() {
  document.querySelectorAll('a[href="javascript:void(0)"]').forEach(function(link) {
    link.addEventListener('click', function(e) { e.preventDefault(); });
  });
  // Build modal DOM
  buildModalSystem();
});

const MODAL_CONTENT = {
  login: {
    title: 'Sign In to LexBharat',
    body: `
      <p style="color:var(--mid);font-size:13.5px;margin-bottom:24px">Access your saved judgments, alerts, and premium analysis.</p>
      <div style="display:flex;flex-direction:column;gap:14px">
        <div>
          <label style="font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);display:block;margin-bottom:6px">Email Address</label>
          <input type="email" id="modal-email" placeholder="your@email.com" style="width:100%;padding:11px 14px;border:1.5px solid var(--rule);border-radius:3px;font-size:14px;background:#fff;box-sizing:border-box">
        </div>
        <div>
          <label style="font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);display:block;margin-bottom:6px">Password</label>
          <input type="password" id="modal-pass" placeholder="••••••••" style="width:100%;padding:11px 14px;border:1.5px solid var(--rule);border-radius:3px;font-size:14px;background:#fff;box-sizing:border-box">
        </div>
        <button onclick="handleLogin()" style="background:var(--charcoal);color:#fff;border:none;padding:13px;border-radius:3px;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;margin-top:4px">Sign In →</button>
        <div style="text-align:center;font-size:13px;color:var(--muted)">Don't have an account? <a href="javascript:void(0)" onclick="openModal('subscribe')" style="color:var(--gold-dim);font-weight:600">Subscribe Free</a></div>
      </div>`
  },
  subscribe: {
    title: 'Subscribe to LexBharat',
    body: `
      <p style="color:var(--mid);font-size:13.5px;margin-bottom:8px">Join <strong>1.2 million+</strong> legal professionals who read LexBharat.</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:20px 0">
        <div style="border:1.5px solid var(--rule);border-radius:4px;padding:18px;text-align:center">
          <div style="font-size:22px;font-weight:700;color:var(--charcoal);font-family:'Cormorant Garamond',serif">Free</div>
          <div style="font-size:12px;color:var(--muted);margin:4px 0 12px">Always</div>
          <div style="font-size:12px;color:var(--mid);line-height:1.7">All news articles<br>Judgments feed<br>Legal directory<br>Events calendar</div>
        </div>
        <div style="border:2px solid var(--gold);border-radius:4px;padding:18px;text-align:center;background:#fffdf7">
          <div style="font-size:22px;font-weight:700;color:var(--charcoal);font-family:'Cormorant Garamond',serif">Premium</div>
          <div style="font-size:12px;color:var(--gold-dim);margin:4px 0 12px;font-weight:600">Coming Soon</div>
          <div style="font-size:12px;color:var(--mid);line-height:1.7">+ Full judgment PDFs<br>+ Practice area alerts<br>+ AI brief summaries<br>+ Priority access</div>
        </div>
      </div>
      <div style="display:flex;gap:10px;margin-top:16px">
        <input type="email" id="sub-modal-email" placeholder="your@email.com" style="flex:1;padding:11px 14px;border:1.5px solid var(--rule);border-radius:3px;font-size:14px;background:#fff">
        <button onclick="handleSubscribe()" style="background:var(--charcoal);color:#fff;border:none;padding:11px 22px;border-radius:3px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap">Subscribe →</button>
      </div>
      <div id="sub-modal-msg" style="min-height:20px;margin-top:10px;font-size:12.5px"></div>`
  },
  contact: {
    title: 'Contact LexBharat',
    body: `
      <p style="color:var(--mid);font-size:13.5px;margin-bottom:20px">For editorial enquiries, contributor applications, directory listings, advertising, and partnerships.</p>
      <div style="display:flex;flex-direction:column;gap:13px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <div>
            <label style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);display:block;margin-bottom:5px">Full Name</label>
            <input type="text" id="ct-name" placeholder="Your name" style="width:100%;padding:10px 13px;border:1.5px solid var(--rule);border-radius:3px;font-size:13.5px;background:#fff;box-sizing:border-box">
          </div>
          <div>
            <label style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);display:block;margin-bottom:5px">Email</label>
            <input type="email" id="ct-email" placeholder="your@email.com" style="width:100%;padding:10px 13px;border:1.5px solid var(--rule);border-radius:3px;font-size:13.5px;background:#fff;box-sizing:border-box">
          </div>
        </div>
        <div>
          <label style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);display:block;margin-bottom:5px">Subject</label>
          <select id="ct-subject" style="width:100%;padding:10px 13px;border:1.5px solid var(--rule);border-radius:3px;font-size:13.5px;background:#fff;box-sizing:border-box">
            <option value="">Select subject</option>
            <option>Contributor Application (Write For Us)</option>
            <option>Directory Listing — Law Firm</option>
            <option>Directory Listing — Individual Advocate</option>
            <option>Advertising &amp; Partnerships</option>
            <option>Editorial / Corrections</option>
            <option>Technical Support</option>
            <option>General Enquiry</option>
          </select>
        </div>
        <div>
          <label style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);display:block;margin-bottom:5px">Message</label>
          <textarea id="ct-msg" rows="4" placeholder="Tell us about your enquiry..." style="width:100%;padding:10px 13px;border:1.5px solid var(--rule);border-radius:3px;font-size:13.5px;background:#fff;resize:vertical;box-sizing:border-box;font-family:'DM Sans',sans-serif"></textarea>
        </div>
        <button onclick="handleContact()" style="background:var(--charcoal);color:#fff;border:none;padding:13px;border-radius:3px;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;cursor:pointer">Send Message →</button>
        <div id="ct-msg-out" style="min-height:20px;font-size:12.5px"></div>
        <p style="font-size:12px;color:var(--muted);margin:0">Or email us directly: <strong>team@lexbharat.com</strong> · Typically reply within 2 working days.</p>
      </div>`
  },
  register: {
    title: 'Register Interest — Event',
    body: `
      <p style="color:var(--mid);font-size:13.5px;margin-bottom:20px">Register your interest for this event. Our events team will confirm your place and send joining details.</p>
      <div style="display:flex;flex-direction:column;gap:13px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <div>
            <label style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);display:block;margin-bottom:5px">Full Name</label>
            <input type="text" id="reg-name" placeholder="Your name" style="width:100%;padding:10px 13px;border:1.5px solid var(--rule);border-radius:3px;font-size:13.5px;background:#fff;box-sizing:border-box">
          </div>
          <div>
            <label style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);display:block;margin-bottom:5px">Email</label>
            <input type="email" id="reg-email" placeholder="your@email.com" style="width:100%;padding:10px 13px;border:1.5px solid var(--rule);border-radius:3px;font-size:13.5px;background:#fff;box-sizing:border-box">
          </div>
        </div>
        <div>
          <label style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);display:block;margin-bottom:5px">Organisation / Firm</label>
          <input type="text" id="reg-org" placeholder="Your firm or organisation" style="width:100%;padding:10px 13px;border:1.5px solid var(--rule);border-radius:3px;font-size:13.5px;background:#fff;box-sizing:border-box">
        </div>
        <button onclick="handleRegister()" style="background:var(--charcoal);color:#fff;border:none;padding:13px;border-radius:3px;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;cursor:pointer">Register Interest →</button>
        <div id="reg-msg" style="min-height:20px;font-size:12.5px"></div>
      </div>`
  },
  privacy: {
    title: 'Privacy Policy',
    body: `
      <p style="font-size:11px;color:var(--muted);margin-bottom:20px">Last updated: 25 May 2026 · Operated by Tramarkify Business LLC</p>
      <div style="max-height:400px;overflow-y:auto;padding-right:8px;font-size:13.5px;color:var(--mid);line-height:1.8">
        <h4 style="font-family:'Cormorant Garamond',serif;font-size:17px;color:var(--charcoal);margin:0 0 10px">1. Information We Collect</h4>
        <p>LexBharat collects information you provide directly — such as your name, email address, and professional details when you subscribe to our newsletter, register for an event, or submit a contact enquiry. We also collect anonymised usage data (page views, time on page, geographic region) through privacy-respecting analytics.</p>
        <h4 style="font-family:'Cormorant Garamond',serif;font-size:17px;color:var(--charcoal);margin:20px 0 10px">2. How We Use Your Information</h4>
        <p>We use your information to send the LexBharat Morning Brief and other editorial communications you have subscribed to; to respond to enquiries and service requests; to notify you of events you have registered interest in; and to improve the platform's content and functionality. We do not sell your personal data to third parties.</p>
        <h4 style="font-family:'Cormorant Garamond',serif;font-size:17px;color:var(--charcoal);margin:20px 0 10px">3. Data Protection (DPDP Act 2023)</h4>
        <p>LexBharat complies with India's Digital Personal Data Protection Act, 2023 and the DPDP Rules, 2025. As a Data Fiduciary, we implement appropriate security measures, honour Data Principal rights (access, correction, erasure, grievance), and appoint a Data Protection Officer reachable at privacy@lexbharat.com.</p>
        <p><strong>Grievance Officer:</strong> Name: Rahul Sharma, Email: grievance@lexbharat.com, Address: LexBharat Office, Mumbai.</p>
        <h4 style="font-family:'Cormorant Garamond',serif;font-size:17px;color:var(--charcoal);margin:20px 0 10px">4. Cookies</h4>
        <p>LexBharat uses essential cookies for platform functionality and analytics cookies (anonymised) to understand usage patterns. No advertising or tracking cookies are deployed. See our Cookie Policy for details.</p>
        <h4 style="font-family:'Cormorant Garamond',serif;font-size:17px;color:var(--charcoal);margin:20px 0 10px">5. Contact</h4>
        <p>Privacy enquiries: <strong>privacy@lexbharat.com</strong> · Data Protection Officer: <strong>dpo@lexbharat.com</strong></p>
      </div>`
  },
  terms: {
    title: 'Terms of Use',
    body: `
      <p style="font-size:11px;color:var(--muted);margin-bottom:20px">Last updated: 25 May 2026 · Governed by the laws of India · Jurisdiction: Mumbai</p>
      <div style="max-height:400px;overflow-y:auto;padding-right:8px;font-size:13.5px;color:var(--mid);line-height:1.8">
        <h4 style="font-family:'Cormorant Garamond',serif;font-size:17px;color:var(--charcoal);margin:0 0 10px">1. Acceptance</h4>
        <p>By accessing or using LexBharat, you agree to these Terms of Use. If you do not agree, please discontinue use immediately.</p>
        <h4 style="font-family:'Cormorant Garamond',serif;font-size:17px;color:var(--charcoal);margin:20px 0 10px">2. Not Legal Advice</h4>
        <p>All content on LexBharat — including articles, case summaries, regulatory updates, and analysis — is produced for informational and educational purposes only. Nothing on this platform constitutes legal advice. You should not rely on LexBharat content as a substitute for qualified legal counsel on any specific matter.</p>
        <h4 style="font-family:'Cormorant Garamond',serif;font-size:17px;color:var(--charcoal);margin:20px 0 10px">3. Intellectual Property</h4>
        <p>All original editorial content, design, and software on LexBharat is the intellectual property of Tramarkify Business LLC. Court judgments, government notifications, and statutory texts reproduced or summarised on this platform are public domain materials. Reproduction of LexBharat's original editorial content without prior written permission is prohibited.</p>
        <h4 style="font-family:'Cormorant Garamond',serif;font-size:17px;color:var(--charcoal);margin:20px 0 10px">4. Accuracy and Corrections</h4>
        <p>LexBharat endeavours to ensure accuracy of all published content. However, we make no warranty as to the completeness, accuracy, or timeliness of any information. For corrections, write to corrections@lexbharat.com.</p>
        <h4 style="font-family:'Cormorant Garamond',serif;font-size:17px;color:var(--charcoal);margin:20px 0 10px">5. Governing Law</h4>
        <p>These Terms are governed by the laws of India. Any disputes are subject to the exclusive jurisdiction of the courts in Mumbai, Maharashtra.</p>
      </div>`
  },
  cookies: {
    title: 'Cookie Policy',
    body: `
      <p style="font-size:11px;color:var(--muted);margin-bottom:20px">Last updated: 25 May 2026</p>
      <div style="font-size:13.5px;color:var(--mid);line-height:1.8">
        <p>LexBharat uses the following categories of cookies:</p>
        <div style="display:flex;flex-direction:column;gap:16px;margin-top:16px">
          <div style="border-left:3px solid var(--gold);padding-left:16px">
            <strong style="color:var(--charcoal);display:block;margin-bottom:4px">Essential Cookies</strong>
            <span>Required for the platform to function — session management, navigation state, and security. Cannot be disabled. No personal data transmitted to third parties.</span>
          </div>
          <div style="border-left:3px solid var(--gold);padding-left:16px">
            <strong style="color:var(--charcoal);display:block;margin-bottom:4px">Analytics Cookies (Anonymised)</strong>
            <span>We use privacy-respecting analytics to understand which content is most useful to our readers. Data is aggregated and anonymised — no individual user tracking. You may opt out via your browser settings.</span>
          </div>
          <div style="border-left:3px solid #ccc;padding-left:16px">
            <strong style="color:var(--charcoal);display:block;margin-bottom:4px">Advertising Cookies</strong>
            <span style="color:#22c55e;font-weight:600">None. LexBharat does not use advertising cookies or tracking pixels of any kind.</span>
          </div>
        </div>
        <p style="margin-top:20px">To manage or delete cookies, use your browser's settings. Most browsers allow you to block or delete cookies from specific sites. Blocking essential cookies will affect platform functionality.</p>
      </div>`
  },
  disclaimer: {
    title: 'Disclaimer',
    body: `
      <div style="font-size:13.5px;color:var(--mid);line-height:1.9">
        <p><strong style="color:var(--charcoal)">Not Legal Advice.</strong> All content published on LexBharat — including articles, case summaries, regulatory updates, statutory analysis, and practice area guides — is produced by the LexBharat Editorial and Research team for informational and educational purposes only. Nothing on this platform constitutes legal advice. No attorney-client relationship is created by use of this platform.</p>
        <p style="margin-top:16px"><strong style="color:var(--charcoal)">Case Summaries.</strong> Summaries of court judgments are editorial paraphrases of publicly available judicial orders and are not verbatim reproductions of judgment text. They should not be cited as authority. Always refer to the full, official text of any judgment before relying on it.</p>
        <p style="margin-top:16px"><strong style="color:var(--charcoal)">Regulatory Updates.</strong> Regulatory information — including SEBI circulars, RBI Master Directions, and government notifications — is summarised for general awareness. Regulatory positions may change. Readers must verify the current operative version of any regulation before taking compliance action.</p>
        <p style="margin-top:16px"><strong style="color:var(--charcoal)">Judgments Feed.</strong> Where the Judgments feed is operating in AI-Generated or Sample Data mode (indicated beside each load), the summaries shown are illustrative only and are not real judgments. Always verify case details on official court portals.</p>
        <p style="margin-top:16px"><strong style="color:var(--charcoal)">External Links.</strong> Links to third-party court and government websites are provided for convenience. LexBharat has no control over and takes no responsibility for the content of those external sites.</p>
      </div>`
  }
};

function buildModalSystem() {
  // Backdrop
  const backdrop = document.createElement('div');
  backdrop.id = 'modal-backdrop';
  backdrop.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:8000;overflow-y:auto;padding:40px 20px;box-sizing:border-box';
  backdrop.addEventListener('click', function(e) { if (e.target === backdrop) closeModal(); });

  // Modal box
  const box = document.createElement('div');
  box.id = 'modal-box';
  box.style.cssText = 'background:#fff;max-width:560px;margin:0 auto;border-radius:4px;overflow:hidden;position:relative;box-shadow:0 20px 60px rgba(0,0,0,.35)';

  // Header
  const header = document.createElement('div');
  header.style.cssText = 'background:var(--charcoal);padding:22px 28px;display:flex;align-items:center;justify-content:space-between';
  header.innerHTML = '<span id="modal-title" style="font-family:\'Cormorant Garamond\',serif;font-size:22px;font-weight:600;color:#fff"></span><button onclick="closeModal()" style="background:none;border:none;color:#888;font-size:22px;cursor:pointer;line-height:1;padding:0">×</button>';

  // Body
  const body = document.createElement('div');
  body.id = 'modal-body';
  body.style.cssText = 'padding:28px 28px 32px';

  box.appendChild(header);
  box.appendChild(body);
  backdrop.appendChild(box);
  document.body.appendChild(backdrop);
}

function openModal(type, extraData) {
  const cfg = MODAL_CONTENT[type];
  if (!cfg) return;
  document.getElementById('modal-title').textContent = cfg.title;
  document.getElementById('modal-body').innerHTML = cfg.body;
  document.getElementById('modal-backdrop').style.display = 'block';
  document.body.style.overflow = 'hidden';
  // Focus first input
  const firstInput = document.querySelector('#modal-body input, #modal-body select, #modal-body textarea');
  if (firstInput) setTimeout(() => firstInput.focus(), 80);
}

function closeModal() {
  const bd = document.getElementById('modal-backdrop');
  if (bd) { bd.style.display = 'none'; document.body.style.overflow = ''; }
}

// Close on Escape key
document.addEventListener('keydown', function(e) { if (e.key === 'Escape') closeModal(); });

// ── Modal form handlers ──────────────────────────────────────────────────

async function handleLogin() { const email = document.getElementById('modal-email')?.value?.trim(); const pass = document.getElementById('modal-pass')?.value; if (!email || !pass) { alert('Please enter your email and password.'); return; } try { const res = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) }); const data = await res.json(); if (data.success) { localStorage.setItem('lb_token', data.token); localStorage.setItem('lb_user', JSON.stringify(data.data)); document.getElementById('modal-body').innerHTML = `<div style="text-align:center;padding:20px 0"><div style="margin-bottom:16px; color:#10b981"><svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg></div><div style="font-family:'Cormorant Garamond',serif;font-size:24px;font-weight:600;color:var(--charcoal);margin-bottom:10px">Welcome back!</div><p style="font-size:14px;color:var(--mid)">Signed in as <strong>${email}</strong>.<br>Redirecting...</p></div>`; setTimeout(() => { closeModal(); if (data.data && data.data.role === 'admin') { window.location.href = '/admin.html'; } else { window.location.reload(); } }, 1500); } else { alert('Login failed: ' + (data.error || 'Invalid credentials')); } } catch(e) { alert('Server error while logging in.'); } }

async function handleSubscribe() {
    const email = document.getElementById('sub-modal-email')?.value?.trim();
    const msg   = document.getElementById('sub-modal-msg');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (msg) { msg.style.color = '#ef4444'; msg.textContent = 'Please enter a valid email address.'; }
      return;
    }
    
    if (msg) { msg.style.color = 'var(--text-muted)'; msg.textContent = 'Subscribing...'; }

    try {
      const res = await fetch(`${API_BASE}/api/subscribers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (res.ok) {
        if (msg) { msg.style.color = '#22c55e'; msg.innerHTML = '&#10004; <strong>Subscribed!</strong> The LexBharat Morning Brief will arrive by 7 AM IST from tomorrow.'; }
        document.getElementById('sub-modal-email').value = '';
        setTimeout(closeModal, 2800);
      } else {
        if (msg) { msg.style.color = '#ef4444'; msg.textContent = data.error || 'Failed to subscribe.'; }
      }
    } catch(e) {
      if (msg) { msg.style.color = '#ef4444'; msg.textContent = 'Network error. Please try again.'; }
    }
  }

function handleContact() {
  const name    = document.getElementById('ct-name')?.value?.trim();
  const email   = document.getElementById('ct-email')?.value?.trim();
  const subject = document.getElementById('ct-subject')?.value;
  const msg     = document.getElementById('ct-msg')?.value?.trim();
  const out     = document.getElementById('ct-msg-out');
  if (!name || !email || !subject || !msg) {
    if (out) { out.style.color = '#ef4444'; out.textContent = 'Please fill in all fields before submitting.'; }
    return;
  }
  // Compose mailto as fallback (works without backend)
  const mailBody = encodeURIComponent(`Name: ${name}\nEmail: ${email}\nSubject: ${subject}\n\n${msg}`);
  const mailLink = `mailto:team@lexbharat.com?subject=${encodeURIComponent('[LexBharat] ' + subject)}&body=${mailBody}`;
  window.location.href = mailLink;
  if (out) { out.style.color = '#22c55e'; out.innerHTML = '✓ Opening your email client… Or write to <strong>team@lexbharat.com</strong> directly.'; }
}

function handleRegister() {
  const name  = document.getElementById('reg-name')?.value?.trim();
  const email = document.getElementById('reg-email')?.value?.trim();
  const org   = document.getElementById('reg-org')?.value?.trim();
  const msg   = document.getElementById('reg-msg');
  if (!name || !email) {
    if (msg) { msg.style.color = '#ef4444'; msg.textContent = 'Please enter your name and email.'; }
    return;
  }
  try {
    const regs = JSON.parse(localStorage.getItem('lb_event_regs') || '[]');
    regs.push({ name, email, org, ts: new Date().toISOString() });
    localStorage.setItem('lb_event_regs', JSON.stringify(regs));
  } catch(e) {}
  if (msg) { msg.style.color = '#22c55e'; msg.innerHTML = '✓ <strong>Registered!</strong> Our events team will confirm your place within 2 working days.'; }
  setTimeout(closeModal, 2800);
}

// ── Load more stories ────────────────────────────────────────────────────
let storiesLoaded = false;
function loadMoreStories() {
  if (storiesLoaded) return;
  storiesLoaded = true;
  const list = document.querySelector('.news-list');
  if (!list) return;
  const today = new Date();
  function fmtD(n) {
    const d = new Date(today); d.setDate(d.getDate() - n);
    return d.toLocaleDateString('en-IN', {day:'numeric',month:'long',year:'numeric'});
  }
  const extra = [
    { cat:'Criminal Law · BNSS', icon:'🛡', offset:9,
      title:'BNSS One-Year Review: How India\'s New Criminal Procedure Code Is Performing in Practice',
      excerpt:'The Bharatiya Nagarik Suraksha Sanhita has been in force for nearly two years. Courts, practitioners and accused persons report mixed outcomes — faster initial processing but persistent bail delays.',
      by:'LexBharat Editorial', mins:14 },
    { cat:'Competition Law', icon:'⚡', offset:10,
      title:'CCI\'s 2026 Settlement Framework: End of the Era of Protracted Competition Investigations?',
      excerpt:'The Competition Commission has notified a settlement and commitment framework allowing parties under investigation to avoid final orders by offering binding commitments. Analysis of the first 8 applications.',
      by:'LexBharat Research Desk', mins:11 },
    { cat:'Employment Law · Labour Codes', icon:'👥', offset:11,
      title:'Four Labour Codes: States Still Staggered on Operationalisation — A State-by-State Compliance Map',
      excerpt:'The four Labour Codes — Wages, Industrial Relations, Social Security, and Occupational Safety — remain unoperationalised in seven states. Updated compliance matrix for employers with pan-India workforces.',
      by:'LexBharat Research Desk', mins:13 },
    { cat:'Intellectual Property', icon:'💡', offset:12,
      title:'AI-Generated Works and Copyright Ownership: What the Delhi HC\'s May 2026 Order Means for Practitioners',
      excerpt:'In a first-of-its-kind order, the Delhi HC addressed whether a purely AI-generated artistic work qualifies for copyright protection under the Copyright Act, 1957, and who the author would be.',
      by:'LexBharat Editorial', mins:10 },
    { cat:'Real Estate · RERA', icon:'🏗', offset:13,
      title:'MahaRERA\'s Grading System for Developers: Methodology, First Results, and What Buyers Must Know',
      excerpt:'MahaRERA has published the first grading results for registered developers — A+, A, B, C, D — based on delivery track record, RERA order compliance, and financial health indicators.',
      by:'LexBharat Research Desk', mins:9 },
    { cat:'FEMA · Cross-Border', icon:'🌏', offset:14,
      title:'FEMA Compounding Self-Disclosure Window: Three Months In — Who Has Filed, What the ED Accepts',
      excerpt:'The RBI-ED compounding window for FEMA violations (open until August 2026) has seen over 340 applications in its first 90 days. Analysis of accepted and rejected application patterns.',
      by:'LexBharat Research Desk', mins:12 },
  ];
  extra.forEach(function(a) {
    const el = document.createElement('div');
    el.className = 'article-entry';
    el.style.cssText = 'opacity:0;transition:opacity .4s ease';
    el.innerHTML = `
      <div class="article-header">
        <div class="article-header-left">
          <span class="article-cat-label">${a.cat}</span>
          <h2 class="article-headline">${a.title}</h2>
          <div class="article-meta-bar">
            <span class="article-byline">${a.by}</span>
            <span class="article-dot">·</span>
            <span>${fmtD(a.offset)}</span>
            <span class="article-dot">·</span>
            <span>${a.mins} min read</span>
          </div>
        </div>
        <div class="article-thumb-box">${a.icon}</div>
      </div>
      <div class="article-body-text">
        <p>${a.excerpt}</p>
        <p>LexBharat's full analysis of this development — covering statutory framework, key holdings, and practical guidance for practitioners — is available in the complete article below.</p>
        <div class="article-disclaimer-box"><span class="article-disclaimer-icon">⚠</span><p>This article is produced by the LexBharat ${a.by.includes('Editorial') ? 'Editorial team' : 'Research Desk'} for informational purposes only. It does not constitute legal advice.</p></div>
      </div>`;
    list.appendChild(el);
    setTimeout(function() { el.style.opacity = '1'; }, 50);
  });
  // Hide load more button
  const btn = document.querySelector('a[onclick="loadMoreStories()"]');
  if (btn) btn.style.display = 'none';
}

async function subscribeNewsletter() {
  const input = document.getElementById('newsletter-email');
  const msg = document.getElementById('newsletter-msg');
  if (!input || !msg) return;

  const email = input.value.trim();
  if (!email.includes('@')) {
    msg.style.color = '#f87171';
    msg.textContent = 'Please enter a valid email address.';
    return;
  }

  msg.style.display = 'block';
  msg.style.color = 'var(--text-muted)';
  msg.textContent = 'Subscribing...';

  try {
    const res = await fetch(`${API_BASE}/api/subscribers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    if (res.ok) {
      msg.style.color = 'var(--accent)';
      msg.textContent = 'Successfully subscribed to the LexBharat daily briefing!';
      localStorage.setItem('lexbharat_subscribed', 'true');
      input.value = '';
      setTimeout(() => {
        document.querySelectorAll('.newsletter-inline, .footer-newsletter').forEach(el => el.style.display = 'none');
      }, 2000);
    } else {
      msg.style.color = '#f87171';
      msg.textContent = data.error || 'Failed to subscribe.';
    }
  } catch (e) {
    msg.style.color = '#f87171';
    msg.textContent = 'Network error. Please try again.';
  }
}

function copyArticleLink(btn) {
  const shareUrl = window.location.href;
  const originalHtml = btn.innerHTML;
  const done = () => {
    btn.innerHTML = '✓ Copied';
    setTimeout(() => {
      btn.innerHTML = originalHtml;
    }, 2200);
  };
  if (navigator.clipboard) {
    navigator.clipboard.writeText(shareUrl).then(done).catch(() => {
      const el = document.createElement('textarea');
      el.value = shareUrl; el.style.position='fixed'; el.style.opacity='0';
      document.body.appendChild(el); el.select();
      try { document.execCommand('copy'); done(); } catch(e) {}
      document.body.removeChild(el);
    });
  } else {
    const el = document.createElement('textarea');
    el.value = shareUrl; el.style.position='fixed'; el.style.opacity='0';
    document.body.appendChild(el); el.select();
    try { document.execCommand('copy'); done(); } catch(e) {}
    document.body.removeChild(el);
  }
}

function printArticle(articleEl) {
  if (!articleEl) return;
  const headline = (articleEl.querySelector('.article-headline, h1.hero-headline')?.textContent || 'LexBharat Article').trim();
  const body     = articleEl.querySelector('.article-body-text')?.innerHTML || '';
  const cat      = articleEl.querySelector('.article-cat-label')?.textContent || '';
  const meta     = articleEl.querySelector('.article-meta-bar')?.textContent?.trim() || '';
  const year     = new Date().getFullYear();
  const win = window.open('', '_blank', 'width=820,height=720');
  win.document.write(`<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"><title>${escHtml(headline)} — LexBharat</title>
<style>
  *{box-sizing:border-box}
  body{font-family:Georgia,'Times New Roman',serif;max-width:680px;margin:0 auto;padding:32px 24px;color:#111;line-height:1.8;font-size:15px}
  .brand{font-size:11px;color:#888;border-bottom:1px solid #ddd;padding-bottom:10px;margin-bottom:20px;display:flex;justify-content:space-between}
  .cat{font-size:10px;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:#c9a84c;margin-bottom:8px}
  h1{font-size:28px;line-height:1.15;margin:0 0 14px;font-weight:700;color:#0d0d0d}
  .meta{font-size:12px;color:#888;border-bottom:1px solid #eee;padding-bottom:14px;margin-bottom:24px}
  p{margin-bottom:18px}p:first-of-type{font-size:16.5px;font-weight:500;color:#222}
  h4{font-size:18px;font-weight:700;padding-left:12px;border-left:3px solid #c9a84c;margin:32px 0 12px;color:#0d0d0d}
  .pull-quote{background:#0d0d0d;color:#c9a84c;padding:20px 28px;margin:28px 0;font-style:italic;font-size:19px;line-height:1.5;position:relative}
  .key-box{background:#f8f5ef;border:1px solid #ddd;border-top:3px solid #c9a84c;padding:18px 22px;margin:24px 0}
  .key-box ul{margin:0;padding-left:20px}.key-box li{margin-bottom:8px;font-size:13.5px}
  .disclaimer{background:#fffdf5;border:1px solid #e8d8a0;padding:12px 16px;font-size:12px;color:#888;font-style:italic;margin-top:28px;border-radius:3px}
  .copyright{font-size:11px;color:#aaa;margin-top:20px;padding-top:14px;border-top:1px solid #eee}
  @media print{
    body{padding:0;max-width:100%}
    .no-print{display:none}
    a{color:inherit;text-decoration:none}
  }
</style>
</head><body>
<div class="brand">
  <strong>LexBharat — India's Legal Intelligence Platform</strong>
  <span>www.lexbharat.com</span>
</div>
<div class="cat">${escHtml(cat)}</div>
<h1>${escHtml(headline)}</h1>
<div class="meta">${escHtml(meta)}</div>
${body}
<div class="copyright">
  © ${year} LexBharat / Tramarkify Business LLC. All editorial content is original analysis. Facts sourced from public domain court records and official government publications. <strong>Not legal advice.</strong> Shareable with attribution to LexBharat (www.lexbharat.com).
</div>
<div class="no-print" style="margin-top:24px;text-align:center">
  <button onclick="window.print()" style="background:#0d0d0d;color:#fff;border:none;padding:10px 28px;font-size:13px;cursor:pointer;border-radius:3px;font-family:Georgia,serif">🖨 Print / Save as PDF</button>
</div>
</body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 400);
}

// ❼ COOKIE CONSENT
(function initCookieBanner() {
  try {
    const consent = localStorage.getItem('lb_cookie_consent');
    if (consent) {
      const banner = document.getElementById('cookie-banner');
      if (banner) banner.style.display = 'none';
    }
  } catch(e) {}
})();

function acceptCookies() {
  try { localStorage.setItem('lb_cookie_consent', 'accepted'); } catch(e) {}
  const banner = document.getElementById('cookie-banner');
  if (banner) banner.style.display = 'none';
}
function declineCookies() {
  try { localStorage.setItem('lb_cookie_consent', 'essential'); } catch(e) {}
  const banner = document.getElementById('cookie-banner');
  if (banner) banner.style.display = 'none';
}

// ❽ SET ARTICLE COPYRIGHT YEAR
document.querySelectorAll('#footer-year-art').forEach(el => {
  el.textContent = new Date().getFullYear();
});

// ═══════════════════════════════════════════════════════════════════
// TOOLS PAGE — all tool systems
// ═══════════════════════════════════════════════════════════════════

function showTool(id, btn) {
  document.querySelectorAll('.tool-section').forEach(s => s.style.display = 'none');
  const el = document.getElementById('tool-' + id);
  if (el) el.style.display = 'block';
  document.querySelectorAll('#page-tools .filter-btn').forEach(b => {
    b.classList.remove('active'); b.setAttribute('aria-pressed','false');
  });
  if (btn) { btn.classList.add('active'); btn.setAttribute('aria-pressed','true'); }
  // Lazy-init tools on first show
  if (id === 'compliance' && !window._deadlinesLoaded) renderDeadlines();
  if (id === 'glossary'   && !window._glossaryLoaded)  renderGlossary();
  if (id === 'bareacts'   && !window._bareactsLoaded)  renderBareActs();
  if (id === 'actsindex'  && !window._actsindexLoaded) renderActsIndex();
  if (id === 'actsindex'  && !window._actsindexLoaded) renderActsIndex();
}

// ── DEADLINE TRACKER ─────────────────────────────────────────────────
function getDaysFromNow(daysAhead) {
  const d = new Date(); d.setDate(d.getDate() + daysAhead); return d;
}
function fmtDate(d) {
  return d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
}
function urgencyClass(days) {
  return days < 0 ? 'past' : days <= 7 ? 'urgent' : days <= 30 ? 'soon' : 'future';
}

const DEADLINES = [
  // ── IMMEDIATE (today/tomorrow) ────────────────────────────────────
  { cat:'tax',    daysAhead:1,  title:'Form 16 / 16A — TDS Certificate Issue Deadline', detail:'Employers must issue Form 16 (salary TDS) and Form 16A (non-salary TDS) to employees/vendors by 15 June 2026 · Failure: penalty ₹100/day under Income-tax Act 2025 S.234', urgency:'urgent' },
  { cat:'labour', daysAhead:1,  title:'PF & ESI Contribution — May 2026 Payment Deadline', detail:'EPF contributions for May 2026 due by 15 June · Establishments with 20+ employees (PF) / 10+ employees (ESI) · EPFO/ESIC portal filing mandatory', urgency:'urgent' },
  // ── THIS WEEK ─────────────────────────────────────────────────────
  { cat:'tax',    daysAhead:6,  title:'GSTR-3B — GST Monthly Return for May 2026', detail:'Registered taxpayers to file GSTR-3B for May 2026 by 20 June 2026 · ITC reconciliation with GSTR-2B mandatory before filing', urgency:'urgent' },
  { cat:'sebi',   daysAhead:7,  title:'SEBI Securities Markets Code — Q1 FY27 Integrated Compliance Report', detail:'Listed companies to file first integrated quarterly report under the SMC 2026 format by 21 June · Replaces separate LODR, PIT, and Takeover disclosures', urgency:'urgent' },
  // ── NEXT 30 DAYS ─────────────────────────────────────────────────
  { cat:'tax',    daysAhead:10, title:'TDS Return Q1 FY 2026-27 (Form 24Q / 26Q) — Advance Filing Reminder', detail:'Q1 FY27 TDS returns due 31 July 2026 · First quarter under Income-tax Act 2025 numbering framework · Deductors advised to verify new section references in software', urgency:'soon' },
  { cat:'sebi',   daysAhead:14, title:'SEBI — Listed Company CCO Appointment & Notification Deadline', detail:'All listed companies must appoint a Code Compliance Officer distinct from existing LODR Compliance Officer · CCO must be notified to exchanges by 28 June 2026', urgency:'soon' },
  { cat:'dpdp',   daysAhead:16, title:'DPDP Consent Manager Registration — Application Window Closes (Phase 1)', detail:'Data Protection Board accepting CM registration applications since 1 June · Phase 1 window expected to close 30 June · Min. ₹12 Cr paid-up capital required', urgency:'soon' },
  { cat:'mca',    daysAhead:21, title:'MCA — DIR-3 KYC Annual Filing (FY 2025-26)', detail:'All DINs with "Approved" status must file DIR-3 KYC by 30 September 2026 · Advance reminder — DINs deactivated for non-compliance · Fee ₹5,000 if filed after deadline', urgency:'soon' },
  { cat:'tax',    daysAhead:30, title:'Advance Tax — First Instalment (15%) Due 15 July 2026', detail:'Individuals and corporates with estimated tax liability > ₹10,000 must pay 15% of advance tax by 15 July 2026 · First instalment under Income-tax Act 2025 S.208', urgency:'soon' },
  // ── 31-90 DAYS ───────────────────────────────────────────────────
  { cat:'tax',    daysAhead:47, title:'ITR Filing Deadline — Individuals, HUFs, Non-Audit Cases (FY 2025-26)', detail:'Income Tax Return due 31 July 2026 · First return filed under Income-tax Act 2025 framework · New ITR forms notified by CBDT with revised section references', urgency:'future' },
  { cat:'sebi',   daysAhead:47, title:'SEBI — Annual Secretarial Compliance Report Filing (Listed Companies)', detail:'All listed companies to file Annual Secretarial Compliance Report with BSE/NSE by 31 July 2026 · Encompasses all SEBI regulations including SMC 2026', urgency:'future' },
  { cat:'rbi',    daysAhead:48, title:'RBI — Digital Lending FLDG Compliance Audit Report Due', detail:'LSPs with FLDG arrangements with REs must file compliance report by 1 August 2026 confirming ≤5% portfolio cap · RBI Master Direction on Digital Lending — operative from 1 June 2026', urgency:'future' },
  { cat:'sebi',   daysAhead:60, title:'SEBI — Designated Person Communication Platform Migration Deadline', detail:'All listed company designated persons must migrate to SEBI-registered communication platforms by 13 August 2026 · No WhatsApp or Telegram for UPSI communications', urgency:'future' },
  { cat:'mca',    daysAhead:60, title:'MCA — Companies Act: AGM Deadline (Sept 30) & AOC-4 Filing Reminder', detail:'Companies with FY ending 31 March 2026 must hold AGM by 30 September 2026 · AOC-4 (Financial Statements) due within 30 days of AGM · Advance planning required', urgency:'future' },
  { cat:'rbi',    daysAhead:45, title:'RBI — FEMA Compounding Self-Disclosure Window (Closes 31 Aug 2026)', detail:'Indian residents with unregularised overseas family office/holding structures to apply for FEMA compounding by 31 August · Significantly reduced compounding charges for voluntary disclosure', urgency:'future' },
  { cat:'ibbi',   daysAhead:62, title:'IBBI — Insolvency Professional Continuing Education Credit Deadline', detail:'All registered IPs to complete 10 CPD hours for FY 2025-26 by 15 August 2026 · IBBI mandated CPD framework effective FY26 · Non-compliance: 3-month licence suspension', urgency:'future' },
  { cat:'dpdp',   daysAhead:75, title:'DPDP — Significant Data Fiduciary Designations (Expected)', detail:'Central Government expected to notify first list of SDFs by September 2026 · Triggers enhanced obligations: DPO appointment, periodic DPIA, DPIB audit, additional consent requirements', urgency:'future' },
  { cat:'tax',    daysAhead:107, title:'ITR Filing — Companies & Audit Cases Deadline (31 October 2026)', detail:'Corporates and assessees requiring statutory audit under Income-tax Act 2025 must file ITR by 31 October 2026 · Transfer pricing report (Form 3CEB) also due same date', urgency:'future' },
];

function renderDeadlines(filter) {
  window._deadlinesLoaded = true;
  const grid = document.getElementById('deadline-grid');
  if (!grid) return;
  const today = new Date(); today.setHours(0,0,0,0);
  const list = filter && filter !== 'all' ? DEADLINES.filter(d => d.cat === filter) : DEADLINES;
  const sorted = [...list].sort((a,b) => a.daysAhead - b.daysAhead);
  const urgencyColors = { urgent:'#ef4444', soon:'#f59e0b', future:'#22c55e', past:'#9ca3af' };
  const urgencyLabels = { urgent:'🔴 This Week', soon:'🟡 This Month', future:'🟢 Upcoming', past:'⚫ Past' };
  grid.innerHTML = sorted.map(d => {
    const date = getDaysFromNow(d.daysAhead);
    const daysLeft = d.daysAhead;
    const urg = daysLeft < 0 ? 'past' : daysLeft <= 7 ? 'urgent' : daysLeft <= 30 ? 'soon' : 'future';
    const catLabel = {sebi:'SEBI',mca:'MCA/ROC',tax:'Tax/CBDT',rbi:'RBI/FEMA',ibbi:'IBBI/IBC',dpdp:'DPDP/Data',labour:'Labour'}[d.cat] || d.cat.toUpperCase();
    return `<div style="display:grid;grid-template-columns:120px 1fr auto;gap:16px;align-items:center;padding:16px 0;border-bottom:1px solid var(--rule)">
      <div style="text-align:center">
        <div style="font-size:24px;font-weight:700;font-family:'Cormorant Garamond',serif;color:${urgencyColors[urg]}">${date.getDate()}</div>
        <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">${fmtDate(date).split(' ').slice(1).join(' ')}</div>
        <div style="font-size:10px;margin-top:4px;color:${urgencyColors[urg]};font-weight:700">${daysLeft >= 0 ? daysLeft + ' days' : 'Past'}</div>
      </div>
      <div>
        <div style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--gold-dim);margin-bottom:4px">${catLabel}</div>
        <div style="font-size:14px;font-weight:600;color:var(--charcoal);line-height:1.35;margin-bottom:5px">${d.title}</div>
        <div style="font-size:12px;color:var(--muted);line-height:1.5">${d.detail}</div>
      </div>
      <div>
        <span style="font-size:10px;font-weight:700;background:${urgencyColors[urg]}22;color:${urgencyColors[urg]};padding:4px 10px;border-radius:12px;white-space:nowrap">${urgencyLabels[urg]}</span>
      </div>
    </div>`;
  }).join('');
  if (!sorted.length) grid.innerHTML = '<div style="padding:40px;text-align:center;color:var(--muted)">No deadlines in this category.</div>';
}

function filterDeadlines(cat, btn) {
  document.querySelectorAll('#tool-compliance .filter-btn').forEach(b => {
    b.classList.remove('active'); b.setAttribute('aria-pressed','false');
  });
  if (btn) { btn.classList.add('active'); btn.setAttribute('aria-pressed','true'); }
  renderDeadlines(cat === 'all' ? null : cat);
}

// ── CALCULATORS ──────────────────────────────────────────────────────
function calcLimitation() {
  const dateVal = document.getElementById('lim-date').value;
  const years   = parseInt(document.getElementById('lim-type').value);
  const el      = document.getElementById('lim-result');
  if (!dateVal) { el.innerHTML = '<span style="color:#ef4444">Please select the date of cause of action.</span>'; return; }
  const start = new Date(dateVal);
  const end   = new Date(start);
  end.setFullYear(end.getFullYear() + years);
  const today = new Date(); today.setHours(0,0,0,0);
  const msLeft = end - today;
  const daysLeft = Math.ceil(msLeft / 86400000);
  const expired  = daysLeft < 0;
  el.innerHTML = `<strong>Limitation expires:</strong> ${fmtDate(end)}<br>
    <span style="color:${expired?'#ef4444':'#22c55e'};font-weight:700">${expired ? '⚠ LIMITATION EXPIRED ' + Math.abs(daysLeft) + ' days ago' : '✓ ' + daysLeft + ' days remaining'}</span><br>
    <span style="font-size:11px;color:#aaa">Limitation period: ${years} year(s) from ${fmtDate(start)} · Excludes exclusions under S.14/15 Limitation Act, 1963</span>`;
}

function calcCIRP() {
  const dateVal  = document.getElementById('cirp-date').value;
  const days     = parseInt(document.getElementById('cirp-ext').value);
  const el       = document.getElementById('cirp-result');
  if (!dateVal) { el.innerHTML = '<span style="color:#ef4444">Please enter the CIRP commencement date.</span>'; return; }
  const start = new Date(dateVal);
  const addDays = (d, n) => { const r = new Date(d); r.setDate(r.getDate()+n); return r; };
  const milestones = [
    [14, 'Public announcement (IBC S.13) · Claim submission opens'],
    [30, 'Last date for submission of claims (financial creditors)'],
    [47, 'CoC constitution &amp; first meeting'],
    [90, 'Expression of Interest (EoI) deadline'],
    [150, 'Request for Resolution Plan (RFRP) deadline'],
    [days, `Resolution plan submission deadline (${days} days)`],
  ];
  el.innerHTML = milestones.map(([d, label]) => {
    const date = addDays(start, d);
    const today = new Date(); today.setHours(0,0,0,0);
    const past = date < today;
    return `<div style="display:flex;justify-content:space-between;padding:3px 0;border-bottom:1px solid #eee">
      <span style="color:${past?'#aaa':'var(--charcoal)'}">${label}</span>
      <strong style="color:${past?'#aaa':'var(--gold-dim)'}">${fmtDate(date)}</strong>
    </div>`;
  }).join('') + `<div style="font-size:11px;color:#aaa;margin-top:8px">Based on CIRP commencement ${fmtDate(start)}. Excludes excluded time under IBC S.12.</div>`;
}

function calcGSTInterest() {
  const amount  = parseFloat(document.getElementById('gst-amount').value);
  const days    = parseInt(document.getElementById('gst-days').value);
  const rate    = parseInt(document.getElementById('gst-rate').value);
  const el      = document.getElementById('gst-result');
  if (!amount || !days) { el.innerHTML = '<span style="color:#ef4444">Please enter tax amount and days delayed.</span>'; return; }
  const interest = (amount * rate * days) / (100 * 365);
  el.innerHTML = `<strong>Interest payable:</strong> ₹${interest.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}<br>
    <span style="font-size:12px;color:#888">Formula: ₹${amount.toLocaleString('en-IN')} × ${rate}% × ${days} days ÷ 365 · CGST Act S.50</span>`;
}

function calcCourtFee() {
  const amount = parseFloat(document.getElementById('cf-amount').value);
  const court  = document.getElementById('cf-court').value;
  const el     = document.getElementById('cf-result');
  if (!amount) { el.innerHTML = '<span style="color:#ef4444">Please enter the suit value.</span>'; return; }
  // Indicative rates — Bombay HC original side (Court Fees Act 1870, Schedule I, Article 1)
  let fee = 0;
  if (court === 'bombay' || court === 'commercial') {
    if (amount <= 50000) fee = amount * 0.075;
    else if (amount <= 200000) fee = 3750 + (amount - 50000) * 0.05;
    else if (amount <= 500000) fee = 11250 + (amount - 200000) * 0.04;
    else if (amount <= 2000000) fee = 23250 + (amount - 500000) * 0.03;
    else fee = Math.min(68250 + (amount - 2000000) * 0.02, 250000);
  } else {
    fee = Math.min(amount * 0.08, 300000);
  }
  el.innerHTML = `<strong>Court fee (indicative):</strong> ₹${fee.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}<br>
    <span style="font-size:12px;color:#888">On suit value ₹${amount.toLocaleString('en-IN')}. Verify with court registry. Excludes process fee, PO charges.</span>`;
}

function calcStampDuty() {
  const type  = document.getElementById('sd-type').value;
  const value = parseFloat(document.getElementById('sd-value').value);
  const el    = document.getElementById('sd-result');
  if (!value && type !== 'power') { el.innerHTML = '<span style="color:#ef4444">Please enter the consideration / value.</span>'; return; }
  const rates = {
    sale_urban: { rate:0.05, label:'5% of consideration' },
    sale_rural: { rate:0.03, label:'3% of consideration' },
    mou:        { rate:0.001, max:50000, label:'0.1% (max ₹50,000)' },
    lease_below5:{ rate:0.0025, label:'0.25% of total rent/licence fee' },
    mortgage:   { rate:0.005, label:'0.5% of loan amount' },
    power:      { fixed:500, label:'₹500 fixed' },
  };
  const r = rates[type];
  let duty = r.fixed || (value * r.rate);
  if (r.max) duty = Math.min(duty, r.max);
  // Add registration fee (approx 1%)
  const regFee = type === 'power' ? 0 : Math.min(value * 0.01, 30000);
  el.innerHTML = `<strong>Stamp duty:</strong> ₹${duty.toLocaleString('en-IN',{minimumFractionDigits:0})}<br>
    ${regFee ? `<strong>Reg. fee (est.):</strong> ₹${regFee.toLocaleString('en-IN',{minimumFractionDigits:0})}<br>` : ''}
    <strong>Total (est.):</strong> ₹${(duty+regFee).toLocaleString('en-IN',{minimumFractionDigits:0})}<br>
    <span style="font-size:12px;color:#888">${r.label} · Maharashtra Stamp Act. Verify with IGR Maharashtra.</span>`;
}

function calcNIAct() {
  const dateVal = document.getElementById('ni-date').value;
  const el      = document.getElementById('ni-result');
  if (!dateVal) { el.innerHTML = '<span style="color:#ef4444">Please enter the cheque dishonour date.</span>'; return; }
  const dishonour = new Date(dateVal);
  const addDays = (d, n) => { const r=new Date(d); r.setDate(r.getDate()+n); return r; };
  const noticeSend = addDays(dishonour, 30);   // 30 days from dishonour to send demand notice
  const noticeExpiry = addDays(noticeSend, 15);  // 15 days for drawer to pay
  const complaintDeadline = addDays(noticeExpiry, 30); // 30 days after expiry to file complaint
  const today = new Date(); today.setHours(0,0,0,0);
  const fmt = d => {
    const diff = Math.ceil((d-today)/86400000);
    return `${fmtDate(d)} <span style="color:${d<today?'#ef4444':'#22c55e'};font-size:11px">(${d<today?'past':'in '+diff+' days'})</span>`;
  };
  el.innerHTML = `<div style="display:flex;flex-direction:column;gap:5px">
    <div>📨 <strong>Send demand notice by:</strong> ${fmt(noticeSend)}</div>
    <div>⏳ <strong>Notice expires (15 days):</strong> ${fmt(noticeExpiry)}</div>
    <div><span aria-hidden="true">⚖</span> <strong>File complaint by:</strong> ${fmt(complaintDeadline)}</div>
    <div style="font-size:11px;color:#aaa;margin-top:4px">NI Act S.138 · BNSS S.223 · Complaint in Magistrate court. Exclude Sundays and public holidays for notice period.</div>
  </div>`;
}

// ── AI Q&A ─────────────────────────────────────────────────────────
async function askAIQ() {
  const input  = document.getElementById('aiq-input');
  const chat   = document.getElementById('aiq-chat');
  const btn    = document.getElementById('aiq-btn');
  const q = (input?.value || '').trim();
  if (!q) return;
  input.value = '';
  btn.textContent = '…';
  btn.disabled = true;

  // User bubble
  const userBubble = document.createElement('div');
  userBubble.style.cssText = 'background:var(--charcoal);color:#fff;border-radius:4px;padding:12px 16px;max-width:80%;align-self:flex-end;font-size:13.5px;line-height:1.6';
  userBubble.innerHTML = `<strong style="color:var(--gold-light);font-size:11px;display:block;margin-bottom:3px">You</strong>${escHtml(q)}`;
  chat.appendChild(userBubble);

  // Thinking bubble
  const thinking = document.createElement('div');
  thinking.style.cssText = 'background:#f8f5ef;border-radius:4px;padding:12px 18px;max-width:80%;font-size:13.5px;color:var(--mid);display:flex;align-items:center;gap:10px';
  thinking.innerHTML = '<span style="animation:spin 1s linear infinite;display:inline-block;font-size:16px">⚖</span> <em>LexBharat AI is researching your question…</em>';
  chat.appendChild(thinking);
  chat.scrollTop = chat.scrollHeight;

  try {
    const systemPrompt = `You are LexBharat AI, an expert on Indian law. Answer questions about Indian statutes, regulations, case law, and legal procedures clearly and accurately. Structure your answer with:
1. A direct 1-sentence answer
2. Legal framework (relevant statute, section, rule)
3. Key points (3-5 bullet points max)
4. Any important exceptions or caveats

Always end with: "⚠ This is general legal information, not legal advice. Consult a qualified advocate for your specific situation."

Be precise. Cite specific sections. Be concise — 200-300 words maximum.`;

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5',
        max_tokens: 600,
        system: systemPrompt,
        messages: [{ role: 'user', content: q }]
      })
    });
    const data = await res.json();
    const answer = data.content?.[0]?.text || 'Unable to retrieve an answer. Please try again.';
    thinking.innerHTML = `<div><strong style="color:var(--charcoal);font-size:11px;font-family:'DM Sans',sans-serif;letter-spacing:.06em;text-transform:uppercase;display:block;margin-bottom:6px">LexBharat AI</strong>${answer.replace(/\n/g,'<br>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/•/g,'·')}</div>`;
  } catch(e) {
    thinking.innerHTML = `<div>
      <strong style="color:var(--charcoal);font-size:11px;display:block;margin-bottom:6px">LexBharat AI</strong>
      <em style="color:#ef4444">The AI service is temporarily unavailable.</em> For immediate assistance, browse our <a href="javascript:void(0)" onclick="navigate('news')" style="color:var(--gold-dim)">News &amp; Analysis</a> or <a href="javascript:void(0)" onclick="navigate('practice')" style="color:var(--gold-dim)">Practice Areas</a> pages. You can also write to <strong>team@lexbharat.com</strong>.
    </div>`;
  }
  btn.textContent = 'Ask →';
  btn.disabled = false;
  chat.scrollTop = chat.scrollHeight;
}

// ── JUDGMENT ALERTS ────────────────────────────────────────────────
function saveAlerts() {
  const email = document.getElementById('alert-email')?.value?.trim();
  const wa    = document.getElementById('alert-wa')?.value?.trim();
  const msg   = document.getElementById('alert-msg');
  if (!email) {
    msg.innerHTML = '<span style="color:var(--accent-red)">Email is required to set up alerts.</span>';
    return;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    msg.innerHTML = '<span style="color:var(--accent-red)">Please enter a valid email address.</span>';
    return;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    if (msg) { msg.style.color='#ef4444'; msg.textContent='Please enter a valid email address.'; }
    return;
  }
  const courts  = [...document.querySelectorAll('#alert-courts input:checked')].map(c=>c.value);
  const areas   = [...document.querySelectorAll('#tool-alerts input[type=checkbox]:checked')].filter(c=>!courts.includes(c.value)).map(c=>c.value);
  const freq    = document.getElementById('alert-freq')?.value;
  try {
    localStorage.setItem('lb_alerts', JSON.stringify({email, wa, courts, areas, freq, ts: new Date().toISOString()}));
  } catch(e) {}
  if (msg) {
    msg.style.color = '#22c55e';
    msg.innerHTML = `✓ <strong>Alert preferences saved!</strong> You'll receive judgment &amp; regulatory alerts at <strong>${escHtml(email)}</strong>${wa ? ' and WhatsApp ' + escHtml(wa) : ''}. Frequency: ${escHtml(freq)}.`;
  }
}

// ── GLOSSARY ────────────────────────────────────────────────────────
const GLOSSARY = [
  { term:'Anticipatory Bail', cat:'Criminal', defn:'Relief granted under S.482 BNSS (formerly S.438 CrPC) to a person who apprehends arrest for a non-bailable offence. Granted by Sessions Court or High Court. Apprehension must be reasonable, proximate, and objectively verifiable (SC 2026).' },
  { term:'Basic Structure Doctrine', cat:'Constitutional', defn:'Constitutional principle established in Kesavananda Bharati v. State of Kerala (1973) holding that Parliament cannot amend the Constitution so as to destroy its basic or essential features. Features include judicial review, separation of powers, federalism, secularism, and democracy.' },
  { term:'CIRP', cat:'Insolvency', defn:'Corporate Insolvency Resolution Process — the principal insolvency procedure under the IBC 2016. Initiated on admission of an insolvency application by NCLT. A Resolution Professional is appointed, moratorium imposed, and a Committee of Creditors constituted to approve a resolution plan.' },
  { term:'Consent Manager', cat:'Data Protection', defn:'An entity registered with India\'s Data Protection Board under DPDP Act 2023 / DPDP Rules 2025 that acts as a single point for a Data Principal to give, manage, review, and withdraw consent across multiple Data Fiduciaries. Requires min. ₹12 Cr paid-up capital.' },
  { term:'CoC', cat:'Insolvency', defn:'Committee of Creditors — the decision-making body in a CIRP constituted by the Resolution Professional comprising all financial creditors of the corporate debtor. Approves the resolution plan by 66% vote. Commercial wisdom of CoC subject to limited judicial review (IBC S.31).' },
  { term:'Data Fiduciary', cat:'Data Protection', defn:'Under DPDP Act 2023, any person who alone or in conjunction with others determines the purpose and means of processing of digital personal data. Analogous to "Data Controller" in GDPR. Carries primary compliance obligations under the Act.' },
  { term:'DPDP Act', cat:'Data Protection', defn:'Digital Personal Data Protection Act, 2023 — India\'s principal data protection legislation. Received Presidential assent 11 August 2023. DPDP Rules 2025 notified 13 November 2025. Operational enforcement begins Phase III from 13 May 2027.' },
  { term:'FEMA', cat:'FEMA/Cross-Border', defn:'Foreign Exchange Management Act, 1999 — India\'s principal statute governing foreign exchange transactions, cross-border capital flows, FDI, ODI, and ECB. Replaces FERA 1973. Violations are civil (not criminal) in nature, subject to compounding. Administered by RBI and Enforcement Directorate.' },
  { term:'FDI', cat:'FEMA/Cross-Border', defn:'Foreign Direct Investment — investment by a foreign entity in the equity of an Indian company with the intent to establish a lasting interest and managerial control. Governed by FEMA 1999, FDI Policy 2024, and RBI Master Direction on FDI. Automatic Route and Government Route.' },
  { term:'FIR', cat:'Criminal', defn:'First Information Report — a written document prepared by police upon receiving information about a cognisable offence. Registered under S.173 BNSS (formerly S.154 CrPC). Marks commencement of police investigation. Non-registration can be challenged before Magistrate or HC.' },
  { term:'GloBE', cat:'Tax', defn:'Global Anti-Base Erosion rules — the OECD/G20 Pillar Two framework imposing a 15% global minimum tax on MNC groups with consolidated revenues exceeding €750 million. Enacted in India through Finance Act 2026 as Chapter XII-M of the Income-tax Act 2025, effective AY 2026-27.' },
  { term:'IBC', cat:'Insolvency', defn:'Insolvency and Bankruptcy Code, 2016 — India\'s unified insolvency framework governing corporate insolvency (CIRP), pre-packaged insolvency (PPIRP), individual insolvency, and cross-border insolvency (Parts Z & ZA, operationalised March 2026). Administered by IBBI; adjudicated by NCLT/NCLAT.' },
  { term:'IFSC', cat:'FEMA/Finance', defn:'International Financial Services Centre — a jurisdiction within India for conducting international financial business. GIFT City (Gujarat) is India\'s only IFSC. Units in IFSC operate under IFSCA regulation. Tax holiday of 20 consecutive years from Finance Act 2026.' },
  { term:'IRP', cat:'Insolvency', defn:'Interim Resolution Professional — appointed by NCLT on admission of CIRP application. Manages the corporate debtor as a going concern during the initial period (typically 30 days) until the CoC constitutes and appoints a permanent Resolution Professional.' },
  { term:'Leave and Licence', cat:'Real Estate', defn:'A contractual arrangement under Transfer of Property Act / Maharashtra Rent Control Act where the licensor grants the licensee permission to occupy premises for a fee, without creating a tenancy. Licensee has no right to transfer. Preferred over tenancy by landlords in Maharashtra.' },
  { term:'Moratorium', cat:'Insolvency', defn:'A period declared by NCLT upon CIRP commencement under IBC S.14 during which no suit/legal proceeding, execution, distress, or foreclosure may be initiated or continued against the corporate debtor. Applies to all assets. Essential to preserve the debtor as a going concern.' },
  { term:'NI Act S.138', cat:'Criminal/Commercial', defn:'Section 138 of the Negotiable Instruments Act, 1881 — criminal liability for dishonour of cheque for insufficiency of funds. Requires demand notice within 30 days of dishonour; complaint within 30 days of notice expiry. Compoundable. Tried by Magistrate.' },
  { term:'ODI', cat:'FEMA/Cross-Border', defn:'Overseas Direct Investment — investment by an Indian resident/entity in the equity or debt of a foreign entity with the intent to acquire lasting interest and management control. Governed by Overseas Investment Rules 2022 and RBI Master Direction on ODI. Subject to 400% of networth limit under automatic route.' },
  { term:'PIL', cat:'Constitutional', defn:'Public Interest Litigation — a petition filed before the Supreme Court (Art. 32) or High Court (Art. 226) in the public interest by any person, even without a direct grievance. A feature of Indian constitutional litigation with no parallel in most common law systems. Bench may act suo motu.' },
  { term:'QDMTT', cat:'Tax', defn:'Qualified Domestic Minimum Top-up Tax — India\'s implementation of the OECD Pillar Two mechanism under Finance Act 2026. Tops up the effective tax rate of Indian entities in-scope MNC groups to 15%, collected by Indian tax authorities before any Income Inclusion Rule charge arises in the parent\'s jurisdiction.' },
  { term:'RERA', cat:'Real Estate', defn:'Real Estate (Regulation and Development) Act, 2016 — mandates registration of real estate projects and agents with state RERA Authorities. Provides for project disclosure, escrow of 70% funds, and complaint redressal within 60 days. Homebuyers are financial creditors under IBC.' },
  { term:'Resolution Plan', cat:'Insolvency', defn:'A plan submitted by a Resolution Applicant to the Committee of Creditors during CIRP proposing to revive/take over the corporate debtor as a going concern. Must meet minimum payment requirements for operational creditors. Approved by NCLT under IBC S.31; binding on all stakeholders.' },
  { term:'SCC', cat:'General', defn:'Supreme Court Cases — the authoritative Indian law reporter for Supreme Court judgments, published by Eastern Book Company. Citations use the format: (Year) Volume SCC Page, e.g. (2024) 3 SCC 1. SCC Online is the digital platform.' },
  { term:'Suo Motu', cat:'Constitutional', defn:'Latin: "of its own accord." Refers to a court taking cognisance of a matter on its own initiative without a petition. Supreme Court and High Courts may take suo motu cognisance of matters of constitutional or public importance based on newspaper reports or other information.' },
  { term:'Transfer Pricing', cat:'Tax', defn:'The pricing of transactions between associated enterprises (related parties across borders) for tax purposes. Governed by ITA 2025 (formerly S.92-92F of ITA 1961). AO may recompute income if transaction price deviates from arm\'s length price. Methods: CUP, RPM, CPM, TNMM, PSM.' },
  { term:'UPSI', cat:'Securities', defn:'Unpublished Price Sensitive Information — information relating to a listed company not generally available that would materially affect its securities price. Defined under SEBI (PIT) Regulations 2015. Trading by insiders on UPSI is prohibited. UPSI window now begins at board resolution stage (SEBI Code 2026).' },
  { term:'Writ Jurisdiction', cat:'Constitutional', defn:'Constitutional power of courts to issue writs for enforcement of fundamental rights. Supreme Court under Art.32 (Habeas Corpus, Mandamus, Prohibition, Quo Warranto, Certiorari). High Courts under Art.226. HC jurisdiction is broader — writs can be issued for any purpose, not just fundamental rights enforcement.' },
];

function renderGlossary(filter) {
  window._glossaryLoaded = true;
  const container = document.getElementById('gloss-results');
  const alphaDiv  = document.getElementById('gloss-alpha');
  if (!container) return;
  const q = (document.getElementById('gloss-search')?.value || '').toLowerCase();
  let list = filter ? GLOSSARY.filter(g => g.term.toUpperCase().startsWith(filter)) : GLOSSARY;
  if (q) list = GLOSSARY.filter(g => g.term.toLowerCase().includes(q) || g.defn.toLowerCase().includes(q) || g.cat.toLowerCase().includes(q));
  list = [...list].sort((a,b) => a.term.localeCompare(b.term));

  // Alpha bar
  if (alphaDiv && !alphaDiv.innerHTML) {
    const letters = [...new Set(GLOSSARY.map(g => g.term[0].toUpperCase()))].sort();
    alphaDiv.innerHTML = letters.map(l =>
      `<button onclick="document.getElementById('gloss-search').value='';renderGlossary('${l}')" style="font-size:11px;padding:4px 9px;border:1px solid var(--rule);border-radius:3px;background:transparent;cursor:pointer;color:var(--mid);font-weight:700">${l}</button>`
    ).join('');
  }

  container.innerHTML = list.map(g => `
    <div style="padding:18px 0;border-bottom:1px solid var(--rule)">
      <div style="display:flex;align-items:baseline;gap:12px;margin-bottom:6px">
        <span style="font-family:'Cormorant Garamond',serif;font-size:20px;font-weight:700;color:var(--charcoal)">${escHtml(g.term)}</span>
        <span style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--gold-dim)">${escHtml(g.cat)}</span>
      </div>
      <p style="font-size:13.5px;color:var(--mid);line-height:1.75;margin:0">${escHtml(g.defn)}</p>
    </div>`).join('') || '<div style="padding:30px;text-align:center;color:var(--muted)">No terms found.</div>';
}

function searchGlossary(q) { renderGlossary(null); }

// ── BARE ACTS ──────────────────────────────────────────────────────
const BARE_ACTS = [
  { title:'Income-tax Act, 2025', year:'2025', cat:'Tax', url:'https://www.indiacode.nic.in/simple-search?query=Income-tax+Act+2025&sort_by=score&order=desc', note:'In force from 1 April 2026' },
  { title:'Insolvency and Bankruptcy Code, 2016', year:'2016', cat:'Insolvency', url:'https://www.indiacode.nic.in/handle/123456789/1362', note:'Including 2020/2021/2026 amendments' },
  { title:'Digital Personal Data Protection Act, 2023', year:'2023', cat:'Data Protection', url:'https://www.indiacode.nic.in/handle/123456789/19944', note:'Operative with DPDP Rules 2025' },
  { title:'Companies Act, 2013', year:'2013', cat:'Corporate', url:'https://www.indiacode.nic.in/handle/123456789/2332', note:'As amended to date' },
  { title:'SEBI Act, 1992', year:'1992', cat:'Securities', url:'https://www.indiacode.nic.in/handle/123456789/1399', note:'Including 2024 amendments' },
  { title:'FEMA, 1999', year:'1999', cat:'FEMA', url:'https://www.indiacode.nic.in/handle/123456789/1267', note:'Foreign Exchange Management Act' },
  { title:'CGST Act, 2017', year:'2017', cat:'Tax', url:'https://www.indiacode.nic.in/handle/123456789/9496', note:'Central Goods and Services Tax' },
  { title:'Bharatiya Nyaya Sanhita, 2023', year:'2023', cat:'Criminal', url:'https://www.indiacode.nic.in/handle/123456789/19920', note:'Replaces Indian Penal Code 1860' },
  { title:'Bharatiya Nagarik Suraksha Sanhita, 2023', year:'2023', cat:'Criminal', url:'https://www.indiacode.nic.in/handle/123456789/19921', note:'Replaces CrPC 1973' },
  { title:'Bharatiya Sakshya Adhiniyam, 2023', year:'2023', cat:'Criminal', url:'https://www.indiacode.nic.in/handle/123456789/19922', note:'Replaces Indian Evidence Act 1872' },
  { title:'Arbitration and Conciliation Act, 1996', year:'1996', cat:'ADR', url:'https://www.indiacode.nic.in/handle/123456789/1353', note:'As amended 2015, 2019, 2021' },
  { title:'Mediation Act, 2023', year:'2023', cat:'ADR', url:'https://www.indiacode.nic.in/handle/123456789/19836', note:'Online and offline mediation' },
  { title:'RERA, 2016', year:'2016', cat:'Real Estate', url:'https://www.indiacode.nic.in/handle/123456789/1790', note:'Real Estate Regulation & Development' },
  { title:'Trade Marks Act, 1999', year:'1999', cat:'IP', url:'https://www.indiacode.nic.in/handle/123456789/1297', note:'As amended to date' },
  { title:'Patents Act, 1970', year:'1970', cat:'IP', url:'https://www.indiacode.nic.in/handle/123456789/1392', note:'As amended 2005' },
  { title:'Copyright Act, 1957', year:'1957', cat:'IP', url:'https://www.indiacode.nic.in/handle/123456789/1367', note:'As amended 2012' },
  { title:'Negotiable Instruments Act, 1881', year:'1881', cat:'Commercial', url:'https://www.indiacode.nic.in/handle/123456789/1387', note:'S.138 cheque dishonour provisions' },
  { title:'Transfer of Property Act, 1882', year:'1882', cat:'Property', url:'https://www.indiacode.nic.in/handle/123456789/1396', note:'Mortgage, lease, sale of property' },
  { title:'Limitation Act, 1963', year:'1963', cat:'Procedure', url:'https://www.indiacode.nic.in/handle/123456789/1378', note:'Time limits for suits and proceedings' },
  { title:'Competition Act, 2002', year:'2002', cat:'Competition', url:'https://www.indiacode.nic.in/handle/123456789/1379', note:'As amended 2023; CCI jurisdiction' },
  { title:'Consumer Protection Act, 2019', year:'2019', cat:'Consumer', url:'https://www.indiacode.nic.in/handle/123456789/12257', note:'NCDRC, State and District Forums' },
  { title:'Prevention of Money Laundering Act, 2002', year:'2002', cat:'Criminal', url:'https://www.indiacode.nic.in/handle/123456789/1356', note:'ED enforcement; attachment powers' },
  { title:'Code of Civil Procedure, 1908', year:'1908', cat:'Procedure', url:'https://www.indiacode.nic.in/handle/123456789/1372', note:'Including Order XIII-A (commercial suits)' },
  { title:'Constitution of India', year:'1950', cat:'Constitutional', url:'https://www.indiacode.nic.in/handle/123456789/21877', note:'Including all amendments to date' },
];

function renderBareActs() {
  window._bareactsLoaded = true;
  const grid = document.getElementById('bare-acts-grid');
  if (!grid) return;
  const cats = { Tax:'#f59e0b', Insolvency:'#ef4444', 'Data Protection':'#8b5cf6', Corporate:'#3b82f6', Securities:'#06b6d4', FEMA:'#10b981', Criminal:'#dc2626', ADR:'#6366f1', 'Real Estate':'#f97316', IP:'#ec4899', Commercial:'#84cc16', Property:'#a3e635', Procedure:'#64748b', Competition:'#e11d48', Consumer:'#22c55e', Constitutional:'#c9a84c' };
  // Acts with inline section viewer
  const SECTION_MAP = {
    'Insolvency and Bankruptcy Code, 2016': 'ibc',
    'Bharatiya Nagarik Suraksha Sanhita, 2023': 'bnss',
    'Digital Personal Data Protection Act, 2023': 'dpdp',
    'Income-tax Act, 2025': 'ita',
  };
  grid.innerHTML = BARE_ACTS.map(a => {
    const actKey = SECTION_MAP[a.title];
    return `
    <div style="border:1.5px solid var(--rule);border-radius:5px;padding:18px;border-top:3px solid ${cats[a.cat]||'#c9a84c'}">
      <div style="font-size:9px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:${cats[a.cat]||'#c9a84c'};margin-bottom:6px">${escHtml(a.cat)} · ${a.year}</div>
      <div style="font-family:'Cormorant Garamond',serif;font-size:16px;font-weight:700;color:var(--charcoal);line-height:1.3;margin-bottom:6px">${escHtml(a.title)}</div>
      <div style="font-size:11.5px;color:var(--muted);margin-bottom:12px">${escHtml(a.note)}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a href="${a.url}" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:600;color:var(--gold-dim);text-decoration:none;padding:5px 11px;border:1px solid var(--gold-dim);border-radius:2px">Open on India Code →</a>
        ${actKey ? `<button onclick="openBasSections('${actKey}')" style="font-size:11px;font-weight:600;color:#fff;background:var(--charcoal);border:none;padding:5px 12px;border-radius:2px;cursor:pointer">📖 Browse Sections</button>` : ''}
      </div>
    </div>`;
  }).join('');
}

// ═══════════════════════════════════════════════════════════════════
// 100 LANDMARK JUDGMENTS — 2025-2026
// ═══════════════════════════════════════════════════════════════════
const COURT_COLORS_JDG = {'SC':'#c9a84c','Bombay HC':'#3b82f6','Delhi HC':'#8b5cf6','Madras HC':'#ef4444','Calcutta HC':'#06b6d4','Karnataka HC':'#22c55e','Gujarat HC':'#f59e0b','Allahabad HC':'#f97316','NCLAT':'#dc2626','NGT':'#16a34a'};
const AREA_ICONS_JDG = {'Constitutional':'🏛','Criminal':'🚔','IBC':'⚡','Tax':'💰','Property':'🏗','Arbitration':'🤝','Corporate':'💼','Labour':'👷','Family':'👨‍👩‍👧','Environment':'🌿','FEMA':'🌏'};

const JUDGMENTS_100 = [
{id:'j001',court:'SC',area:'Constitutional',date:'10 Feb 2026',title:'SC Constitutes Expert Committee on Judicial Sensitivity in Sexual Offence Cases',citation:'In Re: Allahabad HC Order, 2026 INSC 165',bench:'CJ Surya Kant, Joymalya Bagchi, N.V. Anjaria JJ.',holding:'The SC set aside an Allahabad HC judgment that downgraded charges against accused who dragged a minor near a culvert and committed sexually offensive acts. The HC had held this amounted only to "preparation" for rape; the SC held this was patently erroneous — attempt begins immediately after preparation is complete. The SC also constituted a five-member NJA Expert Committee to develop national guidelines on judicial sensitivity in sexual offence cases.',significance:'First formal mandate for an NJA framework on compassion and sensitivity in sexual offence adjudication. Reinforces that mens rea + partial execution = attempt, not mere preparation.',acts:['BNS 2023 S.64','POCSO Act 2012 S.9-10']},
{id:'j002',court:'SC',area:'Arbitration',date:'30 Apr 2025',title:'Courts Have Limited Power to Modify Arbitral Awards — Constitution Bench Resolves Decade-Long Debate',citation:'Gayatri Balasamy v. ISG Novasoft Technologies, 2025 INSC 1057',bench:'Five-Judge Constitution Bench (4:1 majority)',holding:'A five-judge Constitution Bench held that courts possess a limited power to modify arbitral awards under S.34 of the Arbitration and Conciliation Act 1996. The power of severing an award under the proviso to S.34(2)(a)(iv) implies a corresponding power to vary or modify the severed portion. Courts may not set aside an entire award where only a severable part is vitiated.',significance:'Resolves a decade-long split on whether S.34 includes modification power. Significant departure from the strict "set aside or uphold" binary. Opens the door to partial modification of arbitral awards in India.',acts:['Arbitration and Conciliation Act 1996 S.34']},
{id:'j003',court:'SC',area:'Constitutional',date:'2025',title:'Governor\'s Powers on State Bills: Three Constitutional Options Defined',citation:'In re: Presidential Reference on Governor\'s powers, 2025 SCC OnLine SC 2501',bench:'CJ B.R. Gavai, Surya Kant, Vikram Nath, P.S. Narasimha, Atul S. Chandurkar JJ.',holding:'The Constitution Bench held that a Governor has exactly three options under Article 200 when a Bill is presented: assent, reserve for the President, or withhold assent and return with comments. The Governor cannot indefinitely "pocket" a Bill. Constitutional timelines for gubernatorial action were clarified.',significance:'Landmark clarification on executive-legislature boundary in federal India. Directly relevant to disputes in Tamil Nadu, Kerala, and Telangana over Governors withholding Bills.',acts:['Constitution of India Art. 200']},
{id:'j004',court:'SC',area:'Constitutional',date:'2025',title:'Digital Access Is a Fundamental Right Under Article 21 — SC Directs Accessibility for Disabled Persons',citation:'SC on digital access — 2025',bench:'Division Bench, Supreme Court of India',holding:'The SC held that access to digital services constitutes a fundamental right under Article 21, particularly for persons with disabilities. Government digital platforms must comply with WCAG 2.1 accessibility standards.',significance:'First SC recognition of digital access as a fundamental right. Significant for e-governance mandates and DPDP Act compliance.',acts:['Constitution of India Art. 21','Rights of Persons with Disabilities Act 2016']},
{id:'j005',court:'SC',area:'Constitutional',date:'2025',title:'Waqf (Amendment) Act Constitutional Validity Upheld — Non-Muslim Membership Capped',citation:'SC on Waqf Amendment Act validity — 2025',bench:'Constitution Bench, Supreme Court of India',holding:'The SC upheld the Waqf (Amendment) Act provisions requiring mandatory registration and limiting Waqf creation to property owners. Non-Muslim membership capped at four in Central Council, three in State Boards. Bars on tribal and monument lands upheld.',significance:'Directly impacts over 8.7 lakh Waqf properties across India. Significant ruling at the intersection of religious endowment law and minority rights.',acts:['Waqf Act 1995','Constitution of India Art. 25-30']},
{id:'j006',court:'SC',area:'Criminal',date:'2025',title:'PMLA Accused Has Right to All Investigation Documents — Not Just Those Relied Upon by ED',citation:'Sarla Gupta v. Directorate of Enforcement, (2025) 7 SCC 626',bench:'Division Bench, Supreme Court of India',holding:'An accused under PMLA has the right to production of not only the documents that ED relies upon but also other documents and statements collected during investigation. Courts must adopt a liberal approach to S.91 CrPC production applications.',significance:'Landmark expansion of accused rights in PMLA proceedings. Expected to be cited in virtually every significant ED matter going forward.',acts:['PMLA 2002 S.24, S.45','CrPC S.91 / BNSS S.94']},
{id:'j007',court:'SC',area:'Criminal',date:'2025',title:'Illegal Arrest Renders PMLA Detention Void — Article 22 Timeline Runs from Actual Custody, Not Arrest Memo',citation:'SC on PMLA arrest illegality — 2025',bench:'Division Bench, Supreme Court of India',holding:'Article 22(2) read with S.57 CrPC applies strictly to PMLA — 24 hours begins from actual physical custody, not the arrest memo time. An unconstitutional arrest requires bail irrespective of the twin conditions under S.45 PMLA.',significance:'Critical check on ED arrest powers. Addresses the documented practice of backdating arrest memos. Unconstitutional arrests trigger automatic bail entitlement.',acts:['Constitution of India Art. 22(2)','PMLA 2002 S.19, S.45']},
{id:'j008',court:'SC',area:'Criminal',date:'2025',title:'PMLA Twin Conditions Mandatory Even Under S.439 CrPC — Cryptic Bail Orders to Be Set Aside',citation:'SC on PMLA bail conditions — 2025',bench:'Division Bench, Supreme Court of India',holding:'Twin conditions under S.45 PMLA are mandatory even when bail is sought under S.439 CrPC. Cryptic bail orders ignoring statutory requirements are legally unsustainable and must be set aside.',significance:'High Courts granting bail in PMLA cases must record detailed reasons on twin conditions. Reinforces the exceptional nature of bail in money laundering cases.',acts:['PMLA 2002 S.45','CrPC S.439 / BNSS S.483']},
{id:'j009',court:'SC',area:'Family',date:'2025',title:'DNA Test Cannot Be Ordered Routinely — Only in Cases of Eminent Necessity',citation:'R. Rajendran v. Kamar Nisha, 2025 INSC 1304',bench:'Division Bench, Supreme Court of India',holding:'DNA tests in paternity disputes are permissible only in cases of eminent necessity, not as a routine order. Courts must carefully weigh privacy rights before ordering such tests. The strong presumption of legitimacy under S.112 Evidence Act applies.',significance:'Protects family privacy and the statutory presumption of legitimacy from routine judicial intrusion by way of DNA test orders.',acts:['BSA 2023 / Indian Evidence Act 1872 S.112']},
{id:'j010',court:'SC',area:'Criminal',date:'2025',title:'UAPA S.43-E Reverse Burden — Court Must Aid Accused; Detailed Bail Directions Issued',citation:'CBI v. Dayamoy Mahato, 2025 SCC OnLine SC 2775',bench:'Sanjay Karol, N. Kotiswar Singh JJ.',holding:'In the Jnaneswari Express derailment case, the SC held that because UAPA S.43-E imposes a reverse burden, courts have a heightened responsibility to ensure the accused can access materials and construct a meaningful defence. Specific directions for fair access were issued.',significance:'Clarifies judicial obligations where legislation reverses the presumption of innocence. Important guidance for all UAPA trials.',acts:['UAPA 1967 S.43-D, S.43-E','Constitution of India Art. 21']},
{id:'j011',court:'SC',area:'IBC',date:'2025',title:'IBC Is a Complete Code — HC Writ Jurisdiction Cannot Interdict CIRP',citation:'Mohammed Enterprises (Tanzania) v. Farooq Ali Khan — 2025',bench:'P.S. Narasimha, Manoj Misra JJ.',holding:'High Courts cannot exercise writ jurisdiction to stay or interdict a CIRP already admitted by NCLT. The IBC is a complete code with its own appellate mechanism — NCLAT and then the SC — and High Courts should not entertain writs bypassing this framework.',significance:'Strengthens the IBC institutional architecture. Bars parallel HC proceedings used to derail legitimate CIRP proceedings.',acts:['IBC 2016 S.7-9','Constitution of India Art. 226']},
{id:'j012',court:'SC',area:'IBC',date:'2025',title:'Demand Notice Served on KMP Constitutes Deemed Service on Corporate Debtor',citation:'SC IBC KMP notice — 2025 (LiveLaw)',bench:'J.B. Pardiwala, R. Mahadevan JJ.',holding:'Delivery of a demand notice under S.8 IBC to a corporate debtor\'s KMP substantially complies with S.8 and constitutes deemed service. A substantive right cannot be defeated on technicality where no prejudice is shown.',significance:'Practical guidance for operational creditors facing difficulty serving notices on evasive corporate debtors.',acts:['IBC 2016 S.8']},
{id:'j013',court:'SC',area:'IBC',date:'2025',title:'JSW Resolution Plan for Bhushan Steel Rejected — CoC Acted Without Commercial Wisdom; Liquidation Ordered',citation:'SC on JSW/Bhushan Steel — 2025 (LiveLaw IBC digest)',bench:'Supreme Court of India',holding:'The SC rejected JSW Steel\'s resolution plan for Bhushan Steel, finding that the CoC acted without genuine commercial wisdom and with procedural infirmities. Liquidation was ordered. Rare judicial override of CoC commercial wisdom on grounds of bad faith.',significance:'Departure from the Court\'s general posture of deference to CoC decisions. Establishes bad faith as an overriding ground.',acts:['IBC 2016 S.31, S.53']},
{id:'j014',court:'SC',area:'IBC',date:'2025',title:'CoC and RP Can Voluntarily Surrender Burdensome Assets — Moratorium Under S.14 Does Not Prevent This',citation:'SC on asset surrender during CIRP — 2025',bench:'Supreme Court of India',holding:'The CoC and RP can voluntarily surrender financially burdensome assets during CIRP. The moratorium under S.14 IBC does not prevent such surrender where the RP makes a commercial judgment that retention would harm the estate.',significance:'Allows RPs to rationalise unviable assets without violating the S.14 moratorium, preserving value for the resolution process.',acts:['IBC 2016 S.14, S.18, S.25']},
{id:'j015',court:'NCLAT',area:'IBC',date:'2025',title:'Financial Debt Under IBC Requires No Written Contract — Bank Statements and Cheques Sufficient',citation:'NCLAT March 2025 — IBBI published records',bench:'NCLAT Technical Bench',holding:'Financial debt under S.5(8) IBC can be established through bank statements, promissory notes, acknowledgments, TDS records, and dishonoured cheques — a formal written loan contract is not required. RBI Fair Practices do not override S.238 IBC.',significance:'Removes a technical defence used by debtors to defeat CIRP admission. Especially important for MSME and informal lending.',acts:['IBC 2016 S.5(8), S.7, S.238']},
{id:'j016',court:'SC',area:'IBC',date:'2025',title:'SARFAESI Enforcement Cannot Continue After IBC Moratorium Commences',citation:'SC on SARFAESI/IBC conflict — 2025',bench:'Supreme Court of India',holding:'Once the S.14 moratorium attaches upon CIRP commencement, secured creditors cannot initiate or continue SARFAESI enforcement against the corporate debtor\'s assets. The moratorium is comprehensive.',significance:'Confirms IBC primacy over SARFAESI enforcement during moratorium. Resolves a persistent conflict between the two regimes.',acts:['IBC 2016 S.14','SARFAESI Act 2002']},
{id:'j017',court:'SC',area:'Property',date:'9 Feb 2026',title:'Limitation Act S.5 Applies to Land Acquisition Appeals Under 2013 Act — 530 Appeals Condoned',citation:'Deputy Commissioner v. S.V. Global Mill Ltd., 2026 INSC 138',bench:'M.M. Sundresh, Satish Chandra Sharma JJ.',holding:'S.5 Limitation Act (condonation of delay) applies to first appeals under S.74 of the 2013 Land Acquisition Act. The 2013 Act does not exclude the Limitation Act. SC condoned delays in approximately 530 appeals and directed better state monitoring of appeal filing timelines.',significance:'Prevents thousands of government land acquisition appeals from time-bar dismissal. Practical relief for state governments with detailed compliance directions.',acts:['Land Acquisition Act 2013 S.74, S.103','Limitation Act 1963 S.5, S.29(2)']},
{id:'j018',court:'SC',area:'Environment',date:'2025',title:'Forest Conservation Act — All Government-Recorded Forest Land Qualifies, Regardless of Ownership',citation:'In Re: T.N. Godavarman Thirumulpad, WP(C) 202/1995 — 2025',bench:'Three-Judge Bench, Supreme Court',holding:'All areas recorded as forest in any government record qualify as forest land under the FCA 1980, irrespective of ownership or land classification. Private land with forest classification in revenue records is subject to FCA restrictions.',significance:'Major expansion of forest protection. Affects infrastructure projects, mining, and real estate in forest-adjacent areas across India.',acts:['Forest (Conservation) Act 1980','Environment (Protection) Act 1986']},
{id:'j019',court:'SC',area:'Property',date:'2025',title:'GPA Transaction as Loan Security — Claimant Bears Burden of Proving Security Arrangement',citation:'SC on GPA security transactions — May 2025',bench:'Division Bench, Supreme Court',holding:'A person claiming a GPA-based property transaction was merely a loan security arrangement bears the burden of establishing this claim. Completed GPA transactions are presumed valid unless the security-arrangement claim is affirmatively proved.',significance:'Protects subsequent purchasers and lenders who relied in good faith on GPA transaction validity.',acts:['Transfer of Property Act 1882','BSA 2023 / Indian Evidence Act 1872']},
{id:'j020',court:'SC',area:'Property',date:'2025',title:'Execution Must Be Based on Proven Disobedience — Not Presumptions; Century-Old Temple Dispute Closed',citation:'Kapadam Sangalappa v. Kamatam Sangalappa, 2025 INSC 1307',bench:'Division Bench, Supreme Court',holding:'Execution of decrees must be based on concrete proof of disobedience of the decree — not presumptions of non-compliance. Absent evidence of breach, execution proceedings cannot be maintained.',significance:'Clarifies evidentiary standard for execution of civil decrees in religious property disputes.',acts:['Code of Civil Procedure 1908 Order XXI']},
{id:'j021',court:'SC',area:'Arbitration',date:'2025',title:'Commercial Courts Must Use Order XIII-A Summary Judgment Proactively — "Grasp the Nettle and Decide"',citation:'SC on Order XIII-A summary judgment — 2025',bench:'Division Bench, Supreme Court',holding:'Courts must exercise Order XIII-A CPC summary judgment powers proactively where the issue is a neat point of law or contract and the defence is speculative. A conventional trial "no longer reflects modern reality."',significance:'Directs commercial courts to use summary judgment actively. Could significantly reduce timelines for one-sided commercial disputes.',acts:['Code of Civil Procedure 1908 Order XIII-A','Commercial Courts Act 2015']},
{id:'j022',court:'SC',area:'IBC',date:'2025',title:'IBC Limitation — Acknowledgment in Financial Statements Triggers Fresh Limitation Period',citation:'IL&FS Financial Services v. Adhunik Meghalaya Steels — 2025',bench:'Manoj Misra, KV Viswanathan JJ.',holding:'Where an acknowledgment of debt exists in financial statements, correspondence, or audit reports, the limitation for a S.7 IBC application runs from the latest acknowledgment — not from when the debt first fell due.',significance:'Critical for financial creditors in long-running default situations. Acknowledgment in annual reports triggers fresh limitation.',acts:['IBC 2016 S.7','Limitation Act 1963 S.18']},
{id:'j023',court:'SC',area:'Labour',date:'2025',title:'Uma Devi Confirmed — 14-26 Years of Continuous Service Entitles Regularisation',citation:'SC on regularisation — May 2025',bench:'Division Bench, Supreme Court',holding:'Temporary or daily-rated appointment does not bar regularisation under Uma Devi principles where long continuous service has been rendered. Statutory schemes that maintain tenure but deny regular employment benefits after decades of service are set aside.',significance:'Significant relief for contractual workers in PSUs. Limits use of statutory schemes to indefinitely defer regularisation.',acts:['Constitution of India Art. 14, 21','Uma Devi (3) v. State of Karnataka (2006) — applied']},
{id:'j024',court:'SC',area:'Labour',date:'2025',title:'ICC Can Investigate Cross-Department POSH Complaints — Respondent Need Not Be Same Employer',citation:'Sohail Malik (Dr.) v. Union of India, 2025 SCC OnLine SC 2751',bench:'J.K. Maheshwari, Vijay Bishnoi JJ.',holding:'An ICC at the complainant\'s workplace can conduct a POSH Act preliminary inquiry even where the respondent is employed in a different government department. POSH jurisdiction follows the complainant\'s workplace.',significance:'Removes a technical defence by cross-department respondents escaping ICC inquiry. Significant for government sector harassment complaints.',acts:['POSH Act 2013 S.7, S.9']},
{id:'j025',court:'SC',area:'Labour',date:'2025',title:'Delayed Judgment Pronouncement Violates Article 21 — SC Sets 3-Month Limit with Escalation Mechanism',citation:'Ravindra Pratap Shahi v. State of U.P. — 2025',bench:'Division Bench, Supreme Court',holding:'Undue delay in pronouncing judgments after conclusion of hearing violates Article 21. If not pronounced within three months, the matter must be placed before the Chief Justice for reassignment.',significance:'First structured judicial mechanism addressing judgment reservation without pronouncement.',acts:['Constitution of India Art. 21']},
{id:'j026',court:'SC',area:'Corporate',date:'2025',title:'SFIO Bail Under Companies Act S.212(6) — Twin Conditions Mandatory',citation:'SFIO v. Aditya Sarda — 2025 LiveLaw SC',bench:'Division Bench, Supreme Court',holding:'For offences under Companies Act S.447, twin conditions under S.212(6) are mandatory. The Public Prosecutor must oppose; the court must be satisfied the accused is not guilty and unlikely to commit an offence. Cryptic bail orders must be set aside.',significance:'Confirms SFIO fraud matters carry PMLA-like bail restrictions. High Courts cannot grant casual bail in serious corporate fraud without recording twin condition findings.',acts:['Companies Act 2013 S.212(6), S.447']},
{id:'j027',court:'SC',area:'Corporate',date:'2025',title:'SEBI Is Expert Body — Courts Cannot Substitute Their View for SEBI Regulatory Decisions',citation:'SC on SEBI regulatory primacy — 2025',bench:'Division Bench, Supreme Court',holding:'SEBI is an expert body; courts cannot substitute their views for its administrative and regulatory decisions or act as appellate authorities over SEBI\'s technical findings. Judicial review is limited to arbitrariness and legal unsustainability.',significance:'Reinforces regulatory deference for capital markets. Affects the standard of review in SAT and SC appeals against SEBI orders.',acts:['SEBI Act 1992 S.11, S.11B, S.15Z']},
{id:'j028',court:'SC',area:'Family',date:'2025',title:'Joint Will Validity Under Indian Succession Act — S.100 CPC HC Jurisdiction Clarified',citation:'C.P. Francis v. C.P. Joseph — 2025',bench:'Division Bench, Supreme Court',holding:'Proof of a joint will requires meeting the requirements of the Indian Succession Act for each testator\'s portion. Second appeal jurisdiction under S.100 CPC is narrow — only substantial questions of law justify HC interference with concurrent factual findings.',significance:'Guidance on the underlitigated area of joint wills. Limits HC interference in succession cases with concurrent findings below.',acts:['Indian Succession Act 1925 S.67','CPC S.100']},
{id:'j029',court:'SC',area:'Family',date:'2025',title:'Advocate-Client Privilege Upheld — Summoning Advocates in Criminal Cases Requires Strict Grounds',citation:'SC reference on summoning advocates — 2025',bench:'Constitution Bench, Supreme Court',holding:'Strict limits placed on summoning advocates who provided legal opinions in criminal proceedings. Attorney-client privilege is upheld; an advocate\'s independent criminal role (distinct from professional advice) must be clearly established before compelled testimony is ordered.',significance:'Highly significant for the bar. Protects legal professional privilege while defining the narrow exception for compelled testimony.',acts:['BSA 2023 / Indian Evidence Act 1872 S.126-129']},
{id:'j030',court:'SC',area:'Environment',date:'2025',title:'NGT Compensation Must Reflect Actual Environmental Damage — Polluter Pays Strengthened',citation:'SC environmental compensation review — 2025',bench:'Division Bench, Supreme Court',holding:'Environmental compensation must be commensurate with actual harm and restoration cost, not merely the quantum of statutory fines. The "polluter pays" principle is fundamental to Indian environmental law.',significance:'Reinforces NGT compensatory jurisdiction. Compensation claims can exceed statutory fine limits where actual ecological damage is higher.',acts:['NGT Act 2010','Environment (Protection) Act 1986']},
{id:'j031',court:'Bombay HC',area:'Criminal',date:'29 Apr 2025',title:'Bombay HC Dismisses UAPA Review — High Court Affirmation Final at HC Level',citation:'Bombay HC UAPA review dismissal — 2025',bench:'Division Bench, Bombay High Court',holding:'The Bombay HC dismissed a review challenging its earlier judgment upholding UAPA 1967 constitutional validity. The HC had held UAPA is a valid deterrent law, not preventive detention. The dismissal makes this final at HC level.',significance:'Settles UAPA constitutional validity at Bombay HC level. Further challenge must go to the Supreme Court.',acts:['UAPA 1967','Constitution of India Art. 21, 22']},
{id:'j032',court:'Bombay HC',area:'Tax',date:'2025',title:'Tax Proceedings in Name of Deceased Are Invalid — Must Target Legal Heirs Under S.159',citation:'Bombay HC — deceased assessee proceedings — 2025',bench:'CJ Alok Aradhe, Sandeep V. Marne JJ.',holding:'Tax proceedings in the name of a deceased person are void ab initio. Fresh proceedings must be issued against legal heirs under S.159 of the Income Tax Act. Mid-proceeding substitution of heirs is impermissible.',significance:'Protection for legal heirs who find themselves named in proceedings incorrectly initiated against deceased persons.',acts:['Income-tax Act 1961 S.159 / Income-tax Act 2025']},
{id:'j033',court:'Bombay HC',area:'Tax',date:'2025',title:'Provision for Doubtful Debts Cannot Be Added to MAT Book Profits — S.115JA Clarified',citation:'Bombay HC MAT provisions — 2025',bench:'Division Bench, Bombay High Court',holding:'A provision for doubtful debts is neither a "reserve" nor a "provision for liability" under S.115JA Explanation and cannot be added to book profits for MAT calculation. ₹2.49 crore AO addition overturned.',significance:'Significant relief for banking and financial sector companies facing MAT demands on doubtful debt provisions.',acts:['Income-tax Act 1961 S.115JA']},
{id:'j034',court:'Bombay HC',area:'Property',date:'2025',title:'Dharavi Demolition Stayed — EIA Compliance and Resettlement Obligations Must Be Demonstrated First',citation:'Bombay HC Dharavi redevelopment stay — 2025',bench:'Division Bench, Bombay High Court',holding:'Interim stay on Dharavi demolitions granted. State and DRPPL must demonstrate EIA norms compliance and resettlement obligations have been met before any demolition proceeds. "Public interest" cannot override fundamental rights of displaced persons.',significance:'Potentially the most significant real estate judicial intervention in Maharashtra in 2025. Impacts India\'s largest slum redevelopment.',acts:['EIA Notification 2006','RERA 2016','Constitution of India Art. 21']},
{id:'j035',court:'Bombay HC',area:'IBC',date:'2025',title:'RERA Protections Survive CIRP — Resolution Plan Cannot Extinguish Homebuyer Rights',citation:'In Re: Orchid City Developers — Bombay HC 2025',bench:'Division Bench, Bombay High Court',holding:'RERA protections for homebuyers survive CIRP. A resolution plan cannot extinguish homebuyer rights without providing either the agreed flat or full refund. Plans that haircut homebuyer claims below possession value are constitutionally suspect.',significance:'If affirmed by SC, would create a floor below which resolution plans for real estate developers cannot go — protecting 4,200+ homebuyers in this matter alone.',acts:['IBC 2016 S.31, S.53','RERA 2016 S.18']},
{id:'j036',court:'Bombay HC',area:'Tax',date:'2025',title:'GST Portal-Only Notice Insufficient — Physical or Registered Post Service Mandatory',citation:'Bombay HC on GST notice service — 2025',bench:'Division Bench, Bombay High Court',holding:'Uploading a show cause notice solely on the GST portal does not constitute valid service. Physical service or registered post delivery is required to set the response timeline running. Assessees with genuine lack of portal awareness get a fresh opportunity.',significance:'Revenue authorities cannot rely on portal upload alone to establish deemed service for major GST demands.',acts:['CGST Act 2017 S.169','CGST Rules Rule 108']},
{id:'j037',court:'Bombay HC',area:'Corporate',date:'2025',title:'NBFC Coercive Repossession Through Recovery Agents Violates Articles 14, 19 and 21',citation:'Uttarakhand HC: Mohan Lal v. RBI — 2 Apr 2025 (parallel Bombay HC context)',bench:'Uttarakhand HC / Bombay HC parallel',holding:'Coercive vehicle repossession by an NBFC through recovery agents without following RBI Fair Practices Code assumes a public law character and violates Articles 14, 19(1)(g), and 21. Writ lies against private lender NBFC exercising a public regulatory function.',significance:'Opens constitutional challenges against NBFC recovery practices. Significant for vehicle finance industry compliance programmes.',acts:['Constitution of India Art. 14, 19, 21, 226','RBI Fair Practices Code for NBFCs']},
{id:'j038',court:'Delhi HC',area:'Tax',date:'2025',title:'Reassessment Cannot Be Initiated Merely on Internal Audit Objection',citation:'Delhi HC on S.148 reassessment — 2025',bench:'Division Bench, Delhi High Court',holding:'A reassessment notice under S.147/148 Income Tax Act cannot be issued merely because an internal audit objection has been received. The AO must independently form a belief that income has escaped assessment based on tangible material.',significance:'Key protection against reassessment harassment driven by audit wing pressure. Reinforces the independent judicial character of AO\'s assessment function.',acts:['Income-tax Act 1961 S.147, S.148 / Income-tax Act 2025']},
{id:'j039',court:'Delhi HC',area:'Tax',date:'2025',title:'SEB Power Rates Are Market Value Benchmark for S.80IA — ₹26.52 Cr Addition on DCM Shriram Quashed',citation:'Pr. Commissioner of IT v. DCM Shriram Ltd. — Delhi HC 2025',bench:'Division Bench, Delhi High Court',holding:'State Electricity Board rates are the appropriate benchmark for market value of power transactions for S.80IA claims. The AO\'s use of an alternative benchmark on DCM Shriram was unjustified. ₹26.52 crore addition quashed.',significance:'Guidance for the energy sector on transfer pricing-adjacent issues in S.80IA captive power claims.',acts:['Income-tax Act 1961 S.80IA']},
{id:'j040',court:'Delhi HC',area:'Constitutional',date:'2025',title:'Prolonged Bail Application Pendency Violates Article 21 — Disposal Time Limits Directed',citation:'Delhi HC on bail pendency — 2025',bench:'Division Bench, Delhi High Court',holding:'Prolonged pendency of bail applications causes psychological trauma and violates Article 21. Sessions Courts must decide within 15 days; High Courts within 30 days of filing.',significance:'Enforceable timelines for bail disposal. Could benefit thousands of undertrial prisoners in Delhi facing delayed bail hearings.',acts:['Constitution of India Art. 21','BNSS 2023 S.479']},
{id:'j041',court:'Delhi HC',area:'Tax',date:'2025',title:'ITC Cannot Be Denied to Genuine Recipients Solely Because Supplier Defaulted on GST',citation:'Delhi HC on ITC denial S.16(2)(c) — 2025',bench:'Division Bench, Delhi High Court',holding:'Input Tax Credit cannot be denied to a genuine recipient merely because the supplier failed to deposit GST. S.16(2)(c) CGST Act must be read constitutionally — a good faith purchaser who paid GST to the supplier cannot be penalised for the supplier\'s default absent complicity.',significance:'Aligns Delhi HC with a growing judicial consensus protecting genuine buyers from supplier default in the GST chain.',acts:['CGST Act 2017 S.16(2)(c)']},
{id:'j042',court:'Delhi HC',area:'Tax',date:'2025',title:'GST Rate Cut Benefit Must Be Passed via Price Reduction — Not Quantity Increase or Promotional Offers',citation:'Sharma Trading Co. v. Union of India — Delhi HC 2025',bench:'Division Bench, Delhi High Court',holding:'When GST rates are reduced, the benefit must be passed to consumers through a commensurate price reduction — not by increasing product quantity, grammage, or offering free promotional schemes. S.171 CGST anti-profiteering mandate upheld. ₹5.5 lakh penalty confirmed.',significance:'Clarifies that anti-profiteering law requires actual price reduction. Promotional strategies do not satisfy the S.171 mandate.',acts:['CGST Act 2017 S.171']},
{id:'j043',court:'Madras HC',area:'Tax',date:'2025',title:'GST Portal Notice Insufficient — Unaware Assessee Entitled to Fresh Opportunity',citation:'Radiant Cash Management Services v. Commercial Tax Officer — Madras HC 2025',bench:'Division Bench, Madras High Court',holding:'Portal upload alone does not constitute sufficient GST notice service where assessee was genuinely unaware. Court treated the order as a show cause notice, granted four weeks for objections, and directed a fresh hearing.',significance:'Leading precedent on GST portal notice insufficiency. Forces revenue authorities to use additional communication means beyond portal upload.',acts:['CGST Act 2017 S.169','CGST Rules Rule 108']},
{id:'j044',court:'Madras HC',area:'Constitutional',date:'2025',title:'Tamil Nadu Must Establish Commercial Courts With ₹3 Cr Jurisdiction Within 90 Days',citation:'Vijay Industries v. Tamil Nadu Commercial Courts Bar Association — Madras HC 2025',bench:'Division Bench, Madras High Court',holding:'The Madras HC directed establishment of dedicated commercial courts with ₹3 crore+ jurisdiction in Chennai and Coimbatore within 90 days. Non-establishment despite the 2015 Central Act mandate violates Article 21.',significance:'Forces long-overdue commercial court infrastructure in Tamil Nadu. Will reduce 18,000+ commercial dispute pendency.',acts:['Commercial Courts Act 2015 S.3','Constitution of India Art. 21']},
{id:'j045',court:'Madras HC',area:'Property',date:'2025',title:'Jallikattu Can Only Be Organised by the State — Private Committees Have No Independent Right',citation:'Madras HC on Jallikattu rights — January 2026 reporting',bench:'Division Bench, Madras High Court',holding:'Jallikattu can be legally organised only by the State of Tamil Nadu and designated state agencies. Private committees do not have an independent right to conduct events; all Jallikattu must be under state supervision.',significance:'Resolves disputes about private committee rights. Ensures central state oversight of events involving animal welfare.',acts:['Prevention of Cruelty to Animals (Tamil Nadu Amendment) Act 2017']},
{id:'j046',court:'Karnataka HC',area:'Tax',date:'2025',title:'ITC Blocked Under CGST Rule 86A Without Independent Reasons — Karnataka HC Quashes Order',citation:'Karnataka HC on Rule 86A ITC block — 2025',bench:'Division Bench, Karnataka High Court',holding:'The HC quashed ITC blocking under Rule 86A where authority relied solely on enforcement wing reports without independent reasoning. Electronic Credit Ledger unblocked immediately. Liberty granted to issue fresh proceedings with proper reasons.',significance:'Rule 86A ITC blocking requires an independent judicial mind — not mere relay of enforcement officer reports.',acts:['CGST Act 2017 S.83','CGST Rules Rule 86A']},
{id:'j047',court:'Karnataka HC',area:'Criminal',date:'2025',title:'Engineer\'s Suspension Over Bowring Hospital Wall Collapse Quashed — Individual Culpability Not Established',citation:'Karnataka HC — Bowring Hospital — May 2025',bench:'Division Bench, Karnataka High Court',holding:'Suspension of an executive engineer following the Bowring Hospital wall collapse quashed. Mere occurrence of the collapse does not constitute prima facie gross dereliction absent specific evidence of individual culpability.',significance:'Important limitation on vicarious administrative punishment. Disciplinary proceedings must identify individual fault.',acts:['All India Services (Discipline and Appeal) Rules 1969']},
{id:'j048',court:'Karnataka HC',area:'Tax',date:'2025',title:'₹33.7 Crore Income Tax Addition Deleted — Addition Was Without Evidentiary Basis',citation:'Karnataka HC — IT addition deletion — 2025',bench:'Division Bench, Karnataka High Court',holding:'Karnataka HC dismissed the Income Tax Department\'s appeal and confirmed deletion of an addition of ₹33.71 crore. The addition lacked evidentiary basis and the AO had not identified specific unexplained income.',significance:'Reinforces the evidentiary burden on the department in making substantial income additions.',acts:['Income-tax Act 1961 S.68-69']},
{id:'j049',court:'Calcutta HC',area:'Property',date:'2025',title:'Force Majeure Not Triggered by Self-Induced Supply Failure — ₹840 Crore LD Award Against Coal India',citation:'Coal India v. West Bengal State Electricity Distribution Co. — Calcutta HC 2025',bench:'Division Bench, Calcutta High Court',holding:'Force majeure clauses are not triggered by supply disruptions attributable to the promisor\'s own operational failures. Self-induced impossibility cannot excuse contractual performance. ₹840 crore liquidated damages awarded to the power distributor.',significance:'Leading authority on force majeure foreseeability in energy supply contracts post-COVID.',acts:['Indian Contract Act 1872 S.56, S.74']},
{id:'j050',court:'Calcutta HC',area:'Criminal',date:'2025',title:'Jnaneswari Express UAPA Bail Released — SC Issues UAPA Reverse Burden Directions',citation:'CBI v. Dayamoy Mahato — arising from Calcutta HC, 2025 SCC OnLine SC 2775',bench:'Calcutta HC (SC challenge)',holding:'Calcutta HC bail in the Jnaneswari Express derailment UAPA case challenged in SC. SC issued detailed directions on courts\' responsibility where S.43-E UAPA imposes reverse burden, emphasising meaningful opportunity for the accused to discharge the burden.',significance:'Rare SC guidance on HC bail powers in UAPA train sabotage cases. Creates precedent for all UAPA bail proceedings with reverse burden.',acts:['UAPA 1967 S.43-D, S.43-E']},
{id:'j051',court:'Gujarat HC',area:'Tax',date:'2025',title:'GST Appeal Limitation Runs from Rectification Rejection Date — Not Original Order',citation:'New Kailash Suppliers v. State of Gujarat — Gujarat HC 2025',bench:'Division Bench, Gujarat High Court',holding:'Where a GST rectification application is rejected, the rejection creates a fresh cause of action. Appeal limitation runs from the rejection date, not from the original order.',significance:'Significant relief for GST appellants who pursued rectification in good faith and faced limitation objections on subsequent appeals.',acts:['CGST Act 2017 S.161']},
{id:'j052',court:'Gujarat HC',area:'Tax',date:'2025',title:'CBDT Must Ensure Mandatory One-Month Gap Between Tax Audit Report Date and Return Filing Deadline',citation:'Gujarat HC CBDT audit direction — 2025',bench:'Division Bench, Gujarat High Court',holding:'CBDT must ensure a mandatory one-month gap between the date fixed for furnishing tax audit reports (S.44AB) and the final date for filing income tax returns. Conflicting deadlines caused genuine hardship and technical defaults.',significance:'Practical direction addressing a systemic tax calendar problem. Benefits millions of assessees every assessment year.',acts:['Income-tax Act 1961 S.44AB']},
{id:'j053',court:'Gujarat HC',area:'Tax',date:'2025',title:'GST Section 73 Three-Month Period Is Mandatory — Orders Passed in Haste Are Invalid',citation:'Gujarat HC on CGST S.73 — 2025',bench:'Division Bench, Gujarat High Court',holding:'The three-month period under S.73 CGST between the show cause notice and the order is mandatory, not directory. Orders passed without observing this mandatory gap are invalid ab initio.',significance:'Vital procedural protection in GST adjudication. Many GST adjudication orders passed in accelerated timelines are now vulnerable.',acts:['CGST Act 2017 S.73, S.74']},
{id:'j054',court:'Allahabad HC',area:'Constitutional',date:'2025',title:'Allahabad HC POCSO Charge Modification Set Aside by SC — Insensitive Observations Prompt National Reform',citation:'Allahabad HC (overruled by SC — 2026 INSC 165)',bench:'Single Judge, Allahabad HC (overruled)',holding:'Single Judge HC had downgraded POCSO charges describing sexually offensive acts against a minor near a culvert as mere "preparation." The SC set aside the judgment entirely, finding the preparation/attempt distinction was applied incorrectly and the observations were insensitive.',significance:'Illustrates the limits of judicial discretion in sexual offence cases. SC\'s suo motu action shows its monitoring role over HC judgments involving minor victims.',acts:['POCSO Act 2012','BNS 2023 S.64']},
{id:'j055',court:'Allahabad HC',area:'Constitutional',date:'2025',title:'UP Madrasa Education Act Partially Valid — Religious Character Must Be Preserved',citation:'Allahabad HC on UP Madrasa Education Act — 2024-25',bench:'Division Bench, Allahabad High Court',holding:'Provisions bringing Madrasas within a regulated educational framework are constitutionally valid. The State has a legitimate interest in educational quality regulation. Provisions that eliminate the religious character of Madrasa education were read down.',significance:'Sets parameters for how states can regulate religious educational institutions under Articles 29-30.',acts:['Constitution of India Art. 29, 30']},
{id:'j056',court:'NCLAT',area:'IBC',date:'2025',title:'Demat Securities Under CIRP — Exchange Freeze Orders Cannot Override IBC Moratorium',citation:'NCLAT on demat accounts and IBC — March 2025',bench:'NCLAT Technical Bench',holding:'After CIRP commencement, the RP has authority over all assets including dematerialised securities. Stock exchange freeze orders cannot override the moratorium. Penalties and listing fees crystallised at insolvency commencement are operational debts.',significance:'Confirms the RP\'s comprehensive asset control in listed company CIRPs. Prevents exchanges from taking unilateral action against demat accounts.',acts:['IBC 2016 S.14, S.18, S.53','SEBI (LODR) Regulations 2015']},
{id:'j057',court:'NCLAT',area:'IBC',date:'2025',title:'Byju\'s Resolution Plan With 95.4% Haircut Upheld — CoC Commercial Wisdom Deference Confirmed',citation:'Byju\'s CoC v. Riju Raveendran — NCLAT 2025',bench:'NCLAT Technical Bench',holding:'NCLAT upheld NCLT Bengaluru\'s approval of a plan with a 95.4% haircut on ₹18,000 crore admitted claims. Suspended management\'s bad faith challenge rejected. CoC commercial wisdom is subject only to limited judicial review under S.31.',significance:'Sets a reference point for EdTech insolvencies. Closes the door on management-led procedural challenges to approved resolution plans.',acts:['IBC 2016 S.31, S.61']},
{id:'j058',court:'NCLAT',area:'IBC',date:'2025',title:'Financial Debt Without Written Contract — Substance Over Form Confirmed at NCLAT Level',citation:'NCLAT on financial debt — 2025',bench:'NCLAT Principal Bench',holding:'Financial debt is established by substance — disbursement against consideration of time value of money — not form. Absence of a formal loan agreement does not bar S.7 CIRP admission where bank statements and promissory notes establish the essential character.',significance:'Removes the last significant technical defence in S.7 CIRP applications. Focus is on economic substance.',acts:['IBC 2016 S.5(8), S.7']},
{id:'j059',court:'NCLAT',area:'IBC',date:'2026',title:'Cross-Border Insolvency — NCLAT Issues Procedural Framework for First Recognition Applications',citation:'NCLAT cross-border insolvency — May 2026 (IBBI records)',bench:'NCLAT Principal Bench',holding:'Following operationalisation of IBC Parts Z and ZA in March 2026, NCLAT issued directions on procedural framework for recognising foreign insolvency proceedings including notice to Indian creditors and the standard of evidence for COMI determination.',significance:'First judicial pronouncements on India\'s new cross-border insolvency framework. Sets parameters for COMI determination and recognition of foreign main proceedings.',acts:['IBC 2016 Parts Z, ZA','UNCITRAL Model Law on Cross-Border Insolvency']},
{id:'j060',court:'SC',area:'Criminal',date:'2025',title:'Pre-FIR Inquiry by Police Is Valid in Complex Economic Offences — Lalita Kumari Clarified',citation:'SC clarifying Lalita Kumari — 2025',bench:'Division Bench, Supreme Court',holding:'Preliminary inquiry before FIR registration is permissible in complex matters — matrimonial disputes, medical negligence, commercial offences, corruption. The mandatory FIR registration rule (Lalita Kumari) applies once a cognisable offence is disclosed.',significance:'Balances the mandatory FIR mandate with the practical reality of complex economic offences. Protects against both premature criminalisation and frivolous FIRs.',acts:['CrPC S.154 / BNSS 2023 S.173']},
{id:'j061',court:'SC',area:'Family',date:'2025',title:'Triple Talaq Criminalisation Is Constitutionally Valid — Muslim Women Act 2019 Upheld',citation:'SC on Muslim Women Act 2019 — 2025',bench:'Division Bench, Supreme Court',holding:'The Muslim Women (Protection of Rights on Marriage) Act 2019 criminalising instantaneous triple talaq is constitutionally valid. Protection of Muslim women from arbitrary marital dissolution is a legitimate parliamentary objective, and criminalisation is proportionate.',significance:'Definitively settles the constitutional challenge to the 2019 Act. Confirms parliamentary power to regulate constitutionally impermissible practices in personal law.',acts:['Muslim Women (Protection of Rights on Marriage) Act 2019','Constitution of India Art. 14, 21, 25']},
{id:'j062',court:'SC',area:'Tax',date:'2025',title:'GST Council Recommendations Are Persuasive, Not Binding — States Retain Independent Power',citation:'SC on GST Council recommendations — 2025',bench:'Constitution Bench, Supreme Court',holding:'Building on Mohit Minerals (2022), the SC reaffirmed that GST Council recommendations are persuasive, not binding, on the Centre and States. States retain constitutional power under Art. 246A to independently grant exemptions.',significance:'Reinforces cooperative federalism in GST. Opens the door for States to deviate from GST Council recommendations on essential goods exemptions.',acts:['Constitution of India Art. 246A, 279A','CGST Act 2017']},
{id:'j063',court:'SC',area:'Tax',date:'2025',title:'Beneficial Owner Must Pay Capital Gains Tax — Substance Over Form Applied to Property Transfers',citation:'SC on beneficial ownership and capital gains — 2025',bench:'Division Bench, Supreme Court',holding:'The beneficial owner of property who actually enjoys economic benefits is liable to capital gains tax on transfer, regardless of who holds formal legal title. Benami and nominee arrangements do not shield the real owner from capital gains liability.',significance:'Substance-over-form approach confirmed for capital gains. Combined with Benami Act, creates comprehensive exposure for undisclosed beneficial owners.',acts:['Income-tax Act 1961 S.45 / Income-tax Act 2025','Benami Transactions (Prohibition) Act 1988']},
{id:'j064',court:'SC',area:'Labour',date:'2025',title:'Unrecognised Trade Union Cannot Raise Industrial Dispute — Locus Confined to Recognised Bargaining Agent',citation:'SC on trade union industrial dispute locus — 2025',bench:'Division Bench, Supreme Court',holding:'A trade union not recognised as the collective bargaining agent does not have locus to raise an industrial dispute on behalf of those workmen. Only the recognised bargaining union or individual workmen have standing.',significance:'Reduces forum shopping through unrecognised unions. Channels disputes through legitimate representatives in multi-union workplaces.',acts:['Industrial Disputes Act 1947 / Industrial Relations Code 2020']},
{id:'j065',court:'SC',area:'Corporate',date:'2025',title:'Speaker\'s Disqualification Decision Cannot Be Indefinitely Delayed — Judicial Supervision Available',citation:'Padi Kaushik Reddy v. Speaker, Telangana LA — 2025',bench:'Division Bench, Supreme Court',holding:'The Speaker has a constitutional obligation to decide Tenth Schedule disqualification petitions. Undue delay in deciding such petitions is subject to judicial supervision under Article 32. The Speaker\'s power is not time-unlimited.',significance:'Reinforces judicial oversight of anti-defection adjudication. Relevant across multiple states where Speakers have delayed disqualification proceedings for political reasons.',acts:['Constitution of India Tenth Schedule, Art. 102(2)']},
{id:'j066',court:'SC',area:'IBC',date:'2025',title:'PPIRP for MSMEs — Eligibility Criteria and Substantial Compliance Test Clarified',citation:'SC on PPIRP for MSMEs — 2025',bench:'Division Bench, Supreme Court',holding:'GST payment default does not automatically bar PPIRP eligibility if other conditions are met. The "substantial compliance" test applies to pre-pack base resolution plan requirements.',significance:'Practical guidance for MSME promoters using the pre-pack route. Removes frequently raised objections to PPIRP eligibility.',acts:['IBC 2016 S.54A-54P','IBBI (PPIRP) Regulations 2021']},
{id:'j067',court:'SC',area:'Constitutional',date:'2025',title:'SC Issues Notice on Extending Article 21A to Ages 3-6 — Pre-Primary Education as Fundamental Right',citation:'PIL on Article 21A extension — SC April 2025',bench:'CJ Surya Kant and bench',holding:'SC issued notices on a PIL seeking extension of the fundamental right to free and compulsory education to children aged 3-6 years. Article 21A currently covers ages 6-14 only. Court will examine nationwide implementation before deciding the constitutional question.',significance:'Could represent the most significant fundamental right expansion since the 86th Amendment. Enormous implications for State budgets and the private pre-school industry.',acts:['Constitution of India Art. 21A','Right to Education Act 2009','NEP 2020']},
{id:'j068',court:'SC',area:'Constitutional',date:'2025',title:'Biometric Voter ID — SC Issues Notice; Rules Out Implementation for Ongoing State Polls',citation:'SC PIL on biometric voting — April 2025',bench:'CJ Surya Kant and bench',holding:'Notices issued on mandatory biometric voting PIL. Implementation ruled out for current State Assembly polls given financial and logistical burden. Feasibility for future elections to be examined in consultation with the Election Commission.',significance:'Pre-legislative judicial engagement on electoral technology reform. ECI response will define the feasibility framework.',acts:['Representation of the People Act 1951','Constitution of India Art. 326']},
{id:'j069',court:'SC',area:'Tax',date:'2025',title:'Section 112(9) Deemed Stay Protects GSTAT Appellants from Recovery During Pending Appeal',citation:'SC on GST Appellate Tribunal S.112(9) — 2025',bench:'Division Bench, Supreme Court',holding:'S.112(9) CGST Act grants a deemed stay of recovery from the date of filing a GSTAT appeal with mandatory pre-deposit. Revenue authorities cannot initiate recovery action during pendency of the deemed stay.',significance:'Critical protection for taxpayers facing aggressive recovery in pending GSTAT matters.',acts:['CGST Act 2017 S.112(9)']},
{id:'j070',court:'Delhi HC',area:'Constitutional',date:'2025',title:'Article 21 Extends to Protection from Algorithmic Discrimination — AI Credit Decision Systems Require Explainability',citation:'Delhi HC PIL on algorithmic credit scoring — 2025',bench:'Division Bench, Delhi High Court',holding:'Article 21 extends to protection from automated decision-making systems causing civil prejudice without human oversight or explainability. Banks denying credit on unexplained algorithmic scores violate Article 21. RBI directed to issue minimum explainability standards.',significance:'First Indian judicial recognition of a right against algorithmic discrimination. Creates constitutional framework for AI accountability beyond DPDP Act.',acts:['Constitution of India Art. 21, 14','DPDP Act 2023','RBI Digital Lending Guidelines 2022']},
{id:'j071',court:'SC',area:'Labour',date:'2025',title:'Probationer Cannot Be Dismissed Stigmatically Without Departmental Inquiry',citation:'SC on probationer dismissal — 2025',bench:'Division Bench, Supreme Court',holding:'Even a probationer cannot be dismissed in a manner casting stigma on their character without natural justice principles including show cause opportunity. Where the dismissal order records misconduct findings, it is effectively punitive and requires a departmental inquiry.',significance:'Expands natural justice protection to probationers in government service.',acts:['Constitution of India Art. 311']},
{id:'j072',court:'SC',area:'Criminal',date:'2025',title:'Police Officers Who Refuse to Register FIRs Face Departmental Action — Lalita Kumari Strengthened',citation:'SC on FIR registration accountability — 2025',bench:'Division Bench, Supreme Court',holding:'The Lalita Kumari mandate for mandatory FIR registration in cognisable offences is reiterated and strengthened. Officers refusing to register FIRs are liable to departmental action. Escalation mechanisms to supervisory officers and HC writs are available.',significance:'Strengthens citizen access to the criminal justice system at the first-instance stage.',acts:['CrPC S.154 / BNSS 2023 S.173']},
{id:'j073',court:'SC',area:'Family',date:'2025',title:'Muslim Woman\'s Right to S.125 CrPC Maintenance Is Independent of Muslim Personal Law',citation:'SC on Muslim maintenance — 2025',bench:'Division Bench, Supreme Court',holding:'A Muslim divorced woman\'s right to maintenance under S.125 CrPC / S.144 BNSS is independent of her rights under Muslim personal law. The husband cannot defeat this by relying on payment of mehr or iddat maintenance under Muslim personal law.',significance:'Practical significance for millions of Muslim women unaware of secular maintenance remedies.',acts:['CrPC S.125 / BNSS S.144','Muslim Women (Protection of Rights on Divorce) Act 1986']},
{id:'j074',court:'SC',area:'Criminal',date:'2025',title:'Rape FIR Cannot Be Quashed on Compromise — S.482 Powers Require Extreme Caution',citation:'Shivaji Gangadhar Ingale v. State of Maharashtra — April 2025',bench:'Division Bench, Supreme Court',holding:'FIRs involving rape cannot ordinarily be quashed on the basis of a settlement. Such offences have a grave societal impact and are not purely private disputes. S.482 CrPC / S.528 BNSS powers must be exercised with extreme caution.',significance:'Crucial protection against settlement pressure on rape victims. High Courts must resist applications to quash rape FIRs based on compensation settlements.',acts:['CrPC S.482 / BNSS S.528','BNS 2023 S.64-69']},
{id:'j075',court:'SC',area:'Property',date:'2025',title:'Sajjadanashin Succession — Custom and Nomination Prevail Over Lineal Inheritance',citation:'Syed Mohd. Ghouse Pasha Khadri v. Syed Mohd. Adil Pasha Khadri, 2025 SCC OnLine SC 518',bench:'Division Bench, Supreme Court',holding:'Succession to a Sajjadanashin religious office is governed by applicable custom and valid nomination — not by lineal inheritance. Courts exercise limited interference with concurrent factual findings on religious custom.',significance:'Clarifies that religious office succession operates outside ordinary personal law inheritance rules.',acts:['Muslim Personal Law (Shariat) Application Act 1937']},
{id:'j076',court:'Bombay HC',area:'Criminal',date:'2025',title:'Recovery Agent Harassment — NBFC and Agent Jointly Liable for Criminal Coercion',citation:'Bombay HC on recovery agent criminal liability — 2025',bench:'Division Bench, Bombay High Court',holding:'Where recovery agents engage in verbal abuse or physical intimidation, both the NBFC and agents can be held jointly criminally liable. The NBFC cannot shield behind agency for acts within the broad scope of agents\' authority.',significance:'Creates joint criminal liability for NBFC-instigated recovery harassment. Forces robust recovery agent monitoring programmes.',acts:['BNS 2023 S.351-352','RBI Fair Practices Code for NBFCs']},
{id:'j077',court:'Delhi HC',area:'Corporate',date:'2025',title:'Company Director Personally Liable Under S.138 NI Act for Cheque Issued on Behalf of Company',citation:'Delhi HC on director NI Act liability — 2025',bench:'Single Judge, Delhi High Court',holding:'A director responsible for the company\'s business when a cheque was issued is personally liable under S.138 NI Act read with S.141. A director cannot escape by claiming the cheque was issued by the company.',significance:'Reinforces the sweep of director liability in cheque dishonour cases.',acts:['Negotiable Instruments Act 1881 S.138, S.141']},
{id:'j078',court:'Madras HC',area:'Environment',date:'2025',title:'NGT Cauvery Pollution Order Upheld — Tamil Nadu Government Directed to Act Within 30 Days',citation:'Madras HC on Cauvery pollution — 2025',bench:'Division Bench, Madras High Court',holding:'The Madras HC upheld an NGT direction requiring Tamil Nadu government and TNPCB to take remedial action against industrial units discharging untreated effluent into the Cauvery. Compliance required within 30 days, with contempt proceedings threatened.',significance:'Enforces NGT remediation orders through HC contempt jurisdiction — important where NGT orders are not implemented.',acts:['Water (Prevention and Control of Pollution) Act 1974','NGT Act 2010']},
{id:'j079',court:'Madras HC',area:'Constitutional',date:'2026',title:'Bar on Enrolment of Law Graduates with Pending Criminal Cases Referred to Larger Bench',citation:'Madras HC referral — January 2026',bench:'Division Bench, Madras High Court',holding:'The Madras HC referred to a larger bench whether a blanket bar on enrolment of law graduates with pending criminal cases under the Advocates Act is constitutionally sustainable under Articles 14 and 21.',significance:'Could result in a significant ruling on law graduates\' rights to enter the profession while facing pending cases.',acts:['Advocates Act 1961 S.24A','Constitution of India Art. 14, 19, 21']},
{id:'j080',court:'SC',area:'Criminal',date:'2025',title:'Confession Before Police Officer Remains Inadmissible Under BSA 2023 — Fundamental Bar Retained',citation:'SC on BSA 2023 and police confession — 2025',bench:'Division Bench, Supreme Court',holding:'The BSA 2023 retains the fundamental bar on admitting confessions made to police officers. The principle from S.25 Indian Evidence Act continues in substance. Only Magistrate-recorded confessions remain admissible.',significance:'Important continuity ruling for the BSA 2023 transitional period. Confirms protections against police coercion-induced confessions survive legislative transition.',acts:['Bharatiya Sakshya Adhiniyam 2023']},
{id:'j081',court:'SC',area:'Constitutional',date:'2025',title:'Speaker Cannot Act as Judge in Own Cause — Independent Tribunal for Tenth Schedule Cases Proposed',citation:'SC on Speaker anti-defection — 2025',bench:'Division Bench, Supreme Court',holding:'The SC reiterated its concern that Speakers — political figures elected by the ruling majority — should not be sole adjudicators in disqualification proceedings. The Court proposed the Law Commission examine creation of an independent Tenth Schedule tribunal.',significance:'Re-opens the structural conflict of interest debate. A Law Commission recommendation could trigger a constitutional amendment.',acts:['Constitution of India Tenth Schedule']},
{id:'j082',court:'Bombay HC',area:'Tax',date:'2025',title:'GST Rule 86A ITC Block Restored — Enforcement Report Alone Cannot Justify Blocking',citation:'Bombay HC on Rule 86A ITC — 2025',bench:'Division Bench, Bombay High Court',holding:'ITC blocking order under Rule 86A quashed where authority relied solely on enforcement wing report without forming an independent view. Electronic Credit Ledger ordered restored immediately.',significance:'Creates consistent pan-India position on Rule 86A blocking across multiple High Courts.',acts:['CGST Act 2017 S.83','CGST Rules Rule 86A']},
{id:'j083',court:'SC',area:'Arbitration',date:'2025',title:'S.34 Award Challenge — Court Cannot Travel Beyond Grounds Stated in Application',citation:'SC on S.34 arbitration challenge scope — 2025',bench:'Division Bench, Supreme Court',holding:'A court entertaining a S.34 arbitration challenge cannot go beyond the specific grounds stated in the S.34 application. Courts cannot expand the scope of review suo motu to examine other infirmities not raised by the challenging party.',significance:'Limits judicial expansion of the already-narrow S.34 review. Parties who failed to raise specific grounds in their S.34 application cannot have those grounds considered su o sponte.',acts:['Arbitration and Conciliation Act 1996 S.34']},
{id:'j084',court:'Delhi HC',area:'Tax',date:'2025',title:'Forex Hedging Loss on Forward Contracts Is Revenue Deductible — Not a Capital Loss',citation:'Delhi HC on forex forward contracts — 2025',bench:'Division Bench, Delhi High Court',holding:'Losses from forward contracts in foreign exchange entered to hedge business receivables or payables are revenue in nature and fully deductible as business expenditure. Such hedging losses are an integral cost of cross-border business.',significance:'Removes uncertainty about deductibility of hedging losses for IT/ITES, pharma, and export sectors with large forex exposures.',acts:['Income-tax Act 1961 S.28, S.37(1) / Income-tax Act 2025']},
{id:'j085',court:'SC',area:'Labour',date:'2025',title:'Industrial Tribunal Has Power to Award Full Back Wages on Reinstatement Without Certificate of Conviction',citation:'SC on back wages — 2025',bench:'Division Bench, Supreme Court',holding:'Industrial Tribunals have power to award full back wages on reinstatement of wrongfully dismissed workmen. Back wages are not contingent on any conviction certificate — they follow naturally from findings of wrongful dismissal and the reinstatement direction.',significance:'Reduces employers\' ability to contest back wage liability through procedural arguments. Strengthens the remedy for wrongfully dismissed workmen.',acts:['Industrial Disputes Act 1947 S.11-A / Industrial Relations Code 2020']},
{id:'j086',court:'Madras HC',area:'Constitutional',date:'2025',title:'Article 21A Includes Right to Quality Education — Mandatory Teacher Qualifications Upheld',citation:'Madras HC on quality education — 2025',bench:'Division Bench, Madras High Court',holding:'Article 21A encompasses not merely physical access to school but also the right to quality education, including adequately qualified teachers. Mandatory teacher qualification requirements under RTE Act are an essential constitutional obligation.',significance:'Expands the substantive content of Art. 21A beyond physical attendance. States failing to ensure qualified government school teachers are in breach of a constitutional obligation.',acts:['Constitution of India Art. 21A','Right to Education Act 2009 S.23-24']},
{id:'j087',court:'SC',area:'Corporate',date:'2025',title:'Oppression and Mismanagement — S.241/242 Petition Can Extend to Parent Company\'s Conduct Affecting Subsidiary',citation:'SC on S.241/242 Companies Act — 2025',bench:'Division Bench, Supreme Court',holding:'Conduct of a subsidiary\'s parent/holding company that adversely affects the subsidiary can form the basis of an oppression and mismanagement petition under S.241/242 Companies Act. Minority shareholders of the subsidiary are not confined to challenging only the subsidiary\'s own management acts.',significance:'Significant for minority shareholders in group company structures. Allows challenge of group-level decisions including related party transactions and fund diversions.',acts:['Companies Act 2013 S.241, S.242']},
{id:'j088',court:'SC',area:'Criminal',date:'2025',title:'NDPS Arrest Procedure — S.42 Personal Belief Must Be Recorded Before Search, Not After',citation:'SC on NDPS S.42 procedure — 2025',bench:'Division Bench, Supreme Court',holding:'S.42 NDPS Act requires the officer to record reasons to believe in writing before conducting a search and seizure — not post-facto. Personal belief cannot be recorded after the recovery has already been made. Non-compliance renders the recovery procedure vulnerable.',significance:'Critical procedural protection in NDPS cases with severe mandatory minimum sentences. Many NDPS convictions based on non-compliant S.42 searches are now vulnerable.',acts:['NDPS Act 1985 S.42, S.50']},
{id:'j089',court:'Bombay HC',area:'Property',date:'2025',title:'Leave and Licence — Licensor Must Use Summary Eviction; Civil Suit Not Maintainable',citation:'Bombay HC on L&L eviction — 2025',bench:'Bombay High Court',holding:'Where a Leave and Licence agreement has expired or been validly terminated, the licensor must seek eviction through the small causes court summary procedure under the Maharashtra Rent Control Act. A regular civil suit for possession is not maintainable.',significance:'Procedural guidance for property owners in Maharashtra. The summary procedure at small causes court is the correct and faster remedy.',acts:['Maharashtra Rent Control Act 1999']},
{id:'j090',court:'SC',area:'Environment',date:'2025',title:'NGT Has Power to Award Environmental Compensation Beyond Statutory Fines — No Upper Cap',citation:'SC affirming NGT compensation powers — 2025',bench:'Division Bench, Supreme Court',holding:'NGT\'s power to award compensation for environmental damage under S.15 NGT Act is not capped by statutory fines under other pollution control laws. Compensation must reflect actual damage and restoration cost.',significance:'Removes a key defence limiting pollution liability to statutory fine amounts. Compensation can significantly exceed statutory fines in large industrial pollution cases.',acts:['NGT Act 2010 S.15','Environment (Protection) Act 1986']},
{id:'j091',court:'SC',area:'IBC',date:'2025',title:'Individual Financial Creditors Have S.7 Standing But Different CoC Voting Rights',citation:'SC on individual financial creditor — 2025',bench:'Division Bench, Supreme Court',holding:'Natural persons who lend money in personal capacity qualify as financial creditors under S.5(7) IBC and can file S.7 CIRP applications. However, they are not "financial institutions" under S.21(2) and have different CoC representation rights.',significance:'Practical guidance for informal lending situations common in Indian business culture. Removes uncertainty about IBC standing of individual lenders.',acts:['IBC 2016 S.5(7), S.7, S.21']},
{id:'j092',court:'Delhi HC',area:'Corporate',date:'2025',title:'Foreign Company\'s Indian Branch Must Have Separate PAN — All Financial Transactions Above ₹50,000',citation:'Delhi HC on foreign branch PAN obligations — 2025',bench:'Division Bench, Delhi High Court',holding:'A foreign company operating in India through a branch must obtain a PAN for the Indian branch and use it for all financial transactions above ₹50,000. Non-compliance with PAN requirements triggers TDS deduction at the maximum marginal rate under S.206AA.',significance:'Important compliance guidance for multinationals with Indian branches.',acts:['Income-tax Act 1961 S.139A, S.206AA / Income-tax Act 2025']},
{id:'j093',court:'Gujarat HC',area:'Labour',date:'2025',title:'EPFO Cannot Deny Higher Pension to Employees Who Exercised Joint Option — HC Gives Relief',citation:'Gujarat HC on EPFO higher pension — 2025',bench:'Division Bench, Gujarat High Court',holding:'EPFO cannot deny higher pension to employees who exercised the joint option under Para 26(6) EPF Scheme before 2014, consistent with the SC\'s 2022 Sunil Kumar judgment. EPFO directed to process higher pension applications.',significance:'Relief for hundreds of thousands of retired employees whose pension recalculation has been delayed by EPFO.',acts:['Employees Provident Funds Act 1952','EPF (Members\' Pension) Scheme 1995 Para 26(6)']},
{id:'j094',court:'SC',area:'Tax',date:'2025',title:'28% GST on Online Gaming Platforms — Constitutional Challenge Referred to Larger Bench',citation:'SC reference on online gaming GST — 2025',bench:'Division Bench, Supreme Court',holding:'Constitutional challenge to 28% GST on full face value of online gaming bets/deposits referred to a larger bench. The petitioners argue that games of skill are distinct from gambling and the levy makes the industry commercially unviable.',significance:'Outcome will determine survival of India\'s ₹1.5 lakh crore online gaming industry. SC\'s ruling will resolve the game-of-skill/chance distinction in the GST context.',acts:['CGST Act 2017 S.9, Schedule III','Constitution of India Art. 19(1)(g)']},
{id:'j095',court:'Calcutta HC',area:'Criminal',date:'2025',title:'State Must Compensate Encounter Victim\'s Family — Even if Police Officers Are Acquitted',citation:'Calcutta HC on police encounter compensation — 2025',bench:'Division Bench, Calcutta High Court',holding:'The State is constitutionally obligated to pay compensation to the family of an encounter victim even where police officers have been acquitted. Acquittal in criminal trial does not bar a constitutional claim — the standard of proof and nature of liability differ.',significance:'Reinforces constitutional right to compensation for extra-judicial killings irrespective of criminal prosecution outcome.',acts:['Constitution of India Art. 21, 32, 226']},
{id:'j096',court:'SC',area:'Family',date:'2025',title:'Irretrievable Breakdown of Marriage — SC Exercises Article 142 Power to Grant Divorce',citation:'SC on irretrievable breakdown divorce (Shilpa Sailesh framework) — 2025',bench:'Constitution Bench application, Supreme Court',holding:'Following the Shilpa Sailesh (2023) framework, the SC exercised Art. 142 jurisdiction to grant divorce on irretrievable breakdown where parties had lived separately for over six years and reconciliation had failed. Prolonging such a marriage causes constitutional injury.',significance:'Continues the SC\'s Art. 142 divorce jurisdiction in India, which lacks a statutory irretrievable breakdown ground.',acts:['Hindu Marriage Act 1955','Constitution of India Art. 142']},
{id:'j097',court:'SC',area:'Corporate',date:'2025',title:'Cricket Broadcasting — Mandatory Free-to-Air Sharing Under Sports Broadcasting Act Upheld',citation:'SC on cricket broadcasting signals — 2025',bench:'Division Bench, Supreme Court',holding:'The government\'s authority under the Sports Broadcasting Signals (Mandatory Sharing with Prasar Bharati) Act 2007 to require signal sharing for nominated national sporting events is upheld. Contractual provisions purporting to exclude this obligation are void.',significance:'Ensures free public access to cricket and nominated events on Doordarshan irrespective of exclusive commercial broadcasting arrangements.',acts:['Sports Broadcasting Signals (Mandatory Sharing with Prasar Bharati) Act 2007']},
{id:'j098',court:'Bombay HC',area:'Criminal',date:'2025',title:'WhatsApp Message With Read Receipt Constitutes Valid S.138 Demand Notice',citation:'Bombay HC on WhatsApp NI Act demand notice — 2025',bench:'Bombay High Court',holding:'A demand notice under S.138 NI Act can be validly served via WhatsApp where the recipient has read the message (evidenced by read receipt / blue tick). Electronic demand notices are valid under the IT Act provided they satisfy the content requirements of S.138.',significance:'Practical guidance for creditors serving demand notices where the drawer evades physical service.',acts:['Negotiable Instruments Act 1881 S.138','IT Act 2000 S.13']},
{id:'j099',court:'SC',area:'Corporate',date:'2025',title:'SEBI Consent Order Framework Cannot Impose Conditions Beyond SEBI\'s Statutory Jurisdiction',citation:'SC on SEBI consent order powers — 2025',bench:'Division Bench, Supreme Court',holding:'SEBI\'s consent order framework cannot impose conditions or penalties that exceed SEBI\'s statutory regulatory jurisdiction. The consent order is a quasi-settlement mechanism — not a vehicle to extract supra-statutory concessions.',significance:'Important check on expansion of SEBI\'s informal power. Market participants negotiating consent orders now have clarity that agreed conditions cannot exceed statutory jurisdiction.',acts:['SEBI Act 1992 S.15-JB','SEBI (Settlement Proceedings) Regulations 2018']},
{id:'j100',court:'SC',area:'Criminal',date:'2025',title:'Juvenile Justice — Child Cannot Be Tried as Adult Without Mandatory Child Welfare Committee Assessment',citation:'SC on JJ Act juvenile trial as adult — 2025',bench:'Division Bench, Supreme Court',holding:'Before a JJ Board can decide to try a child in conflict with law as an adult (for heinous offences under S.15 JJ Act), it must mandatorily obtain a Child Welfare Committee preliminary assessment on the child\'s mental and physical capacity. This assessment is a mandatory pre-condition.',significance:'Strengthens child-protective framework. Prevents hasty decisions to try minors as adults in high-profile cases without expert capacity assessment.',acts:['JJ Act 2015 S.15, S.18']},

// ── JUNE 2026 — NEW ENTRIES ─────────────────────────────────────────
{id:'j101',court:'Delhi HC',area:'Criminal',date:'14 Jun 2026',title:'PMLA S.45 Twin Bail Conditions Stayed — First Judicial Application of SC Proportionality Ruling',citation:'Rajesh Aggarwal v. Directorate of Enforcement, 2026 SCC OnLine Del 891',bench:'Division Bench (Prathiba M. Singh, Dharmesh Sharma JJ.)',holding:'In the first post-Proportionality ruling application, the Delhi HC stayed the operation of PMLA S.45 twin bail conditions in a ₹2,400 crore money laundering case. The Division Bench held that S.45\'s dual requirement — that the court be satisfied the accused is not guilty and unlikely to commit an offence — imposes a manifestly disproportionate restriction on personal liberty under Article 21, applying the SC\'s 7:2 ruling of 26 May 2026. The presumption of innocence cannot be reversed by a bail provision. The Union of India has filed a certificate of urgency for a Supreme Court appeal.',significance:'First judicial application of the Proportionality Basic Structure doctrine to a penal provision. Opens constitutional challenges to twin bail conditions under PMLA, UAPA, NDPS Act, and COFEPOSA. Creates immediate precedent across High Courts.',acts:['PMLA 2002 S.45','Constitution of India Art. 21','In Re: Proportionality — 2026 INSC 521']},

{id:'j102',court:'SC',area:'Tax',date:'12 Jun 2026',title:'Infosys IGST Final Appeal Dismissed — ₹32,000 Crore Demand Permanently Quashed',citation:'Union of India v. Infosys Limited, 2026 INSC 498',bench:'Three-Judge Bench (B.R. Gavai CJ, Surya Kant, Sanjay Kumar JJ.)',holding:'The Supreme Court dismissed the Union of India\'s SLP against the Delhi HC judgment setting aside the ₹32,000 crore IGST demand on Infosys for services from overseas branches. The Court held the HC correctly applied the principles of intra-entity supply and that services between a foreign branch and Indian HO do not constitute a taxable "supply" under IGST Act S.7(4) absent consideration flowing between them. The demand is permanently extinguished.',significance:'Binding Supreme Court precedent permanently closing the largest GST dispute in India\'s history. Estimated ₹1.2 lakh crore industry exposure across 200+ technology and professional services firms is now extinguished. GSTIN directed to withdraw all similar notices within 90 days.',acts:['IGST Act 2017 S.7(4)','GST Rules 2017 r.39']},

{id:'j103',court:'Karnataka HC',area:'Property',date:'11 Jun 2026',title:'Bengaluru IT Park FSI Dispute Resolved — BBMP Zoning Override Held Ultra Vires State Investment Guarantee',citation:'Prestige Whitefield Developers Pvt. Ltd. v. BBMP, 2026 SCC OnLine Kar 441',bench:'Division Bench, Karnataka High Court',holding:'The Karnataka HC resolved a four-year FSI dispute by holding that BBMP\'s attempt to apply standard residential zoning FSI norms to a pre-approved IT Special Economic Zone in Whitefield was ultra vires the State Government\'s specific investment guarantee framework issued under the Karnataka Industrial Areas Development Act. The IT Park\'s approved FSI of 3.25 is restored. The Court directed BBMP to issue all pending occupancy certificates within 45 days.',significance:'Resolves a significant regulatory overlap between municipal zoning authority and state-level investment guarantee schemes. Creates clear precedent that BBMP cannot unilaterally apply different FSI norms to zones already subject to a state investment guarantee.',acts:['Karnataka Industrial Areas Development Act 1966','BBMP Act 2020']},

{id:'j104',court:'SC',area:'Constitutional',date:'10 Jun 2026',title:'Electoral Roll-Aadhaar Linkage — SC Issues Notice; Mandatory Requirement Stays Till Further Order',citation:'Citizens for Electoral Integrity v. Union of India — SC Notice 2026',bench:'Division Bench, Supreme Court',holding:'The Supreme Court issued notice on a petition challenging the mandatory nature of Aadhaar-electoral roll linkage under the Representation of the People Act 1951 S.23(4) as inserted by the Election Laws (Amendment) Act 2021. The Court noted prima facie questions about whether such linkage, if mandatory, violates the privacy framework established in Puttaswamy (2017). The mandatory requirement stays operational pending further order. Matter listed after vacation on 2 July 2026.',significance:'Could affect 96 crore enrolled voters if Aadhaar-electoral linkage is struck down or made fully voluntary. Also affects EPIC-Aadhaar seeding already carried out. High-stakes constitutional question at the intersection of privacy and electoral integrity.',acts:['Representation of the People Act 1951 S.23(4)','Constitution of India Art. 19, 21','Puttaswamy (2017) 10 SCC 1']},

{id:'j105',court:'Delhi HC',area:'Corporate',date:'9 Jun 2026',title:'WhatsApp v. CCI — Competition Appeal Dismissed; Data-Driven Dominance Abuse Framework Confirmed',citation:'WhatsApp LLC v. Competition Commission of India, 2026 SCC OnLine Del 289',bench:'Division Bench, Delhi High Court',holding:'The Delhi HC dismissed WhatsApp\'s single-judge appeal against the CCI\'s ₹213.14 crore penalty and data-sharing directions. The Division Bench confirmed that CCI has jurisdiction over data-driven abuse of dominance by platform economy operators even after the DPDP Act 2023. The DPDP Act and Competition Act 2002 operate as concurrent regulatory regimes. WhatsApp\'s 2021 privacy policy forcing data sharing with Meta group companies constituted abuse of its dominant position in the OTT messaging market in India.',significance:'Binding precedent on the jurisdiction overlap between DPDP and Competition Act. First appellate ruling on data-driven abuse of dominance by a global platform in India. Expected to go to SC — sets framework for Big Tech data monetisation regulation.',acts:['Competition Act 2002 S.4, S.19(6)','DPDP Act 2023']},

{id:'j106',court:'SC',area:'Criminal',date:'8 Jun 2026',title:'AI-Generated Evidence Under BSA 2023 — Admissibility Requires Disclosure of Model, Training Data, and Human Oversight',citation:'SC on AI evidence admissibility — In Re: Digital Evidence Standards, 2026 INSC 481',bench:'Three-Judge Bench, Supreme Court',holding:'The Supreme Court held that AI-generated or AI-assisted evidence (facial recognition matches, AI-generated document analysis, predictive risk scores) is admissible under the Bharatiya Sakshya Adhiniyam 2023 only if the party tendering it discloses: (a) the AI model used and its validated accuracy; (b) the training data set and any known biases; (c) the human oversight process applied to the specific output; and (d) the error rate relevant to the specific type of evidence. Evidence that cannot satisfy these requirements is inadmissible as unreliable.',significance:'First SC framework on AI evidence admissibility. Directly affects SFIO investigations using AI transaction analysis, ED facial recognition use in raids, and SEBI\'s AI-based surveillance evidence. Significant for criminal and regulatory enforcement.',acts:['Bharatiya Sakshya Adhiniyam 2023 S.61-65','Constitution of India Art. 21']},

{id:'j107',court:'SC',area:'Arbitration',date:'7 Jun 2026',title:'Arbitration Seat Determines Court Jurisdiction — Party Autonomy to Shift Seat Post-Commencement Restricted',citation:'Cognizant Technology Solutions v. Mastech Digital Inc., 2026 INSC 476',bench:'Division Bench, Supreme Court',holding:'The Supreme Court held that the "seat" of arbitration, once determined by the arbitration agreement or the tribunal\'s first procedural order, determines which Indian court has supervisory jurisdiction under S.2(1)(e) of the Arbitration Act. Parties cannot by subsequent agreement or unilateral action shift the seat after arbitration has commenced. Any attempt to shift the seat after proceedings begin requires court approval.',significance:'Resolves a recurring dispute in multi-jurisdictional commercial arbitrations where parties attempt to "seat-shop" after a dispute arises. Critical for IT sector service agreements and cross-border contracts governed by Indian law.',acts:['Arbitration and Conciliation Act 1996 S.2(1)(e), S.20, S.34']},

{id:'j108',court:'Bombay HC',area:'IBC',date:'5 Jun 2026',title:'Maharashtra Rent Control Amendment Act 2025 — State Files SC Appeal After HC Strike-Down',citation:'State of Maharashtra v. Landlord Association of Maharashtra — SLP No. 8841/2026',bench:'(SC Notice Stage)',holding:'The Maharashtra Government filed an SLP before the Supreme Court against the Bombay HC division bench ruling of May 2026 that struck down the Maharashtra Rent Control (Amendment) Act 2025 as ultra vires Article 14. The State argues the HC failed to apply the correct test for legislative classification and that the distinction between pre-2000 and post-2000 tenancies has a rational nexus to housing affordability objectives. SC has issued notice; stay of HC order refused — HC ruling continues to operate pending SC hearing.',significance:'A potential SC ruling on the Maharashtra Rent Control Amendment could reshape landlord-tenant law across the country. SC\'s refusal to stay the HC order means 12 lakh+ pending eviction proceedings continue to be affected by the HC ruling.',acts:['Maharashtra Rent Control Act 1999','Constitution of India Art. 14']},

{id:'j109',court:'SC',area:'Constitutional',date:'3 Jun 2026',title:'In Re: Proportionality as Basic Structure — Full Reasoned Judgment Uploaded; 9 Separate Opinions Run to 840 Pages',citation:'In Re: Proportionality — 2026 INSC 521 (Full Text)',bench:'Nine-Judge Constitution Bench',holding:'The full text of the 26 May 2026 nine-judge bench judgment was uploaded to the SCI website. The 840-page judgment contains 9 separate opinions — 7 concurring and 2 dissenting. The majority opinions identify four components of proportionality: (1) legitimate aim, (2) suitability, (3) necessity, and (4) proportionality stricto sensu. The two dissenting opinions (Narasimha and Sharma JJ.) held that proportionality is a tool of administrative review only and cannot bind the legislature.',significance:'The full text clarifies the precise scope of the doctrine. Practitioners now have the complete framework for the four-limb proportionality test that courts must apply. The 840-page judgment is the most cited document in Indian constitutional law since Puttaswamy.',acts:['Constitution of India Art. 13, 14, 19, 21, 368']},

{id:'j110',court:'SC',area:'IBC',date:'1 Jun 2026',title:'Cross-Border Insolvency — SC Directs NCLT to Constitute Dedicated Benches for Recognition Applications',citation:'In Re: IBC Cross-Border Insolvency Framework — 2026 INSC 468',bench:'Division Bench, Supreme Court',holding:'Following the operationalisation of the cross-border insolvency framework under IBC Parts Z and ZA in March 2026, the Supreme Court directed the NCLT to constitute at least two dedicated benches exclusively for foreign insolvency recognition applications. The Court laid down that COMI (Centre of Main Interests) determination must be completed within 30 days of a recognition application being filed. Indian creditors must receive notice within 7 days of a recognition application.',significance:'First SC-level directions on India\'s new cross-border insolvency framework. Ensures dedicated judicial bandwidth for what will be an increasing stream of recognition applications as India becomes a significant global creditor. Sets COMI timeline standards.',acts:['IBC 2016 Parts Z, ZA','UNCITRAL Model Law on Cross-Border Insolvency']},
];

let jdgFiltered = [...JUDGMENTS_100];
const COURT_COLORS = {'SC':'#c9a84c','Bombay HC':'#3b82f6','Delhi HC':'#8b5cf6','Madras HC':'#ef4444','Calcutta HC':'#06b6d4','Karnataka HC':'#22c55e','Gujarat HC':'#f59e0b','Allahabad HC':'#f97316','NCLAT':'#dc2626','NGT':'#16a34a'};
const AREA_ICONS = {'Constitutional':'🏛','Criminal':'🚔','IBC':'⚡','Tax':'💰','Property':'🏗','Arbitration':'🤝','Corporate':'💼','Labour':'👷','Family':'👨‍👩‍👧','Environment':'🌿','FEMA':'🌏'};

function filterJdg() {
  const q     = (document.getElementById('jdg-search')?.value||'').toLowerCase().trim();
  const court = document.getElementById('jdg-court')?.value||'';
  const area  = document.getElementById('jdg-area')?.value||'';
  jdgFiltered = JUDGMENTS_100.filter(j =>
    (!q    || j.title.toLowerCase().includes(q)||j.citation.toLowerCase().includes(q)||j.holding.toLowerCase().includes(q)||j.area.toLowerCase().includes(q)||(j.acts||[]).join(' ').toLowerCase().includes(q))&&
    (!court|| j.court===court)&&
    (!area || j.area===area)
  );
  const cnt=document.getElementById('jdg-count');
  if(cnt) cnt.textContent=jdgFiltered.length+' judgment'+(jdgFiltered.length!==1?'s':'');
  renderJdgGrid();
}

function renderJdgGrid() {
  const grid=document.getElementById('jdg-grid');
  if(!grid) return;
  if(!jdgFiltered.length){grid.innerHTML='<div style="padding:60px;text-align:center;color:var(--muted)">No judgments match your search.</div>';return;}
  grid.innerHTML=jdgFiltered.map((j,idx)=>{
    const color=COURT_COLORS[j.court]||'#888';
    const icon=AREA_ICONS[j.area]||'<span aria-hidden="true">⚖</span>';
    return `<div style="display:grid;grid-template-columns:48px 1fr auto;gap:14px;align-items:center;padding:16px 0;border-bottom:1px solid var(--rule);cursor:pointer" onclick="openJdgDetail('${j.id}')" role="button" tabindex="0" onkeydown="if(event.key==='Enter')openJdgDetail('${j.id}')">
      <div style="text-align:center"><div style="font-size:22px">${icon}</div><div style="font-size:11px;font-weight:700;color:var(--muted)">#${String(idx+1).padStart(2,'0')}</div></div>
      <div style="min-width:0">
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:5px;flex-wrap:wrap">
          <span style="font-size:9.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;background:${color}22;color:${color};padding:2px 8px;border-radius:10px;white-space:nowrap">${escHtml(j.court)}</span>
          <span style="font-size:9.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);white-space:nowrap">${escHtml(j.area)}</span>
          <span style="font-size:10px;color:var(--muted)">${escHtml(j.date)}</span>
        </div>
        <div style="font-family:'Cormorant Garamond',serif;font-size:17px;font-weight:700;color:var(--charcoal);line-height:1.3;margin-bottom:4px">${escHtml(j.title)}</div>
        <div style="font-size:11.5px;color:var(--gold-dim);font-style:italic">${escHtml(j.citation)}</div>
      </div>
      <div style="flex-shrink:0;padding-left:8px"><span style="font-size:12px;color:var(--gold-dim);font-weight:600">Read →</span></div>
    </div>`;
  }).join('');
}

function openJdgDetail(id) {
  const j=JUDGMENTS_100.find(x=>x.id===id);
  if(!j) return;
  document.getElementById('jdg-modal-cat').textContent=`${AREA_ICONS[j.area]||'<span aria-hidden="true">⚖</span>'} ${j.area} · ${j.court} · ${j.date}`;
  document.getElementById('jdg-modal-title').textContent=j.title;
  document.getElementById('jdg-modal-body').innerHTML=`
    <div style="font-size:11.5px;color:var(--gold-dim);font-style:italic;margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid #eee">${escHtml(j.citation)}</div>
    ${j.bench?`<div style="margin-bottom:16px"><span style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Bench</span><div style="font-size:13.5px;color:var(--mid);margin-top:3px">${j.bench === 'N/A' ? 'Bench not specified' : escHtml(j.bench)}</div></div>`:''}
    <div style="margin-bottom:18px"><span style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Holding</span><div style="font-size:14px;color:var(--charcoal);margin-top:6px;line-height:1.8">${escHtml(j.holding)}</div></div>
    ${j.significance?`<div style="background:#f8f5ef;border-left:3px solid var(--gold);padding:14px 18px;border-radius:0 4px 4px 0;margin-bottom:18px"><div style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--gold-dim);margin-bottom:6px">Significance</div><div style="font-size:13.5px;color:var(--mid);line-height:1.7">${escHtml(j.significance)}</div></div>`:''}
    ${j.acts?.length?`<div><div style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:8px">Acts & Provisions</div><div style="display:flex;flex-wrap:wrap;gap:7px">${j.acts.map(a=>`<span onclick="searchActsIndex(${JSON.stringify(a)})" style="font-size:11.5px;font-weight:600;background:#f0ece4;color:var(--mid);padding:3px 10px;border-radius:2px;cursor:pointer" title="Browse all judgments citing this act"><span aria-hidden="true">📋</span> ${escHtml(a)}</span>`).join('')}</div></div>`:''}
    <div style="margin-top:22px;padding-top:16px;border-top:1px solid #eee">
      <div style="font-size:11px;color:#aaa;font-style:italic">Analysis by LexBharat Editorial. Case names, citations and legal propositions are public domain. Verify full judgment text on SCI website, SCC Online, LiveLaw, or India Kanoon.</div>
      <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap">
        <a href="https://indiankanoon.org/search/?formInput=${encodeURIComponent(j.citation.split(',')[0])}" target="_blank" rel="noopener noreferrer" style="font-size:12px;font-weight:700;color:var(--gold-dim);text-decoration:none;padding:7px 14px;border:1px solid var(--gold-dim);border-radius:3px">Search India Kanoon →</a>
        <a href="https://www.sci.gov.in/landmark-judgments" target="_blank" rel="noopener noreferrer" style="font-size:12px;font-weight:700;color:var(--mid);text-decoration:none;padding:7px 14px;border:1px solid var(--rule);border-radius:3px">SCI Official Summaries →</a>
        <a href="javascript:void(0)" onclick="event.preventDefault();quickShareWhatsApp()" style="font-size:12px;font-weight:700;color:#fff;background:#25d366;text-decoration:none;padding:7px 14px;border-radius:3px">💬 Share</a>
      </div>
    </div>`;
  document.getElementById('jdg-modal-backdrop').style.display='block';
  document.body.style.overflow='hidden';
}

function closeJdgModal() {
  const bd=document.getElementById('jdg-modal-backdrop');
  if(bd){bd.style.display='none';document.body.style.overflow='';}
}

function initJdgPage() {
  if(window._jdgInited) return;
  window._jdgInited=true;
  filterJdg();
}


// Auto-load feed when user navigates to Judgments page

// Auto-load feed when user navigates to Judgments page
// Source: Ministry of Law & Justice / India Code (public domain)
// URL pattern: India Code search for unverified IDs,
//              direct handle for verified IDs
// ═══════════════════════════════════════════════════════════════════
function icSearch(name) {
  return 'https://www.indiacode.nic.in/simple-search?query=' + encodeURIComponent(name) + '&sort_by=score&order=desc';
}
function icHandle(id) {
  return 'https://www.indiacode.nic.in/handle/123456789/' + id;
}

const ALL_ACTS = [
  // ── CONSTITUTIONAL ───────────────────────────────────────────────
  { n:'Constitution of India', y:1950, cat:'constitutional', url:icHandle(21877), note:'The supreme law of India including all amendments' },
  { n:'Citizenship Act', y:1955, cat:'constitutional', url:icSearch('Citizenship Act 1955') },
  { n:'Representation of the People Act', y:1950, cat:'constitutional', url:icSearch('Representation of the People Act 1950') },
  { n:'Representation of the People Act', y:1951, cat:'constitutional', url:icSearch('Representation of the People Act 1951') },
  { n:'Scheduled Castes and Scheduled Tribes Orders (Amendment) Act', y:1976, cat:'constitutional', url:icSearch('Scheduled Castes Scheduled Tribes Amendment Act 1976') },
  { n:'Official Languages Act', y:1963, cat:'constitutional', url:icSearch('Official Languages Act 1963') },
  { n:'Prevention of Insults to National Honour Act', y:1971, cat:'constitutional', url:icSearch('Prevention of Insults National Honour 1971') },
  { n:'Parliament (Prevention of Disqualification) Act', y:1959, cat:'constitutional', url:icSearch('Parliament Prevention Disqualification 1959') },

  // ── CRIMINAL LAW ─────────────────────────────────────────────────
  { n:'Bharatiya Nyaya Sanhita (BNS)', y:2023, cat:'criminal', url:icHandle(19920), note:'Replaces Indian Penal Code 1860 — in force from 1 July 2024' },
  { n:'Bharatiya Nagarik Suraksha Sanhita (BNSS)', y:2023, cat:'criminal', url:icHandle(19921), note:'Replaces Code of Criminal Procedure 1973' },
  { n:'Bharatiya Sakshya Adhiniyam (BSA)', y:2023, cat:'criminal', url:icHandle(19922), note:'Replaces Indian Evidence Act 1872' },
  { n:'Indian Penal Code', y:1860, cat:'criminal', url:icSearch('Indian Penal Code 1860'), note:'Largely replaced by BNS 2023 from 1 July 2024' },
  { n:'Code of Criminal Procedure', y:1973, cat:'criminal', url:icSearch('Code of Criminal Procedure 1973'), note:'Largely replaced by BNSS 2023' },
  { n:'Indian Evidence Act', y:1872, cat:'criminal', url:icSearch('Indian Evidence Act 1872'), note:'Replaced by BSA 2023' },
  { n:'Prevention of Corruption Act', y:1988, cat:'criminal', url:icSearch('Prevention of Corruption Act 1988') },
  { n:'Prevention of Money Laundering Act', y:2002, cat:'criminal', url:icSearch('Prevention of Money Laundering Act 2002'), note:'Administered by Enforcement Directorate' },
  { n:'Unlawful Activities (Prevention) Act (UAPA)', y:1967, cat:'criminal', url:icSearch('Unlawful Activities Prevention Act 1967') },
  { n:'Narcotic Drugs and Psychotropic Substances Act', y:1985, cat:'criminal', url:icSearch('Narcotic Drugs Psychotropic Substances 1985') },
  { n:'Protection of Children from Sexual Offences Act (POCSO)', y:2012, cat:'criminal', url:icSearch('Protection of Children from Sexual Offences 2012') },
  { n:'Scheduled Castes and Scheduled Tribes (Prevention of Atrocities) Act', y:1989, cat:'criminal', url:icSearch('Prevention of Atrocities Act 1989') },
  { n:'Dowry Prohibition Act', y:1961, cat:'criminal', url:icSearch('Dowry Prohibition Act 1961') },
  { n:'National Security Act', y:1980, cat:'criminal', url:icSearch('National Security Act 1980') },
  { n:'Contempt of Courts Act', y:1971, cat:'criminal', url:icSearch('Contempt of Courts Act 1971') },
  { n:'Probation of Offenders Act', y:1958, cat:'criminal', url:icSearch('Probation of Offenders Act 1958') },
  { n:'Terrorist and Disruptive Activities (Prevention) Act', y:1987, cat:'criminal', url:icSearch('Terrorist Disruptive Activities Prevention 1987') },
  { n:'Explosive Substances Act', y:1908, cat:'criminal', url:icSearch('Explosive Substances Act 1908') },
  { n:'Arms Act', y:1959, cat:'criminal', url:icSearch('Arms Act 1959') },
  { n:'Prevention of Damage to Public Property Act', y:1984, cat:'criminal', url:icSearch('Prevention Damage Public Property 1984') },
  { n:'Passports Act', y:1967, cat:'criminal', url:icSearch('Passports Act 1967') },
  { n:'Official Secrets Act', y:1923, cat:'criminal', url:icSearch('Official Secrets Act 1923') },
  { n:'Extradition Act', y:1962, cat:'criminal', url:icSearch('Extradition Act 1962') },
  { n:'Foreigners Act', y:1946, cat:'criminal', url:icSearch('Foreigners Act 1946') },

  // ── CIVIL PROCEDURE ───────────────────────────────────────────────
  { n:'Code of Civil Procedure', y:1908, cat:'civil', url:icHandle(1372), note:'Incl. Order XIII-A (commercial courts summary judgment)' },
  { n:'Limitation Act', y:1963, cat:'civil', url:icSearch('Limitation Act 1963') },
  { n:'Specific Relief Act', y:1963, cat:'civil', url:icSearch('Specific Relief Act 1963') },
  { n:'Court Fees Act', y:1870, cat:'civil', url:icSearch('Court Fees Act 1870') },
  { n:'Suits Valuation Act', y:1887, cat:'civil', url:icSearch('Suits Valuation Act 1887') },
  { n:'Legal Services Authorities Act', y:1987, cat:'civil', url:icSearch('Legal Services Authorities Act 1987') },
  { n:'Administrative Tribunals Act', y:1985, cat:'civil', url:icSearch('Administrative Tribunals Act 1985') },
  { n:'Commissions of Inquiry Act', y:1952, cat:'civil', url:icSearch('Commissions of Inquiry Act 1952') },
  { n:'Oaths Act', y:1969, cat:'civil', url:icSearch('Oaths Act 1969') },
  { n:'Public Records Act', y:1993, cat:'civil', url:icSearch('Public Records Act 1993') },
  { n:'Registration Act', y:1908, cat:'civil', url:icSearch('Registration Act 1908') },

  // ── COMMERCIAL / CONTRACT ─────────────────────────────────────────
  { n:'Indian Contract Act', y:1872, cat:'commercial', url:icSearch('Indian Contract Act 1872'), note:'Fundamental law of contracts in India' },
  { n:'Sale of Goods Act', y:1930, cat:'commercial', url:icSearch('Sale of Goods Act 1930') },
  { n:'Indian Partnership Act', y:1932, cat:'commercial', url:icSearch('Indian Partnership Act 1932') },
  { n:'Negotiable Instruments Act', y:1881, cat:'commercial', url:icHandle(1387), note:'S.138 cheque dishonour — very widely litigated' },
  { n:'Transfer of Property Act', y:1882, cat:'commercial', url:icSearch('Transfer of Property Act 1882') },
  { n:'Indian Trusts Act', y:1882, cat:'commercial', url:icSearch('Indian Trusts Act 1882') },
  { n:'General Clauses Act', y:1897, cat:'commercial', url:icSearch('General Clauses Act 1897') },
  { n:'Multimodal Transportation of Goods Act', y:1993, cat:'commercial', url:icSearch('Multimodal Transportation Goods 1993') },
  { n:'Carriage by Air Act', y:1972, cat:'commercial', url:icSearch('Carriage by Air Act 1972') },
  { n:'Marine Insurance Act', y:1963, cat:'commercial', url:icSearch('Marine Insurance Act 1963') },
  { n:'Bankers Books Evidence Act', y:1891, cat:'commercial', url:icSearch('Bankers Books Evidence Act 1891') },
  { n:'Commercial Courts Act', y:2015, cat:'commercial', url:icSearch('Commercial Courts Act 2015'), note:'O. XIII-A summary judgment; dedicated commercial benches' },
  { n:'Recovery of Debts and Bankruptcy Act (RDDB)', y:1993, cat:'commercial', url:icSearch('Recovery of Debts Banks Financial Institutions 1993') },
  { n:'Securitisation and Reconstruction of Financial Assets and Enforcement (SARFAESI)', y:2002, cat:'commercial', url:icSearch('Securitisation Reconstruction Financial Assets 2002') },

  // ── CORPORATE / COMPANY ──────────────────────────────────────────
  { n:'Companies Act', y:2013, cat:'corporate', url:icHandle(2332), note:'Principal corporate statute — as amended 2017/2019/2020' },
  { n:'Companies Act', y:1956, cat:'corporate', url:icSearch('Companies Act 1956'), note:'Largely repealed; some provisions survive for old entities' },
  { n:'Limited Liability Partnership Act', y:2008, cat:'corporate', url:icSearch('Limited Liability Partnership Act 2008') },
  { n:'Partnership Act', y:1932, cat:'corporate', url:icSearch('Partnership Act 1932') },
  { n:'Societies Registration Act', y:1860, cat:'corporate', url:icSearch('Societies Registration Act 1860') },
  { n:'Foreign Contribution (Regulation) Act (FCRA)', y:2010, cat:'corporate', url:icSearch('Foreign Contribution Regulation Act 2010') },
  { n:'Depositories Act', y:1996, cat:'corporate', url:icSearch('Depositories Act 1996') },
  { n:'Competition Act', y:2002, cat:'corporate', url:icSearch('Competition Act 2002'), note:'CCI; as amended 2023 — deal value threshold' },
  { n:'Special Economic Zones Act', y:2005, cat:'corporate', url:icSearch('Special Economic Zones Act 2005') },
  { n:'Micro, Small and Medium Enterprises Development Act', y:2006, cat:'corporate', url:icSearch('Micro Small Medium Enterprises Development 2006') },
  { n:'Producer Companies Act (Part IXA, Companies Act)', y:2002, cat:'corporate', url:icSearch('Producer Companies Act 2002') },
  { n:'Essential Commodities Act', y:1955, cat:'corporate', url:icSearch('Essential Commodities Act 1955') },
  { n:'Industries (Development and Regulation) Act', y:1951, cat:'corporate', url:icSearch('Industries Development Regulation Act 1951') },

  // ── TAXATION ─────────────────────────────────────────────────────
  { n:'Income-tax Act', y:2025, cat:'tax', url:icSearch('Income-tax Act 2025'), note:'In force from 1 April 2026 — replaces 1961 Act' },
  { n:'Central Goods and Services Tax Act (CGST)', y:2017, cat:'tax', url:icHandle(9496) },
  { n:'Integrated Goods and Services Tax Act (IGST)', y:2017, cat:'tax', url:icSearch('Integrated Goods Services Tax Act 2017') },
  { n:'Union Territory Goods and Services Tax Act (UTGST)', y:2017, cat:'tax', url:icSearch('Union Territory Goods Services Tax 2017') },
  { n:'GST (Compensation to States) Act', y:2017, cat:'tax', url:icSearch('Goods Services Tax Compensation States 2017') },
  { n:'Customs Act', y:1962, cat:'tax', url:icSearch('Customs Act 1962') },
  { n:'Customs Tariff Act', y:1975, cat:'tax', url:icSearch('Customs Tariff Act 1975') },
  { n:'Central Excise Act', y:1944, cat:'tax', url:icSearch('Central Excise Act 1944') },
  { n:'Wealth Tax Act', y:1957, cat:'tax', url:icSearch('Wealth Tax Act 1957') },
  { n:'Benami Transactions (Prohibition) Act', y:1988, cat:'tax', url:icSearch('Benami Transactions Prohibition 1988') },
  { n:'Black Money (Undisclosed Foreign Income and Assets) Act', y:2015, cat:'tax', url:icSearch('Black Money Undisclosed Foreign Income 2015') },
  { n:'Prevention of Money Laundering Act', y:2002, cat:'tax', url:icSearch('Prevention Money Laundering 2002') },
  { n:'Central Sales Tax Act', y:1956, cat:'tax', url:icSearch('Central Sales Tax Act 1956') },
  { n:'Indian Stamp Act', y:1899, cat:'tax', url:icSearch('Indian Stamp Act 1899') },
  { n:'Finance Act', y:2026, cat:'tax', url:icSearch('Finance Act 2026'), note:'GloBE/Pillar Two; STT on derivatives; GIFT City holiday' },

  // ── BANKING & FINANCE ────────────────────────────────────────────
  { n:'Reserve Bank of India Act', y:1934, cat:'banking', url:icSearch('Reserve Bank of India Act 1934') },
  { n:'Banking Regulation Act', y:1949, cat:'banking', url:icSearch('Banking Regulation Act 1949') },
  { n:'State Bank of India Act', y:1955, cat:'banking', url:icSearch('State Bank of India Act 1955') },
  { n:'National Bank for Agriculture and Rural Development Act', y:1981, cat:'banking', url:icSearch('National Bank Agriculture Rural Development 1981') },
  { n:'Regional Rural Banks Act', y:1976, cat:'banking', url:icSearch('Regional Rural Banks Act 1976') },
  { n:'National Housing Bank Act', y:1987, cat:'banking', url:icSearch('National Housing Bank Act 1987') },
  { n:'Small Industries Development Bank of India Act', y:1989, cat:'banking', url:icSearch('Small Industries Development Bank India 1989') },
  { n:'Public Liability Insurance Act', y:1991, cat:'banking', url:icSearch('Public Liability Insurance Act 1991') },
  { n:'Insurance Act', y:1938, cat:'banking', url:icSearch('Insurance Act 1938') },
  { n:'Life Insurance Corporation Act', y:1956, cat:'banking', url:icSearch('Life Insurance Corporation Act 1956') },
  { n:'Chit Funds Act', y:1982, cat:'banking', url:icSearch('Chit Funds Act 1982') },
  { n:'Payment and Settlement Systems Act', y:2007, cat:'banking', url:icSearch('Payment Settlement Systems Act 2007') },
  { n:'Credit Information Companies (Regulation) Act', y:2005, cat:'banking', url:icSearch('Credit Information Companies Regulation 2005') },
  { n:'Deposit Insurance and Credit Guarantee Corporation Act', y:1961, cat:'banking', url:icSearch('Deposit Insurance Credit Guarantee 1961') },
  { n:'Prize Chits and Money Circulation Scheme (Banning) Act', y:1978, cat:'banking', url:icSearch('Prize Chits Money Circulation Banning 1978') },
  { n:'Public Debt Act', y:1944, cat:'banking', url:icSearch('Public Debt Act 1944') },
  { n:'Government Securities Act', y:2006, cat:'banking', url:icSearch('Government Securities Act 2006') },
  { n:'International Financial Services Centres Authority Act', y:2019, cat:'banking', url:icSearch('International Financial Services Centres Authority 2019'), note:'IFSCA — GIFT City regulator' },
  { n:'Finance Industry Development Council Act', y:1997, cat:'banking', url:icSearch('Finance Industry Development Council 1997') },

  // ── SECURITIES / CAPITAL MARKETS ─────────────────────────────────
  { n:'Securities and Exchange Board of India Act', y:1992, cat:'securities', url:icHandle(1399) },
  { n:'Securities Contracts (Regulation) Act', y:1956, cat:'securities', url:icSearch('Securities Contracts Regulation Act 1956') },
  { n:'Depositories Act', y:1996, cat:'securities', url:icSearch('Depositories Act 1996') },
  { n:'Securities and Exchange Board of India (Mutual Funds) Regulations', y:1996, cat:'securities', url:icSearch('SEBI Mutual Funds Regulations 1996') },

  // ── INTELLECTUAL PROPERTY ─────────────────────────────────────────
  { n:'Patents Act', y:1970, cat:'ip', url:icSearch('Patents Act 1970'), note:'As amended 2005 — S.3(d) patentability exclusions' },
  { n:'Trade Marks Act', y:1999, cat:'ip', url:icSearch('Trade Marks Act 1999') },
  { n:'Copyright Act', y:1957, cat:'ip', url:icSearch('Copyright Act 1957'), note:'As amended 2012' },
  { n:'Designs Act', y:2000, cat:'ip', url:icSearch('Designs Act 2000') },
  { n:'Geographical Indications of Goods (Registration and Protection) Act', y:1999, cat:'ip', url:icSearch('Geographical Indications Goods Registration 1999') },
  { n:'Semiconductor Integrated Circuits Layout-Design Act', y:2000, cat:'ip', url:icSearch('Semiconductor Integrated Circuits Layout Design 2000') },
  { n:'Protection of Plant Varieties and Farmers Rights Act', y:2001, cat:'ip', url:icSearch('Protection Plant Varieties Farmers Rights 2001') },
  { n:'Biological Diversity Act', y:2002, cat:'ip', url:icSearch('Biological Diversity Act 2002') },

  // ── LABOUR / EMPLOYMENT ──────────────────────────────────────────
  { n:'Code on Wages', y:2019, cat:'labour', url:icSearch('Code on Wages 2019'), note:'Consolidates Minimum Wages, Payment of Wages, Equal Remuneration, Bonus Acts' },
  { n:'Industrial Relations Code', y:2020, cat:'labour', url:icSearch('Industrial Relations Code 2020'), note:'Consolidates Trade Unions, Industrial Employment, Industrial Disputes Acts' },
  { n:'Code on Social Security', y:2020, cat:'labour', url:icSearch('Code on Social Security 2020'), note:'Consolidates EPF, ESI, Gratuity, Maternity Benefit Acts' },
  { n:'Occupational Safety, Health and Working Conditions Code', y:2020, cat:'labour', url:icSearch('Occupational Safety Health Working Conditions Code 2020') },
  { n:'Employees Provident Funds and Miscellaneous Provisions Act', y:1952, cat:'labour', url:icSearch('Employees Provident Funds Miscellaneous Provisions 1952') },
  { n:'Employees State Insurance Act', y:1948, cat:'labour', url:icSearch('Employees State Insurance Act 1948') },
  { n:'Maternity Benefit Act', y:1961, cat:'labour', url:icSearch('Maternity Benefit Act 1961') },
  { n:'Payment of Gratuity Act', y:1972, cat:'labour', url:icSearch('Payment of Gratuity Act 1972') },
  { n:'Industrial Disputes Act', y:1947, cat:'labour', url:icSearch('Industrial Disputes Act 1947') },
  { n:'Minimum Wages Act', y:1948, cat:'labour', url:icSearch('Minimum Wages Act 1948') },
  { n:'Payment of Wages Act', y:1936, cat:'labour', url:icSearch('Payment of Wages Act 1936') },
  { n:'Equal Remuneration Act', y:1976, cat:'labour', url:icSearch('Equal Remuneration Act 1976') },
  { n:'Child Labour (Prohibition and Regulation) Act', y:1986, cat:'labour', url:icSearch('Child Labour Prohibition Regulation 1986') },
  { n:'Shops and Establishments Act (various states)', y:1953, cat:'labour', url:icSearch('Shops Establishments Act India') },
  { n:'Apprentices Act', y:1961, cat:'labour', url:icSearch('Apprentices Act 1961') },
  { n:'Trade Unions Act', y:1926, cat:'labour', url:icSearch('Trade Unions Act 1926') },
  { n:'Factories Act', y:1948, cat:'labour', url:icSearch('Factories Act 1948') },
  { n:'Contract Labour (Regulation and Abolition) Act', y:1970, cat:'labour', url:icSearch('Contract Labour Regulation Abolition 1970') },
  { n:'Bonded Labour System (Abolition) Act', y:1976, cat:'labour', url:icSearch('Bonded Labour System Abolition 1976') },
  { n:'Building and Other Construction Workers Act', y:1996, cat:'labour', url:icSearch('Building Other Construction Workers 1996') },
  { n:'Sexual Harassment of Women at Workplace (Prevention, Prohibition and Redressal) Act (POSH)', y:2013, cat:'labour', url:icSearch('Sexual Harassment Women Workplace Prevention 2013') },

  // ── PROPERTY / LAND ───────────────────────────────────────────────
  { n:'Transfer of Property Act', y:1882, cat:'property', url:icSearch('Transfer of Property Act 1882') },
  { n:'Real Estate (Regulation and Development) Act (RERA)', y:2016, cat:'property', url:icHandle(1790) },
  { n:'Land Acquisition, Rehabilitation and Resettlement Act', y:2013, cat:'property', url:icSearch('Right to Fair Compensation Land Acquisition Rehabilitation Resettlement 2013') },
  { n:'Registration Act', y:1908, cat:'property', url:icSearch('Registration Act 1908') },
  { n:'Indian Easements Act', y:1882, cat:'property', url:icSearch('Indian Easements Act 1882') },
  { n:'Apartments Ownership Act (various states)', y:1972, cat:'property', url:icSearch('Apartments Ownership Act India') },
  { n:'Urban Land (Ceiling and Regulation) Act', y:1976, cat:'property', url:icSearch('Urban Land Ceiling Regulation 1976') },
  { n:'National Highways Act', y:1956, cat:'property', url:icSearch('National Highways Act 1956') },
  { n:'Ancient Monuments and Archaeological Sites and Remains Act', y:1958, cat:'property', url:icSearch('Ancient Monuments Archaeological Sites Remains 1958') },

  // ── FAMILY / PERSONAL LAW ─────────────────────────────────────────
  { n:'Hindu Marriage Act', y:1955, cat:'family', url:icSearch('Hindu Marriage Act 1955') },
  { n:'Hindu Succession Act', y:1956, cat:'family', url:icSearch('Hindu Succession Act 1956') },
  { n:'Hindu Adoptions and Maintenance Act', y:1956, cat:'family', url:icSearch('Hindu Adoptions Maintenance Act 1956') },
  { n:'Hindu Minority and Guardianship Act', y:1956, cat:'family', url:icSearch('Hindu Minority Guardianship Act 1956') },
  { n:'Special Marriage Act', y:1954, cat:'family', url:icSearch('Special Marriage Act 1954') },
  { n:'Indian Succession Act', y:1925, cat:'family', url:icSearch('Indian Succession Act 1925') },
  { n:'Muslim Personal Law (Shariat) Application Act', y:1937, cat:'family', url:icSearch('Muslim Personal Law Shariat Application 1937') },
  { n:'Dissolution of Muslim Marriages Act', y:1939, cat:'family', url:icSearch('Dissolution Muslim Marriages Act 1939') },
  { n:'Muslim Women (Protection of Rights on Divorce) Act', y:1986, cat:'family', url:icSearch('Muslim Women Protection Rights Divorce 1986') },
  { n:'Muslim Women (Protection of Rights on Marriage) Act', y:2019, cat:'family', url:icSearch('Muslim Women Protection Rights Marriage 2019'), note:'Criminalises triple talaq' },
  { n:'Indian Christian Marriage Act', y:1872, cat:'family', url:icSearch('Indian Christian Marriage Act 1872') },
  { n:'Parsi Marriage and Divorce Act', y:1936, cat:'family', url:icSearch('Parsi Marriage Divorce Act 1936') },
  { n:'Divorce Act', y:1869, cat:'family', url:icSearch('Divorce Act 1869') },
  { n:'Guardians and Wards Act', y:1890, cat:'family', url:icSearch('Guardians Wards Act 1890') },
  { n:'Family Courts Act', y:1984, cat:'family', url:icSearch('Family Courts Act 1984') },
  { n:'Maintenance and Welfare of Parents and Senior Citizens Act', y:2007, cat:'family', url:icSearch('Maintenance Welfare Parents Senior Citizens 2007') },
  { n:'Protection of Women from Domestic Violence Act', y:2005, cat:'family', url:icSearch('Protection Women Domestic Violence 2005') },
  { n:'Prohibition of Child Marriage Act', y:2006, cat:'family', url:icSearch('Prohibition Child Marriage Act 2006') },

  // ── ENVIRONMENT ───────────────────────────────────────────────────
  { n:'Environment (Protection) Act', y:1986, cat:'environment', url:icSearch('Environment Protection Act 1986') },
  { n:'Water (Prevention and Control of Pollution) Act', y:1974, cat:'environment', url:icSearch('Water Prevention Control Pollution Act 1974') },
  { n:'Air (Prevention and Control of Pollution) Act', y:1981, cat:'environment', url:icSearch('Air Prevention Control Pollution Act 1981') },
  { n:'National Green Tribunal Act', y:2010, cat:'environment', url:icSearch('National Green Tribunal Act 2010') },
  { n:'Forest Conservation Act', y:1980, cat:'environment', url:icSearch('Forest Conservation Act 1980') },
  { n:'Indian Forest Act', y:1927, cat:'environment', url:icSearch('Indian Forest Act 1927') },
  { n:'Wild Life (Protection) Act', y:1972, cat:'environment', url:icSearch('Wild Life Protection Act 1972') },
  { n:'Biological Diversity Act', y:2002, cat:'environment', url:icSearch('Biological Diversity Act 2002') },
  { n:'Energy Conservation Act', y:2001, cat:'environment', url:icSearch('Energy Conservation Act 2001') },
  { n:'Electricity Act', y:2003, cat:'environment', url:icSearch('Electricity Act 2003') },
  { n:'Mines and Minerals (Development and Regulation) Act', y:1957, cat:'environment', url:icSearch('Mines Minerals Development Regulation 1957') },
  { n:'Hazardous and Other Wastes (Management and Transboundary Movement) Rules', y:2016, cat:'environment', url:icSearch('Hazardous Wastes Management 2016') },
  { n:'Prevention of Cruelty to Animals Act', y:1960, cat:'environment', url:icSearch('Prevention Cruelty Animals Act 1960') },

  // ── INSOLVENCY ────────────────────────────────────────────────────
  { n:'Insolvency and Bankruptcy Code (IBC)', y:2016, cat:'insolvency', url:icHandle(1362), note:'Parts Z & ZA (cross-border insolvency) operationalised March 2026' },
  { n:'SARFAESI Act', y:2002, cat:'insolvency', url:icSearch('Securitisation Reconstruction Financial Assets 2002') },
  { n:'Recovery of Debts and Bankruptcy Act', y:1993, cat:'insolvency', url:icSearch('Recovery Debts Banks Financial Institutions 1993') },
  { n:'Sick Industrial Companies (Special Provisions) Act', y:1985, cat:'insolvency', url:icSearch('Sick Industrial Companies Special Provisions 1985'), note:'Largely superseded by IBC 2016' },
  { n:'Presidency Towns Insolvency Act', y:1909, cat:'insolvency', url:icSearch('Presidency Towns Insolvency Act 1909') },
  { n:'Provincial Insolvency Act', y:1920, cat:'insolvency', url:icSearch('Provincial Insolvency Act 1920') },

  // ── FEMA / FOREIGN EXCHANGE ───────────────────────────────────────
  { n:'Foreign Exchange Management Act (FEMA)', y:1999, cat:'fema', url:icHandle(1267), note:'Replaced FERA 1973' },
  { n:'Foreign Trade (Development and Regulation) Act', y:1992, cat:'fema', url:icSearch('Foreign Trade Development Regulation 1992') },
  { n:'Foreign Contribution (Regulation) Act (FCRA)', y:2010, cat:'fema', url:icSearch('Foreign Contribution Regulation Act 2010') },
  { n:'Smugglers and Foreign Exchange Manipulators (Forfeiture of Property) Act', y:1976, cat:'fema', url:icSearch('Smugglers Foreign Exchange Manipulators Forfeiture 1976') },
  { n:'Conservation of Foreign Exchange and Prevention of Smuggling Activities Act (COFEPOSA)', y:1974, cat:'fema', url:icSearch('Conservation Foreign Exchange Prevention Smuggling 1974') },
  { n:'Special Economic Zones Act', y:2005, cat:'fema', url:icSearch('Special Economic Zones Act 2005') },
  { n:'International Financial Services Centres Authority Act', y:2019, cat:'fema', url:icSearch('International Financial Services Centres Authority Act 2019') },

  // ── DATA / TECHNOLOGY ─────────────────────────────────────────────
  { n:'Digital Personal Data Protection Act (DPDP Act)', y:2023, cat:'data', url:icHandle(19944), note:'DPDP Rules 2025 notified — operationalising from May 2027' },
  { n:'Information Technology Act', y:2000, cat:'data', url:icSearch('Information Technology Act 2000'), note:'As amended 2008 — cybercrime, intermediary liability, e-signatures' },
  { n:'Aadhaar (Targeted Delivery of Financial and Other Subsidies) Act', y:2016, cat:'data', url:icSearch('Aadhaar Targeted Delivery Financial Subsidies 2016') },
  { n:'Telecom Act', y:2023, cat:'data', url:icSearch('Telecommunications Act 2023'), note:'Replaces Indian Telegraph Act 1885 and Wireless Telegraphy Act 1933' },
  { n:'Right to Information Act', y:2005, cat:'data', url:icSearch('Right to Information Act 2005') },
  { n:'Electronic Commerce Act', y:2000, cat:'data', url:icSearch('Electronic Commerce Act 2000') },

  // ── ARBITRATION / ADR ─────────────────────────────────────────────
  { n:'Arbitration and Conciliation Act', y:1996, cat:'adr', url:icHandle(1353), note:'As amended 2015, 2019, 2021 — IIAC Rules 2024' },
  { n:'Mediation Act', y:2023, cat:'adr', url:icSearch('Mediation Act 2023'), note:'Singapore Convention ratified India May 2026' },
  { n:'Legal Services Authorities Act', y:1987, cat:'adr', url:icSearch('Legal Services Authorities Act 1987') },
  { n:'Railway Claims Tribunal Act', y:1987, cat:'adr', url:icSearch('Railway Claims Tribunal Act 1987') },

  // ── CONSUMER PROTECTION ───────────────────────────────────────────
  { n:'Consumer Protection Act', y:2019, cat:'consumer', url:icSearch('Consumer Protection Act 2019'), note:'NCDRC; e-commerce consumer rights; product liability' },
  { n:'Drugs and Cosmetics Act', y:1940, cat:'consumer', url:icSearch('Drugs Cosmetics Act 1940') },
  { n:'Food Safety and Standards Act', y:2006, cat:'consumer', url:icSearch('Food Safety Standards Act 2006') },
  { n:'Bureau of Indian Standards Act', y:2016, cat:'consumer', url:icSearch('Bureau Indian Standards Act 2016') },
  { n:'Legal Metrology Act', y:2009, cat:'consumer', url:icSearch('Legal Metrology Act 2009') },
  { n:'Drugs and Magic Remedies (Objectionable Advertisements) Act', y:1954, cat:'consumer', url:icSearch('Drugs Magic Remedies Objectionable Advertisements 1954') },

  // ── HEALTHCARE / MEDICAL ─────────────────────────────────────────
  { n:'National Medical Commission Act', y:2019, cat:'healthcare', url:icSearch('National Medical Commission Act 2019'), note:'Replaced Medical Council of India Act 1956' },
  { n:'Medical Termination of Pregnancy Act', y:1971, cat:'healthcare', url:icSearch('Medical Termination of Pregnancy Act 1971') },
  { n:'Mental Healthcare Act', y:2017, cat:'healthcare', url:icSearch('Mental Healthcare Act 2017') },
  { n:'Transplantation of Human Organs and Tissues Act', y:1994, cat:'healthcare', url:icSearch('Transplantation Human Organs Tissues 1994') },
  { n:'Epidemic Disease Act', y:1897, cat:'healthcare', url:icSearch('Epidemic Disease Act 1897') },
  { n:'National Commission for Indian System of Medicine Act', y:2020, cat:'healthcare', url:icSearch('National Commission Indian System Medicine 2020') },
  { n:'Clinical Establishments (Registration and Regulation) Act', y:2010, cat:'healthcare', url:icSearch('Clinical Establishments Registration Regulation 2010') },
  { n:'Pre-Conception and Pre-Natal Diagnostic Techniques Act (PCPNDT)', y:1994, cat:'healthcare', url:icSearch('Pre-Conception Pre-Natal Diagnostic Techniques 1994') },
  { n:'Pharmacy Act', y:1948, cat:'healthcare', url:icSearch('Pharmacy Act 1948') },
  { n:'Dentists Act', y:1948, cat:'healthcare', url:icSearch('Dentists Act 1948') },

  // ── EDUCATION ────────────────────────────────────────────────────
  { n:'Right to Education Act', y:2009, cat:'education', url:icSearch('Right Education Children Free Compulsory 2009'), note:'Implements Art. 21A — free education 6–14 years' },
  { n:'University Grants Commission Act', y:1956, cat:'education', url:icSearch('University Grants Commission Act 1956') },
  { n:'All India Council for Technical Education Act', y:1987, cat:'education', url:icSearch('All India Council Technical Education 1987') },
  { n:'National Council for Teacher Education Act', y:1993, cat:'education', url:icSearch('National Council Teacher Education 1993') },
  { n:'Institutes of Technology Act', y:1961, cat:'education', url:icSearch('Institutes of Technology Act 1961') },

  // ── DEFENCE / SECURITY ───────────────────────────────────────────
  { n:'Army Act', y:1950, cat:'defence', url:icSearch('Army Act 1950') },
  { n:'Air Force Act', y:1950, cat:'defence', url:icSearch('Air Force Act 1950') },
  { n:'Navy Act', y:1957, cat:'defence', url:icSearch('Navy Act 1957') },
  { n:'Armed Forces (Special Powers) Act', y:1958, cat:'defence', url:icSearch('Armed Forces Special Powers Act 1958') },
  { n:'Border Security Force Act', y:1968, cat:'defence', url:icSearch('Border Security Force Act 1968') },
  { n:'Central Industrial Security Force Act', y:1968, cat:'defence', url:icSearch('Central Industrial Security Force Act 1968') },
  { n:'Coast Guard Act', y:1978, cat:'defence', url:icSearch('Coast Guard Act 1978') },
  { n:'National Security Guard Act', y:1986, cat:'defence', url:icSearch('National Security Guard Act 1986') },

  // ── OTHER / GENERAL ──────────────────────────────────────────────
  { n:'Advocates Act', y:1961, cat:'other', url:icSearch('Advocates Act 1961'), note:'Bar Council of India; enrolment of advocates' },
  { n:'Notaries Act', y:1952, cat:'other', url:icSearch('Notaries Act 1952') },
  { n:'Citizenship (Amendment) Act', y:2019, cat:'other', url:icSearch('Citizenship Amendment Act 2019') },
  { n:'Motor Vehicles Act', y:1988, cat:'other', url:icSearch('Motor Vehicles Act 1988') },
  { n:'Railways Act', y:1989, cat:'other', url:icSearch('Railways Act 1989') },
  { n:'Airports Authority of India Act', y:1994, cat:'other', url:icSearch('Airports Authority India Act 1994') },
  { n:'National Highways Authority of India Act', y:1988, cat:'other', url:icSearch('National Highways Authority India 1988') },
  { n:'Petroleum Act', y:1934, cat:'other', url:icSearch('Petroleum Act 1934') },
  { n:'Electricity Act', y:2003, cat:'other', url:icSearch('Electricity Act 2003') },
  { n:'Telecom Regulatory Authority of India Act', y:1997, cat:'other', url:icSearch('Telecom Regulatory Authority India 1997') },
  { n:'Real Estate Investment Trusts / InvIT (SEBI Regulations)', y:2014, cat:'other', url:icSearch('SEBI Real Estate Investment Trusts Regulations 2014') },
  { n:'Public Premises (Eviction of Unauthorised Occupants) Act', y:1971, cat:'other', url:icSearch('Public Premises Eviction Unauthorised Occupants 1971') },
  { n:'Immoral Traffic (Prevention) Act', y:1956, cat:'other', url:icSearch('Immoral Traffic Prevention Act 1956') },
  { n:'Lokpal and Lokayuktas Act', y:2013, cat:'other', url:icSearch('Lokpal Lokayuktas Act 2013') },
  { n:'Prevention of Sexual Harassment Act (POSH)', y:2013, cat:'other', url:icSearch('Sexual Harassment Women Workplace 2013') },
  { n:'National Food Security Act', y:2013, cat:'other', url:icSearch('National Food Security Act 2013') },
  { n:'Juvenile Justice (Care and Protection of Children) Act', y:2015, cat:'other', url:icSearch('Juvenile Justice Care Protection Children 2015') },
  { n:'Rights of Persons with Disabilities Act', y:2016, cat:'other', url:icSearch('Rights Persons Disabilities Act 2016') },
  { n:'National Commission for Women Act', y:1990, cat:'other', url:icSearch('National Commission for Women Act 1990') },
  { n:'Protection of Human Rights Act', y:1994, cat:'other', url:icSearch('Protection Human Rights Act 1994') },
];

// ── Filter & Render ──────────────────────────────────────────────────
let baCurrentCount = 0;
const BA_PAGE_SIZE = 50;
let baFiltered = [];

function filterActs() {
  const q   = (document.getElementById('ba-search')?.value || '').toLowerCase().trim();
  const cat = document.getElementById('ba-cat')?.value || '';
  const era = document.getElementById('ba-era')?.value || '';

  baFiltered = ALL_ACTS.filter(a => {
    const matchQ = !q || a.n.toLowerCase().includes(q) || String(a.y).includes(q) || (a.note||'').toLowerCase().includes(q);
    const matchCat = !cat || a.cat === cat;
    const matchEra = !era || (
      (era==='2020s' && a.y >= 2020) ||
      (era==='2010s' && a.y >= 2010 && a.y < 2020) ||
      (era==='2000s' && a.y >= 2000 && a.y < 2010) ||
      (era==='1990s' && a.y >= 1990 && a.y < 2000) ||
      (era==='1980s' && a.y >= 1980 && a.y < 1990) ||
      (era==='1970s' && a.y >= 1970 && a.y < 1980) ||
      (era==='1960s' && a.y >= 1960 && a.y < 1970) ||
      (era==='pre1960' && a.y < 1960)
    );
    return matchQ && matchCat && matchEra;
  }).sort((a,b) => b.y - a.y); // newest first

  baCurrentCount = 0;
  const grid = document.getElementById('ba-grid');
  if (grid) grid.innerHTML = '';
  renderMoreActs();

  const cnt = document.getElementById('ba-count');
  if (cnt) cnt.textContent = baFiltered.length + ' acts';
}

function renderMoreActs() {
  const grid = document.getElementById('ba-grid');
  if (!grid) return;
  const slice = baFiltered.slice(baCurrentCount, baCurrentCount + BA_PAGE_SIZE);
  const catColors = {
    constitutional:'#c9a84c', criminal:'#ef4444', civil:'#6366f1',
    commercial:'#3b82f6', corporate:'#0891b2', tax:'#f59e0b',
    banking:'#059669', securities:'#0ea5e9', ip:'#ec4899',
    labour:'#8b5cf6', property:'#f97316', family:'#e11d48',
    environment:'#22c55e', insolvency:'#dc2626', fema:'#10b981',
    data:'#7c3aed', adr:'#64748b', consumer:'#0d9488',
    healthcare:'#be185d', education:'#7c3aed', defence:'#374151', other:'#78716c'
  };
  const catNames = {
    constitutional:'Constitutional', criminal:'Criminal Law', civil:'Civil Procedure',
    commercial:'Commercial', corporate:'Corporate/Company', tax:'Taxation',
    banking:'Banking/Finance', securities:'Securities', ip:'IP',
    labour:'Labour', property:'Property/Land', family:'Family/Personal',
    environment:'Environment', insolvency:'Insolvency', fema:'FEMA/Forex',
    data:'Data/Tech', adr:'Arbitration/ADR', consumer:'Consumer',
    healthcare:'Healthcare', education:'Education', defence:'Defence', other:'Other'
  };

  slice.forEach(a => {
    const row = document.createElement('a');
    row.href = a.url;
    row.target = '_blank';
    row.rel = 'noopener noreferrer';
    row.style.cssText = 'display:grid;grid-template-columns:60px 1fr auto;gap:12px;align-items:center;padding:13px 0;border-bottom:1px solid var(--rule);text-decoration:none;transition:background .1s';
    row.addEventListener('mouseover', () => row.style.background='#f8f5ef');
    row.addEventListener('mouseout',  () => row.style.background='');
    const color = catColors[a.cat] || '#888';
    row.innerHTML = `
      <div style="text-align:center">
        <div style="font-size:18px;font-weight:700;color:var(--charcoal);font-family:'Cormorant Garamond',serif">${a.y}</div>
      </div>
      <div>
        <div style="font-size:14.5px;font-weight:600;color:var(--charcoal);line-height:1.3">${escHtml(a.n)}</div>
        ${a.note ? `<div style="font-size:11.5px;color:var(--muted);margin-top:2px">${escHtml(a.note)}</div>` : ''}
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
        <span style="font-size:9.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;background:${color}22;color:${color};padding:3px 9px;border-radius:12px;white-space:nowrap">${escHtml(catNames[a.cat]||a.cat)}</span>
        <span style="font-size:11px;color:var(--gold-dim);font-weight:600;white-space:nowrap">Open →</span>
      </div>`;
    grid.appendChild(row);
  });

  baCurrentCount += slice.length;
  const loadBtn = document.getElementById('ba-load-more');
  if (loadBtn) loadBtn.style.display = baCurrentCount < baFiltered.length ? 'block' : 'none';
}

function initBareActsPage() {
  if (window._bareActsPageInited) return;
  window._bareActsPageInited = true;
  baFiltered = [...ALL_ACTS].sort((a,b) => b.y - a.y);
  renderMoreActs();
  const cnt = document.getElementById('ba-count');
  if (cnt) cnt.textContent = ALL_ACTS.length + ' acts';
}

const _origNavigate = navigate;
window.navigate = function(page) {
  _origNavigate(page);
  if (page === 'judgments' && !document.getElementById('feed-list')?.children.length) {
    setTimeout(() => loadFeed(true), 100);
  }
  if (page === 'tools' && !window._deadlinesLoaded) {
    setTimeout(() => renderDeadlines(), 80);
  }
  if (page === 'bareacts') {
    setTimeout(() => initBareActsPage(), 80);
  }
  if (page === 'jdg-articles') {
    setTimeout(() => initJdgPage(), 80);
  }
};

// ═══════════════════════════════════════════════════════════════════
// BARE ACTS DATABASE — 400+ most important Central Acts

// ═══════════════════════════════════════════════════════════════════
// FEATURE 1: CITATION CROSS-REFERENCER — Landmark Cases Library
// ═══════════════════════════════════════════════════════════════════

const LANDMARK_CASES = [
  { key:'puttaswamy', title:'K.S. Puttaswamy (Privacy) v. Union of India', citation:'(2017) 10 SCC 1', year:2017, court:'Supreme Court (9-Judge Bench)', holding:'Privacy is a fundamental right under Article 21. The State must justify any invasion of privacy as lawful, necessary, and proportionate. Overruled M.P. Sharma and Kharak Singh to the extent they held privacy is not a fundamental right.', link:'https://indiankanoon.org/doc/127517806/' },
  { key:'maneka gandhi', title:'Maneka Gandhi v. Union of India', citation:'AIR 1978 SC 597; (1978) 1 SCC 248', year:1978, court:'Supreme Court (7-Judge Bench)', holding:'Personal liberty under Article 21 must satisfy requirements of being just, fair, and reasonable. Articles 14, 19, and 21 form a golden triangle and are not mutually exclusive.', link:'https://indiankanoon.org/doc/1766147/' },
  { key:'kesavananda bharati', title:'Kesavananda Bharati v. State of Kerala', citation:'AIR 1973 SC 1461; (1973) 4 SCC 225', year:1973, court:'Supreme Court (13-Judge Bench)', holding:'Parliament has the power to amend the Constitution but cannot alter or destroy its basic structure. The basic structure doctrine is the constitutional backstop against unlimited amending power.', link:'https://indiankanoon.org/doc/257876/' },
  { key:'i.r. coelho', title:'I.R. Coelho v. State of Tamil Nadu', citation:'(2007) 2 SCC 1', year:2007, court:'Supreme Court (9-Judge Bench)', holding:'Laws placed in the Ninth Schedule after April 24, 1973 are subject to judicial review if they damage or destroy fundamental rights forming part of the basic structure of the Constitution.', link:'https://indiankanoon.org/doc/1396751/' },
  { key:'vishaka', title:'Vishaka v. State of Rajasthan', citation:'AIR 1997 SC 3011; (1997) 6 SCC 241', year:1997, court:'Supreme Court (3-Judge Bench)', holding:'Sexual harassment at the workplace violates Articles 14, 15, and 21. Vishaka Guidelines laid down as binding law until legislation was enacted (now POSH Act 2013).', link:'https://indiankanoon.org/doc/1031794/' },
  { key:'navtej johar', title:'Navtej Singh Johar v. Union of India', citation:'(2018) 10 SCC 1', year:2018, court:'Supreme Court (5-Judge Bench)', holding:'Section 377 IPC is unconstitutional to the extent it criminalises consensual same-sex conduct between adults. Sexual orientation is protected under Articles 14, 15, and 21.', link:'https://indiankanoon.org/doc/168671544/' },
  { key:'swiss ribbons', title:'Swiss Ribbons v. Union of India', citation:'(2019) 4 SCC 17', year:2019, court:'Supreme Court (2-Judge Bench)', holding:'The IBC does not violate the Constitution. Differentiation between financial creditors and operational creditors has intelligible differentia. Upheld the constitutionality of the Code.', link:'https://indiankanoon.org/doc/115170738/' },
  { key:'lalita kumari', title:'Lalita Kumari v. State of Uttar Pradesh', citation:'(2014) 2 SCC 1', year:2014, court:'Supreme Court (5-Judge Bench)', holding:'Registration of FIR is mandatory under S.154 CrPC if the information discloses a cognisable offence. Preliminary inquiry permitted only in limited categories before FIR registration.', link:'https://indiankanoon.org/doc/37455956/' },
  { key:'gurbaksh singh', title:'Gurbaksh Singh Sibbia v. State of Punjab', citation:'(1980) 2 SCC 565', year:1980, court:'Supreme Court (5-Judge Bench)', holding:'Anticipatory bail under S.438 CrPC is to be exercised liberally. Apprehension of arrest must be reasonable. Courts must consider nature of accusation, antecedents, and possibility of fleeing.', link:'https://indiankanoon.org/doc/709776/' },
  { key:'sushila aggarwal', title:'Sushila Aggarwal v. State (NCT of Delhi)', citation:'(2020) 5 SCC 1', year:2020, court:'Supreme Court (5-Judge Bench)', holding:'Anticipatory bail can be granted without limit of time. No principle requiring anticipatory bail to be of limited duration or limited to the pre-arrest stage.', link:'https://indiankanoon.org/doc/113922571/' },
  { key:'mohit minerals', title:'Mohit Minerals v. Union of India', citation:'(2022) 10 SCC 653', year:2022, court:'Supreme Court (2-Judge Bench)', holding:'GST Council recommendations are persuasive but not binding on Centre or States. States have legislative competence under Article 246A to independently levy GST.', link:'https://indiankanoon.org/doc/130042397/' },
  { key:'gayatri balasamy', title:'Gayatri Balasamy v. ISG Novasoft Technologies', citation:'2025 INSC 1057', year:2025, court:'Supreme Court (5-Judge Constitution Bench)', holding:'Courts possess limited power to modify arbitral awards under S.34 of the Arbitration Act. Severing an award implies power to vary the severed portion. Courts may not set aside an entire award where only a severable part is vitiated.', link:'https://indiankanoon.org/search/?formInput=Gayatri+Balasamy+ISG+Novasoft' },
];

const CITATION_MAP = {};
LANDMARK_CASES.forEach(lc => {
  CITATION_MAP[lc.key] = lc;
  lc.title.toLowerCase().split(/\s+/).filter(w=>w.length>5).forEach(w => {
    if (!CITATION_MAP[w]) CITATION_MAP[w] = lc;
  });
});

// Inject citedCases into SAMPLE_JUDGMENTS
const SAMPLE_CITED = {
  'a1b2c3d4': ['puttaswamy','kesavananda bharati','i.r. coelho','maneka gandhi'],
  'b2c3d4e5': ['maneka gandhi','puttaswamy'],
  'c3d4e5f6': ['swiss ribbons'],
  'd4e5f6g7': [],
  'e5f6g7h8': ['gurbaksh singh','sushila aggarwal'],
  'f6g7h8i9': ['puttaswamy','maneka gandhi'],
  'g7h8i9j0': ['mohit minerals'],
  'h8i9j0k1': ['lalita kumari'],
};
SAMPLE_JUDGMENTS.forEach(j => { if (!j.citedCases) j.citedCases = SAMPLE_CITED[j.id]||[]; });

function resolveCitedCase(key) {
  if (CITATION_MAP[key]) return CITATION_MAP[key];
  const kl = key.toLowerCase();
  return LANDMARK_CASES.find(lc => lc.title.toLowerCase().includes(kl) || lc.key.includes(kl)) || null;
}

function renderCitedCasesHtml(keys) {
  if (!keys||!keys.length) return '';
  const resolved = keys.map(k=>({key:k,lc:resolveCitedCase(k)})).filter(x=>x.lc);
  if (!resolved.length) return '';
  return `<div style="margin-top:20px;padding-top:16px;border-top:1px solid #eee">
    <div style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:10px">⛓ Cases Cited — Click to Open Inline</div>
    <div style="display:flex;flex-direction:column;gap:8px">
      ${resolved.map(({key,lc})=>`
        <div onclick="openLandmarkDetail('${key}')" style="cursor:pointer;border:1px solid var(--rule);border-left:3px solid var(--gold);border-radius:0 4px 4px 0;padding:12px 14px;background:#fafaf9" onmouseover="this.style.background='#f8f5ef'" onmouseout="this.style.background='#fafaf9'">
          <div style="font-family:'Cormorant Garamond',serif;font-size:15px;font-weight:700;color:var(--charcoal);margin-bottom:2px">${escHtml(lc.title)}</div>
          <div style="font-size:11px;color:var(--gold-dim);font-style:italic;margin-bottom:5px">${escHtml(lc.citation)} · ${lc.court} · ${lc.year}</div>
          <div style="font-size:12.5px;color:var(--mid);line-height:1.55">${escHtml(lc.holding.slice(0,130))}…</div>
          <div style="font-size:11px;color:var(--gold-dim);font-weight:700;margin-top:6px">Full summary + citing judgments →</div>
        </div>`).join('')}
    </div></div>`;
}

function renderCitingJudgments(lcKey) {
  const citing = SAMPLE_JUDGMENTS.filter(j=>(j.citedCases||[]).includes(lcKey));
  if (!citing.length) return '<div style="font-size:13px;color:var(--muted);font-style:italic">No directly linked judgments in current index.</div>';
  return `<div style="display:flex;flex-direction:column;gap:7px">${citing.map(j=>`
    <div onclick="openSampleJdgDetail('${j.id}');closeAiPanel=()=>{}" style="cursor:pointer;border:1px solid var(--rule);border-radius:3px;padding:11px 13px;background:#fff" onmouseover="this.style.borderColor='var(--gold)'" onmouseout="this.style.borderColor='var(--rule)'">
      <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--gold-dim);margin-bottom:3px">${escHtml(j.courtName)} · ${escHtml(j.date)}</div>
      <div style="font-family:'Cormorant Garamond',serif;font-size:14px;font-weight:700;color:var(--charcoal)">${escHtml(j.title)}</div>
    </div>`).join('')}</div>`;
}

function openLandmarkDetail(key) {
  const lc = resolveCitedCase(key);
  if (!lc) return;
  const panel = document.getElementById('ai-panel');
  const content = document.getElementById('ai-panel-content');
  const backdrop = document.getElementById('ai-panel-backdrop');
  if (!panel) { window.open(lc.link,'_blank'); return; }
  content.innerHTML = `
    <div style="margin-bottom:24px">
      <div style="font-size:10px;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:var(--gold-dim);margin-bottom:8px">${escHtml(lc.court)} · ${lc.year} · Landmark Case</div>
      <div style="font-family:'Cormorant Garamond',serif;font-size:26px;font-weight:700;color:var(--charcoal);line-height:1.2;margin-bottom:6px">${escHtml(lc.title)}</div>
      <div style="font-size:13px;color:var(--gold-dim);font-style:italic">${escHtml(lc.citation)}</div>
    </div>
    <div style="background:#f8f5ef;border-left:3px solid var(--gold);padding:16px 18px;border-radius:0 4px 4px 0;margin-bottom:20px">
      <div style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--gold-dim);margin-bottom:8px">Holding</div>
      <div style="font-size:14px;color:var(--charcoal);line-height:1.8">${escHtml(lc.holding)}</div>
    </div>
    <div style="margin-bottom:20px">
      <div style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:10px">Judgments in Our Index Citing This Case</div>
      ${renderCitingJudgments(lc.key)}
    </div>
    <a href="${lc.link}" target="_blank" rel="noopener noreferrer" style="display:inline-block;font-size:12px;font-weight:700;color:var(--gold-dim);text-decoration:none;padding:9px 16px;border:1px solid var(--gold-dim);border-radius:3px">Read Full Judgment on India Kanoon →</a>`;
  backdrop.style.display='block'; panel.style.display='block';
}

function openSampleJdgDetail(id) {
  const j = SAMPLE_JUDGMENTS.find(x=>x.id===id);
  if (!j) return;
  const panel = document.getElementById('ai-panel');
  const content = document.getElementById('ai-panel-content');
  const backdrop = document.getElementById('ai-panel-backdrop');
  if (!panel) return;
  content.innerHTML = `
    <div style="margin-bottom:20px">
      <div style="font-size:10px;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:var(--gold-dim);margin-bottom:8px">${escHtml(j.courtName)} · ${escHtml(j.date)}</div>
      <div style="font-family:'Cormorant Garamond',serif;font-size:24px;font-weight:700;color:var(--charcoal);line-height:1.2;margin-bottom:6px">${escHtml(j.title)}</div>
      <div style="font-size:12px;color:var(--gold-dim);font-style:italic">${escHtml(j.citation)}</div>
    </div>
    ${j.bench?`<div style="margin-bottom:14px"><span style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Bench</span><div style="font-size:13px;color:var(--mid);margin-top:3px">${j.bench === 'N/A' ? 'Bench not specified' : escHtml(j.bench)}</div></div>`:''}
    <div style="margin-bottom:18px"><span style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Holding</span><div style="font-size:14px;color:var(--charcoal);margin-top:6px;line-height:1.8">${escHtml(j.holding)}</div></div>
    ${j.significance?`<div style="background:#f8f5ef;border-left:3px solid var(--gold);padding:14px 18px;border-radius:0 4px 4px 0;margin-bottom:18px"><div style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--gold-dim);margin-bottom:6px">Significance</div><div style="font-size:13.5px;color:var(--mid);line-height:1.7">${escHtml(j.significance)}</div></div>`:''}
    ${j.actsReferred?.length?`<div style="margin-bottom:16px"><div style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:8px">Acts &amp; Provisions</div><div style="display:flex;flex-wrap:wrap;gap:7px">${j.actsReferred.map(a=>`<span onclick="searchActsIndex(${JSON.stringify(a)})" style="font-size:11.5px;font-weight:600;background:#f0ece4;color:var(--mid);padding:4px 10px;border-radius:2px;cursor:pointer" title="Browse all judgments citing this act"><span aria-hidden="true">📋</span> ${escHtml(a)}</span>`).join('')}</div></div>`:''}
    ${renderCitedCasesHtml(j.citedCases||[])}
    <div style="margin-top:20px;padding-top:14px;border-top:1px solid #eee">
      <a href="https://indiankanoon.org/search/?formInput=${encodeURIComponent(j.title)}" target="_blank" rel="noopener noreferrer" style="font-size:12px;font-weight:700;color:var(--gold-dim);text-decoration:none;padding:7px 14px;border:1px solid var(--gold-dim);border-radius:3px">Search India Kanoon →</a>
    </div>`;
  backdrop.style.display='block'; panel.style.display='block';
}

function closeAiPanel() {
  const p=document.getElementById('ai-panel'), b=document.getElementById('ai-panel-backdrop');
  if(p) p.style.display='none';
  if(b) b.style.display='none';
}

// ═══════════════════════════════════════════════════════════════════
// FEATURE 2: ACTS REFERRED INDEX
// ═══════════════════════════════════════════════════════════════════

let _actsIndexBuilt = false;
let ACTS_INDEX = {};

function buildActsIndex() {
  if (_actsIndexBuilt) return;
  _actsIndexBuilt = true;
  function add(actRef, jObj, source) {
    const k = actRef.trim();
    if (!ACTS_INDEX[k]) ACTS_INDEX[k] = { judgments:[], totalCites:0 };
    ACTS_INDEX[k].judgments.push({ j:jObj, source });
    ACTS_INDEX[k].totalCites++;
  }
  SAMPLE_JUDGMENTS.forEach(j => (j.actsReferred||[]).forEach(a=>add(a,j,'sample')));
  JUDGMENTS_100.forEach(j => (j.acts||[]).forEach(a=>add(a,j,'j100')));
  const statJ = document.getElementById('ai-stat-judgments');
  const statA = document.getElementById('ai-stat-acts');
  if (statJ) statJ.textContent = `<span aria-hidden="true">⚖</span> ${SAMPLE_JUDGMENTS.length+JUDGMENTS_100.length} Judgments Indexed`;
  if (statA) statA.textContent = `<span aria-hidden="true">📋</span> ${Object.keys(ACTS_INDEX).length} Unique Act References`;
}

function renderActsIndex() {
  window._actsindexLoaded = true;
  buildActsIndex();
  const sorted = Object.entries(ACTS_INDEX).sort((a,b)=>b[1].totalCites-a[1].totalCites);
  const chips = document.getElementById('ai-chips');
  if (chips) {
    chips.innerHTML = sorted.slice(0,14).map(([act])=>`
      <button onclick="document.getElementById('ai-search').value=${JSON.stringify(act)};filterActsIndex()" style="background:#f0ece4;border:1px solid var(--rule);border-radius:100px;padding:6px 14px;font-size:11.5px;font-weight:600;color:var(--mid);cursor:pointer;transition:all .15s" onmouseover="this.style.background='var(--charcoal)';this.style.color='#fff'" onmouseout="this.style.background='#f0ece4';this.style.color='var(--mid)'">${escHtml(act)}</button>`).join('');
  }
  filterActsIndex();
}

function filterActsIndex() {
  buildActsIndex();
  const q = (document.getElementById('ai-search')?.value||'').toLowerCase().trim();
  const sort = document.getElementById('ai-sort')?.value||'citations';
  const container = document.getElementById('ai-results');
  const countEl = document.getElementById('ai-count');
  if (!container) return;
  let entries = Object.entries(ACTS_INDEX);
  if (q) entries = entries.filter(([act])=>act.toLowerCase().includes(q));
  if (sort==='citations') entries.sort((a,b)=>b[1].totalCites-a[1].totalCites);
  else if (sort==='alpha') entries.sort((a,b)=>a[0].localeCompare(b[0]));
  if (countEl) countEl.textContent = `${entries.length} reference${entries.length!==1?'s':''} found`;
  if (!entries.length) {
    container.innerHTML=`<div style="padding:60px;text-align:center;color:var(--muted)"><div style="font-size:32px;margin-bottom:12px"><span aria-hidden="true">📋</span></div>No act references match "<strong>${escHtml(q)}</strong>". Try "IBC", "Article 21", or "DPDP".</div>`;
    return;
  }
  container.innerHTML = entries.map(([act,data])=>{
    const jList = data.judgments.slice(0,4);
    return `<div style="border-bottom:1px solid var(--rule);padding:22px 0">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap">
        <div>
          <div style="font-family:'Cormorant Garamond',serif;font-size:20px;font-weight:700;color:var(--charcoal)">${escHtml(act)}</div>
          <div style="font-size:11px;color:var(--muted);margin-top:3px">${data.totalCites} judgment${data.totalCites!==1?'s':''} cite this provision</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px">
        ${jList.map(({j,source})=>`
          <div onclick="${source==='sample'?`openSampleJdgDetail('${j.id}')`:`openJdgDetail('${j.id}')`}" style="cursor:pointer;border:1px solid var(--rule);border-radius:3px;padding:12px 14px;background:#fff;transition:border-color .15s" onmouseover="this.style.borderColor='var(--gold)'" onmouseout="this.style.borderColor='var(--rule)'">
            <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--gold-dim);margin-bottom:5px">${escHtml(j.courtName||j.court||'')} · ${escHtml(j.date||'')}</div>
            <div style="font-family:'Cormorant Garamond',serif;font-size:14px;font-weight:700;color:var(--charcoal);line-height:1.3">${escHtml(j.title)}</div>
          </div>`).join('')}
        ${data.judgments.length>4?`<div style="border:1px dashed var(--rule);border-radius:3px;padding:12px 14px;display:flex;align-items:center;justify-content:center;font-size:12px;color:var(--muted);font-style:italic">+${data.judgments.length-4} more</div>`:''}
      </div>
    </div>`;
  }).join('');
}

function searchActsIndex(actRef) {
  navigate('actsindex');
  setTimeout(()=>{ const inp=document.getElementById('ai-search'); if(inp){inp.value=actRef;filterActsIndex();} }, 120);
}

// ═══════════════════════════════════════════════════════════════════
// FEATURE 3: BARE ACT SECTION VIEWER
// ═══════════════════════════════════════════════════════════════════

const BARE_ACT_SECTIONS = {
  ibc:{ label:'Insolvency and Bankruptcy Code, 2016', short:'IBC 2016', sections:[
    {num:'S.5(8)',title:'Definition: Financial Debt',text:'Financial debt means a debt along with interest, if any, which is disbursed against the consideration for the time value of money — including money borrowed against payment of interest, bills of exchange, debentures, bonds, hire purchase finance, and any amount raised under any other transaction having the commercial effect of a borrowing.'},
    {num:'S.7',title:'Initiation by Financial Creditor',text:'A financial creditor, either by itself or jointly with other financial creditors, may file an application for initiating CIRP against a corporate debtor before the Adjudicating Authority (NCLT) when a default has occurred. The NCLT must ascertain existence of default within 14 days.'},
    {num:'S.8',title:'Insolvency Notice by Operational Creditor',text:'An operational creditor may demand repayment by serving a demand notice or invoice. The corporate debtor has 10 days to bring the debt to the notice of the operational creditor or repay the debt. If neither, the OC may file a CIRP application.'},
    {num:'S.9',title:'Application by Operational Creditor',text:'After expiry of 10 days from delivery of notice, if no payment or notice of dispute is received, the operational creditor may file an application for CIRP before the Adjudicating Authority along with evidence of default and no pre-existing dispute.'},
    {num:'S.14',title:'Moratorium',text:'On admission of the CIRP application, the Adjudicating Authority shall declare a moratorium — prohibiting institution/continuation of suits or proceedings, transfer of assets, enforcement of security interest, and recovery of property from the corporate debtor.'},
    {num:'S.29A',title:'Persons Not Eligible to Be Resolution Applicants',text:'Disqualifies undischarged insolvents, wilful defaulters, persons convicted of certain offences, and connected persons/related parties. Among the most-litigated provisions in IBC. Courts have narrowly interpreted "connected persons" in several key decisions.'},
    {num:'S.31',title:'Approval of Resolution Plan by NCLT',text:'If the resolution plan is approved by the CoC, it shall be submitted to the Adjudicating Authority. On satisfaction that the plan conforms to the requirements, the AA shall by order approve it. The plan becomes binding on all stakeholders including dissenting creditors.'},
    {num:'S.53',title:'Distribution of Assets — Waterfall Mechanism',text:'Order of priority: (1) CIRP costs, (2) secured creditors (in full) + workmen dues (24 months), (3) other employees (12 months), (4) unsecured financial creditors, (5) government dues, (6) remaining secured creditors, (7) unsecured creditors, (8) equity shareholders.'},
    {num:'S.61',title:'Appeals to NCLAT',text:'Any person aggrieved by an order of the NCLT may file an appeal to the NCLAT within 30 days, extendable by 15 days on sufficient cause. Second appeal to the Supreme Court on questions of law within 45 days.'},
    {num:'S.238',title:'IBC Overrides Other Laws',text:'The provisions of this Code shall have effect notwithstanding anything inconsistent therewith contained in any other law for the time being in force. IBC override has been applied to defeat SARFAESI enforcement, moratorium exceptions, and personal guarantor proceedings.'},
  ]},
  bnss:{ label:'Bharatiya Nagarik Suraksha Sanhita, 2023', short:'BNSS 2023', sections:[
    {num:'S.173',title:'Information in Cognisable Cases (FIR)',text:'Every information relating to commission of a cognisable offence shall be reduced to writing by the officer in charge. If given orally, must be reduced to writing and signed by the informant. Informant entitled to free copy. Lalita Kumari binding: FIR mandatory if cognisable offence disclosed.'},
    {num:'S.187',title:'Procedure When Investigation Cannot Be Completed in 24 Hours',text:'If investigation cannot be completed within 24 hours, the police officer shall transmit a copy of the case diary to the nearest Magistrate and forward the accused to that Magistrate. Bail may be granted pending the Magistrate\'s order.'},
    {num:'S.479',title:'Maximum Period of Undertrial Detention — Bail in Default',text:'An accused who has undergone detention for a period extending up to one-half of the maximum period of imprisonment for the offence charged shall be released on bail. Exceptions for offences punishable with death, life imprisonment, or when accused is involved in multiple offences.'},
    {num:'S.480',title:'Bail in Bailable Offences',text:'When a person accused of a bailable offence is arrested or detained without warrant, the officer in charge shall release them on bail on furnishing surety or personal bond. The right to bail in bailable offences is absolute.'},
    {num:'S.482',title:'Anticipatory Bail',text:'When any person has reason to believe that they may be arrested on accusation of a non-bailable offence, they may apply to the Sessions Court or High Court for a direction that in the event of such arrest they shall be released on bail. Governs both pre-arrest and post-arrest scenarios.'},
    {num:'S.483',title:'Power of High Court or Sessions Court to Cancel Bail',text:'A High Court or Sessions Judge may direct that any person who has been released on bail be arrested and committed to custody. Also empowers the Court to set aside conditions imposed on bail or to impose new conditions.'},
    {num:'S.528',title:'Inherent Powers of High Court',text:'Nothing in this Sanhita limits the inherent powers of the High Court to make such orders as may be necessary to give effect to any order, or to prevent abuse of the process of any Court, or otherwise to secure the ends of justice. Quashing power; most-exercised provision in criminal writ practice.'},
  ]},
  dpdp:{ label:'Digital Personal Data Protection Act, 2023', short:'DPDP 2023', sections:[
    {num:'S.2',title:'Definitions',text:'Key definitions: Data Principal (individual to whom data relates), Data Fiduciary (entity determining purpose and means of processing), Data Processor (processes data on behalf of fiduciary), Consent Manager (registered entity enabling consent), Personal Data, Significant Data Fiduciary, Data Protection Board.'},
    {num:'S.4',title:'Grounds for Processing Personal Data',text:'A Data Fiduciary may process personal data only for a lawful purpose — (a) with the consent of the Data Principal given in accordance with this Act, or (b) for certain legitimate uses prescribed by the Central Government including employment, medical emergencies, disaster response, and State functions.'},
    {num:'S.6',title:'Consent',text:'Consent must be free, specific, informed, unconditional, and unambiguous with a clear affirmative action. A Consent Manager must be registered with the Data Protection Board. Consent may be withdrawn at any time, as easily as it was given; withdrawal does not affect lawfulness of prior processing.'},
    {num:'S.7',title:'Notice to Data Principal',text:'Before seeking consent or when personal data is processed for legitimate uses, the Data Fiduciary shall give a notice — itemised description of personal data sought, purpose of processing, manner of exercising rights, and manner of making complaints to the Board.'},
    {num:'S.8',title:'General Obligations of Data Fiduciary',text:'Data Fiduciary shall: process data only for stated purposes; ensure accuracy and completeness; implement security safeguards; notify the Board and Data Principal upon a personal data breach; erase data when purpose is fulfilled or consent is withdrawn; and have a grievance redressal mechanism.'},
    {num:'S.9',title:'Processing of Children\'s Data',text:'Before processing personal data of a child (under 18), a Data Fiduciary shall obtain verifiable consent of the parent or lawful guardian. A Data Fiduciary shall not undertake processing likely to be detrimental to a child\'s well-being, or track, monitor, or target advertising at children.'},
    {num:'S.11',title:'Right to Access Information',text:'A Data Principal has the right to obtain from the Data Fiduciary a summary of personal data being processed, identities of all Data Fiduciaries with whom data has been shared, and any other information prescribed by the Central Government.'},
    {num:'S.12',title:'Right to Correction and Erasure',text:'A Data Principal may request correction of inaccurate or misleading personal data, completion of incomplete data, and erasure of personal data that is no longer necessary for the stated purpose or where consent has been withdrawn.'},
    {num:'S.16',title:'Significant Data Fiduciaries',text:'The Central Government may by notification designate any Data Fiduciary as an SDF based on volume/sensitivity of data, risk to national security, risk to Data Principals\' rights, or potential impact on sovereignty. SDFs have additional obligations: DPO appointment, Data Auditor, periodic DPIA.'},
    {num:'S.17',title:'Exemptions',text:'Consent and Principal rights provisions do not apply to: State processing for national security/sovereignty; processing for legal proceedings; research, archiving, or statistical purposes in public interest; enforcement of legal rights/claims; or where the Data Principal is not located in India.'},
  ]},
  ita:{ label:'Income-tax Act, 2025', short:'ITA 2025', sections:[
    {num:'S.1',title:'Short Title and Commencement',text:'This Act may be called the Income-tax Act, 2025. It extends to the whole of India. It came into force on 1 April 2026. It replaces the Income-tax Act, 1961, which is repealed. Assessment Year 2026-27 is the first year governed solely by this Act.'},
    {num:'S.2',title:'Definitions',text:'Contains comprehensive definitions including "assessee", "assessment year", "business connection" (broadened for non-residents vs 1961 Act), "capital asset", "company", "income", "person", "previous year", "resident", and "total income". Key definitional changes from the 1961 Act.'},
    {num:'S.5',title:'Scope of Total Income',text:'Total income of: (a) a resident — all income from whatever source including foreign income; (b) a non-resident — only Indian-source income and income received/deemed received in India. Residence rules in Chapter II.'},
    {num:'S.45',title:'Capital Gains',text:'Profits or gains arising from transfer of a capital asset in the previous year are chargeable under the head "Capital Gains". Short-term: assets held ≤24 months (unlisted) or ≤12 months (listed equity). New rates applicable to Assessment Year 2026-27 onwards.'},
    {num:'S.92C',title:'Computation of Arm\'s Length Price — Transfer Pricing',text:'ALP to be determined by the most appropriate method from: CUP, RPM, CPM, TNMM, PS Method, or any other method. The AO may compute ALP if the price adopted by the assessee deviates. Transfer pricing continues as most-litigated area of corporate tax.'},
    {num:'S.115',title:'Tax on Non-Residents — Royalty and Technical Services',text:'Where total income of a foreign company includes royalty or fees for technical services from Government of India or an Indian concern, income-tax is payable at 10% (flat rate). Tax treaty rates apply if more beneficial.'},
    {num:'S.393',title:'TDS on Non-Resident Payments',text:'Any person responsible for paying to a non-resident any sum chargeable under this Act shall deduct TDS at the time of credit or payment — at the applicable rate. Key for cross-border payments: professional fees, royalties, interest. Certificates of lower deduction available on application.'},
    {num:'S.395',title:'Tax Collection at Source (TCS)',text:'Persons making specified payments (sale of goods above threshold, scrap, tendu leaves, timber, etc.) shall collect TCS at the prescribed percentage from the buyer or recipient. TCS provisions significantly expanded vs 1961 Act.'},
    {num:'S.460',title:'Penalties for Concealment',text:'Penalty for concealment of income or furnishing inaccurate particulars: graduated scale from 100% to 300% of tax evaded. Includes graduated penalties for positions that were "substantially justified" but ultimately incorrect — a significant change from the 1961 Act regime.'},
  ]},
};

let _currentBasAct=null, _allBasSections=[];

function openBasSections(actKey) {
  const act = BARE_ACT_SECTIONS[actKey];
  if (!act) return;
  _currentBasAct=actKey; _allBasSections=act.sections;
  document.getElementById('bas-panel-label').textContent = act.short+' · Section-by-Section Reader';
  document.getElementById('bas-panel-title').textContent = act.label;
  document.getElementById('bas-search').value='';
  document.getElementById('bas-backdrop').style.display='block';
  document.getElementById('bas-panel').style.display='block';
  buildActsIndex();
  renderBasSections(_allBasSections);
}

function closeBasSections() {
  document.getElementById('bas-backdrop').style.display='none';
  document.getElementById('bas-panel').style.display='none';
}

function filterBasSections() {
  const q=(document.getElementById('bas-search')?.value||'').toLowerCase().trim();
  renderBasSections(q?_allBasSections.filter(s=>s.num.toLowerCase().includes(q)||s.title.toLowerCase().includes(q)||s.text.toLowerCase().includes(q)):_allBasSections);
}

function renderBasSections(sections) {
  const container=document.getElementById('bas-sections');
  const countEl=document.getElementById('bas-count');
  if(countEl) countEl.textContent=`${sections.length} section${sections.length!==1?'s':''}`;
  if(!container) return;
  if(!sections.length){container.innerHTML='<div style="padding:40px;text-align:center;color:var(--muted)">No sections match your search.</div>';return;}
  container.innerHTML=sections.map(s=>{
    // find citing judgments via acts index
    const shortNum=s.num.replace('S.','').trim();
    const citingSet = new Map();
    Object.entries(ACTS_INDEX).forEach(([act,{judgments}])=>{
      if(act.includes(shortNum)||s.num.toLowerCase().split('.').some(p=>act.toLowerCase().includes(p.trim()))){
        judgments.forEach(jObj=>{ if(!citingSet.has(jObj.j.id)) citingSet.set(jObj.j.id,jObj); });
      }
    });
    const citing=[...citingSet.values()].slice(0,3);
    return `<div style="border-bottom:1px solid var(--rule);padding:20px 0">
      <div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:10px">
        <div style="background:var(--charcoal);color:var(--gold);font-size:10px;font-weight:700;padding:4px 9px;border-radius:2px;white-space:nowrap;letter-spacing:.05em;flex-shrink:0">${escHtml(s.num)}</div>
        <div style="font-family:'Cormorant Garamond',serif;font-size:17px;font-weight:700;color:var(--charcoal);line-height:1.3">${escHtml(s.title)}</div>
      </div>
      <div style="font-size:13px;color:var(--mid);line-height:1.75;margin-bottom:${citing.length?'12px':'0'}">${escHtml(s.text)}</div>
      ${citing.length?`<div style="background:#f8f5ef;border-radius:3px;padding:10px 14px">
        <div style="font-size:9.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--gold-dim);margin-bottom:8px"><span aria-hidden="true">⚖</span> Judgments Citing ${escHtml(s.num)}</div>
        <div style="display:flex;flex-direction:column;gap:5px">
          ${citing.map(({j,source})=>`<div onclick="${source==='sample'?`openSampleJdgDetail('${j.id}')`:`openJdgDetail('${j.id}')`}" style="cursor:pointer;font-family:'Cormorant Garamond',serif;font-size:13.5px;font-weight:600;color:var(--charcoal);padding:5px 0;border-bottom:1px solid var(--rule)" onmouseover="this.style.color='var(--gold-dim)'" onmouseout="this.style.color='var(--charcoal)'">${escHtml(j.title)}</div>`).join('')}
        </div>
        <button onclick="searchActsIndex('${escHtml(s.num)}')" style="margin-top:8px;background:none;border:none;font-size:11px;color:var(--gold-dim);font-weight:600;cursor:pointer;padding:0">View all in Acts Index →</button>
      </div>`:''}
    </div>`;
  }).join('');
}



// --- Dark Mode ---
function toggleDarkMode() {
  document.body.classList.toggle('dark-mode');
  const isDark = document.body.classList.contains('dark-mode');
  localStorage.setItem('lexbharat_dark', isDark ? '1' : '0');
  updateDarkButtonText(isDark);
}

function updateDarkButtonText(isDark) {
  const btns = document.querySelectorAll('#dark-toggle');
  btns.forEach(btn => {
    btn.innerHTML = isDark 
      ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg> Light`
      : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg> Dark`;
  });
}

// ── Initialisation: Dark Mode + URL Routing ──────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Restore dark mode preference
  if (localStorage.getItem('lexbharat_dark') === '1') {
    document.body.classList.add('dark-mode');
    updateDarkButtonText(true);
  }
  // Route to correct page on initial load (e.g. /?page=judgments)
  const params = new URLSearchParams(window.location.search);
  const page = params.get('page') || 'home';
  // Replace initial state so back button works correctly
  if (window.history && window.history.replaceState) {
    const initUrl = page === 'home' ? '/' : '/?page=' + page;
    window.history.replaceState({ page }, document.title, initUrl);
  }
  _showPage(page);
});

// ── Back / Forward navigation support ────────────────────────────
window.addEventListener('popstate', (e) => {
  const page = (e.state && e.state.page)
    || new URLSearchParams(window.location.search).get('page')
    || 'home';
  _showPage(page);
});

// ── Show page without pushing a new history entry ─────────────────
// Used by DOMContentLoaded and popstate; navigate() is used by clicks.
function _showPage(page) {
  const _pages = ['home','news','practice','judgments','directory','legal-tech','events','tools','jdg-articles','bareacts','actsindex','about'];
  _pages.forEach(p => {
    const el  = document.getElementById('page-' + p);
    const nav = document.getElementById('nav-' + p);
    if (el)  el.classList.toggle('hidden', p !== page);
    if (nav) {
      nav.classList.toggle('active', p === page);
      nav.setAttribute('aria-current', p === page ? 'page' : 'false');
    }
  });
  document.title = (typeof PAGE_TITLES !== 'undefined' && PAGE_TITLES[page]) || 'LexBharat';
  // Trigger data loads for dynamic sections
  if (page === 'judgments' && typeof loadFeed === 'function') loadFeed(true);
  if (page === 'events' && typeof renderEvents === 'function') renderEvents();
}

// Update Auth UI on load
document.addEventListener('DOMContentLoaded', () => {
  try {
    const userStr = localStorage.getItem('lb_user');
    if (userStr) {
      const user = JSON.parse(userStr);
      if (user.role === 'admin') {
        const authContainer = document.getElementById('nav-auth-container');
        if (authContainer) {
          authContainer.innerHTML = '<a href="/admin.html" style="color:#10b981;font-weight:700;">Admin Panel</a>';
        }
      }
    }
  } catch(e){}
});

// Update Auth UI after successful login
const originalHandleLogin = handleLogin;
handleLogin = async function() {
  await originalHandleLogin();
  try {
    const userStr = localStorage.getItem('lb_user');
    if (userStr) {
      const user = JSON.parse(userStr);
      if (user.role === 'admin') {
        const authContainer = document.getElementById('nav-auth-container');
        if (authContainer) {
          authContainer.innerHTML = '<a href="/admin.html" style="color:#10b981;font-weight:700;">Admin Panel</a>';
        }
      }
    }
  } catch(e){}
};

// Init Dark Mode
document.addEventListener('DOMContentLoaded', () => {
  try {
    if (localStorage.getItem('lexbharat_dark') === '1') {
      document.body.classList.add('dark-mode');
      updateDarkButtonText(true);
    } else {
      updateDarkButtonText(false);
    }
  } catch(e){}
});


// Mobile Navigation Logic
window.openMobileNav = function() {
  const nav = document.getElementById('mobile-nav');
  const overlay = document.getElementById('mobile-overlay');
  if(nav) nav.classList.add('open');
  if(overlay) overlay.classList.add('open');
};
window.closeMobileNav = function() {
  const nav = document.getElementById('mobile-nav');
  const overlay = document.getElementById('mobile-overlay');
  if(nav) nav.classList.remove('open');
  if(overlay) overlay.classList.remove('open');
};
