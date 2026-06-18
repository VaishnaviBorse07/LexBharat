/**
 * LexBharat Database Seed Script
 * Populates MongoDB from the existing hardcoded data in Index.html
 *
 * Usage:
 *   node seed/seed.js              # seed all collections
 *   node seed/seed.js --destroy    # wipe all collections
 *   node seed/seed.js --judgments  # seed judgments only
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose  = require('mongoose');
const connectDB = require('../config/db');
const Judgment  = require('../models/Judgment');
const Article   = require('../models/Article');
const { Event, Deadline, Act, User } = require('../models/models');

// ── Seed Data ────────────────────────────────────────────────────────
const JUDGMENTS = [
  { judgmentId:'j101', court:'Delhi HC', courtName:'Delhi High Court', area:'Criminal', date:'14 Jun 2026', dateISO: new Date('2026-06-14'),
    title:'PMLA S.45 Twin Bail Conditions Stayed — First Judicial Application of SC Proportionality Ruling',
    citation:'Rajesh Aggarwal v. Directorate of Enforcement, 2026 SCC OnLine Del 891',
    bench:'Division Bench (Prathiba M. Singh, Dharmesh Sharma JJ.)',
    holding:'First application of SC Proportionality Basic Structure ruling (26 May 2026): stayed PMLA S.45 twin bail conditions in a ₹2,400 crore matter. The dual requirement manifestly disproportionate to Article 21. Union filing SC urgency appeal.',
    significance:'First judicial application of the Proportionality doctrine to a penal provision. Opens challenges to PMLA, UAPA, NDPS Act, and COFEPOSA bail provisions across all High Courts.',
    acts:['PMLA 2002 S.45','Constitution of India Art. 21'], tags:['Criminal','PMLA','Bail','Proportionality'], isFeatured:true, viewCount:28412 },

  { judgmentId:'j102', court:'SC', courtName:'Supreme Court of India', area:'Tax', date:'12 Jun 2026', dateISO: new Date('2026-06-12'),
    title:'Infosys Ltd. v. Union of India — ₹32,000 Crore IGST Demand Permanently Quashed',
    citation:'Union of India v. Infosys Limited, 2026 INSC 498',
    bench:'Three-Judge Bench (B.R. Gavai CJ, Surya Kant, Sanjay Kumar JJ.)',
    holding:'SC dismissed the Union\'s SLP — ₹32,000 crore IGST demand permanently quashed. Branch-to-HO intra-entity services are not a taxable "supply" under IGST Act S.7(4). GSTIN directed to withdraw all similar notices within 90 days.',
    significance:'Binding precedent closing India\'s largest GST dispute. Estimated ₹1.2 lakh crore industry exposure extinguished across IT and professional services.',
    acts:['IGST Act 2017 S.7(4)','GST Rules 2017 r.39'], tags:['Tax','GST','IT Sector'], isFeatured:true, viewCount:52390 },

  { judgmentId:'j106', court:'SC', courtName:'Supreme Court of India', area:'Criminal', date:'8 Jun 2026', dateISO: new Date('2026-06-08'),
    title:'AI-Generated Evidence Under BSA 2023 — Admissibility Requires Disclosure of Model, Training Data, and Human Oversight',
    citation:'In Re: Digital Evidence Standards, 2026 INSC 481',
    bench:'Three-Judge Bench, Supreme Court',
    holding:'AI-generated or AI-assisted evidence is admissible under BSA 2023 only if the tendering party discloses: (a) AI model and validated accuracy; (b) training dataset and known biases; (c) human oversight process applied; and (d) error rate. Evidence failing these conditions is inadmissible as unreliable.',
    significance:'First SC framework on AI evidence admissibility. Affects SFIO, ED facial recognition, and SEBI surveillance evidence in all pending proceedings.',
    acts:['Bharatiya Sakshya Adhiniyam 2023 S.61-65','Constitution of India Art. 21'], tags:['Criminal','AI','Digital Evidence'], isFeatured:true, viewCount:19640 },

  { judgmentId:'j109', court:'SC', courtName:'Supreme Court of India', area:'Constitutional', date:'3 Jun 2026', dateISO: new Date('2026-06-03'),
    title:'In Re: Proportionality as Basic Structure — Full 840-Page Judgment Uploaded; 9 Separate Opinions',
    citation:'In Re: Proportionality — 2026 INSC 521 (Full Text)',
    bench:'Nine-Judge Constitution Bench (7:2)',
    holding:'Full text of 26 May 2026 ruling. Nine opinions — 7 concurring, 2 dissenting. Majority identifies four-limb proportionality test: (1) legitimate aim, (2) suitability, (3) necessity, (4) proportionality stricto sensu. Dissent (Narasimha and Sharma JJ.) held proportionality tool of administrative review only.',
    significance:'Most cited constitutional document since Puttaswamy (2017). Establishes the complete analytical framework for proportionality review of legislation.',
    acts:['Constitution of India Art. 13, 14, 19, 21, 368'], tags:['Constitutional','Basic Structure','Proportionality'], isFeatured:true, viewCount:91482 },

  { judgmentId:'j001', court:'SC', courtName:'Supreme Court of India', area:'Constitutional', date:'10 Feb 2026', dateISO: new Date('2026-02-10'),
    title:'SC Constitutes Expert Committee on Judicial Sensitivity in Sexual Offence Cases',
    citation:'In Re: Allahabad HC Order, 2026 INSC 165',
    bench:'CJ Surya Kant, Joymalya Bagchi, N.V. Anjaria JJ.',
    holding:'SC set aside Allahabad HC judgment downgrading rape attempt charges. Constituted five-member NJA Expert Committee to develop national guidelines on judicial sensitivity in sexual offence cases.',
    significance:'First formal mandate for NJA framework on sensitivity in sexual offence adjudication.',
    acts:['BNS 2023 S.64','POCSO Act 2012 S.9-10'], tags:['Criminal','POCSO','Judicial Reform'] },

  { judgmentId:'j002', court:'SC', courtName:'Supreme Court of India', area:'Arbitration', date:'30 Apr 2025', dateISO: new Date('2025-04-30'),
    title:'Courts Have Limited Power to Modify Arbitral Awards — Constitution Bench Resolves Decade-Long Debate',
    citation:'Gayatri Balasamy v. ISG Novasoft Technologies, 2025 INSC 1057',
    bench:'Five-Judge Constitution Bench (4:1 majority)',
    holding:'Courts possess a limited power to modify arbitral awards under S.34. Power of severing an award implies a corresponding power to vary the severed portion. Courts may not set aside an entire award where only a severable part is vitiated.',
    significance:'Resolves a decade-long split on S.34 modification power. Significant departure from the "set aside or uphold" binary.',
    acts:['Arbitration and Conciliation Act 1996 S.34'], tags:['Arbitration','Commercial'], isFeatured:true },
];

const EVENTS_DATA = [
  { title:'National Insolvency & Restructuring Summit 2026', org:'Bar Council of India · IBBI · NCLT Bar Association', type:'conf', typeLabel:'Conference',
    detail:'📍 The Leela Palace, New Delhi | 🕙 9:00 AM — 6:00 PM IST',
    desc:'India\'s largest annual IBC conference. Featuring IBBI Chairman, Senior NCLT Members, leading IPs and resolution professionals. Sessions on cross-border insolvency, pre-packaged insolvency, and CIRP reforms.',
    cpd:'8 CPD Points', eventDate: new Date(Date.now() + 7*86400000) },
  { title:'DPDP Rules 2025: Practical Compliance Masterclass for In-House Counsel', org:'LexBharat · NASSCOM Foundation', type:'webinar', typeLabel:'Webinar',
    detail:'💻 Online (Zoom) | 🕕 6:00 PM — 8:00 PM IST',
    desc:'Step-by-step compliance roadmap for data fiduciaries. Consent Manager onboarding, data audit templates, breach notification procedures, and enforcement scenarios.',
    cpd:'2 CPD Points', eventDate: new Date(Date.now() + 13*86400000) },
  { title:'India-UAE Cross-Border Legal Forum 2026', org:'DIFC Courts · BCI Gujarat Chapter · TrueBlue Legals', type:'live', typeLabel:'Live Event',
    detail:'📍 DIFC, Dubai (+ Mumbai Satellite Hub) | 🕙 10:00 AM GST / 11:30 AM IST',
    desc:'Annual bilateral forum on CEPA implementation, FEMA/DIFC structuring, family office regulations, and India-UAE tax treaty updates. Hybrid format.',
    cpd:'5 CPD Points', eventDate: new Date(Date.now() + 20*86400000) },
  { title:'Pillar Two GloBE Rules: Compliance for Indian Multinationals', org:'LexBharat · ICAI International Taxation Committee', type:'webinar', typeLabel:'Webinar',
    detail:'💻 Online | 🕓 4:00 PM — 6:30 PM IST',
    desc:'Practical compliance workshop on the global minimum tax. QDMTT calculations, covered tax balance adjustments, MNE group reporting obligations, and transitional safe harbour elections.',
    cpd:'3 CPD Points', eventDate: new Date(Date.now() + 43*86400000) },
];

const DEADLINES_DATA = [
  { category:'tax', title:'Form 16 / 16A — TDS Certificate Issue Deadline', detail:'Employers must issue Form 16 (salary TDS) and Form 16A (non-salary TDS) to employees/vendors by 15 June 2026', urgency:'urgent', dueDate: new Date('2026-06-15') },
  { category:'labour', title:'PF & ESI Contribution — May 2026 Payment Deadline', detail:'EPF contributions for May 2026 due by 15 June · Establishments with 20+ employees (PF) / 10+ employees (ESI)', urgency:'urgent', dueDate: new Date('2026-06-15') },
  { category:'tax', title:'GSTR-3B — GST Monthly Return for May 2026', detail:'Registered taxpayers to file GSTR-3B for May 2026 by 20 June 2026', urgency:'urgent', dueDate: new Date('2026-06-20') },
  { category:'sebi', title:'SEBI Securities Markets Code — Q1 FY27 Integrated Compliance Report', detail:'Listed companies to file first integrated quarterly report under the SMC 2026 format by 21 June', urgency:'urgent', dueDate: new Date('2026-06-21') },
  { category:'sebi', title:'SEBI — Listed Company CCO Appointment Deadline', detail:'All listed companies must appoint a Code Compliance Officer distinct from existing LODR Compliance Officer · CCO must be notified to exchanges by 28 June 2026', urgency:'soon', dueDate: new Date('2026-06-28') },
  { category:'dpdp', title:'DPDP Consent Manager Registration — Phase 1 Window Closes', detail:'Data Protection Board accepting CM registration applications since 1 June · Phase 1 window expected to close 30 June', urgency:'soon', dueDate: new Date('2026-06-30') },
  { category:'tax', title:'ITR Filing Deadline — Individuals, HUFs, Non-Audit Cases (FY 2025-26)', detail:'Income Tax Return due 31 July 2026 · First return filed under Income-tax Act 2025 framework', urgency:'future', dueDate: new Date('2026-07-31') },
  { category:'rbi', title:'RBI — FEMA Compounding Self-Disclosure Window Closes', detail:'Indian residents with unregularised overseas family office structures to apply for FEMA compounding · Significantly reduced charges for voluntary disclosure', urgency:'future', dueDate: new Date('2026-08-31') },
  { category:'tax', title:'ITR Filing — Companies & Audit Cases Deadline', detail:'Corporates and assessees requiring statutory audit must file ITR by 31 October 2026', urgency:'future', dueDate: new Date('2026-10-31') },
];

const ACTS_DATA = [
  { title:'Income-tax Act, 2025', shortTitle:'ITA 2025', year:2025, category:'Tax', isFeatured:true, indiaCodeUrl:'https://www.indiacode.nic.in/simple-search?query=Income-tax+Act+2025', note:'In force from 1 April 2026. Replaces the Income-tax Act 1961.',
    sections:[
      { num:'S.1', title:'Short Title and Commencement', text:'This Act may be called the Income-tax Act, 2025. It came into force on 1 April 2026.' },
      { num:'S.45', title:'Capital Gains', text:'Profits or gains arising from transfer of a capital asset in the previous year are chargeable under "Capital Gains".' },
      { num:'S.92C', title:'Arm\'s Length Price — Transfer Pricing', text:'ALP to be determined by the most appropriate method from: CUP, RPM, CPM, TNMM, PS Method, or any other method.' },
      { num:'S.393', title:'TDS on Non-Resident Payments', text:'Any person responsible for paying to a non-resident any sum chargeable under this Act shall deduct TDS at the time of credit or payment.' },
    ]},
  { title:'Insolvency and Bankruptcy Code, 2016', shortTitle:'IBC 2016', year:2016, category:'Insolvency', isFeatured:true, indiaCodeUrl:'https://www.indiacode.nic.in/handle/123456789/1362', note:'Including 2020/2021/2026 amendments.',
    sections:[
      { num:'S.7', title:'Initiation by Financial Creditor', text:'A financial creditor may file an application for initiating CIRP against a corporate debtor when a default has occurred.' },
      { num:'S.14', title:'Moratorium', text:'On admission of CIRP, the Adjudicating Authority shall declare a moratorium — prohibiting institution of suits, transfer of assets, and enforcement of security interest.' },
      { num:'S.31', title:'Approval of Resolution Plan', text:'If the resolution plan is approved by the CoC, it shall be submitted to the Adjudicating Authority. The plan is binding on all stakeholders.' },
      { num:'S.53', title:'Distribution of Assets — Waterfall', text:'Order: CIRP costs → secured creditors + workmen (24 months) → employees (12 months) → unsecured financial creditors → government → remaining secured → equity.' },
    ]},
  { title:'Digital Personal Data Protection Act, 2023', shortTitle:'DPDP 2023', year:2023, category:'Data Protection', isFeatured:true, indiaCodeUrl:'https://www.indiacode.nic.in/handle/123456789/19944', note:'Operative with DPDP Rules 2025.',
    sections:[
      { num:'S.4', title:'Grounds for Processing', text:'A Data Fiduciary may process personal data only for a lawful purpose — with consent or for certain legitimate uses prescribed by the Central Government.' },
      { num:'S.6', title:'Consent', text:'Consent must be free, specific, informed, unconditional and unambiguous. Consent may be withdrawn at any time, as easily as given.' },
      { num:'S.8', title:'Obligations of Data Fiduciary', text:'Shall process data only for stated purposes; ensure accuracy; implement security safeguards; notify the Board and Data Principal upon a personal data breach.' },
      { num:'S.9', title:'Children\'s Data', text:'Before processing personal data of a child (under 18), a Data Fiduciary shall obtain verifiable consent of the parent or lawful guardian.' },
    ]},
  { title:'Bharatiya Nagarik Suraksha Sanhita, 2023', shortTitle:'BNSS 2023', year:2023, category:'Criminal', isFeatured:true, indiaCodeUrl:'https://www.indiacode.nic.in/handle/123456789/19921', note:'Replaces Code of Criminal Procedure 1973.',
    sections:[
      { num:'S.173', title:'Information in Cognisable Cases (FIR)', text:'Every information relating to commission of a cognisable offence shall be reduced to writing. Informant entitled to free copy.' },
      { num:'S.482', title:'Anticipatory Bail', text:'When any person has reason to believe they may be arrested on a non-bailable offence accusation, they may apply to the Sessions Court or HC for pre-arrest bail.' },
      { num:'S.528', title:'Inherent Powers of High Court', text:'Nothing limits the inherent powers of the HC to prevent abuse of process of any Court, or to secure the ends of justice. Quashing power.' },
    ]},
];

// ── Seed Functions ────────────────────────────────────────────────────
async function seedJudgments() {
  console.log('Seeding judgments...');
  await Judgment.deleteMany({});
  const inserted = await Judgment.insertMany(JUDGMENTS);
  console.log(`  ✅ ${inserted.length} judgments inserted`);
}

async function seedEvents() {
  console.log('Seeding events...');
  await Event.deleteMany({});
  const inserted = await Event.insertMany(EVENTS_DATA);
  console.log(`  ✅ ${inserted.length} events inserted`);
}

async function seedDeadlines() {
  console.log('Seeding deadlines...');
  await Deadline.deleteMany({});
  const inserted = await Deadline.insertMany(DEADLINES_DATA);
  console.log(`  ✅ ${inserted.length} deadlines inserted`);
}

async function seedActs() {
  console.log('Seeding acts...');
  await Act.deleteMany({});
  const inserted = await Act.insertMany(ACTS_DATA);
  console.log(`  ✅ ${inserted.length} acts inserted`);
}

async function seedAdminUser() {
  console.log('Seeding admin user...');
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@lexbharat.com';
  const existing = await User.findOne({ email: adminEmail });
  if (existing) {
    console.log(`  ℹ️  Admin user (${adminEmail}) already exists — skipping`);
    return;
  }
  await User.create({
    name: 'LexBharat Admin',
    email: adminEmail,
    password: process.env.ADMIN_PASSWORD || 'LexAdmin@2026!',
    role: 'admin',
    plan: 'premium',
    subscriptionExpiry: new Date('2099-12-31'),
  });
  console.log(`  ✅ Admin user created (${adminEmail})`);
  console.log('  ⚠️  CHANGE THE PASSWORD IMMEDIATELY');
}

// ── Main ──────────────────────────────────────────────────────────────
async function main() {
  await connectDB();
  const args = process.argv.slice(2);

  if (args.includes('--destroy')) {
    console.log('⚠️  DESTROYING all collections...');
    await Promise.all([Judgment.deleteMany({}), Article.deleteMany({}), Event.deleteMany({}), Deadline.deleteMany({}), Act.deleteMany({}), User.deleteMany({})]);
    console.log('✅ All collections wiped');
    process.exit(0);
  }

  const seedAll = args.length === 0 || args.includes('--all');

  if (seedAll || args.includes('--judgments')) await seedJudgments();
  if (seedAll || args.includes('--events'))   await seedEvents();
  if (seedAll || args.includes('--deadlines')) await seedDeadlines();
  if (seedAll || args.includes('--acts'))     await seedActs();
  if (seedAll || args.includes('--admin'))    await seedAdminUser();

  console.log('\n✅ Database seeding complete');
  process.exit(0);
}

main().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
