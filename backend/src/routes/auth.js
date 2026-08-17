const router = require('express').Router();
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { authenticate } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

const JWT_SECRET = process.env.JWT_SECRET || 'budget_monitor_super_secret_jwt_key_2024_official_security';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'budget_monitor_super_refresh_jwt_key_2024_official_security';

const generateToken = (id) =>
  jwt.sign({ id }, JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1h' });

const generateRefreshToken = (id) =>
  jwt.sign({ id }, JWT_REFRESH_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' });

// POST /api/auth/login
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return next(new AppError(errors.array()[0].msg, 400));

  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash').populate('departmentId', 'name code');

  if (!user || !user.isActive) {
    await AuditLog.create({ action: 'LOGIN_FAILED', entityType: 'AUTH', userEmail: email, description: 'Invalid credentials or deactivated account', ipAddress: req.ip });
    return next(new AppError('Invalid email or password', 401));
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    await AuditLog.create({ action: 'LOGIN_FAILED', entityType: 'AUTH', userEmail: email, description: 'Wrong password', ipAddress: req.ip });
    return next(new AppError('Invalid email or password', 401));
  }

  user.lastLogin = new Date();
  await user.save();

  await AuditLog.create({ userId: user._id, userEmail: user.email, userRole: user.role, action: 'LOGIN', entityType: 'AUTH', entityId: user._id.toString(), ipAddress: req.ip, userAgent: req.headers['user-agent'] });

  const token = generateToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  res.json({
    success: true,
    token,
    refreshToken,
    user: {
      id: user._id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      departmentId: user.departmentId,
      designation: user.designation,
    },
  });
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res, next) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return next(new AppError('Refresh token required', 400));
  const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) return next(new AppError('Invalid refresh token', 401));
  const token = generateToken(user._id);
  res.json({ success: true, token });
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  const user = await User.findById(req.user._id).populate('departmentId', 'name code');
  res.json({ success: true, data: user });
});

// POST /api/auth/logout
router.post('/logout', authenticate, async (req, res) => {
  await AuditLog.create({ userId: req.user._id, userEmail: req.user.email, userRole: req.user.role, action: 'LOGOUT', entityType: 'AUTH', ipAddress: req.ip });
  res.json({ success: true, message: 'Logged out successfully' });
});

module.exports = router;
