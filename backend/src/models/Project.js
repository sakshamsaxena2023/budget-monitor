const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 255 },
  code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 30 },
  departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
  description: { type: String, trim: true },
  totalBudget: { type: Number, required: true, min: 0 },
  utilizedAmount: { type: Number, default: 0, min: 0 },
  startDate: { type: Date },
  endDate: { type: Date },
  financialYear: { type: String, required: true },
  status: {
    type: String,
    enum: ['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED'],
    default: 'ACTIVE',
  },
  progressPct: { type: Number, default: 0, min: 0, max: 100 },
  managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

projectSchema.virtual('remainingBudget').get(function () {
  return parseFloat((this.totalBudget - this.utilizedAmount).toFixed(2));
});
projectSchema.virtual('utilizationPct').get(function () {
  if (!this.totalBudget || this.totalBudget === 0) return 0;
  return parseFloat(((this.utilizedAmount / this.totalBudget) * 100).toFixed(2));
});

projectSchema.set('toJSON', { virtuals: true });
projectSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Project', projectSchema);
