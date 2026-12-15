import { Printer } from 'lucide-react';
import type { ROIInputs, ROIResults } from '../models/DataTypes';
import { ReportGenerator } from '../models/ReportGenerator';
import { toExport } from '../models/scenario';
import { FormattingUtils as fmt } from '../utils/formatting';

export default function Report({ inputs, results: r }: { inputs: ROIInputs; results: ROIResults }) {
  const { basicInfo: info, humanResources: people, operationalCosts: costs, efficiencyGains: gain } = inputs;
  const { recommendedAction } = ReportGenerator.generateExecutiveSummary(inputs, r);
  const final = r.cumulativeSavings[info.analysisYears - 1];
  return (
    <article className="panel card report">
      <div className="card-head">
        <h2>{info.productName}</h2>
        <button className="inline" onClick={() => window.print()}><Printer/>印刷</button>
      </div>
      <p>{info.purpose}</p>
      <p>初期投資は{fmt.formatCurrency(r.initialInvestmentTotal)}です。同じ条件が続く場合、
        {info.analysisYears}年後の累積収支は<strong>{fmt.formatCurrency(final)}</strong>です。</p>
      <p className="advice">{recommendedAction}</p>
      <h3>年間純便益の内訳</h3>
      <dl className="lines">
        <div><dt>効率化と品質改善による削減額</dt><dd>{fmt.formatCurrency(r.annualCostSavings)}</dd></div>
        <div><dt>その他の便益</dt><dd>{fmt.formatCurrency(r.annualOtherBenefits)}</dd></div>
        <div><dt>運用費</dt><dd>{fmt.formatCurrency(-r.annualOperationalCost)}</dd></div>
        <div><dt>差し引き</dt><dd>{fmt.formatCurrency(r.netAnnualBenefit)}</dd></div>
      </dl>
      <h3>前提と投資指標</h3>
      <p>対象業務は{people.employeeCount}人が1人あたり月{people.monthlyHours}時間担当し、平均時給は
        {fmt.formatCurrency(people.averageHourlyWage)}です。月額利用料は{fmt.formatCurrency(costs.monthlySubscription)}、
        自動化率は{gain.automationPercentage}%と仮定しています。</p>
      <p>年{fmt.formatPercentage(r.discountRate * 100, 0)}で割り引いた正味現在価値は{fmt.formatCurrency(r.npv)}、
        内部収益率は{fmt.formatPercentage(r.irr)}です。</p>
      <details>
        <summary>保存用のMarkdownを確認</summary>
        <pre>{toExport(inputs, r)}</pre>
      </details>
    </article>
  );
}
