const mongoose = require('mongoose');

// System-wide configurable thresholds — stored in DB, managed by Admin
const thresholdSettingsSchema = new mongoose.Schema({
  key: { type: String, unique: true, required: true, default: 'GLOBAL' },
  warningThreshold: { type: Number, default: 70, min: 1, max: 99 },       // % — warn level
  highThreshold: { type: Number, default: 85, min: 1, max: 99 },          // % — high risk
  criticalThreshold: { type: Number, default: 95, min: 1, max: 99 },      // % — critical
  overBudgetThreshold: { type: Number, default: 100 },                    // % — exceeded
  underUtilThreshold: { type: Number, default: 40, min: 1, max: 99 },     // % utilization
  underUtilTimeThreshold: { type: Number, default: 70, min: 1, max: 99 }, // % of FY elapsed
  spendingSpikeMultiplier: { type: Number, default: 2.5, min: 1 },        // x times avg
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

module.exports = mongoose.model('ThresholdSettings', thresholdSettingsSchema);
