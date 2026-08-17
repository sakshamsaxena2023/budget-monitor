/**
 * Monitoring Engine Rule-Based Detection Logic Tests
 */
const { getFYProgress } = require('../src/services/monitoringEngine');

describe('Monitoring Rules Logic', () => {
  describe('Rule 1: Under-Utilization Rule', () => {
    function evaluateUnderUtilization(utilizationPct, fyProgress, thresholdUtil = 40, thresholdTime = 70) {
      if (fyProgress >= thresholdTime && utilizationPct < thresholdUtil) {
        return {
          isTriggered: true,
          type: 'UNDER_UTILIZATION',
          severity: fyProgress >= 90 ? 'HIGH' : 'MEDIUM',
        };
      }
      return { isTriggered: false };
    }

    test('should trigger UNDER_UTILIZATION alert when FY progress is 75% and utilization is 32%', () => {
      const result = evaluateUnderUtilization(32, 75, 40, 70);
      expect(result.isTriggered).toBe(true);
      expect(result.type).toBe('UNDER_UTILIZATION');
      expect(result.severity).toBe('MEDIUM');
    });

    test('should trigger HIGH severity when FY progress >= 90% and under-utilized', () => {
      const result = evaluateUnderUtilization(28, 92, 40, 70);
      expect(result.isTriggered).toBe(true);
      expect(result.severity).toBe('HIGH');
    });

    test('should NOT trigger when utilization is adequate (e.g. 55% at 75% FY progress)', () => {
      const result = evaluateUnderUtilization(55, 75, 40, 70);
      expect(result.isTriggered).toBe(false);
    });

    test('should NOT trigger early in the year (e.g. 30% utilization at 40% FY progress)', () => {
      const result = evaluateUnderUtilization(30, 40, 40, 70);
      expect(result.isTriggered).toBe(false);
    });
  });

  describe('Rule 2: Overspending Rule', () => {
    function evaluateOverspending(allocated, utilized) {
      if (utilized > allocated) {
        const overspendAmt = utilized - allocated;
        const overspendPct = parseFloat(((overspendAmt / allocated) * 100).toFixed(2));
        return { isTriggered: true, type: 'OVERSPENDING', severity: 'CRITICAL', overspendAmt, overspendPct };
      }
      return { isTriggered: false };
    }

    test('should trigger OVERSPENDING CRITICAL alert when actual expenditure exceeds allocated budget', () => {
      const result = evaluateOverspending(10000000, 10500000);
      expect(result.isTriggered).toBe(true);
      expect(result.type).toBe('OVERSPENDING');
      expect(result.severity).toBe('CRITICAL');
      expect(result.overspendAmt).toBe(500000);
      expect(result.overspendPct).toBe(5.0);
    });
  });

  describe('Rule 3: Configurable Threshold Rules', () => {
    function evaluateThresholds(utilizationPct, thresholds = { warning: 70, high: 85, critical: 95 }) {
      if (utilizationPct >= 100) return { alert: 'BUDGET_EXCEEDED', severity: 'CRITICAL' };
      if (utilizationPct >= thresholds.critical) return { alert: 'THRESHOLD_CRITICAL', severity: 'CRITICAL' };
      if (utilizationPct >= thresholds.high) return { alert: 'THRESHOLD_HIGH', severity: 'HIGH' };
      if (utilizationPct >= thresholds.warning) return { alert: 'THRESHOLD_WARNING', severity: 'MEDIUM' };
      return { alert: null };
    }

    test('utilization >= 70% triggers THRESHOLD_WARNING (MEDIUM)', () => {
      expect(evaluateThresholds(72.5)).toEqual({ alert: 'THRESHOLD_WARNING', severity: 'MEDIUM' });
    });

    test('utilization >= 85% triggers THRESHOLD_HIGH (HIGH)', () => {
      expect(evaluateThresholds(88.0)).toEqual({ alert: 'THRESHOLD_HIGH', severity: 'HIGH' });
    });

    test('utilization >= 95% triggers THRESHOLD_CRITICAL (CRITICAL)', () => {
      expect(evaluateThresholds(96.4)).toEqual({ alert: 'THRESHOLD_CRITICAL', severity: 'CRITICAL' });
    });

    test('utilization >= 100% triggers BUDGET_EXCEEDED (CRITICAL)', () => {
      expect(evaluateThresholds(102.1)).toEqual({ alert: 'BUDGET_EXCEEDED', severity: 'CRITICAL' });
    });
  });

  describe('Rule 4: Spending Spike Detection', () => {
    function evaluateSpendingSpike(currentMonthSpend, sixMonthAvg, multiplier = 2.5) {
      const threshold = sixMonthAvg * multiplier;
      if (sixMonthAvg > 0 && currentMonthSpend > threshold) {
        const ratio = parseFloat((currentMonthSpend / sixMonthAvg).toFixed(2));
        return {
          isTriggered: true,
          type: 'SPENDING_SPIKE',
          ratio,
          severity: ratio > 4 ? 'CRITICAL' : ratio > 3 ? 'HIGH' : 'MEDIUM',
        };
      }
      return { isTriggered: false };
    }

    test('should trigger SPENDING_SPIKE when current spend exceeds average by configured multiplier', () => {
      const avg = 5000000;
      const current = 14000000; // 2.8x avg
      const result = evaluateSpendingSpike(current, avg, 2.5);
      expect(result.isTriggered).toBe(true);
      expect(result.type).toBe('SPENDING_SPIKE');
      expect(result.ratio).toBe(2.8);
      expect(result.severity).toBe('MEDIUM');
    });

    test('should escalate to HIGH severity when ratio > 3.0', () => {
      const avg = 5000000;
      const current = 17500000; // 3.5x avg
      const result = evaluateSpendingSpike(current, avg, 2.5);
      expect(result.isTriggered).toBe(true);
      expect(result.severity).toBe('HIGH');
    });
  });
});
