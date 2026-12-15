import type { ROIResults } from '../models/DataTypes';
import { FormattingUtils as fmt } from '../utils/formatting';

const money = fmt.formatCurrency;
export default function CostComparisonChart({ results: r }: { results: ROIResults }) {
  const { current, withSolution, savings } = r.costComparison;
  const max = Math.max(current, withSolution, 1);
  return (
    <div className="breakdown">
      <section className="panel card bars">
        <h2>年間費用の比較</h2>
        {([['導入前', current], ['導入後', withSolution]] as const).map(([label, value]) => (
          <div className="bar" key={label}>
            <div><span>{label}</span><strong>{money(value)}</strong></div>
            <div className="track"><span style={{ width: (value / max * 100) + '%' }}/></div>
          </div>
        ))}
        <p className="caption">年間で {money(Math.abs(savings))} {savings < 0 ? '増加' : '削減'}。初期費用と間接的な便益は含みません。</p>
      </section>
      <section className="panel card">
        <h2>投資指標</h2>
        <dl className="lines">
          <div><dt>正味現在価値（NPV）</dt><dd>{money(r.npv)}</dd></div>
          <div><dt>内部収益率（IRR）</dt><dd>{fmt.formatPercentage(r.irr)}</dd></div>
          <div><dt>その他の年間便益</dt><dd>{money(r.annualOtherBenefits)}</dd></div>
        </dl>
        <p className="caption">NPVは年{fmt.formatPercentage(r.discountRate * 100, 0)}で年末の純便益を割り引きます。</p>
      </section>
    </div>
  );
}
