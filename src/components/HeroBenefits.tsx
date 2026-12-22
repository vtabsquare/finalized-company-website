import React from 'react';
import '../styles/hero-benefits.css';

const benefits = [
  { art: 'automation', title: 'Process automation', text: 'Route invoices to the right approver automatically.' },
  { art: 'quality', title: 'Quality checks', text: 'Catch missing data before a migration goes live.' },
  { art: 'time', title: 'Time savings', text: 'Reuse Power BI tests to speed up report reviews.' },
  { art: 'opex', title: 'OpEx savings', text: 'Schedule cloud jobs to cut idle computing costs.' },
  { art: 'capex', title: 'CapEx savings', text: 'Use spare capacity to defer new server purchases.' },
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
