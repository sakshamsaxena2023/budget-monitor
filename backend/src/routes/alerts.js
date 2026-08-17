const router = require('express').Router();
const Alert = require('../models/Alert');
const AuditLog = require('../models/AuditLog');
const { authenticate, authorize, departmentScope } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { runMonitoringCycle } = require('../services/monitoringEngine');

// GET /api/alerts
router.get('/', authenticate, departmentScope, async (req, res) => {
  const { type, severity, status, financialYear, search, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (req.departmentFilter) filter.departmentId = req.departmentFilter;
  if (type) filter.type = type;
  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (financialYear) filter.financialYear = financialYear;
  if (search) filter.message = { $regex: search, $options: 'i' };

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [alerts, total] = await Promise.all([
    Alert.find(filter)
      .populate('departmentId', 'name code')
      .populate('budgetId', 'title allocatedAmount utilizedAmount')
      .populate('resolvedBy', 'fullName')
      .sort({ createdAt: -1 })
      .skip(skip).limit(parseInt(limit)),
    Alert.countDocuments(filter),
  ]);

  // Summary counts
  const [active, critical, high, medium, low] = await Promise.all([
    Alert.countDocuments({ ...filter, status: 'ACTIVE' }),
    Alert.countDocuments({ ...filter, severity: 'CRITICAL', status: 'ACTIVE' }),
    Alert.countDocuments({ ...filter, severity: 'HIGH', status: 'ACTIVE' }),
    Alert.countDocuments({ ...filter, severity: 'MEDIUM', status: 'ACTIVE' }),
    Alert.countDocuments({ ...filter, severity: 'LOW', status: 'ACTIVE' }),
  ]);

  res.json({
    success: true,
    data: alerts,
    summary: { active, critical, high, medium, low },
    pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) },
  });
});

// GET /api/alerts/:id
router.get('/:id', authenticate, async (req, res, next) => {
  const alert = await Alert.findById(req.params.id)
    .populate('departmentId', 'name code')
    .populate('budgetId', 'title allocatedAmount utilizedAmount financialYear')
    .populate('resolvedBy', 'fullName email');
  if (!alert) return next(new AppError('Alert not found', 404));
  res.json({ success: true, data: alert });
});

// PATCH /api/alerts/:id/resolve
router.patch('/:id/resolve', authenticate, authorize('ADMIN', 'FINANCE_OFFICER'), async (req, res, next) => {
  const alert = await Alert.findById(req.params.id);
  if (!alert) return next(new AppError('Alert not found', 404));
  if (alert.status === 'RESOLVED') return next(new AppError('Alert already resolved', 400));

  alert.status = 'RESOLVED';
  alert.resolvedBy = req.user._id;
  alert.resolvedAt = new Date();
  alert.resolutionNote = req.body.note || '';
  await alert.save();

  await AuditLog.create({ userId: req.user._id, userEmail: req.user.email, userRole: req.user.role, action: 'ALERT_RESOLVED', entityType: 'ALERT', entityId: alert._id.toString(), newValue: { note: alert.resolutionNote }, ipAddress: req.ip });
  res.json({ success: true, data: alert, message: 'Alert resolved' });
});

// PATCH /api/alerts/:id/dismiss
router.patch('/:id/dismiss', authenticate, authorize('ADMIN', 'FINANCE_OFFICER'), async (req, res, next) => {
  const alert = await Alert.findById(req.params.id);
  if (!alert) return next(new AppError('Alert not found', 404));
  alert.status = 'DISMISSED';
  alert.resolvedBy = req.user._id;
  alert.resolvedAt = new Date();
  alert.resolutionNote = req.body.reason || 'Dismissed';
  await alert.save();
  await AuditLog.create({ userId: req.user._id, userEmail: req.user.email, userRole: req.user.role, action: 'ALERT_DISMISSED', entityType: 'ALERT', entityId: alert._id.toString(), ipAddress: req.ip });
  res.json({ success: true, message: 'Alert dismissed' });
});

// POST /api/alerts/run-check — Trigger monitoring manually (Admin)
router.post('/run-check', authenticate, authorize('ADMIN'), async (req, res) => {
  const result = await runMonitoringCycle();
  res.json({ success: true, message: 'Monitoring cycle completed', data: result });
});

module.exports = router;
