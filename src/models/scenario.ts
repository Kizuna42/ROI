import type { ROIInputs, ROIResults } from './DataTypes';
import { ROICalculator } from './ROICalculator';
import { ReportGenerator } from './ReportGenerator';
import { ValidationUtils } from '../utils/validation';

// An illustrative case, kept in memory only.
export const sample: ROIInputs = {
  basicInfo: { productName: '請求処理の自動化', purpose: '月末の請求書作成と確認にかかる時間を減らす', analysisYears: 3 },
  humanResources: { employeeCount: 6, averageHourlyWage: 2400, monthlyHours: 30, annualHours: 360 },
  businessMetrics: { monthlyTransactions: 600, avgProcessingTimeMinutes: 18, errorRate: 4, reworkRate: 2 },
  additionalCosts: { recruitmentCost: 0, trainingCost: 0, managementCost: 0, otherIndirectCosts: 0 },
  initialInvestment: { systemCost: 1800000, customizationCost: 300000, migrationCost: 200000, setupCost: 100000 },
  operationalCosts: { monthlySubscription: 60000, maintenanceCost: 120000, supportCost: 0, additionalFeatureCost: 0 },
  efficiencyGains: { personnelReduction: 0, workHourReduction: 10, automationPercentage: 35 },
  qualityImprovements: { errorReduction: 50, reworkReduction: 50, customerSatisfactionIncrease: 0 },
  otherBenefits: { opportunityLossReduction: 0, scalabilityImprovement: 0, competitiveAdvantage: 0 },
};

export function calculateScenario(raw: ROIInputs) {
  const inputs = { ...raw, humanResources: { ...raw.humanResources, annualHours: raw.humanResources.monthlyHours * 12 } };
  const errors = ValidationUtils.validateROIInputs(inputs).filter(e => e.field !== 'humanResources.annualHours');
  if (inputs.humanResources.monthlyHours > 744) {
    errors.push({ field: 'humanResources.monthlyHours', message: '月の上限は1人あたり744時間です' });
  }
  if (!Number.isInteger(inputs.businessMetrics.monthlyTransactions)) {
    errors.push({ field: 'businessMetrics.monthlyTransactions', message: '件数は整数で入力してください' });
  }
  if (errors.length) return { inputs, results: null, errors };
  const results = ROICalculator.calculate(inputs);
  const amounts = [results.initialInvestmentTotal, results.annualSavings, results.annualOperationalCost,
    results.costComparison.current, results.costComparison.withSolution, results.npv, ...results.cumulativeSavings];
  if (amounts.some(n => !Number.isFinite(n) || Math.abs(n) > Number.MAX_SAFE_INTEGER)) {
    errors.push({ field: 'total', message: '試算できる金額を超えました。人数や費用の桁を確認してください。' });
    return { inputs, results: null, errors };
  }
  return { inputs, results, errors };
}

export function seriesAtMonth(results: ROIResults, month: number) {
  if (month === 0) return -results.initialInvestmentTotal;
  if (month % 12 === 0) return results.cumulativeSavings[month / 12 - 1];
  return results.netAnnualBenefit * month / 12 - results.initialInvestmentTotal;
}

function markdownText(text: string) {
  return text.replace(/[\r\n\u2028\u2029]+/g, ' ').replace(/&/g, '&amp;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/[\\[\]()!*_`#|~]/g, '\\$&');
}

export function toExport(inputs: ROIInputs, results: ROIResults) {
  const { productName, purpose } = inputs.basicInfo;
  const basicInfo = { ...inputs.basicInfo, productName: markdownText(productName), purpose: markdownText(purpose) };
  return ReportGenerator.generateExecutiveSummary({ ...inputs, basicInfo }, results).fullReport;
}
