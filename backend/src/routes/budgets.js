const router = require('express').Router();
const { body, query, validationResult } = require('express-validator');
const Budget = require('../models/Budget');
const Expenditure = require('../models/Expenditure');
const AuditLog = require('../models/AuditLog');
const { authenticate, authorize, departmentScope } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// GET /api/budgets
router.get('/', authenticate, departmentScope, async (req, res) => {
  const { financialYear, category, status, search, page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

  const filter = {};
  if (req.departmentFilter) filter.departmentId = req.departmentFilter;
  if (financialYear) filter.financialYear = financialYear;
  if (category) filter.category = category;
  if (status) filter.status = status;
  if (search) filter.title = { $regex: search, $options: 'i' };

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const sortObj = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

  const [budgets, total] = await Promise.all([
    Budget.find(filter)
      .populate('departmentId', 'name code')
      .populate('createdBy', 'fullName email')
      .sort(sortObj)
      .skip(skip)
      .limit(parseInt(limit))
      .lean({ virtuals: true }),
    Budget.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: budgets,
    pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) },
  });
});

// GET /api/budgets/:id
router.get('/:id', authenticate, departmentScope, async (req, res, next) => {
  const budget = await Budget.findById(req.params.id)
    .populate('departmentId', 'name code headOfficerName')
    .populate('projectId', 'name code')
    .populate('createdBy', 'fullName email')
    .lean({ virtuals: true });

  if (!budget) return next(new AppError('Budget not found', 404));

  // Dept head scope check
  if (req.departmentFilter && budget.departmentId._id.toString() !== req.departmentFilter.toString()) {
    return next(new AppError('Access denied to this budget', 403));
  }

  // Get recent expenditure for this budget
  const recentExp = await Expenditure.find({ budgetId: budget._id, status: { $in: ['APPROVED', 'PAID'] } })
    .sort({ date: -1 }).limit(10).populate('createdBy', 'fullName');

  res.json({ success: true, data: { ...budget, recentExpenditures: recentExp } });
});

// POST /api/budgets — Finance Officer, Admin
router.post('/', authenticate, authorize('ADMIN', 'FINANCE_OFFICER'), [
  body('title').trim().notEmpty(),
  body('financialYear').matches(/^\d{4}-\d{4}$/),
  body('departmentId').isMongoId(),
  body('allocatedAmount').isFloat({ min: 1 }),
  body('category').notEmpty(),
  body('allocationDate').isISO8601(),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return next(new AppError(errors.array()[0].msg, 400));

  const budget = await Budget.create({ ...req.body, createdBy: req.user._id, updatedBy: req.user._id });

  await AuditLog.create({
    userId: req.user._id, userEmail: req.user.email, userRole: req.user.role,
    action: 'BUDGET_CREATED', entityType: 'BUDGET', entityId: budget._id.toString(),
    newValue: { title: budget.title, allocatedAmount: budget.allocatedAmount, financialYear: budget.financialYear },
    ipAddress: req.ip,
  });

  const populated = await Budget.findById(budget._id).populate('departmentId', 'name code').lean({ virtuals: true });
  res.status(201).json({ success: true, data: populated, message: 'Budget created successfully' });
});

// PATCH /api/budgets/:id — Finance Officer, Admin
router.patch('/:id', authenticate, authorize('ADMIN', 'FINANCE_OFFICER'), async (req, res, next) => {
  const budget = await Budget.findById(req.params.id);
  if (!budget) return next(new AppError('Budget not found', 404));

  const allowed = ['title', 'allocatedAmount', 'status', 'description', 'notes', 'startDate', 'endDate', 'warningThreshold', 'criticalThreshold'];
  const updates = {};
  const oldValues = {};

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      oldValues[key] = budget[key];
      updates[key] = req.body[key];
    }
  }
  updates.updatedBy = req.user._id;

  Object.assign(budget, updates);
  await budget.save();

  await AuditLog.create({
    userId: req.user._id, userEmail: req.user.email, userRole: req.user.role,
    action: 'BUDGET_UPDATED', entityType: 'BUDGET', entityId: budget._id.toString(),
    previousValue: oldValues, newValue: updates, ipAddress: req.ip,
  });

  const updated = await Budget.findById(budget._id).populate('departmentId', 'name code').lean({ virtuals: true });
  res.json({ success: true, data: updated, message: 'Budget updated' });
});

// DELETE /api/budgets/:id (close) — Admin only
router.delete('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  const budget = await Budget.findById(req.params.id);
  if (!budget) return next(new AppError('Budget not found', 404));

  budget.status = 'CLOSED';
  budget.updatedBy = req.user._id;
  await budget.save();

  await AuditLog.create({
    userId: req.user._id, userEmail: req.user.email, userRole: req.user.role,
    action: 'BUDGET_CLOSED', entityType: 'BUDGET', entityId: budget._id.toString(), ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Budget closed successfully' });
});

module.exports = router;
