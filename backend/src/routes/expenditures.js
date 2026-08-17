const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const Expenditure = require('../models/Expenditure');
const Budget = require('../models/Budget');
const AuditLog = require('../models/AuditLog');
const { authenticate, authorize, departmentScope } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { evaluateBudget } = require('../services/monitoringEngine');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// File upload config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.jpg', '.jpeg', '.png'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) return cb(new AppError('Only PDF, JPG, PNG files are allowed', 400));
    cb(null, true);
  },
});

// GET /api/expenditures
router.get('/', authenticate, departmentScope, async (req, res) => {
  const { financialYear, status, category, search, budgetId, page = 1, limit = 20, sortBy = 'date', sortOrder = 'desc' } = req.query;

  const filter = {};
  if (req.departmentFilter) filter.departmentId = req.departmentFilter;
  if (financialYear) filter.financialYear = financialYear;
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (budgetId) filter.budgetId = budgetId;
  if (search) filter.$or = [
    { transactionId: { $regex: search, $options: 'i' } },
    { description: { $regex: search, $options: 'i' } },
    { vendorName: { $regex: search, $options: 'i' } },
  ];

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [expenditures, total] = await Promise.all([
    Expenditure.find(filter)
      .populate('departmentId', 'name code')
      .populate('budgetId', 'title category')
      .populate('createdBy', 'fullName')
      .populate('approvedBy', 'fullName')
      .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
      .skip(skip).limit(parseInt(limit)),
    Expenditure.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: expenditures,
    pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) },
  });
});

// GET /api/expenditures/:id
router.get('/:id', authenticate, async (req, res, next) => {
  const exp = await Expenditure.findById(req.params.id)
    .populate('departmentId', 'name code')
    .populate('budgetId', 'title allocatedAmount utilizedAmount')
    .populate('createdBy', 'fullName email')
    .populate('approvedBy', 'fullName email');
  if (!exp) return next(new AppError('Expenditure not found', 404));
  res.json({ success: true, data: exp });
});

// POST /api/expenditures
router.post('/', authenticate, authorize('ADMIN', 'FINANCE_OFFICER', 'DEPARTMENT_HEAD'),
  upload.single('document'),
  [
    body('budgetId').isMongoId(),
    body('departmentId').isMongoId(),
    body('amount').isFloat({ min: 0.01 }),
    body('category').notEmpty(),
    body('date').isISO8601(),
    body('description').trim().isLength({ min: 5, max: 1000 }),
    body('financialYear').matches(/^\d{4}-\d{4}$/),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return next(new AppError(errors.array()[0].msg, 400));

    // DEPARTMENT_HEAD can only add for own dept
    if (req.user.role === 'DEPARTMENT_HEAD' && req.body.departmentId !== req.user.departmentId?.toString()) {
      return next(new AppError('You can only create expenditures for your own department', 403));
    }

    const budget = await Budget.findById(req.body.budgetId);
    if (!budget) return next(new AppError('Budget not found', 404));
    if (budget.status !== 'ACTIVE') return next(new AppError('Cannot add expenditure to a non-active budget', 400));

    const expData = { ...req.body, createdBy: req.user._id };
    if (req.file) {
      expData.documentPath = req.file.path;
      expData.documentReference = req.file.filename;
    }

    const exp = await Expenditure.create(expData);

    await AuditLog.create({
      userId: req.user._id, userEmail: req.user.email, userRole: req.user.role,
      action: 'EXPENDITURE_CREATED', entityType: 'EXPENDITURE', entityId: exp._id.toString(),
      newValue: { amount: exp.amount, description: exp.description, budgetId: exp.budgetId }, ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: exp, message: 'Expenditure submitted' });
  }
);

// PATCH /api/expenditures/:id/approve — Finance Officer, Admin
router.patch('/:id/approve', authenticate, authorize('ADMIN', 'FINANCE_OFFICER'), async (req, res, next) => {
  const exp = await Expenditure.findById(req.params.id);
  if (!exp) return next(new AppError('Expenditure not found', 404));
  if (exp.status !== 'PENDING') return next(new AppError('Only PENDING expenditures can be approved', 400));

  exp.status = 'APPROVED';
  exp.approvedBy = req.user._id;
  exp.approvedAt = new Date();
  await exp.save();

  // Update budget utilization
  await Budget.findByIdAndUpdate(exp.budgetId, { $inc: { utilizedAmount: exp.amount } });

  await AuditLog.create({
    userId: req.user._id, userEmail: req.user.email, userRole: req.user.role,
    action: 'EXPENDITURE_APPROVED', entityType: 'EXPENDITURE', entityId: exp._id.toString(),
    newValue: { amount: exp.amount, approvedAt: exp.approvedAt }, ipAddress: req.ip,
  });

  // Trigger real-time budget evaluation
  await evaluateBudget(exp.budgetId);

  res.json({ success: true, message: 'Expenditure approved', data: exp });
});

// PATCH /api/expenditures/:id/reject — Finance Officer, Admin
router.patch('/:id/reject', authenticate, authorize('ADMIN', 'FINANCE_OFFICER'), async (req, res, next) => {
  const exp = await Expenditure.findById(req.params.id);
  if (!exp) return next(new AppError('Expenditure not found', 404));
  if (exp.status !== 'PENDING') return next(new AppError('Only PENDING expenditures can be rejected', 400));

  exp.status = 'REJECTED';
  exp.rejectionReason = req.body.reason || 'Rejected';
  await exp.save();

  await AuditLog.create({
    userId: req.user._id, userEmail: req.user.email, userRole: req.user.role,
    action: 'EXPENDITURE_REJECTED', entityType: 'EXPENDITURE', entityId: exp._id.toString(),
    newValue: { reason: exp.rejectionReason }, ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Expenditure rejected', data: exp });
});

module.exports = router;
