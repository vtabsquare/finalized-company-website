import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { estimate } from './logic.mjs';
import type { Item } from './catalogue';

const fields = [
  ['hours', 'Manual hours / month'],
  ['rate', 'Cost per hour'],
  ['reduction', 'Effort saved (%)'],
  ['months', 'Duration (months)'],
  ['opex', 'Other OpEx saved / mo'],
  ['capex', 'CapEx avoided once'],
  ['setup', 'Setup cost'],
  ['monthly', 'Licence & support / mo'],
];
export function Estimate({ item, book }: { item: Item; book: () => void }) {
  const [values, set] = useState<Record<string, string>>({
    hours: '',
    rate: '',
    reduction: '',
    months: '1',
    opex: '0',
    capex: '0',
    setup: '0',
    monthly: '0',
  });
  const [currency, change] = useState('USD');
  const amounts = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v === '' ? NaN : Number(v)]));
  const { hours, rate, reduction, opex, capex, setup, monthly, months } = amounts;
  const r = estimate({ hours, rate, reduction, opex, capex, setup, monthly, months });
  const money = (n: number) =>
    new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 2 }).format(n);
  const lines = r
    ? [
        ['Hours saved', r.time.toLocaleString('en', { maximumFractionDigits: 2 })],
        ['Value of time saved', money(r.labor)],
        ['Other OpEx saved', money(r.operating)],
        ['CapEx avoided', money(r.capex)],
        ['Gross benefit', money(r.gross)],
        ['Total cost', money(r.costs)],
        ['Net benefit', money(r.net)],
        ['ROI', r.roi === null ? 'Enter costs to calculate' : r.roi.toFixed(1) + '%'],
      ]
    : [];
  function download() {
    const report = [
      'VTAB Square • ' + item.title,
      currency,
      'Scenario based on your inputs. Time saved may not translate into cash savings.',
      ...fields.map(([key, label]) => label + ' — ' + values[key]),
      '',
      ...lines.map(([k, v]) => k + ' — ' + v),
      'Net = time value + other OpEx savings + avoided CapEx − setup and recurring costs. ROI = net / total cost.',
    ].join('\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([report], { type: 'text/plain;charset=utf-8' }));
    link.download = 'VTAB-savings-estimate.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }
  return (
    <div className="va-stack">
      <h2>Estimate your savings</h2>
      <b>{item.title}</b>
      <p>{item.savings || item.summary}</p>
      <small>
        Use your own assumptions. For a one-off migration, use one month and enter total project hours.
        Exclude labour from other OpEx savings.
      </small>
      <label>
        Currency (no conversion)
        <select value={currency} onChange={(e) => change(e.target.value)}>
          {['USD', 'INR', 'EUR', 'GBP', 'SGD', 'NZD', 'ZAR', 'BWP', 'JMD', 'AUD', 'CAD'].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div className="va-grid">
        {fields.map(([k, label]) => (
          <label key={k}>
            {label}
            <input
              type="number"
              required
              step={k === 'months' ? 1 : 'any'}
              min={k === 'months' ? 1 : 0}
              max={k === 'months' ? 120 : k === 'reduction' ? 100 : 1e10}
              value={values[k]}
              onChange={(e) => set({ ...values, [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {r ? (
        <>
          <div className="va-results" aria-live="polite">
            {lines.map(([k, v]) => (
              <p key={k}>
                <span>{k}</span>
                <strong>{v}</strong>
              </p>
            ))}
          </div>
          <small>
            Net benefit includes the value of time saved and may differ from cash savings. ROI divides net
            benefit by total cost. This is an estimate, not a quotation.
          </small>
          <button onClick={download}>
            <Download size={16} /> Download estimate
          </button>
        </>
      ) : (
        <p role="status">
          Enter hours, rate and a reduction from 0 to 100%. Use 1–120 whole months and non-negative amounts.
        </p>
      )}
      <button onClick={book} className="va-primary">
        Discuss this estimate
      </button>
    </div>
  );
}
