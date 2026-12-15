import { ChevronDown, RotateCcw } from 'lucide-react';
import type { FieldPathByValue, UseFormRegister } from 'react-hook-form';
import type { ROIInputs } from '../models/DataTypes';
import type { ValidationError } from '../utils/validation';

type NumericInput = FieldPathByValue<ROIInputs, number>;
type Field = [key: NumericInput, label: string, unit: string];
interface Section {
  title: string;
  help?: string;
  fields: Field[];
}

const groups: Section[] = [
  { title: '利用料と効果', fields: [
    ['operationalCosts.monthlySubscription', '月額利用料', '円'],
    ['efficiencyGains.automationPercentage', '自動化率', '%'],
    ['efficiencyGains.workHourReduction', '作業時間の削減率', '%'],
    ['efficiencyGains.personnelReduction', '人員の削減率', '%'],
  ], help: '各削減率は、直前の削減後に残る人件費に対して適用します。' },
  { title: '現在の業務', fields: [
    ['humanResources.employeeCount', '担当者数', '人'],
    ['humanResources.averageHourlyWage', '平均時給', '円'],
    ['humanResources.monthlyHours', '1人あたりの月間作業', '時間'],
  ], help: '対象業務の作業時間だけを入力してください。年間は月の12倍で計算します。' },
  { title: '初期投資', fields: [
    ['initialInvestment.systemCost', 'システム導入費', '円'],
    ['initialInvestment.customizationCost', 'カスタマイズ費', '円'],
    ['initialInvestment.migrationCost', 'データ移行費', '円'],
    ['initialInvestment.setupCost', '初期設定費', '円'],
  ] },
  { title: '運用費（月額利用料を除く）', fields: [
    ['operationalCosts.maintenanceCost', '年間保守費', '円'],
    ['operationalCosts.supportCost', '年間サポート費', '円'],
    ['operationalCosts.additionalFeatureCost', '年間追加機能費', '円'],
  ] },
  { title: '品質改善', fields: [
    ['businessMetrics.errorRate', '現在のエラー率', '%'],
    ['qualityImprovements.errorReduction', 'エラーの削減率', '%'],
    ['businessMetrics.reworkRate', '現在の手戻り率', '%'],
    ['qualityImprovements.reworkReduction', '手戻りの削減率', '%'],
  ], help: '自動化と同じ効果を重複計上しないようにします。人件費を削減額の上限とします。' },
  { title: '間接費とその他の便益', fields: [
    ['additionalCosts.recruitmentCost', '年間採用費', '円'],
    ['additionalCosts.trainingCost', '年間教育費', '円'],
    ['additionalCosts.managementCost', '年間管理費', '円'],
    ['additionalCosts.otherIndirectCosts', 'その他の年間間接費', '円'],
    ['otherBenefits.opportunityLossReduction', '機会損失の削減額／年', '円'],
    ['otherBenefits.scalabilityImprovement', '事業拡大の便益／年', '円'],
  ], help: '間接費は導入前後で共通です。機会損失の削減と事業拡大の便益は純便益に含めます。' },
  { title: 'レポート用の参考情報', fields: [
    ['businessMetrics.monthlyTransactions', '月間取引件数', '件'],
    ['businessMetrics.avgProcessingTimeMinutes', '平均処理時間', '分'],
    ['qualityImprovements.customerSatisfactionIncrease', '満足度の向上率', '%'],
    ['otherBenefits.competitiveAdvantage', '競争優位性の価値／年', '円'],
  ], help: 'これらの値は費用と便益に加算されません。' },
];

interface Props {
  register: UseFormRegister<ROIInputs>;
  errors: ValidationError[];
  resetSample: () => void;
}

export default function Assumptions({ register, errors, resetSample }: Props) {
  const message = (key: string) => errors.find(e => e.field === key)?.message;
  return (
    <div className="settings panel">
      <div className="setting-head">
        <h2>試算条件</h2>
        <button className="inline" type="button" onClick={resetSample}><RotateCcw size={14}/>例に戻す</button>
      </div>
      <div className="project-fields">
        <label>案件名<input maxLength={80} required {...register('basicInfo.productName')}
          aria-invalid={!!message('basicInfo.productName')}/></label>
        {message('basicInfo.productName') && <p className="error">案件名を入力してください</p>}
        <label>導入目的<input maxLength={240} required {...register('basicInfo.purpose')}
          aria-invalid={!!message('basicInfo.purpose')}/></label>
        {message('basicInfo.purpose') && <p className="error">{message('basicInfo.purpose')}</p>}
      </div>
      {groups.map(({ title, fields, help }, i) => {
        const invalid = fields.filter(([key]) => message(key)).length;
        return (
          <details key={title} open={i < 2 || undefined}>
            <summary>{title}{invalid > 0 && <span className="error">要確認 {invalid}</span>}<ChevronDown size={16}/></summary>
            <div className="field-set">
              {fields.map(([key, label, unit]) => (
                <div key={key}>
                  <div className="field">
                    <label htmlFor={key}>{label}</label>
                    <div className="number">
                      <input type="number" inputMode="decimal" id={key}
                        aria-invalid={!!message(key)} aria-describedby={key + '-desc'}
                        min={key === 'humanResources.employeeCount' ? 1 : 0}
                        max={unit === '%' ? 100 : (unit === '時間' ? 744 : undefined)}
                        step={unit === '人' || unit === '件' ? 1 : 'any'}
                        {...register(key, { valueAsNumber: true })} />
                      <span id={key + '-desc'}>{unit}<span className="sr">{message(key)}</span></span>
                    </div>
                  </div>
                  {message(key) && <p className="error">{message(key)}</p>}
                </div>
              ))}
              {help && <p className="caption">{help}</p>}
            </div>
          </details>
        );
      })}
    </div>
  );
}
