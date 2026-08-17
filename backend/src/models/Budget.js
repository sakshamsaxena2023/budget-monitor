const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 255 },
  financialYear: {
    type: String, required: true,
    match: [/^\d{4}-\d{4}$/, 'Financial year must be in format YYYY-YYYY'],
  },
  departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
  allocatedAmount: { type: Number, required: true, min: [0, 'Allocated amount cannot be negative'] },
  utilizedAmount: { type: Number, default: 0, min: 0 },
  category: {
    type: String,
    enum: ['INFRASTRUCTURE', 'EDUCATION', 'HEALTHCARE', 'SALARIES', 'EQUIPMENT', 'MAINTENANCE', 'OPERATIONS', 'TRAINING', 'PUBLIC_SERVICES', 'EMERGENCY_FUNDS', 'TRANSPORT', 'RURAL_DEVELOPMENT'],
    required: true,
  },
  allocationDate: { type: Date, required: true },
  startDate: { type: Date },
  endDate: { type: Date },
  status: {
    type: String,
    enum: ['DRAFT', 'ACTIVE', 'CLOSED', 'SUSPENDED'],
    default: 'ACTIVE',
  },
  description: { type: String, trim: true },
  notes: { type: String, trim: true },
  warningThreshold: { type: Number, default: 70, min: 0, max: 100 },
  criticalThreshold: { type: Number, default: 90, min: 0, max: 100 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// Virtual: remaining amount
budgetSchema.virtual('remainingAmount').get(function () {
  return parseFloat((this.allocatedAmount - this.utilizedAmount).toFixed(2));
});

// Virtual: utilization percentage
budgetSchema.virtual('utilizationPct').get(function () {
  if (!this.allocatedAmount || this.allocatedAmount === 0) return 0;
  return parseFloat(((this.utilizedAmount / this.allocatedAmount) * 100).toFixed(2));
});

budgetSchema.set('toJSON', { virtuals: true });
budgetSchema.set('toObject', { virtuals: true });

budgetSchema.index({ financialYear: 1, departmentId: 1 });
budgetSchema.index({ status: 1 });
budgetSchema.index({ category: 1 });

module.exports = mongoose.model('Budget', budgetSchema);
