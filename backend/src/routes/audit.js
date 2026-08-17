const router = require('express').Router();
const AuditLog = require('../models/AuditLog');
const { authenticate, authorize } = require('../middleware/auth');

// GET /api/audit
router.get('/', authenticate, authorize('ADMIN', 'FINANCE_OFFICER'), async (req, res) => {
  const { action, entityType, userId, search, page = 1, limit = 30 } = req.query;
  const filter = {};
  if (action) filter.action = action;
  if (entityType) filter.entityType = entityType;
  if (userId) filter.userId = userId;
  if (search) filter.$or = [
    { userEmail: { $regex: search, $options: 'i' } },
    { description: { $regex: search, $options: 'i' } },
  ];

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('userId', 'fullName email')
      .sort({ createdAt: -1 })
      .skip(skip).limit(parseInt(limit)),
    AuditLog.countDocuments(filter),
  ]);

  res.json({ success: true, data: logs, pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) } });
});

module.exports = router;
