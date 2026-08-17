const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const Department = require('../models/Department');
const Budget = require('../models/Budget');
const Expenditure = require('../models/Expenditure');
const Alert = require('../models/Alert');
const AuditLog = require('../models/AuditLog');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// GET /api/departments
router.get('/', authenticate, async (req, res) => {
  const { search, isActive, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (isActive !== undefined) filter.isActive = isActive === 'true';
  if (search) filter.$or = [{ name: { $regex: search, $options: 'i' } }, { code: { $regex: search, $options: 'i' } }];

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [departments, total] = await Promise.all([
    Department.find(filter).sort({ name: 1 }).skip(skip).limit(parseInt(limit)),
    Department.countDocuments(filter),
  ]);
  res.json({ success: true, data: departments, pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) } });
});

// GET /api/departments/:id — detailed view with budget summary
router.get('/:id', authenticate, async (req, res, next) => {
  const dept = await Department.findById(req.params.id);
  if (!dept) return next(new AppError('Department not found', 404));

  const financialYear = req.query.financialYear || '2024-2025';

  const [budgets, activeAlerts] = await Promise.all([
    Budget.find({ departmentId: dept._id, financialYear, status: 'ACTIVE' }).lean({ virtuals: true }),
    Alert.countDocuments({ departmentId: dept._id, financialYear, status: 'ACTIVE' }),
  ]);

  const totalAllocated = budgets.reduce((s, b) => s + b.allocatedAmount, 0);
  const totalUtilized = budgets.reduce((s, b) => s + b.utilizedAmount, 0);

  res.json({
    success: true,
    data: {
      ...dept.toObject(),
      summary: {
        financialYear,
        totalAllocated,
        totalUtilized,
        totalRemaining: parseFloat((totalAllocated - totalUtilized).toFixed(2)),
        utilizationPct: totalAllocated > 0 ? parseFloat(((totalUtilized / totalAllocated) * 100).toFixed(2)) : 0,
        activeBudgets: budgets.length,
        activeAlerts,
      },
    },
  });
});

// POST /api/departments — Admin only
router.post('/', authenticate, authorize('ADMIN'), [
  body('name').trim().notEmpty(),
  body('code').trim().notEmpty().toUpperCase(),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return next(new AppError(errors.array()[0].msg, 400));

  const dept = await Department.create(req.body);
  await AuditLog.create({ userId: req.user._id, userEmail: req.user.email, userRole: req.user.role, action: 'DEPARTMENT_CREATED', entityType: 'DEPARTMENT', entityId: dept._id.toString(), newValue: { name: dept.name, code: dept.code }, ipAddress: req.ip });
  res.status(201).json({ success: true, data: dept, message: 'Department created' });
});

// PATCH /api/departments/:id — Admin only
router.patch('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  const dept = await Department.findById(req.params.id);
  if (!dept) return next(new AppError('Department not found', 404));

  const allowed = ['name', 'description', 'headOfficerName', 'headOfficerId', 'annualAllocation', 'isActive', 'contactEmail', 'address'];
  const oldValues = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) { oldValues[key] = dept[key]; dept[key] = req.body[key]; }
  }
  await dept.save();

  await AuditLog.create({ userId: req.user._id, userEmail: req.user.email, userRole: req.user.role, action: 'DEPARTMENT_UPDATED', entityType: 'DEPARTMENT', entityId: dept._id.toString(), previousValue: oldValues, newValue: req.body, ipAddress: req.ip });
  res.json({ success: true, data: dept, message: 'Department updated' });
});

module.exports = router;
