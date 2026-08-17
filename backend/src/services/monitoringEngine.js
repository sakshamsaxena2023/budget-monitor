/**
 * Budget Monitoring Engine
 * ============================================================
 * Rule-based and analytical anomaly/deviation detection engine.
 * Runs on schedule and is triggered post-expenditure-approval.
 *
 * RULES IMPLEMENTED:
 *  1. UNDER_UTILIZATION    — Budget utilization < threshold% when FY > time threshold% elapsed
 *  2. OVERSPENDING         — Expenditure exceeds allocated budget
 *  3. SPENDING_SPIKE       — Current period spend > historical avg × multiplier
 *  4. BUDGET_DEVIATION     — Large deviation between approved budget and actual
 *  5. THRESHOLD_WARNING    — Utilization >= 70% (configurable)
 *  6. THRESHOLD_HIGH       — Utilization >= 85% (configurable)
 *  7. THRESHOLD_CRITICAL   — Utilization >= 95% (configurable)
 *  8. BUDGET_EXCEEDED      — Utilization >= 100%
 */

const cron = require('node-cron');
const Budget = require('../models/Budget');
const Expenditure = require('../models/Expenditure');
const Alert = require('../models/Alert');
const Department = require('../models/Department');
const ThresholdSettings = require('../models/ThresholdSettings');
const logger = require('../utils/logger');

// ─────────────────────────────────────────────────────────
// Utility: Calculate % of financial year elapsed
// FY runs April 1 → March 31
// ─────────────────────────────────────────────────────────
function getFYProgress(financialYear) {
  const [startYearStr] = financialYear.split('-');
  const startYear = parseInt(startYearStr, 10);
  const fyStart = new Date(startYear, 3, 1);   // April 1
  const fyEnd = new Date(startYear + 1, 2, 31); // March 31
  const now = new Date();

  if (now < fyStart) return 0;
  if (now > fyEnd) return 100;

  const totalMs = fyEnd - fyStart;
  const elapsedMs = now - fyStart;
  return parseFloat(((elapsedMs / totalMs) * 100).toFixed(2));
}

// ─────────────────────────────────────────────────────────
// Utility: Deduplicate alerts — avoid re-generating the
// same alert type for the same budget in the same day
// ─────────────────────────────────────────────────────────
async function alertExists(budgetId, type, financialYear) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const existing = await Alert.findOne({
    budgetId,
    type,
    financialYear,
    status: { $in: ['ACTIVE', 'REVIEWED'] },
    createdAt: { $gte: today },
  });
  return !!existing;
}

async function createAlert({ departmentId, budgetId, type, severity, message, triggerValue, thresholdValue, financialYear, metadata }) {
  // Prevent duplicate daily alerts
  if (budgetId && await alertExists(budgetId, type, financialYear)) return null;

  const alert = await Alert.create({
    departmentId, budgetId, type, severity, message,
    triggerValue, thresholdValue, financialYear,
    metadata: metadata || {},
  });
  logger.debug(`Alert created: [${severity}] ${type} — ${message}`);
  return alert;
}

// ─────────────────────────────────────────────────────────
// RULE 1: UNDER-UTILIZATION
// IF: FY progress >= underUtilTimeThreshold%
// AND: utilization < underUtilThreshold%
// ─────────────────────────────────────────────────────────
async function checkUnderUtilization(budget, thresholds) {
  const fyProgress = getFYProgress(budget.financialYear);
  const utilizationPct = budget.utilizationPct;

  if (
    fyProgress >= thresholds.underUtilTimeThreshold &&
    utilizationPct < thresholds.underUtilThreshold
  ) {
    await createAlert({
      departmentId: budget.departmentId,
      budgetId: budget._id,
      type: 'UNDER_UTILIZATION',
      severity: fyProgress >= 90 ? 'HIGH' : 'MEDIUM',
      message: `Budget "${budget.title}" is under-utilized at ${utilizationPct}% with ${fyProgress}% of financial year elapsed. Minimum expected: ${thresholds.underUtilThreshold}%.`,
      triggerValue: utilizationPct,
      thresholdValue: thresholds.underUtilThreshold,
      financialYear: budget.financialYear,
      metadata: { fyProgress, utilizationPct, budgetTitle: budget.title },
    });
  }
}

// ─────────────────────────────────────────────────────────
// RULE 2: OVERSPENDING
// IF: utilized > allocated
// ─────────────────────────────────────────────────────────
async function checkOverspending(budget) {
  if (budget.utilizedAmount > budget.allocatedAmount) {
    const overspendAmt = budget.utilizedAmount - budget.allocatedAmount;
    const overspendPct = parseFloat(((overspendAmt / budget.allocatedAmount) * 100).toFixed(2));
    await createAlert({
      departmentId: budget.departmentId,
      budgetId: budget._id,
      type: 'OVERSPENDING',
      severity: 'CRITICAL',
      message: `Budget "${budget.title}" has exceeded its allocation by ₹${formatCurrency(overspendAmt)} (${overspendPct}% over budget). Immediate review required.`,
      triggerValue: budget.utilizedAmount,
      thresholdValue: budget.allocatedAmount,
      financialYear: budget.financialYear,
      metadata: { overspendAmount: overspendAmt, overspendPct, allocatedAmount: budget.allocatedAmount, utilizedAmount: budget.utilizedAmount },
    });
  }
}

// ─────────────────────────────────────────────────────────
// RULE 3: THRESHOLD WARNINGS (70 / 85 / 95 / 100%)
// ─────────────────────────────────────────────────────────
async function checkThresholds(budget, thresholds) {
  const pct = budget.utilizationPct;

  if (pct >= 100) {
    await createAlert({
      departmentId: budget.departmentId,
      budgetId: budget._id,
      type: 'BUDGET_EXCEEDED',
      severity: 'CRITICAL',
      message: `Budget "${budget.title}" has been EXCEEDED — utilization at ${pct}%. No further expenditure should be approved.`,
      triggerValue: pct,
      thresholdValue: 100,
      financialYear: budget.financialYear,
      metadata: { utilizationPct: pct },
    });
  } else if (pct >= thresholds.criticalThreshold) {
    await createAlert({
      departmentId: budget.departmentId,
      budgetId: budget._id,
      type: 'THRESHOLD_CRITICAL',
      severity: 'CRITICAL',
      message: `Budget "${budget.title}" has reached CRITICAL utilization at ${pct}% (threshold: ${thresholds.criticalThreshold}%). Only ₹${formatCurrency(budget.remainingAmount)} remaining.`,
      triggerValue: pct,
      thresholdValue: thresholds.criticalThreshold,
      financialYear: budget.financialYear,
      metadata: { utilizationPct: pct, remainingAmount: budget.remainingAmount },
    });
  } else if (pct >= thresholds.highThreshold) {
    await createAlert({
      departmentId: budget.departmentId,
      budgetId: budget._id,
      type: 'THRESHOLD_HIGH',
      severity: 'HIGH',
      message: `Budget "${budget.title}" has reached high-risk utilization at ${pct}% (threshold: ${thresholds.highThreshold}%). Remaining: ₹${formatCurrency(budget.remainingAmount)}.`,
      triggerValue: pct,
      thresholdValue: thresholds.highThreshold,
      financialYear: budget.financialYear,
      metadata: { utilizationPct: pct, remainingAmount: budget.remainingAmount },
    });
  } else if (pct >= thresholds.warningThreshold) {
    await createAlert({
      departmentId: budget.departmentId,
      budgetId: budget._id,
      type: 'THRESHOLD_WARNING',
      severity: 'MEDIUM',
      message: `Budget "${budget.title}" has crossed warning threshold at ${pct}% (threshold: ${thresholds.warningThreshold}%). Monitor expenditure closely.`,
      triggerValue: pct,
      thresholdValue: thresholds.warningThreshold,
      financialYear: budget.financialYear,
      metadata: { utilizationPct: pct },
    });
  }
}

// ─────────────────────────────────────────────────────────
// RULE 4: SPENDING SPIKE
// Compare current month spend to 6-month rolling average
// IF current > avg × multiplier → SPENDING_SPIKE
// ─────────────────────────────────────────────────────────
async function checkSpendingSpike(budget, thresholds) {
  const now = new Date();
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1);

  // Current month total
  const currentPeriod = await Expenditure.aggregate([
    {
      $match: {
        budgetId: budget._id,
        date: { $gte: currentMonthStart },
        status: { $in: ['APPROVED', 'PAID'] },
      },
    },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const currentMonthTotal = currentPeriod[0]?.total || 0;

  if (currentMonthTotal === 0) return; // No spending this month yet

  // Historical monthly averages (last 6 months)
  const historical = await Expenditure.aggregate([
    {
      $match: {
        budgetId: budget._id,
        date: { $gte: sixMonthsAgo, $lt: currentMonthStart },
        status: { $in: ['APPROVED', 'PAID'] },
      },
    },
    {
      $group: {
        _id: { year: { $year: '$date' }, month: { $month: '$date' } },
        monthlyTotal: { $sum: '$amount' },
      },
    },
    { $group: { _id: null, avgMonthly: { $avg: '$monthlyTotal' }, count: { $sum: 1 } } },
  ]);

  const histData = historical[0];
  if (!histData || histData.count < 2) return; // Not enough history

  const avgMonthly = histData.avgMonthly;
  const multiplier = thresholds.spendingSpikeMultiplier;
  const spikeThreshold = avgMonthly * multiplier;

  if (currentMonthTotal > spikeThreshold) {
    const ratio = parseFloat((currentMonthTotal / avgMonthly).toFixed(2));
    await createAlert({
      departmentId: budget.departmentId,
      budgetId: budget._id,
      type: 'SPENDING_SPIKE',
      severity: ratio > 4 ? 'CRITICAL' : ratio > 3 ? 'HIGH' : 'MEDIUM',
      message: `Spending spike detected in budget "${budget.title}". This month: ₹${formatCurrency(currentMonthTotal)} — ${ratio}x the 6-month average of ₹${formatCurrency(avgMonthly)}.`,
      triggerValue: currentMonthTotal,
      thresholdValue: spikeThreshold,
      financialYear: budget.financialYear,
      metadata: { currentMonthTotal, avgMonthly, ratio, multiplier, historicalMonths: histData.count },
    });
  }
}

// ─────────────────────────────────────────────────────────
// RULE 5: BUDGET DEVIATION
// Actual expenditure deviates significantly from the
// expected spend rate at this point in the FY
// ─────────────────────────────────────────────────────────
async function checkBudgetDeviation(budget) {
  const fyProgress = getFYProgress(budget.financialYear) / 100;
  if (fyProgress <= 0) return;

  const expectedSpend = budget.allocatedAmount * fyProgress;
  const actualSpend = budget.utilizedAmount;

  if (expectedSpend === 0) return;
  const deviationPct = parseFloat((((actualSpend - expectedSpend) / expectedSpend) * 100).toFixed(2));

  // Flag significant positive deviation (spending much faster than expected)
  if (deviationPct > 30) {
    const existing = await alertExists(budget._id, 'BUDGET_DEVIATION', budget.financialYear);
    if (!existing) {
      await createAlert({
        departmentId: budget.departmentId,
        budgetId: budget._id,
        type: 'BUDGET_DEVIATION',
        severity: deviationPct > 60 ? 'HIGH' : 'MEDIUM',
        message: `Budget "${budget.title}" shows significant deviation. Actual spend ₹${formatCurrency(actualSpend)} is ${deviationPct}% above expected ₹${formatCurrency(expectedSpend)} at this point in the financial year.`,
        triggerValue: actualSpend,
        thresholdValue: expectedSpend,
        financialYear: budget.financialYear,
        metadata: { deviationPct, expectedSpend, actualSpend, fyProgress: fyProgress * 100 },
      });
    }
  }
}

// ─────────────────────────────────────────────────────────
// Main Monitoring Run — evaluates all active budgets
// ─────────────────────────────────────────────────────────
async function runMonitoringCycle() {
  logger.info('Monitoring Engine: Starting cycle...');
  const startTime = Date.now();

  try {
    // Load thresholds (use defaults if not configured)
    const settingsDoc = await ThresholdSettings.findOne({ key: 'GLOBAL' });
    const thresholds = settingsDoc || {
      warningThreshold: parseFloat(process.env.DEFAULT_WARNING_THRESHOLD) || 70,
      highThreshold: parseFloat(process.env.DEFAULT_HIGH_THRESHOLD) || 85,
      criticalThreshold: parseFloat(process.env.DEFAULT_CRITICAL_THRESHOLD) || 95,
      underUtilThreshold: parseFloat(process.env.DEFAULT_UNDER_UTIL_THRESHOLD) || 40,
      underUtilTimeThreshold: parseFloat(process.env.DEFAULT_UNDER_UTIL_TIME_THRESHOLD) || 70,
      spendingSpikeMultiplier: parseFloat(process.env.DEFAULT_SPIKE_MULTIPLIER) || 2.5,
    };

    const activeBudgets = await Budget.find({ status: 'ACTIVE' }).lean({ virtuals: true });
    logger.info(`Monitoring Engine: Evaluating ${activeBudgets.length} active budgets`);

    let alertsCreated = 0;
    for (const budget of activeBudgets) {
      try {
        await checkUnderUtilization(budget, thresholds);
        await checkOverspending(budget);
        await checkThresholds(budget, thresholds);
        await checkSpendingSpike(budget, thresholds);
        await checkBudgetDeviation(budget);
      } catch (err) {
        logger.error(`Monitoring error for budget ${budget._id}: ${err.message}`);
      }
    }

    const elapsed = Date.now() - startTime;
    logger.info(`Monitoring Engine: Cycle complete in ${elapsed}ms. Active budgets evaluated: ${activeBudgets.length}`);
    return { evaluated: activeBudgets.length, elapsed };
  } catch (err) {
    logger.error(`Monitoring Engine: Fatal error — ${err.message}`);
    throw err;
  }
}

// ─────────────────────────────────────────────────────────
// Real-time trigger: called after expenditure is approved
// Only re-evaluates the specific budget to avoid full scan
// ─────────────────────────────────────────────────────────
async function evaluateBudget(budgetId) {
  const budget = await Budget.findById(budgetId).lean({ virtuals: true });
  if (!budget || budget.status !== 'ACTIVE') return;

  const settingsDoc = await ThresholdSettings.findOne({ key: 'GLOBAL' });
  const thresholds = settingsDoc || {
    warningThreshold: 70, highThreshold: 85, criticalThreshold: 95,
    underUtilThreshold: 40, underUtilTimeThreshold: 70, spendingSpikeMultiplier: 2.5,
  };

  await checkOverspending(budget);
  await checkThresholds(budget, thresholds);
  await checkBudgetDeviation(budget);
  logger.debug(`Budget ${budgetId} evaluated after expenditure approval`);
}

// ─────────────────────────────────────────────────────────
// Cron scheduler
// ─────────────────────────────────────────────────────────
function startScheduler() {
  const cronExp = process.env.MONITORING_CRON || '0 * * * *'; // hourly by default
  cron.schedule(cronExp, () => {
    runMonitoringCycle().catch(err => logger.error(`Scheduled monitoring failed: ${err.message}`));
  });
  logger.info(`Monitoring Engine scheduled: "${cronExp}"`);
}

// ─────────────────────────────────────────────────────────
// Utility
// ─────────────────────────────────────────────────────────
function formatCurrency(amount) {
  if (typeof amount !== 'number') return '0';
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

module.exports = { runMonitoringCycle, evaluateBudget, startScheduler, getFYProgress };
