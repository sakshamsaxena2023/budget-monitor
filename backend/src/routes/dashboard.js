const router = require('express').Router();
const Budget = require('../models/Budget');
const Expenditure = require('../models/Expenditure');
const Alert = require('../models/Alert');
const Department = require('../models/Department');
const { authenticate, departmentScope } = require('../middleware/auth');
const { getFYProgress } = require('../services/monitoringEngine');

// GET /api/dashboard/summary
router.get('/summary', authenticate, departmentScope, async (req, res) => {
  const financialYear = req.query.financialYear || '2024-2025';
  const deptFilter = req.departmentFilter ? { departmentId: req.departmentFilter } : {};

  const [budgets, activeAlerts, departments] = await Promise.all([
    Budget.find({ financialYear, ...deptFilter, status: 'ACTIVE' }).lean({ virtuals: true }),
    Alert.countDocuments({ financialYear, status: 'ACTIVE', ...deptFilter }),
    Department.countDocuments({ isActive: true }),
  ]);

  const totalAllocated = budgets.reduce((s, b) => s + b.allocatedAmount, 0);
  const totalUtilized = budgets.reduce((s, b) => s + b.utilizedAmount, 0);
  const totalRemaining = parseFloat((totalAllocated - totalUtilized).toFixed(2));
  const utilizationPct = totalAllocated > 0 ? parseFloat(((totalUtilized / totalAllocated) * 100).toFixed(2)) : 0;
  const underUtilized = budgets.filter(b => b.utilizationPct < 40).length;
  const criticalAlerts = await Alert.countDocuments({ financialYear, status: 'ACTIVE', severity: 'CRITICAL', ...deptFilter });

  res.json({
    success: true,
    data: {
      financialYear,
      fyProgress: getFYProgress(financialYear),
      totalAllocated,
      totalUtilized,
      totalRemaining,
      utilizationPct,
      activeBudgets: budgets.length,
      totalDepartments: req.departmentFilter ? 1 : departments,
      activeAlerts,
      criticalAlerts,
      underUtilizedBudgets: underUtilized,
    },
  });
});

// GET /api/dashboard/department-utilization
router.get('/department-utilization', authenticate, departmentScope, async (req, res) => {
  const financialYear = req.query.financialYear || '2024-2025';

  const data = await Budget.aggregate([
    { $match: { financialYear, status: 'ACTIVE' } },
    {
      $group: {
        _id: '$departmentId',
        totalAllocated: { $sum: '$allocatedAmount' },
        totalUtilized: { $sum: '$utilizedAmount' },
        budgetCount: { $sum: 1 },
      },
    },
    {
      $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'dept' },
    },
    { $unwind: '$dept' },
    {
      $project: {
        departmentId: '$_id',
        departmentName: '$dept.name',
        departmentCode: '$dept.code',
        totalAllocated: 1,
        totalUtilized: 1,
        budgetCount: 1,
        utilizationPct: {
          $cond: [
            { $gt: ['$totalAllocated', 0] },
            { $round: [{ $multiply: [{ $divide: ['$totalUtilized', '$totalAllocated'] }, 100] }, 2] },
            0,
          ],
        },
        remainingAmount: { $subtract: ['$totalAllocated', '$totalUtilized'] },
      },
    },
    { $sort: { utilizationPct: -1 } },
  ]);

  res.json({ success: true, data });
});

// GET /api/dashboard/monthly-expenditure
router.get('/monthly-expenditure', authenticate, departmentScope, async (req, res) => {
  const financialYear = req.query.financialYear || '2024-2025';
  const [startYearStr] = financialYear.split('-');
  const startYear = parseInt(startYearStr, 10);
  const fyStart = new Date(startYear, 3, 1);
  const fyEnd = new Date(startYear + 1, 3, 1);

  const matchFilter = {
    date: { $gte: fyStart, $lt: fyEnd },
    status: { $in: ['APPROVED', 'PAID'] },
    financialYear,
  };
  if (req.departmentFilter) matchFilter.departmentId = req.departmentFilter;

  const data = await Expenditure.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: { year: { $year: '$date' }, month: { $month: '$date' } },
        amount: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
    {
      $project: {
        _id: 0,
        year: '$_id.year',
        month: '$_id.month',
        amount: { $round: ['$amount', 2] },
        count: 1,
      },
    },
  ]);

  // Fill missing months with 0
  const months = [];
  for (let m = 4; m <= 15; m++) {
    const yr = m > 12 ? startYear + 1 : startYear;
    const mo = m > 12 ? m - 12 : m;
    const found = data.find(d => d.year === yr && d.month === mo);
    months.push({ year: yr, month: mo, amount: found ? found.amount : 0, count: found ? found.count : 0 });
  }

  res.json({ success: true, data: months });
});

// GET /api/dashboard/category-distribution
router.get('/category-distribution', authenticate, departmentScope, async (req, res) => {
  const financialYear = req.query.financialYear || '2024-2025';
  const matchFilter = { financialYear, status: 'ACTIVE' };
  if (req.departmentFilter) matchFilter.departmentId = req.departmentFilter;

  const data = await Budget.aggregate([
    { $match: matchFilter },
    { $group: { _id: '$category', totalAllocated: { $sum: '$allocatedAmount' }, totalUtilized: { $sum: '$utilizedAmount' }, count: { $sum: 1 } } },
    { $sort: { totalAllocated: -1 } },
  ]);

  res.json({ success: true, data });
});

// GET /api/dashboard/recent-alerts
router.get('/recent-alerts', authenticate, departmentScope, async (req, res) => {
  const financialYear = req.query.financialYear || '2024-2025';
  const filter = { financialYear, status: 'ACTIVE' };
  if (req.departmentFilter) filter.departmentId = req.departmentFilter;

  const alerts = await Alert.find(filter)
    .sort({ createdAt: -1 })
    .limit(8)
    .populate('departmentId', 'name code')
    .populate('budgetId', 'title allocatedAmount utilizedAmount');

  res.json({ success: true, data: alerts });
});

module.exports = router;
