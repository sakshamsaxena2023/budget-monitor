const router = require('express').Router();
const Budget = require('../models/Budget');
const Expenditure = require('../models/Expenditure');
const Alert = require('../models/Alert');
const Department = require('../models/Department');
const AuditLog = require('../models/AuditLog');
const { authenticate, authorize, departmentScope } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// GET /api/reports/types
router.get('/types', authenticate, (req, res) => {
  res.json({
    success: true,
    data: [
      { id: 'budget_utilization', name: 'Budget Utilization Report', formats: ['json', 'csv'] },
      { id: 'expenditure_detail', name: 'Expenditure Detail Report', formats: ['json', 'csv'] },
      { id: 'department_summary', name: 'Department Summary Report', formats: ['json', 'csv'] },
      { id: 'alert_report', name: 'Alert & Monitoring Report', formats: ['json', 'csv'] },
      { id: 'monthly_trend', name: 'Monthly Expenditure Trend', formats: ['json'] },
    ],
  });
});

// GET /api/reports/budget-utilization
router.get('/budget-utilization', authenticate, authorize('ADMIN', 'FINANCE_OFFICER'), departmentScope, async (req, res) => {
  const { financialYear = '2024-2025', format = 'json' } = req.query;
  const filter = { financialYear };
  if (req.departmentFilter) filter.departmentId = req.departmentFilter;

  const budgets = await Budget.find(filter)
    .populate('departmentId', 'name code')
    .lean({ virtuals: true });

  await AuditLog.create({ userId: req.user._id, userEmail: req.user.email, userRole: req.user.role, action: 'REPORT_GENERATED', entityType: 'REPORT', newValue: { type: 'budget_utilization', financialYear }, ipAddress: req.ip });

  if (format === 'csv') {
    const header = 'Title,Department,Category,Financial Year,Allocated,Utilized,Remaining,Utilization%,Status\n';
    const rows = budgets.map(b =>
      `"${b.title}","${b.departmentId?.name || ''}","${b.category}","${b.financialYear}",${b.allocatedAmount},${b.utilizedAmount},${b.remainingAmount},${b.utilizationPct}%,${b.status}`
    ).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=budget_utilization_${financialYear}.csv`);
    return res.send(header + rows);
  }

  res.json({ success: true, data: budgets, generatedAt: new Date(), financialYear });
});

// GET /api/reports/expenditure-detail
router.get('/expenditure-detail', authenticate, authorize('ADMIN', 'FINANCE_OFFICER'), departmentScope, async (req, res) => {
  const { financialYear = '2024-2025', format = 'json', status } = req.query;
  const filter = { financialYear };
  if (req.departmentFilter) filter.departmentId = req.departmentFilter;
  if (status) filter.status = status;

  const expenditures = await Expenditure.find(filter)
    .populate('departmentId', 'name code')
    .populate('budgetId', 'title')
    .sort({ date: -1 });

  if (format === 'csv') {
    const header = 'Transaction ID,Department,Budget,Amount,Category,Date,Status,Description,Created By\n';
    const rows = expenditures.map(e =>
      `"${e.transactionId}","${e.departmentId?.name || ''}","${e.budgetId?.title || ''}",${e.amount},"${e.category}","${e.date.toISOString().split('T')[0]}","${e.status}","${(e.description || '').replace(/"/g, "'").substring(0, 100)}",""`
    ).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=expenditure_detail.csv');
    return res.send(header + rows);
  }

  res.json({ success: true, data: expenditures, generatedAt: new Date(), financialYear });
});

// GET /api/reports/department-summary
router.get('/department-summary', authenticate, authorize('ADMIN', 'FINANCE_OFFICER'), async (req, res) => {
  const { financialYear = '2024-2025', format = 'json' } = req.query;

  const data = await Budget.aggregate([
    { $match: { financialYear } },
    { $group: { _id: '$departmentId', totalAllocated: { $sum: '$allocatedAmount' }, totalUtilized: { $sum: '$utilizedAmount' }, budgetCount: { $sum: 1 } } },
    { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'dept' } },
    { $unwind: '$dept' },
    { $project: { department: '$dept.name', code: '$dept.code', totalAllocated: 1, totalUtilized: 1, budgetCount: 1, utilizationPct: { $cond: [{ $gt: ['$totalAllocated', 0] }, { $round: [{ $multiply: [{ $divide: ['$totalUtilized', '$totalAllocated'] }, 100] }, 2] }, 0] } } },
    { $sort: { utilizationPct: -1 } },
  ]);

  if (format === 'csv') {
    const header = 'Department,Code,Total Allocated,Total Utilized,Utilization%,Budget Count\n';
    const rows = data.map(d => `"${d.department}","${d.code}",${d.totalAllocated},${d.totalUtilized},${d.utilizationPct}%,${d.budgetCount}`).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=department_summary.csv');
    return res.send(header + rows);
  }

  res.json({ success: true, data, generatedAt: new Date(), financialYear });
});

// GET /api/reports/alert-report
router.get('/alert-report', authenticate, authorize('ADMIN', 'FINANCE_OFFICER'), async (req, res) => {
  const { financialYear = '2024-2025', format = 'json' } = req.query;
  const alerts = await Alert.find({ financialYear })
    .populate('departmentId', 'name code')
    .sort({ createdAt: -1 });

  if (format === 'csv') {
    const header = 'Type,Severity,Department,Status,Message,Trigger Value,Threshold,Created At\n';
    const rows = alerts.map(a => `"${a.type}","${a.severity}","${a.departmentId?.name || ''}","${a.status}","${(a.message || '').replace(/"/g, "'").substring(0, 120)}",${a.triggerValue || ''},${a.thresholdValue || ''},"${a.createdAt.toISOString()}"`).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=alert_report.csv');
    return res.send(header + rows);
  }

  res.json({ success: true, data: alerts, generatedAt: new Date(), financialYear });
});

module.exports = router;
