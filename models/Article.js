const mongoose = require('mongoose');

const ArticleSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, lowercase: true, trim: true },
  category: {
    type: String,
    required: true,
    enum: ['Constitutional Law', 'Criminal Law', 'Tax Law', 'Banking & Finance',
           'Competition Law', 'Data Protection', 'Insolvency', 'Corporate Law',
           'IP & Trade', 'Property Law', 'Labour Law', 'Environment',
           'Regulatory', 'Cross-Border', 'Legal Tech', 'Opinion'],
  },
  excerpt: { type: String, trim: true, maxlength: 300 },
  content: { type: String }, // Full article HTML/Markdown
  author: { type: String, default: 'LexBharat Editorial', trim: true },
  readTime: { type: Number, default: 5 }, // minutes
  tags: [{ type: String, trim: true }],
  icon: { type: String, default: '⚖' }, // emoji icon for card
  viewCount: { type: Number, default: 0 },
  isFeatured: { type: Boolean, default: false },
  isPublished: { type: Boolean, default: true },
  publishedAt: { type: Date, default: Date.now },
  relatedJudgments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Judgment' }],
}, {
  timestamps: true,
});

// Auto-generate slug from title
ArticleSchema.pre('save', function(next) {
  if (this.isModified('title') && !this.slug) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .substring(0, 80);
  }
  next();
});

ArticleSchema.index({ title: 'text', excerpt: 'text', content: 'text' });
ArticleSchema.index({ category: 1, publishedAt: -1 });
ArticleSchema.index({ isPublished: 1, isFeatured: 1, publishedAt: -1 });

module.exports = mongoose.model('Article', ArticleSchema);
