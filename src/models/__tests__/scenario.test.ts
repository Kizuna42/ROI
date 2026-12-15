import { describe, expect, it } from 'vitest';
import { calculateScenario, sample, seriesAtMonth, toExport } from '../scenario';
import { ReportGenerator } from '../ReportGenerator';

describe('Interactive estimate', () => {
  it('uses the monthly hours and all quoted costs once', () => {
    const { results, inputs } = calculateScenario(sample);
    expect(inputs.humanResources.annualHours).toBe(360);
    expect(results?.initialInvestmentTotal).toBe(2400000);
    expect(results?.netAnnualBenefit).toBeCloseTo(1466880);
    expect(results?.roi).toBeCloseTo(83.36);
    expect(results?.cumulativeSavings[2]).toBeCloseTo(2000640);
    expect(seriesAtMonth(results!, 0)).toBe(-2400000);
    expect(seriesAtMonth(results!, 36)).toBeCloseTo(2000640);
    expect(seriesAtMonth(results!, 19)).toBeLessThan(0);
    expect(seriesAtMonth(results!, 20)).toBeGreaterThan(0);
  });
  it('a 15% higher subscription lowers the annual benefit by 108,000 yen', () => {
    const { results } = calculateScenario({ ...sample, operationalCosts: {
      ...sample.operationalCosts, monthlySubscription: 69000,
    } });
    expect(results?.netAnnualBenefit).toBeCloseTo(1358880);
    expect(results?.roi).toBeCloseTo(69.86);
  });
  it('never shows a stale result or exposes the hidden annual field', () => {
    const shown = calculateScenario({ ...sample, humanResources: {
      ...sample.humanResources, monthlyHours: NaN,
    } });
    expect(shown.errors.map(e => e.field)).toEqual(['humanResources.monthlyHours']);
    expect(shown.results).toBeNull();
  });
  it('rejects hours beyond a calendar month and unsafe derived amounts', () => {
    for (const humanResources of [{ monthlyHours: 745 }, { averageHourlyWage: 1e14 }]) {
      const shown = calculateScenario({ ...sample, humanResources: { ...sample.humanResources, ...humanResources } });
      expect(shown.errors.length).toBeGreaterThan(0);
      expect(shown.results).toBeNull();
    }
  });
  it('treats the project name and purpose as text in the Markdown document', () => {
    const { inputs, results } = calculateScenario({ ...sample, basicInfo: {
      productName: 'A <tag> & B', purpose: '![r](https://example.test)\n# B', analysisYears: 4,
    } });
    const doc = toExport(inputs, results!);
    expect(doc).not.toContain('<tag>');
    expect(doc).not.toContain('![r](');
    expect(doc).not.toContain('\n# B');
    expect(doc).toContain('4年間');
    expect(ReportGenerator.generateExecutiveSummary(inputs, results!).proposal).toContain('A <tag> & B');
  });
});
