const mongoose = require('mongoose');

const expenditureSchema = new mongoose.Schema({
  transactionId: {
    type: String, required: true, unique: true,
    default: () => `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
  },
  budgetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Budget', required: true, index: true },
  departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
  amount: { type: Number, required: true, min: [0.01, 'Amount must be greater than 0'] },
  category: {
    type: String,
    enum: ['CIVIL_WORKS', 'MEDICAL_EQUIPMENT', 'IT_INFRASTRUCTURE', 'SALARIES', 'VEHICLE_TRANSPORT', 'OPERATIONS', 'TRAINING', 'PUBLIC_HEALTH', 'EDUCATION_MATERIALS', 'WATER_SANITATION', 'EMERGENCY', 'OTHER'],
    required: true,
  },
  date: { type: Date, required: true, index: true },
  description: { type: String, required: true, trim: true, maxlength: 1000 },
  vendorName: { type: String, trim: true, maxlength: 255 },
  paymentMethod: {
    type: String,
    enum: ['BANK_TRANSFER', 'CHEQUE', 'ONLINE', 'DD', 'CASH'],
    default: 'BANK_TRANSFER',
  },
  documentReference: { type: String, trim: true },
  documentPath: { type: String },
  status: {
    type: String,
    enum: ['DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'PAID'],
    default: 'PENDING',
  },
  rejectionReason: { type: String, trim: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  approvedAt: { type: Date, default: null },
  isFlagged: { type: Boolean, default: false },
  flagReason: { type: String, trim: true },
  financialYear: { type: String, required: true, index: true },
}, { timestamps: true });

expenditureSchema.index({ financialYear: 1, departmentId: 1, date: 1 });
expenditureSchema.index({ status: 1, departmentId: 1 });

module.exports = mongoose.model('Expenditure', expenditureSchema);
