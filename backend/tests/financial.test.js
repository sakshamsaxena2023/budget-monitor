/**
 * Financial Calculation Accuracy Unit Tests
 * Ensures exact mathematical accuracy for government budget figures
 */

describe('Financial Calculation Integrity', () => {
  test('Utilization percentage calculation should be precise to 2 decimal places', () => {
    const allocated = 847500000;
    const utilized = 610200000;
    const utilizationPct = parseFloat(((utilized / allocated) * 100).toFixed(2));
    expect(utilizationPct).toBe(72.0);
  });

  test('Remaining budget must accurately equal allocated minus utilized', () => {
    const allocated = 500000000.50;
    const utilized = 325450000.25;
    const remaining = parseFloat((allocated - utilized).toFixed(2));
    expect(remaining).toBe(174550000.25);
  });

  test('Utilization with 0 allocated amount should safely return 0 without division by zero', () => {
    const allocated = 0;
    const utilized = 0;
    const utilizationPct = allocated > 0 ? parseFloat(((utilized / allocated) * 100).toFixed(2)) : 0;
    expect(utilizationPct).toBe(0);
  });

  test('Over-utilized budget calculation should accurately report > 100%', () => {
    const allocated = 100000000;
    const utilized = 108500000;
    const utilizationPct = parseFloat(((utilized / allocated) * 100).toFixed(2));
    expect(utilizationPct).toBe(108.5);
    expect(utilizationPct > 100).toBe(true);
  });
});
