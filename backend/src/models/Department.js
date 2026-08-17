const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true, maxlength: 255 },
  code: { type: String, required: true, unique: true, trim: true, uppercase: true, maxlength: 20 },
  description: { type: String, trim: true },
  headOfficerName: { type: String, trim: true, maxlength: 255 },
  headOfficerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  annualAllocation: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: true },
  contactEmail: { type: String, trim: true },
  address: { type: String, trim: true },
}, { timestamps: true });

departmentSchema.index({ code: 1 });
departmentSchema.index({ isActive: 1 });

module.exports = mongoose.model('Department', departmentSchema);
