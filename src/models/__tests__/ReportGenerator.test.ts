import { describe, expect, it } from 'vitest';
import { ROICalculator } from '../ROICalculator';
import { ReportGenerator } from '../ReportGenerator';
import { createInputs } from '../../test/fixtures';

describe('ReportGenerator', () => {
  it('does not claim a payback period when the investment is never recovered', () => {
    const inputs = createInputs({
      efficiencyGains: { personnelReduction: 0, workHourReduction: 0, automationPercentage: 0 },
      qualityImprovements: { errorReduction: 0, reworkReduction: 0 },
      otherBenefits: { opportunityLossReduction: 0, scalabilityImprovement: 0 },
    });
    const summary = ReportGenerator.generateExecutiveSummary(inputs, ROICalculator.calculate(inputs));

    expect(summary.fullReport).not.toContain('Infinity');
    expect(summary.fullReport).toContain('回収不可');
    expect(summary.fullReport).toContain('投資回収が見込めません');
    expect(summary.recommendedAction).toContain('再検討');
  });

  it('labels the 3-year ROI as 3 years regardless of the analysis period', () => {
    const inputs = createInputs({ basicInfo: { analysisYears: 5 } });
    const summary = ReportGenerator.generateExecutiveSummary(inputs, ROICalculator.calculate(inputs));

    expect(summary.fullReport).toContain('3年間で');
  });
});

describe('decision support', () => {
  it('reports an out-of-period payback and avoids recommending adoption based on a longer ROI', () => {
    const inputs = createInputs({
      basicInfo: { analysisYears: 1 },
      humanResources: { averageHourlyWage: 0 },
      otherBenefits: { opportunityLossReduction: 2_750_000, scalabilityImprovement: 0 },
    });
    const summary = ReportGenerator.generateExecutiveSummary(inputs, ROICalculator.calculate(inputs));
    expect(summary.fullReport).toContain('分析期間外');
    expect(summary.fullReport).toContain('1年6ヶ月');
    expect(summary.fullReport).toContain('-33.3%');
    expect(summary.fullReport).toContain('年末');
    expect(summary.fullReport).toContain('8%');
    expect(summary.recommendedAction).toContain('再検討');
    expect(summary.proposal).not.toContain('実現します');
  });

  it('explains why payback and returns do not apply without an initial investment', () => {
    const inputs = createInputs({
      initialInvestment: { systemCost: 0, customizationCost: 0, migrationCost: 0, setupCost: 0 },
      humanResources: { averageHourlyWage: 0 },
      otherBenefits: { opportunityLossReduction: 0, scalabilityImprovement: 0 },
    });
    const summary = ReportGenerator.generateExecutiveSummary(inputs, ROICalculator.calculate(inputs));
    expect(summary.fullReport).toContain('回収不要');
    expect(summary.fullReport).toContain('算出不可');
    expect(summary.fullReport).not.toMatch(/NaN|Infinity|実現します/);
    expect(summary.proposal).toContain('年間純便益');
  });
});

it('shows how charges recur and uses the same horizon for the summary and the cash-flow table', () => {
  const inputs = createInputs({ basicInfo: { analysisYears: 2 } });
  const results = ROICalculator.calculate(inputs);
  const summary = ReportGenerator.generateExecutiveSummary(inputs, results);
  expect(summary.fullReport).toContain(`月額利用料${ROICalculator.formatCurrency(50_000)} × 12`);
  expect(summary.fullReport).toContain('| 2年末 |');
  expect(summary.fullReport).not.toContain('| 3年末 |');
  expect(summary.keyMetrics.roi).toBe(results.roi);
});
