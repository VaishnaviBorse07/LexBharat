const express = require('express');
const router  = express.Router();
const { User } = require('../models/models');
const { protect, requirePremium } = require('../middleware/auth');

// Helper: send token cookie + JSON
const sendTokenResponse = (user, statusCode, res) => {
  const token = user.getSignedJwtToken();
  const options = {
    expires: new Date(Date.now() + Number(process.env.JWT_COOKIE_EXPIRE || 30) * 24 * 60 * 60 * 1000),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  };
  res.status(statusCode)
    .cookie('token', token, options)
    .json({
      success: true,
      token,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        plan: user.plan,
        isPremium: user.isPremium,
      },
    });
};

// ── POST /api/auth/register ─────────────────────────────────────────
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, profession, firm } = req.body;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(400).json({ success: false, error: 'Email already registered' });

    const user = await User.create({ name, email, password, profession, firm });
    sendTokenResponse(user, 201, res);
  } catch (err) { next(err); }
});

// ── POST /api/auth/login ────────────────────────────────────────────
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, error: 'Email and password are required' });

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !await user.matchPassword(password)) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
    if (!user.isActive) return res.status(401).json({ success: false, error: 'Account deactivated' });

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });
    sendTokenResponse(user, 200, res);
  } catch (err) { next(err); }
});

// ── POST /api/auth/logout ───────────────────────────────────────────
router.post('/logout', (req, res) => {
  res.cookie('token', 'none', { expires: new Date(Date.now() + 10 * 1000), httpOnly: true });
  res.json({ success: true, message: 'Logged out' });
});

// ── GET /api/auth/me ────────────────────────────────────────────────
router.get('/me', protect, async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('bookmarkedJudgments', 'judgmentId title court date')
    .populate('bookmarkedArticles', 'title slug category publishedAt');
  res.json({ success: true, data: user });
});

// ── PUT /api/auth/me ────────────────────────────────────────────────
router.put('/me', protect, async (req, res, next) => {
  try {
    const allowed = ['name', 'profession', 'firm', 'newsletterSubscribed', 'newsletterEmail'];
    const updates = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
});

// ── POST /api/auth/newsletter ───────────────────────────────────────
router.post('/newsletter', async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, error: 'Email required' });

    let user = await User.findOne({ email: email.toLowerCase() });
    if (user) {
      user.newsletterSubscribed = true;
      user.newsletterEmail = email.toLowerCase();
      await user.save({ validateBeforeSave: false });
    }
    // For non-users, acknowledge (in production, save to a MailingList collection)
    res.json({ success: true, message: 'Subscribed to LexBharat newsletter' });
  } catch (err) { next(err); }
});

// ── POST /api/auth/bookmark/judgment/:judgmentId ────────────────────
router.post('/bookmark/judgment/:judgmentId', protect, async (req, res, next) => {
  try {
    const Judgment = require('../models/Judgment');
    const judgment = await Judgment.findOne({ judgmentId: req.params.judgmentId });
    if (!judgment) return res.status(404).json({ success: false, error: 'Judgment not found' });

    const user = await User.findById(req.user._id);
    const idx  = user.bookmarkedJudgments.indexOf(judgment._id);
    if (idx > -1) {
      user.bookmarkedJudgments.splice(idx, 1); // toggle off
    } else {
      user.bookmarkedJudgments.push(judgment._id); // add
    }
    await user.save({ validateBeforeSave: false });
    res.json({ success: true, bookmarked: idx === -1, data: user.bookmarkedJudgments });
  } catch (err) { next(err); }
});

// ── PUT /api/auth/watchlist ─────────────────────────────────────────
router.put('/watchlist', protect, async (req, res, next) => {
  try {
    const { acts, courts, areas } = req.body;
    const updates = {};
    if (acts)   updates.watchlistActs   = acts;
    if (courts) updates.watchlistCourts = courts;
    if (areas)  updates.watchlistAreas  = areas;
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
    res.json({ success: true, data: { watchlistActs: user.watchlistActs, watchlistCourts: user.watchlistCourts, watchlistAreas: user.watchlistAreas } });
  } catch (err) { next(err); }
});

module.exports = router;
