const express = require('express');
const router = express.Router();
const Subscriber = require('../models/Subscriber');

// ── POST /api/subscribers ─────────────────────────────────────────────
router.post('/', async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, error: 'Please provide an email address' });
    }

    // Check if already subscribed
    let subscriber = await Subscriber.findOne({ email });
    if (subscriber) {
      if (!subscriber.active) {
        subscriber.active = true;
        await subscriber.save();
        return res.status(200).json({ success: true, message: 'Re-subscribed successfully' });
      }
      return res.status(200).json({ success: true, message: 'Already subscribed' });
    }

    subscriber = await Subscriber.create({ email });
    res.status(201).json({ success: true, data: subscriber });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(val => val.message);
      return res.status(400).json({ success: false, error: messages.join(', ') });
    }
    next(err);
  }
});

module.exports = router;
