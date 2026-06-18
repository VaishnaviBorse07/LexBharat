// ─────────────────────────────────────────────────────────────────────────────
//  middleware/auth.js — JWT protect + role guard
// ─────────────────────────────────────────────────────────────────────────────
const jwt = require('jsonwebtoken');
const { User } = require('../models/models');

exports.protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies?.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).json({ success: false, error: 'Not authorised — no token' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user || !req.user.isActive) {
      return res.status(401).json({ success: false, error: 'User not found or deactivated' });
    }
    next();
  } catch {
    return res.status(401).json({ success: false, error: 'Token invalid or expired' });
  }
};

// Optional auth — attaches user if token present, never blocks
exports.optionalAuth = async (req, res, next) => {
  let token = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.split(' ')[1]
    : req.cookies?.token;
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');
    } catch { /* ignore */ }
  }
  next();
};

exports.authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return res.status(403).json({ success: false, error: `Role '${req.user?.role}' is not authorised` });
  }
  next();
};

exports.requirePremium = (req, res, next) => {
  if (!req.user?.isPremium && req.user?.role !== 'admin') {
    return res.status(402).json({ success: false, error: 'Premium subscription required', upgrade: true });
  }
  next();
};

// ─────────────────────────────────────────────────────────────────────────────
//  middleware/errorHandler.js
// ─────────────────────────────────────────────────────────────────────────────
exports.errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    error = { statusCode: 400, message: `${field} already exists` };
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message);
    error = { statusCode: 400, message: messages.join('. ') };
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    error = { statusCode: 404, message: 'Resource not found' };
  }

  if (process.env.NODE_ENV === 'development') {
    console.error('Error:', err);
  }

  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
