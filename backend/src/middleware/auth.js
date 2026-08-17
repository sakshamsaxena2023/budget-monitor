const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('./errorHandler');

// Verify JWT token
const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('No token provided. Access denied.', 401));
  }
  const token = authHeader.split(' ')[1];
  try {
    const secret = process.env.JWT_SECRET || 'budget_monitor_super_secret_jwt_key_2024_official_security';
    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id).select('+passwordHash');
    if (!user || !user.isActive) {
      return next(new AppError('User not found or deactivated', 401));
    }
    req.user = user;
    next();
  } catch (err) {
    return next(new AppError('Invalid or expired token', 401));
  }
};

// Role-based authorization factory
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return next(new AppError('Not authenticated', 401));
  if (!roles.includes(req.user.role)) {
    return next(new AppError(`Access denied. Required role: ${roles.join(' or ')}`, 403));
  }
  next();
};

// Department-scoped authorization: DEPARTMENT_HEAD can only see own dept
const departmentScope = (req, res, next) => {
  if (!req.user) return next(new AppError('Not authenticated', 401));
  if (req.user.role === 'DEPARTMENT_HEAD') {
    // Override departmentId query to always be user's own department
    req.departmentFilter = req.user.departmentId;
  } else {
    // Admin and Finance Officer can see all, or filter by provided param
    req.departmentFilter = req.query.departmentId || null;
  }
  next();
};

module.exports = { authenticate, authorize, departmentScope };
