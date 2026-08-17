const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  userEmail: { type: String },
  userRole: { type: String },
  action: {
    type: String,
    enum: [
      'LOGIN', 'LOGOUT', 'LOGIN_FAILED',
      'USER_CREATED', 'USER_UPDATED', 'USER_DEACTIVATED', 'ROLE_CHANGED',
      'BUDGET_CREATED', 'BUDGET_UPDATED', 'BUDGET_CLOSED',
      'EXPENDITURE_CREATED', 'EXPENDITURE_APPROVED', 'EXPENDITURE_REJECTED', 'EXPENDITURE_UPDATED',
      'ALERT_RESOLVED', 'ALERT_DISMISSED',
      'THRESHOLD_CHANGED', 'SETTINGS_UPDATED',
      'REPORT_GENERATED', 'DEPARTMENT_CREATED', 'DEPARTMENT_UPDATED',
    ],
    required: true,
  },
  entityType: { type: String, required: true },
  entityId: { type: String, default: null },
  previousValue: { type: mongoose.Schema.Types.Mixed, default: null },
  newValue: { type: mongoose.Schema.Types.Mixed, default: null },
  ipAddress: { type: String },
  userAgent: { type: String },
  description: { type: String },
}, { timestamps: true });

auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
