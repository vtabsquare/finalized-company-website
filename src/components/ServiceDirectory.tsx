import React, { useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { serviceLinks } from '../data/seoServices.mjs';
import { guideLinks } from '../data/seoGuides.mjs';
import '../styles/service-directory.css';

type Collection = 'services' | 'insights';
type Artwork = 'migration' | 'bars' | 'ai' | 'rings' | 'cross' | 'qa' | 'code';

// Keep the existing landing pages and metadata as the source for URLs and details.
const captions: Record<string, [string, Artwork, string?]> = {
  'sql-server-to-databricks-migration': ['SQL Server to Databricks migration', 'migration'],
  'power-bi-consulting-services': ['Power BI consulting & migration', 'bars'],
  'ai-application-development': ['Enterprise AI applications', 'ai'],
  'qlik-to-power-bi-migration': ['QlikView & Qlik Sense to Power BI', 'rings'],
  'tableau-to-power-bi-migration': ['Tableau to Power BI migration', 'cross'],
  'power-bi-testing-services': ['Power BI testing & quality assurance', 'qa'],
  'custom-software-development': ['Custom software & web apps', 'code'],
  'sql-server-to-databricks-migration-checklist': ['Databricks migration & cutover', 'migration', 'Checklist'],
  'qlik-tableau-to-power-bi-migration-guide': ['Qlik & Tableau logic in Power BI', 'rings', 'Guide'],
  'power-bi-testing-and-consulting-checklist': ['Power BI data, DAX & security', 'qa', 'Checklist'],
  'enterprise-ai-application-readiness': ['Enterprise AI from idea to pilot', 'ai', 'Guide'],
  'databricks-migration-reconciliation-case-study': ['Databricks data reconciliation', 'code', 'Case study'],
  'legacy-bi-migration-validation-case-study': ['Validating a Power BI migration', 'cross', 'Case study'],
  'power-bi-semantic-model-qa-case-study': ['Power BI semantic model QA', 'bars', 'Case study'],
};

export function ServiceDirectory() {
  const [selected, setSelected] = useState<Collection>('services');
  const [details, setDetails] = useState(false);
  const insights = selected === 'insights';
  const links = insights ? guideLinks : serviceLinks;
  return (
    <section className="vt-showcase" aria-label="Services and technical insights">
      <div className="vt-showcase-head">
        <div role="group" aria-label="Browse by collection" className="vt-showcase-picker">
          <button type="button" aria-pressed={!insights} aria-controls="vt-showcase-links"
            onClick={() => setSelected('services')}><span>Consulting &amp; Engineering</span><span>Services</span></button>
          <button type="button" aria-pressed={insights} aria-controls="vt-showcase-links"
            onClick={() => setSelected('insights')}><span>Technical Insights</span><span>Insights</span></button>
        </div>
        <button type="button" className="vt-showcase-toggle" role="switch" aria-checked={details}
          aria-controls="vt-showcase-links" onClick={() => setDetails(value => !value)}>
          Details <span aria-hidden="true" />
        </button>
      </div>
      <ul id="vt-showcase-links" className="vt-showcase-grid" aria-label={insights ? 'Technical insights' : 'Consulting and engineering services'}>
        {links.map(link => {
          const [title, art, kind] = captions[link.slug] ?? [link.label, 'code'];
          const featured = art === 'migration';
          return (
            <li key={link.href} className={featured ? 'vt-spotlight' : 'vt-tile'} data-art={art}>
              <a href={link.href} title={link.label}>
                <span className="vt-art" aria-hidden="true" />
                {featured && <span className="vt-kicker">{insights ? 'Featured checklist' : 'Featured service'}</span>}
                {!featured && kind && <span className="vt-kind">{kind}</span>}
                <span className="vt-title">{title}</span>
                {details && <span className="vt-summary">{link.description}</span>}
                {featured ? <span className="vt-read">{insights ? 'Open checklist' : 'Explore service'} <ArrowRight aria-hidden="true" /></span>
                  : <ArrowUpRight className="vt-tile-arrow" aria-hidden="true" />}
              </a>
            </li>
          );
        })}
      </ul>
      {insights && <a className="vt-insights-all" href="/insights/">All technical insights <ArrowRight aria-hidden="true" /></a>}
    </section>
  );
}
