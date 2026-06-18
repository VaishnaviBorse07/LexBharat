require('dotenv').config();
const express     = require('express');
const helmet      = require('helmet');
const cors        = require('cors');
const morgan      = require('morgan');
const path        = require('path');
const rateLimit   = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const compression = require('compression');
const connectDB   = require('./config/db');

// ── Route imports ────────────────────────────────────────────────────
const judgmentRoutes = require('./routes/judgments');
const authRoutes     = require('./routes/auth');
const searchRoutes   = require('./routes/search');
const { articleRouter, evRouter, dlRouter, actRouter } = require('./routes/content');
const aiRoutes       = require('./routes/ai');
const subscriberRoutes = require('./routes/subscribers');
const { errorHandler } = require('./middleware/auth');

// ── Connect to MongoDB ────────────────────────────────────────────────
connectDB();

const app = express();

// ── Security middleware ──────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
    },
  },
}));

// ── CORS ─────────────────────────────────────────────────────────────
const allowedOrigins = (
  process.env.CORS_ORIGIN ||
  'http://localhost:3000,http://localhost:5000,https://lexbharat.com,https://www.lexbharat.com'
).split(',').map(o => o.trim());

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error(`CORS policy: ${origin} not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── Serve static frontend files ──────────────────────────────────────
// This serves Index.html, script1.js, admin.html, privacy.html etc.
app.use(express.static(path.join(__dirname, '.'), {
  setHeaders: function (res, path) {
    if (path.endsWith('.html') || path.endsWith('.js') || path.endsWith('.css')) {
      res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      res.set('Pragma', 'no-cache');
      res.set('Expires', '0');
    }
  }
}));

// ── Body parsing, sanitisation, compression ──────────────────────────
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(mongoSanitize());   // prevent NoSQL injection
app.use(compression());

// ── Logging ──────────────────────────────────────────────────────────
if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));

// ── Global rate limit ─────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX) || 100,
  message: { success: false, error: 'Too many requests — please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', globalLimiter);

// ── Stricter rate limit for auth endpoints ────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, error: 'Too many login attempts — please wait 15 minutes' },
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// ── API Routes ───────────────────────────────────────────────────────
app.use('/api/judgments', judgmentRoutes);
app.use('/api/articles',  articleRouter);
app.use('/api/events',    evRouter);
app.use('/api/deadlines', dlRouter);
app.use('/api/acts',      actRouter);
app.use('/api/auth',      authRoutes);
app.use('/api/search',    searchRoutes);
app.use('/api/ai',        aiRoutes);
app.use('/api/subscribers', subscriberRoutes);

// ── Health check ─────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
    version: require('./package.json').version,
  });
});

// ── Stats ────────────────────────────────────────────────────────────
app.get('/api/stats', async (req, res) => {
  try {
    const PlatformStat = require('./models/PlatformStat');
    const stat = await PlatformStat.findOne({ key: 'judgments_indexed' });
    res.json({
      success: true,
      judgments_indexed: stat ? stat.value : 0
    });
  } catch (err) {
    console.error('Stats fetch error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch stats' });
  }
});

// Dynamic Sitemap
app.get('/sitemap.xml', async (req, res) => {
  try {
    const Judgment = require('./models/Judgment');
    const judgments = await Judgment.find({ isPublished: true }, 'judgmentId dateISO').lean();
    const today = new Date().toISOString().slice(0, 10);

    const staticPages = [
      { loc: 'https://lexbharat.com/', changefreq: 'daily', priority: '1.0', lastmod: today },
      { loc: 'https://lexbharat.com/?page=news', changefreq: 'daily', priority: '0.9', lastmod: today },
      { loc: 'https://lexbharat.com/?page=judgments', changefreq: 'daily', priority: '0.9', lastmod: today },
      { loc: 'https://lexbharat.com/?page=practice', changefreq: 'weekly', priority: '0.8', lastmod: today },
      { loc: 'https://lexbharat.com/?page=directory', changefreq: 'weekly', priority: '0.8', lastmod: today },
      { loc: 'https://lexbharat.com/?page=events', changefreq: 'weekly', priority: '0.7', lastmod: today },
      { loc: 'https://lexbharat.com/?page=tools', changefreq: 'monthly', priority: '0.7', lastmod: today },
      { loc: 'https://lexbharat.com/?page=bareacts', changefreq: 'monthly', priority: '0.7', lastmod: today },
      { loc: 'https://lexbharat.com/?page=jdg-articles', changefreq: 'weekly', priority: '0.8', lastmod: today },
      { loc: 'https://lexbharat.com/?page=about', changefreq: 'monthly', priority: '0.5', lastmod: today },
      { loc: 'https://lexbharat.com/privacy.html', changefreq: 'yearly', priority: '0.4', lastmod: today },
      { loc: 'https://lexbharat.com/terms.html', changefreq: 'yearly', priority: '0.4', lastmod: today },
      { loc: 'https://lexbharat.com/cookie-policy.html', changefreq: 'yearly', priority: '0.4', lastmod: today },
    ];

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

    staticPages.forEach(p => {
      xml += `
  <url>
    <loc>${p.loc}</loc>
    <lastmod>${p.lastmod}</lastmod>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`;
    });

    judgments.forEach(j => {
      const lastmod = j.dateISO ? new Date(j.dateISO).toISOString().slice(0,10) : today;
      xml += `
  <url>
    <loc>https://lexbharat.com/?page=judgments&amp;j=${j.judgmentId}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    });

    xml += '\n</urlset>';
    res.header('Content-Type', 'application/xml');
    res.send(xml);
  } catch (err) {
    console.error('Sitemap generation error:', err);
    res.status(500).end();
  }
});


// ── SPA Fallback — serve Index.html for non-API page routes ─────────
// This allows /?page=judgments to work correctly on refresh
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'Index.html'));
});

// ── 404 handler ──────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route ${req.method} ${req.originalUrl} not found` });
});

// ── Global error handler ─────────────────────────────────────────────
app.use(errorHandler);

// ── Cron Jobs ────────────────────────────────────────────────────────
const cron = require('node-cron');
const { fetchAndSummarizeNews } = require('./services/aggregator');

// Run every 6 hours
cron.schedule('0 */6 * * *', () => {
  if (process.env.NODE_ENV !== 'production') console.log('Running IndianKanoon aggregator cron job...');
  fetchAndSummarizeNews();
});

// ── Start server ─────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`\n🏛  LexBharat API running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/api/health\n`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection:', err.message);
  server.close(() => process.exit(1));
});

module.exports = app;
