import { ROIInputs, ROIResults } from './DataTypes';
import { FormattingUtils } from '../utils/formatting';

export const sensitivityParameters = [
  { section: 'operationalCosts', parameter: 'monthlySubscription', label: '月額利用料' },
  { section: 'initialInvestment', parameter: 'systemCost', label: 'システム導入費' },
  { section: 'efficiencyGains', parameter: 'automationPercentage', label: '自動化率' },
  { section: 'qualityImprovements', parameter: 'errorReduction', label: 'エラーの削減率' },
  { section: 'humanResources', parameter: 'employeeCount', label: '担当者数' },
] as const;

export class ROICalculator {
  private static readonly DISCOUNT_RATE = 0.08; // 8% discount rate for NPV calculations
  private static readonly MONTHS_PER_YEAR = 12;

  static calculate(inputs: ROIInputs): ROIResults {
    const {
      humanResources,
      businessMetrics,
      additionalCosts,
      initialInvestment,
      operationalCosts,
      efficiencyGains,
      qualityImprovements,
      otherBenefits,
      basicInfo
    } = inputs;

    // Calculate total initial investment
    const initialInvestmentTotal = 
      initialInvestment.systemCost +
      initialInvestment.customizationCost +
      initialInvestment.migrationCost +
      initialInvestment.setupCost;

    // Calculate annual operational costs
    const annualOperationalCost = 
      (operationalCosts.monthlySubscription * this.MONTHS_PER_YEAR) +
      operationalCosts.maintenanceCost +
      operationalCosts.supportCost +
      operationalCosts.additionalFeatureCost;

    // Calculate current annual costs
    const currentAnnualLaborCost = 
      humanResources.employeeCount * 
      humanResources.averageHourlyWage * 
      humanResources.annualHours;

    const currentAnnualAdditionalCosts = 
      additionalCosts.recruitmentCost +
      additionalCosts.trainingCost +
      additionalCosts.managementCost +
      additionalCosts.otherIndirectCosts;

    const currentTotalAnnualCost = currentAnnualLaborCost + currentAnnualAdditionalCosts;

    // Calculate savings from efficiency gains
    // 各削減率は残りの人件費に順に効くものとして乗算で合成する（単純合算すると 100% を超えうるため）
    const laborReductionRate = this.combineReductionRates([
      efficiencyGains.personnelReduction,
      efficiencyGains.workHourReduction,
      efficiencyGains.automationPercentage
    ]);
    const laborSavings = laborReductionRate * currentAnnualLaborCost;

    // Calculate savings from quality improvements
    const errorCostReduction = 
      (qualityImprovements.errorReduction / 100) * 
      (businessMetrics.errorRate / 100) * 
      currentAnnualLaborCost;

    const reworkCostReduction = 
      (qualityImprovements.reworkReduction / 100) * 
      (businessMetrics.reworkRate / 100) * 
      currentAnnualLaborCost;

    // Efficiency and quality both draw on the same payroll. Assume distinct
    // savings up to that ceiling. Opportunity gains do not reduce expenses.
    const annualCostSavings = Math.min(
      currentAnnualLaborCost,
      laborSavings + errorCostReduction + reworkCostReduction,
    );
    const annualOtherBenefits = otherBenefits.opportunityLossReduction + otherBenefits.scalabilityImprovement;
    const annualSavings = annualCostSavings + annualOtherBenefits;
    const netAnnualBenefit = this.difference(annualSavings, annualOperationalCost);

    // Payback period calculation (never recovered when the net benefit is not positive)
    const paybackPeriodMonths = this.calculatePaybackMonths(initialInvestmentTotal, netAnnualBenefit);

    // ROI calculations
    const roi = this.calculateROIPercentage(initialInvestmentTotal, netAnnualBenefit, basicInfo.analysisYears);
    const roi3Year = this.calculateROIPercentage(initialInvestmentTotal, netAnnualBenefit, 3);
    const roi5Year = this.calculateROIPercentage(initialInvestmentTotal, netAnnualBenefit, 5);

    // NPV calculation
    const npv = this.calculateNPV(initialInvestmentTotal, netAnnualBenefit, basicInfo.analysisYears);

    // IRR calculation
    const irr = this.calculateIRR(initialInvestmentTotal, netAnnualBenefit, basicInfo.analysisYears);

    // Cumulative savings over time
    const cumulativeSavings = this.calculateCumulativeSavings(
      initialInvestmentTotal,
      netAnnualBenefit,
      basicInfo.analysisYears
    );

    // Monthly savings
    const monthlySavings = this.calculateMonthlySavings(
      netAnnualBenefit,
      basicInfo.analysisYears
    );

    // Cost comparison
    const costComparison = {
      current: currentTotalAnnualCost,
      withSolution: currentAnnualLaborCost - annualCostSavings + currentAnnualAdditionalCosts + annualOperationalCost,
      savings: this.difference(annualCostSavings, annualOperationalCost)
    };

    return {
      initialInvestmentTotal,
      annualOperationalCost,
      annualCostSavings,
      annualOtherBenefits,
      annualSavings,
      discountRate: this.DISCOUNT_RATE,
      roi,
      netAnnualBenefit,
      paybackPeriodMonths,
      roi3Year,
      roi5Year,
      npv,
      irr,
      cumulativeSavings,
      monthlySavings,
      costComparison
    };
  }

  static calculateSensitivity(inputs: ROIInputs) {
    return sensitivityParameters.map(option => this.calculateSensitivityRow(inputs, option));
  }

  static calculateSensitivityRow(inputs: ROIInputs, option: typeof sensitivityParameters[number]) {
    const { section, parameter, label } = option;
    const fields: Record<string, number> = { ...inputs[section] };
    const values = [70, 85, 100, 115, 130].map(percent => {
      const base = fields[parameter];
      const value = percent === 100 ? base : base * percent / 100;
      if (parameter === 'employeeCount') return Math.max(1, Math.round(value));
      if (parameter === 'automationPercentage' || parameter === 'errorReduction') return Math.min(100, value);
      return value;
    });
    const results = values.map(value => this.calculate({
      ...inputs,
      [section]: { ...fields, [parameter]: value },
    }));
    return { parameter, label, values, results };
  }

  // Avoid subtracting a near-one product from 1 for small savings rates.
  static combineReductionRates(ratesPercent: Array<number | undefined>): number {
    return ratesPercent.reduce<number>((saved, rate) => {
      const r = typeof rate === 'number' && Number.isFinite(rate) ? Math.min(Math.max(rate, 0), 100) / 100 : 0;
      return saved + (1 - saved) * r;
    }, 0);
  }

  // Cancellation at break-even must not turn a rounding error into income.
  private static difference(a: number, b: number): number {
    const delta = a - b;
    return Math.abs(delta) <= 4 * Number.EPSILON * Math.max(Math.abs(a), Math.abs(b)) ? 0 : delta;
  }

  private static calculatePaybackMonths(initialInvestment: number, annualBenefit: number): number {
    if (initialInvestment <= 0) {
      return 0;
    }
    if (annualBenefit <= 0) {
      return Infinity;
    }
    return initialInvestment / (annualBenefit / this.MONTHS_PER_YEAR);
  }

  private static calculateROIPercentage(initialInvestment: number, annualBenefit: number, years: number): number {
    const totalBenefit = annualBenefit * years;
    const totalCost = initialInvestment;
    if (totalCost <= 0) {
      // ROI is undefined without an investment
      return NaN;
    }
    return (this.difference(totalBenefit, totalCost) / totalCost) * 100;
  }

  private static calculateNPV(initialInvestment: number, annualBenefit: number, years: number): number {
    let presentValue = 0;
    
    for (let year = 1; year <= years; year++) {
      presentValue += annualBenefit / Math.pow(1 + this.DISCOUNT_RATE, year);
    }
    
    return this.difference(presentValue, initialInvestment);
  }

  private static calculateIRR(initialInvestment: number, annualBenefit: number, years: number): number {
    // IRR only exists for a conventional cash flow (investment first, positive returns after)
    if (initialInvestment <= 0 || annualBenefit <= 0 || years < 1) {
      return NaN;
    }

    if (this.difference(annualBenefit * years, initialInvestment) === 0) return 0;

    // NPV(r) = -I + Σ B/(1+r)^t is strictly decreasing on r > -1, tends to +∞ as r → -1
    // and to -I < 0 as r → ∞, so exactly one root exists. Bracket it and use
    // Newton-Raphson, falling back to bisection whenever a step leaves the bracket.
    const npvAndDerivative = (rate: number): [number, number] => {
      let f = -initialInvestment;
      let df = 0;
      for (let year = 1; year <= years; year++) {
        const discounted = annualBenefit / Math.pow(1 + rate, year);
        f += discounted;
        df -= (year * discounted) / (1 + rate);
      }
      return [f, df];
    };

    // The present value of a perpetuity B/r bounds the finite annuity above.
    let lo = -1;
    let hi = Math.max(1, annualBenefit / initialInvestment);
    if (!Number.isFinite(hi)) return NaN;
    let irr = 0.1;
    const maxIterations = 200;

    for (let i = 0; i < maxIterations; i++) {
      const [f, df] = npvAndDerivative(irr);
      if (f === 0) {
        return irr * 100;
      }
      if (f > 0) {
        lo = irr;
      } else {
        hi = irr;
      }

      let next = irr - f / df;
      if (!Number.isFinite(next) || next <= lo || next >= hi) {
        next = lo + (hi - lo) / 2;
      }
      if (Math.abs(next - irr) <= 1e-15 * Math.max(1, Math.abs(next)) || hi - lo <= 1e-15) {
        return next > -1 ? next * 100 : NaN;
      }
      irr = next;
    }

    return NaN;
  }

  private static calculateCumulativeSavings(
    initialInvestment: number,
    annualBenefit: number,
    years: number
  ): number[] {
    const cumulative = [];
    
    for (let year = 1; year <= years; year++) {
      cumulative.push(this.difference(year * annualBenefit, initialInvestment));
    }
    
    return cumulative;
  }

  private static calculateMonthlySavings(annualBenefit: number, years: number): number[] {
    const monthlyBenefit = annualBenefit / this.MONTHS_PER_YEAR;
    const monthlySavings = [];
    
    for (let month = 1; month <= years * this.MONTHS_PER_YEAR; month++) {
      monthlySavings.push(monthlyBenefit);
    }
    
    return monthlySavings;
  }

  static formatCurrency(amount: number): string {
    return FormattingUtils.formatCurrency(amount);
  }

  static formatPercentage(value: number, decimals: number = 1): string {
    return FormattingUtils.formatPercentage(value, decimals);
  }

  static formatNumber(value: number): string {
    return new Intl.NumberFormat('ja-JP').format(value);
  }
}
