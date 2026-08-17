const router = require('express').Router();
const ThresholdSettings = require('../models/ThresholdSettings');
const AuditLog = require('../models/AuditLog');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// GET /api/settings/thresholds
router.get('/thresholds', authenticate, async (req, res) => {
  let settings = await ThresholdSettings.findOne({ key: 'GLOBAL' });
  if (!settings) {
    // Return defaults
    settings = {
      warningThreshold: 70,
      highThreshold: 85,
      criticalThreshold: 95,
      overBudgetThreshold: 100,
      underUtilThreshold: 40,
      underUtilTimeThreshold: 70,
      spendingSpikeMultiplier: 2.5,
    };
  }
  res.json({ success: true, data: settings });
});

// PATCH /api/settings/thresholds — Admin only
router.patch('/thresholds', authenticate, authorize('ADMIN'), async (req, res, next) => {
  const allowed = ['warningThreshold', 'highThreshold', 'criticalThreshold', 'underUtilThreshold', 'underUtilTimeThreshold', 'spendingSpikeMultiplier'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      const val = parseFloat(req.body[key]);
      if (isNaN(val)) return next(new AppError(`Invalid value for ${key}`, 400));
      updates[key] = val;
    }
  }
  updates.updatedBy = req.user._id;

  const settings = await ThresholdSettings.findOneAndUpdate(
    { key: 'GLOBAL' },
    { $set: updates },
    { upsert: true, new: true, runValidators: true }
  );

  await AuditLog.create({
    userId: req.user._id, userEmail: req.user.email, userRole: req.user.role,
    action: 'THRESHOLD_CHANGED', entityType: 'SETTINGS', entityId: 'GLOBAL',
    newValue: updates, ipAddress: req.ip,
    description: 'Alert thresholds updated by admin',
  });

  res.json({ success: true, data: settings, message: 'Thresholds updated successfully' });
});

module.exports = router;
