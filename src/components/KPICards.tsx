import { Clock3, Coins, ChartNoAxesCombined } from 'lucide-react';
import type { ROIResults } from '../models/DataTypes';
import { FormattingUtils as fmt } from '../utils/formatting';

export default function KPICards({ results: r, years }: { results: ROIResults; years: number }) {
  const outside = r.netAnnualBenefit > 0 && r.cumulativeSavings[years - 1] < 0;
  return (
    <dl className="kpis panel">
      <div>
        <dt><ChartNoAxesCombined/>{years}年間のROI</dt>
        <dd className={r.roi < 0 ? 'negative' : 'accent'}>{fmt.formatPercentage(r.roi, 2)}</dd>
        <dd className={r.initialInvestmentTotal ? 'caption' : 'caption show-note'}>{r.initialInvestmentTotal === 0 ? '初期投資が0円のため' : '初期投資 ' + fmt.formatCurrency(r.initialInvestmentTotal)}</dd>
      </div>
      <div>
        <dt><Clock3/>投資回収期間</dt>
        <dd>{fmt.formatMonths(r.paybackPeriodMonths)}</dd>
        <dd className={r.initialInvestmentTotal === 0 || outside || r.netAnnualBenefit <= 0 ? 'caption show-note' : 'caption'}>{r.initialInvestmentTotal === 0 ? '初期投資が0円のため' : outside ? '分析期間外も同条件の場合' : r.netAnnualBenefit <= 0 ? '純便益が0円以下' : '毎月均等に効果が出る場合'}</dd>
      </div>
      <div>
        <dt><Coins/>年間純便益</dt>
        <dd className={r.netAnnualBenefit < 0 ? 'negative' : ''}>{fmt.formatCurrency(r.netAnnualBenefit)}</dd>
        <dd className="caption">運用費 {fmt.formatCurrency(r.annualOperationalCost)} を控除</dd>
      </div>
    </dl>
  );
}
