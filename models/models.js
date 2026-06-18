// ─────────────────────────────────────────────────────────────────────────────
//  models/Event.js
// ─────────────────────────────────────────────────────────────────────────────
const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  org: { type: String, trim: true },
  type: { type: String, enum: ['conf', 'webinar', 'live', 'workshop'], default: 'conf' },
  typeLabel: { type: String, trim: true },
  detail: { type: String, trim: true }, // venue / time string
  desc: { type: String, trim: true },
  cpd: { type: String, trim: true }, // "8 CPD Points"
  eventDate: { type: Date, required: true },
  registrationUrl: { type: String, trim: true },
  isPublished: { type: Boolean, default: true },
}, { timestamps: true });

EventSchema.index({ eventDate: 1, isPublished: 1 });

const Event = mongoose.model('Event', EventSchema);

// ─────────────────────────────────────────────────────────────────────────────
//  models/Deadline.js
// ─────────────────────────────────────────────────────────────────────────────
const DeadlineSchema = new mongoose.Schema({
  category: {
    type: String,
    required: true,
    enum: ['sebi', 'dpdp', 'mca', 'tax', 'ibbi', 'rbi', 'labour', 'other'],
  },
  title: { type: String, required: true, trim: true },
  detail: { type: String, trim: true },
  urgency: { type: String, enum: ['urgent', 'soon', 'future'], default: 'future' },
  dueDate: { type: Date, required: true },
  isRecurring: { type: Boolean, default: false },
  recurrenceRule: { type: String, trim: true }, // e.g. 'monthly-15'
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

DeadlineSchema.index({ dueDate: 1, isActive: 1 });
DeadlineSchema.index({ category: 1, dueDate: 1 });

const Deadline = mongoose.model('Deadline', DeadlineSchema);

// ─────────────────────────────────────────────────────────────────────────────
//  models/Act.js
// ─────────────────────────────────────────────────────────────────────────────
const SectionSchema = new mongoose.Schema({
  num: { type: String, required: true, trim: true },
  title: { type: String, required: true, trim: true },
  text: { type: String, trim: true },
}, { _id: false });

const ActSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  shortTitle: { type: String, trim: true }, // e.g. "IBC 2016"
  year: { type: Number, required: true },
  category: { type: String, required: true, trim: true },
  indiaCodeUrl: { type: String, trim: true },
  note: { type: String, trim: true },
  isFeatured: { type: Boolean, default: false }, // Show "Browse Sections"
  sections: [SectionSchema],
}, { timestamps: true });

ActSchema.index({ title: 'text', shortTitle: 'text' });
ActSchema.index({ category: 1, year: -1 });

const Act = mongoose.model('Act', ActSchema);

// ─────────────────────────────────────────────────────────────────────────────
//  models/User.js
// ─────────────────────────────────────────────────────────────────────────────
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 8,
    select: false, // never return password in queries
  },
  role: { type: String, enum: ['user', 'editor', 'admin'], default: 'user' },
  plan: { type: String, enum: ['free', 'premium', 'firm'], default: 'free' },
  subscriptionExpiry: { type: Date },
  profession: {
    type: String,
    enum: ['advocate', 'judge', 'in-house', 'student', 'academic', 'other'],
  },
  bar: { type: String, trim: true }, // Bar Council enrollment number
  firm: { type: String, trim: true },
  // Newsletter
  newsletterSubscribed: { type: Boolean, default: false },
  newsletterEmail: { type: String, lowercase: true, trim: true },
  // Bookmarks
  bookmarkedJudgments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Judgment' }],
  bookmarkedArticles: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Article' }],
  // Watch-list alerts
  watchlistActs: [{ type: String, trim: true }],
  watchlistCourts: [{ type: String, trim: true }],
  watchlistAreas: [{ type: String, trim: true }],
  // Password reset
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  // Timestamps
  lastLogin: { type: Date },
  isActive: { type: Boolean, default: true },
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

// Hash password before save
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password
UserSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate JWT
UserSchema.methods.getSignedJwtToken = function() {
  return jwt.sign(
    { id: this._id, role: this.role, plan: this.plan },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '30d' }
  );
};

// Generate password reset token
UserSchema.methods.getResetPasswordToken = function() {
  const resetToken = crypto.randomBytes(20).toString('hex');
  this.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  this.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
  return resetToken;
};

// Check if subscription is active
UserSchema.virtual('isPremium').get(function() {
  if (this.plan === 'free') return false;
  if (!this.subscriptionExpiry) return false;
  return this.subscriptionExpiry > new Date();
});

const User = mongoose.model('User', UserSchema);

module.exports = { Event, Deadline, Act, User };
