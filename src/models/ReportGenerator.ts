import { ROIInputs, ROIResults, ExecutiveSummary } from './DataTypes';
import { ROICalculator } from './ROICalculator';
import { FormattingUtils } from '../utils/formatting';

const currency = FormattingUtils.formatCurrency;
const percent = FormattingUtils.formatPercentage;

export class ReportGenerator {
  static generateExecutiveSummary(inputs: ROIInputs, results: ROIResults): ExecutiveSummary {
    const { basicInfo, efficiencyGains, qualityImprovements, otherBenefits } = inputs;
    const { initialInvestmentTotal, annualSavings, paybackPeriodMonths, roi, roi3Year, netAnnualBenefit } = results;

    return {
      proposal: `${basicInfo.productName}の導入目的は「${basicInfo.purpose}」です。入力した条件での年間純便益は${currency(netAnnualBenefit)}です。`,
      keyMetrics: {
        initialInvestment: initialInvestmentTotal,
        annualSavings,
        paybackPeriod: paybackPeriodMonths,
        roi,
        roi3Year
      },
      strategicValue: {
        competitiveAdvantage: `自動化率を${percent(efficiencyGains.automationPercentage)}と仮定しました。競争優位性は金額に含めていません。`,
        scalability: `事業拡大による年間の便益を${currency(otherBenefits.scalabilityImprovement)}と見積もっています。`,
        riskReduction: `エラーを${percent(qualityImprovements.errorReduction)}、手戻りを${percent(qualityImprovements.reworkReduction)}減らす想定です。`
      },
      recommendedAction: this.generateRecommendedAction(results),
      fullReport: this.generateFullReport(inputs, results)
    };
  }

  private static generateRecommendedAction(results: ROIResults): string {
    if (results.netAnnualBenefit <= 0) {
      return '年間便益が運用費を上回りません。月額利用料と削減できる工数を再検討してください。';
    }
    if (results.npv <= 0) {
      return '分析期間内の純便益を現在価値に直すと、初期投資額を上回りません。導入費と便益の見積もりを再検討してください。';
    }
    return '削減した工数を実際に費用削減に結び付けられるか、試験導入で確認してください。';
  }

  private static describePayback(results: ROIResults, years: number): string {
    const { initialInvestmentTotal, paybackPeriodMonths, netAnnualBenefit } = results;
    if (initialInvestmentTotal === 0) return '回収不要（初期投資額が0円のため、ROIとIRRは算出不可）';
    if (netAnnualBenefit <= 0) return '回収不可（年間純便益が0円以下のため、投資回収が見込めません。IRRは算出不可）';

    const period = FormattingUtils.formatMonths(paybackPeriodMonths);
    return results.cumulativeSavings[years - 1] < 0 ? `${period}（分析期間外も同じ条件が続く場合）` : period;
  }

  private static generateFullReport(inputs: ROIInputs, results: ROIResults): string {
    const { basicInfo, humanResources, businessMetrics, efficiencyGains, qualityImprovements, otherBenefits } = inputs;
    const { initialInvestment, operationalCosts } = inputs;
    const years = basicInfo.analysisYears;
    const laborCost = humanResources.employeeCount * humanResources.averageHourlyWage * humanResources.annualHours;
    const laborReductionRate = ROICalculator.combineReductionRates([
      efficiencyGains.personnelReduction,
      efficiencyGains.workHourReduction,
      efficiencyGains.automationPercentage
    ]) * 100;
    const { initialInvestmentTotal, annualCostSavings, annualOtherBenefits, annualSavings, annualOperationalCost,
      netAnnualBenefit, roi, roi3Year, roi5Year, npv, irr, costComparison, cumulativeSavings, discountRate } = results;
    const annualRows = cumulativeSavings.map((value, index) =>
      `| ${index + 1}年末 | ${currency(netAnnualBenefit)} | ${currency(value)} |`
    ).join('\n');

    return `# ${basicInfo.productName} 導入ROI分析レポート

導入目的は「${basicInfo.purpose}」です。以下は入力した条件が${years}年間続くと仮定した試算です。

## ${years}年間の試算

- 初期投資額 ${currency(initialInvestmentTotal)}
- 年間純便益 ${currency(netAnnualBenefit)}
- 単純回収期間 ${this.describePayback(results, years)}
- 期間ROI ${percent(roi, 2)}
- 正味現在価値（NPV） ${currency(npv)}
- 内部収益率（IRR） ${percent(irr)}

${this.generateRecommendedAction(results)}

## 年間純便益の内訳

- 現在の年間費用 ${currency(costComparison.current)}（うち人件費 ${currency(laborCost)}）
- 効率化と品質改善による年間費用の削減額 ${currency(annualCostSavings)}
- 導入後の年間費用 ${currency(costComparison.withSolution)}（年間運用費 ${currency(annualOperationalCost)} を含む）
- 年間費用の差額（現在 − 導入後） ${currency(costComparison.savings)}
- その他の年間便益 ${currency(annualOtherBenefits)}（機会損失の削減 ${currency(otherBenefits.opportunityLossReduction)}、事業拡大 ${currency(otherBenefits.scalabilityImprovement)}）
- 年間便益 ${currency(annualSavings)}。ここから年間運用費を引いた額が年間純便益です。

## 累積効果（割引前）

| 時点 | 当期の収支 | 累積効果 |
| --- | ---: | ---: |
| 導入時 | ${currency(-initialInvestmentTotal)} | ${currency(-initialInvestmentTotal)} |
${annualRows}

## 計算の前提

- 初期投資は導入費${currency(initialInvestment.systemCost)}、カスタマイズ費${currency(initialInvestment.customizationCost)}、移行費${currency(initialInvestment.migrationCost)}、設定費${currency(initialInvestment.setupCost)}の合計です。
- 年間運用費は月額利用料${currency(operationalCosts.monthlySubscription)} × 12に、年額の保守費${currency(operationalCosts.maintenanceCost)}、サポート費${currency(operationalCosts.supportCost)}、追加機能費${currency(operationalCosts.additionalFeatureCost)}を加えます。
- 人件費は${humanResources.employeeCount}名 × 時給${currency(humanResources.averageHourlyWage)} × 1人あたり年${humanResources.annualHours}時間です。
- 人員削減率${percent(efficiencyGains.personnelReduction)}、労働時間削減率${percent(efficiencyGains.workHourReduction)}、自動化率${percent(efficiencyGains.automationPercentage)}を残りの人件費に順に適用します。合成削減率は${percent(laborReductionRate)}です。
- エラー率${percent(businessMetrics.errorRate)} × 削減率${percent(qualityImprovements.errorReduction)}と、手戻り率${percent(businessMetrics.reworkRate)} × 削減率${percent(qualityImprovements.reworkReduction)}を現状の人件費に掛けます。効率化と品質改善の対象は重複しないと仮定し、合計を人件費までに制限します。
- 月間取引件数${FormattingUtils.formatNumber(businessMetrics.monthlyTransactions)}件、平均処理時間${businessMetrics.avgProcessingTimeMinutes}分、顧客満足度の向上率${percent(qualityImprovements.customerSatisfactionIncrease)}、競争優位性の年間価値${currency(otherBenefits.competitiveAdvantage)}は参考情報です。便益には加算しません。
- 単純回収期間は年間純便益が毎月均等に発生すると仮定し、1ヶ月以上は月単位で切り上げます。
- ROIは割引前の累積効果を初期投資額で割った比率です。同じ条件なら3年間で${percent(roi3Year)}、5年間で${percent(roi5Year)}です。
- NPVは導入時に初期投資額を支払い、毎年末の純便益を年${percent(discountRate * 100, 0)}で割り引きます。IRRは同じ収支でNPVが0円になる年率です。
`;
  }
}
