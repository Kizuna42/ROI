import { useState } from 'react';
import type { ROIInputs } from '../models/DataTypes';
import { ROICalculator, sensitivityParameters } from '../models/ROICalculator';
import { FormattingUtils as fmt } from '../utils/formatting';

const adjustments = ['−30%', '−15%', '基準', '+15%', '+30%'];

export default function SensitivityAnalysis({ inputs }: { inputs: ROIInputs }) {
  const [selection, setSelection] = useState(0);
  const { parameter, label, values, results } = ROICalculator.calculateSensitivityRow(
    inputs, sensitivityParameters[selection],
  );
  const amount = (n: number) => {
    if (parameter === 'employeeCount') return fmt.formatNumber(n) + '人';
    if (parameter === 'automationPercentage' || parameter === 'errorReduction') return fmt.formatPercentage(n, 2);
    return fmt.formatCurrency(n);
  };
  const base = results[2];
  return (
    <section className="panel card sensitivity">
      <h2>条件が変わると、どれだけ変わる？</h2>
      <p>他の条件を固定して、1項目だけを基準値の70〜130%に変えて比較します。</p>
      <label>変える項目
        <select value={selection} onChange={e => setSelection(Number(e.target.value))}>
          {sensitivityParameters.map((row, i) => <option value={i} key={row.parameter}>{row.label}</option>)}
        </select>
      </label>
      <table>
        <caption className="sr">{label}と{inputs.basicInfo.analysisYears}年間のROIの関係</caption>
        <thead><tr><th>変化率</th><th>{label}</th><th>期間ROI</th><th>回収期間</th></tr></thead>
        <tbody>{results.map((r, i) => {
          const delta = r.roi - base.roi;
          const tone = delta < -0.005 ? 'negative' : delta > 0.005 ? 'positive' : '';
          return (
            <tr key={i} className={i === 2 ? 'reference' : ''}>
              <th scope="row">{adjustments[i]}</th><td>{amount(values[i])}</td>
              <td className={tone}>{fmt.formatPercentage(r.roi, 2)}</td>
              <td>{fmt.formatMonths(r.paybackPeriodMonths)}</td>
            </tr>
          );
        })}</tbody>
      </table>
      <p className="caption">変化率は入力値に対する比率です。割合は100%まで、人数は1人以上の整数です。基準値が0なら各行とも0です。</p>
      <h3>年間純便益の幅</h3>
      <p>{fmt.formatCurrency(Math.min(...results.map(r => r.netAnnualBenefit)))} 〜 {fmt.formatCurrency(Math.max(...results.map(r => r.netAnnualBenefit)))}</p>
    </section>
  );
}
