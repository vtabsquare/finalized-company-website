import React from 'react';
import '../styles/hero-benefits.css';

const benefits = [
  { art: 'automation', title: 'Process automation', text: 'Route invoices' },
  { art: 'quality', title: 'Quality checks', text: 'Flag missing data' },
  { art: 'time', title: 'Time savings', text: 'Reuse Power BI tests' },
  { art: 'opex', title: 'OpEx savings', text: 'Cut idle cloud costs' },
  { art: 'capex', title: 'CapEx savings', text: 'Defer server upgrades' },
];

export function HeroBenefits() {
  return (
    <dl className="vt-benefits" aria-label="Business benefits">
      {benefits.map(({ art, title, text }) => (
        <div key={art} data-benefit={art}>
          <dt><span aria-hidden="true" />{title}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}
