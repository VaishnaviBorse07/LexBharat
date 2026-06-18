require('dotenv').config();
const mongoose = require('mongoose');
const Judgment = require('../models/Judgment');
const PlatformStat = require('../models/PlatformStat');
const connectDB = require('../config/db');

async function migrate() {
  try {
    console.log('Connecting to database...');
    await connectDB();

    console.log('Purging old AI-generated judgments (missing ik_docid)...');
    const result = await Judgment.deleteMany({ ik_docid: { $exists: false } });
    console.log(`Deleted ${result.deletedCount} legacy AI judgments.`);

    console.log('Initializing PlatformStat for judgments_indexed...');
    const total = await Judgment.countDocuments();
    await PlatformStat.findOneAndUpdate(
      { key: 'judgments_indexed' },
      { value: total },
      { upsert: true }
    );
    console.log(`Set judgments_indexed to ${total}.`);

    console.log('Migration completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
