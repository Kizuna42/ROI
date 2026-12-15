import { useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { AlertCircle, ArrowDownToLine, ChartColumn, FileText, LockKeyhole, SlidersHorizontal, Split, X } from 'lucide-react';
import type { ROIInputs } from '../models/DataTypes';
import { calculateScenario, sample, toExport } from '../models/scenario';
import Report from './Report';
import Assumptions from './Assumptions';
import KPICards from './KPICards';
import CostComparisonChart from './CostComparisonChart';
import CumulativeEffectGraph from './CumulativeEffectGraph';
import SensitivityAnalysis from './SensitivityAnalysis';

const views = [
  { label: '試算結果', icon: ChartColumn },
  { label: '感度分析', icon: Split },
  { label: 'レポート', icon: FileText },
];

function saveReport(content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'roi-report.md';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export default function ROISimulator() {
  const { register, control, reset, getValues } = useForm<ROIInputs>({ defaultValues: sample });
  const [view, setView] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [restore, setRestore] = useState<ROIInputs | null>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const { inputs, results, errors } = calculateScenario(useWatch({ control, defaultValue: sample }) as ROIInputs);
  const years = inputs.basicInfo.analysisYears;
  function closeEditor() {
    setExpanded(false);
    openButton.current?.focus();
  }
  return (
    <>
      <a href="#results" className="skip">試算結果に移動</a>
      <header>
        <div className="container">
          <h1><img alt="" width="33" height="33" src="./mark.svg"/>ROI Studio</h1>
          <span className="local"><LockKeyhole/>この端末内で計算</span>
          <button className="primary" disabled={!results} onClick={() => results && saveReport(toExport(inputs, results))}>
            <ArrowDownToLine/>レポート保存
          </button>
        </div>
      </header>
      <main className="container">
        <div className="title">
          <h2>投資効果シミュレーター</h2>
          <label className="years">分析期間
            <select {...register('basicInfo.analysisYears', { valueAsNumber: true, onChange: () => setRestore(null) })}>
              {Array.from({length: 10}, (_, i) => <option key={i} value={i + 1}>{i + 1}年間</option>)}
            </select>
          </label>
        </div>
        <div className="workspace">
          <aside>
            <button className="editor-trigger" ref={openButton} aria-expanded={expanded}
              aria-controls="editor" onClick={() => setExpanded(!expanded)}>
              <SlidersHorizontal/> {expanded ? '試算条件を閉じる' : '試算条件を編集'}
              {errors.length > 0 && <span>要確認</span>}
            </button>
            <div id="editor" className={expanded ? 'open' : ''} onChange={() => setRestore(null)}>
              {restore && <div className="restore" role="status">例に戻しました
                <button onClick={() => { reset(restore); setRestore(null); }}>元に戻す</button>
              </div>}
              <Assumptions register={register} errors={errors}
                resetSample={() => { setRestore(structuredClone(getValues())); reset(sample); }}/>
              <p className="caption local-note">初期値は架空の例です。入力内容は再読み込みで消えます。</p>
              <button className="close-editor primary" onClick={closeEditor}><X/>閉じて結果を見る</button>
            </div>
          </aside>
          <div id="results" tabIndex={-1}>
            <nav className="views" aria-label="分析の表示">
              {views.map(({ label, icon: Icon }, i) => (
                <button key={label} aria-pressed={i === view} onClick={() => setView(i)}><Icon/>{label}</button>
              ))}
            </nav>
            {results ? <>
              <KPICards results={results} years={years}/>
              {view === 0 && <>
                <CumulativeEffectGraph results={results}/>
                <CostComparisonChart results={results}/>
              </>}
              {view === 1 && <SensitivityAnalysis inputs={inputs}/>}
              {view === 2 && <Report inputs={inputs} results={results}/> }
            </> : <section className="panel caution" role="alert">
              <AlertCircle/><h2>試算条件を確認してください</h2>
              <p>{errors.find(e => e.field === 'total')?.message ?? '入力に誤りがあります。修正すると自動で再計算します。'}</p>
              <button className="inline" onClick={() => {
                setExpanded(true);
                requestAnimationFrame(() => {
                  const field = document.querySelector<HTMLInputElement>('[aria-invalid="true"]');
                  const section = field?.closest('details');
                  if (section) section.open = true;
                  field?.focus();
                });
              }}>条件を編集する</button>
            </section>}
          </div>
        </div>
        <p className="mobile-help">初期値は架空の例です。入力はこの端末内で計算し、再読み込みで消えます。</p>
      </main>
    </>
  );
}
