import { useState } from 'react';
import { ChartLine, Table2 } from 'lucide-react';
import type { ROIResults } from '../models/DataTypes';
import { FormattingUtils as fmt } from '../utils/formatting';
import { seriesAtMonth } from '../models/scenario';

const money = fmt.formatCurrency;
const tickFormat = new Intl.NumberFormat('ja-JP', { notation: 'compact', maximumSignificantDigits: 3 });
const monthLabel = (month: number) => month === 0 ? '導入時' : month + 'か月後';

function Projection({ results: r }: { results: ROIResults }) {
  const [cursor, setCursor] = useState<number | null>(null);
  const duration = r.monthlySavings.length;
  const month = Math.min(cursor ?? duration, duration);
  const start = seriesAtMonth(r, 0);
  const end = seriesAtMonth(r, duration);
  const low = Math.min(start, end, 0);
  const high = Math.max(start, end, 0);
  const raw = (high - low || 4) / 4;
  const unit = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(n => n * unit >= raw) ?? 10) * unit;
  const min = low === high ? -2 : Math.floor(low / step);
  const max = low === high ? 2 : Math.ceil(high / step);
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => (max - i) * step);
  const y = (amount: number) => (max - amount / step) * 100 / (max - min);
  const x = (m: number) => m * 100 / duration;
  const line = 'M 0 ' + y(start) + ' L 100 ' + y(end);
  const fill = line + ' L 100 100 L 0 100 Z';
  const breaksEven = start < 0 && end >= 0;
  const position = x(r.paybackPeriodMonths);
  const focusAmount = seriesAtMonth(r, month);
  const interval = duration <= 24 ? duration / 4 : Math.ceil(duration / 48) * 12;
  const marks = Array.from({ length: Math.ceil(duration / interval) }, (_, i) => i * interval)
    .filter(m => m <= duration * 0.84).concat(duration);
  return (
    <>
      <div className="graph-label">
        <span><i className="dot"/>累積収支（円）</span>
        <output htmlFor="cursor">{monthLabel(month)} <strong>{money(focusAmount)}</strong></output>
      </div>
      <div className="plot">
        {ticks.map(tick => <div className={'rule' + (tick === 0 ? ' zero' : '')}
          key={tick} style={{ top: y(tick) + '%' }}><span>{tickFormat.format(tick)}</span></div>)}
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <linearGradient id="cash" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#3155e0" stopOpacity=".2"/>
              <stop offset="1" stopColor="#3155e0" stopOpacity=".012"/>
            </linearGradient>
          </defs>
          <path d={fill} fill="url(#cash)" />
          <path d={line} fill="none" stroke="#3154df" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        </svg>
        {breaksEven && <div className="payback" style={{ left: position + '%' }}>
          <span style={{ top: y(0) + '%' }} />
          <b className={position > 75 ? 'near-end' : position < 25 ? 'near-start' : ''}>回収 {fmt.formatMonths(r.paybackPeriodMonths)}</b>
        </div>}
        <div className="cursor" style={{ left: x(month) + '%', top: y(focusAmount) + '%' }} />
        {marks.map(m => <span className="axis" key={m} style={{ left: x(m) + '%' }}>
          {m === 0 ? '導入時' : duration > 24 ? m / 12 + '年' : m + 'か月'}
        </span>)}
        <input id="cursor" type="range" min="0" max={duration} step="1" value={month}
          aria-label="累積収支を確認する時点" aria-valuetext={monthLabel(month) + ' ' + money(focusAmount)}
          onChange={e => setCursor(e.target.valueAsNumber)} />
      </div>
      <p className="chart-note">グラフをタップ、または左右の矢印キーで月ごとの収支を確認できます。</p>
    </>
  );
}

export default function CumulativeEffectGraph({ results: r }: { results: ROIResults }) {
  const [table, setTable] = useState(false);
  const years = r.cumulativeSavings.length;
  return (
    <section className="panel card trend" aria-labelledby="cash-title">
      <div className="card-head">
        <h2 id="cash-title">投資回収の推移</h2>
        <div className="toggle" role="group" aria-label="推移の表示形式">
          <button aria-pressed={!table} onClick={() => setTable(false)}><ChartLine/>グラフ</button>
          <button aria-pressed={table} onClick={() => setTable(true)}><Table2/>表</button>
        </div>
      </div>
      {table ? <table className="cash-table">
        <caption className="sr">年ごとの収支と累積収支。単位は円</caption>
        <thead><tr><th>時点</th><th>当期収支</th><th>累積収支</th></tr></thead>
        <tbody>{[-r.initialInvestmentTotal, ...r.cumulativeSavings].map((value, i) => (
          <tr key={i}><th scope="row">{i ? i + '年末' : '導入時'}</th><td>{money(i ? r.netAnnualBenefit : value)}</td><td>{money(value)}</td></tr>
        ))}</tbody>
      </table> : <Projection key={years} results={r}/>}
    </section>
  );
}
