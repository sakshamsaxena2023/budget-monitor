const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
  budgetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Budget', default: null },
  type: {
    type: String,
    enum: ['UNDER_UTILIZATION', 'OVERSPENDING', 'SPENDING_SPIKE', 'BUDGET_DEVIATION', 'THRESHOLD_WARNING', 'THRESHOLD_HIGH', 'THRESHOLD_CRITICAL', 'BUDGET_EXCEEDED'],
    required: true,
  },
  severity: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    required: true,
    index: true,
  },
  message: { type: String, required: true },
  triggerValue: { type: Number },      // actual value that triggered the alert
  thresholdValue: { type: Number },    // the threshold that was violated
  financialYear: { type: String, required: true },
  status: {
    type: String,
    enum: ['ACTIVE', 'REVIEWED', 'RESOLVED', 'DISMISSED'],
    default: 'ACTIVE',
    index: true,
  },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  resolvedAt: { type: Date, default: null },
  resolutionNote: { type: String, trim: true },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

alertSchema.index({ financialYear: 1, status: 1, severity: 1 });
alertSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Alert', alertSchema);
