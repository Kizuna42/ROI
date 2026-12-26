import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { ROICalculator } from '../../models/ROICalculator';
import { createInputs } from '../../test/fixtures';
import SensitivityAnalysis from '../SensitivityAnalysis';

it('offers all parameters but calculates only the displayed five values', () => {
  const inputs = createInputs();
  const calculate = vi.spyOn(ROICalculator, 'calculate');
  try {
    const html = renderToStaticMarkup(<SensitivityAnalysis inputs={inputs} />);
    expect(html).toContain('担当者数');
    expect(html).toContain('月額利用料');
    expect(calculate.mock.calls.map(([input]) => input.operationalCosts.monthlySubscription))
      .toEqual([35_000, 42_500, 50_000, 57_500, 65_000]);
  } finally {
    calculate.mockRestore();
  }
});
