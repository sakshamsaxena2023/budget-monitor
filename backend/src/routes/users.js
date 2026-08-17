const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// GET /api/users — Admin only
router.get('/', authenticate, authorize('ADMIN'), async (req, res) => {
  const { role, isActive, search, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive === 'true';
  if (search) filter.$or = [{ fullName: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [users, total] = await Promise.all([
    User.find(filter).populate('departmentId', 'name code').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
    User.countDocuments(filter),
  ]);

  res.json({ success: true, data: users, pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) } });
});

// POST /api/users — Admin only
router.post('/', authenticate, authorize('ADMIN'), [
  body('email').isEmail().normalizeEmail(),
  body('fullName').trim().notEmpty(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role').isIn(['ADMIN', 'FINANCE_OFFICER', 'DEPARTMENT_HEAD']),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return next(new AppError(errors.array()[0].msg, 400));

  const { email, fullName, password, role, departmentId, designation, phone } = req.body;
  const existing = await User.findOne({ email });
  if (existing) return next(new AppError('Email already registered', 409));

  const user = await User.create({ email, fullName, passwordHash: password, role, departmentId, designation, phone });

  await AuditLog.create({ userId: req.user._id, userEmail: req.user.email, userRole: req.user.role, action: 'USER_CREATED', entityType: 'USER', entityId: user._id.toString(), newValue: { email, role }, ipAddress: req.ip });

  const populated = await User.findById(user._id).populate('departmentId', 'name code');
  res.status(201).json({ success: true, data: populated, message: 'User created' });
});

// PATCH /api/users/:id — Admin only
router.patch('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found', 404));

  const allowed = ['fullName', 'role', 'departmentId', 'designation', 'phone', 'isActive'];
  const oldValues = {};
  const isRoleChange = req.body.role && req.body.role !== user.role;

  for (const key of allowed) {
    if (req.body[key] !== undefined) { oldValues[key] = user[key]; user[key] = req.body[key]; }
  }
  if (req.body.password) user.passwordHash = req.body.password; // triggers pre-save hash

  await user.save();

  await AuditLog.create({
    userId: req.user._id, userEmail: req.user.email, userRole: req.user.role,
    action: isRoleChange ? 'ROLE_CHANGED' : 'USER_UPDATED',
    entityType: 'USER', entityId: user._id.toString(),
    previousValue: oldValues, newValue: req.body, ipAddress: req.ip,
  });

  const updated = await User.findById(user._id).populate('departmentId', 'name code');
  res.json({ success: true, data: updated, message: 'User updated' });
});

module.exports = router;
