import React, { useState } from 'react';
import {
  ArrowUpRight, BookOpen, BrainCircuit, ChartColumn, ChartNoAxesCombined, ChevronDown,
  CodeXml, Database, Layers, PanelsTopLeft, ShieldCheck, Workflow,
} from 'lucide-react';
import { serviceLinks } from '../data/seoServices.mjs';
import { guideLinks } from '../data/seoGuides.mjs';
import '../styles/service-directory.css';

// Short display names only. The source directories own the URLs, full titles and summaries.
const serviceNames: Record<string, [string, typeof Database]> = {
  'sql-server-to-databricks-migration': ['SQL Server to Databricks migration', Database],
  'power-bi-consulting-services': ['Power BI consulting & migration', ChartColumn],
  'ai-application-development': ['Enterprise AI applications', BrainCircuit],
  'qlik-to-power-bi-migration': ['QlikView & Qlik Sense to Power BI', Workflow],
  'tableau-to-power-bi-migration': ['Tableau to Power BI', PanelsTopLeft],
  'power-bi-testing-services': ['Power BI testing & root cause analysis', ShieldCheck],
  'custom-software-development': ['Custom software & web apps', CodeXml],
};
const guideNames: Record<string, [string, string]> = {
  'sql-server-to-databricks-migration-checklist': ['Databricks migration & cutover', 'Checklist'],
  'qlik-tableau-to-power-bi-migration-guide': ['Qlik & Tableau logic in Power BI', 'Guide'],
  'power-bi-testing-and-consulting-checklist': ['Power BI data, DAX & security', 'Checklist'],
  'enterprise-ai-application-readiness': ['Enterprise AI from idea to pilot', 'Guide'],
  'databricks-migration-reconciliation-case-study': ['Databricks data reconciliation', 'Case study'],
  'legacy-bi-migration-validation-case-study': ['Validating a Power BI migration', 'Case study'],
  'power-bi-semantic-model-qa-case-study': ['Power BI semantic model QA', 'Case study'],
};

type Collection = 'services' | 'insights';

function DirectoryPanel({ collection }: { collection: Collection }) {
  const [expanded, setExpanded] = useState(false);
  const insights = collection === 'insights';
  const heading = insights ? 'technical-insights-heading' : 'service-guide-heading';
  const links = insights ? guideLinks : serviceLinks;
  const id = 'directory-' + collection;
  return (
    <section className="vt-dir-panel" id={id} aria-labelledby={heading}>
      <div className="vt-dir-head">
        <svg className="vt-dir-wave" aria-hidden="true" viewBox="0 0 340 72" preserveAspectRatio="none" fill="none">
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d={`M0 ${46 + i * 2} C76 ${42 - i * 5} 104 ${110 - i * 4} 178 ${43 - i * 2} S275 ${88 + i * 2} 340 ${21 + i}`} />
          ))}
        </svg>
        <h2 id={heading}>
          {insights ? (
            <a href="/insights/" title="Browse all technical insights">
              Technical Insights <ArrowUpRight aria-hidden="true" />
            </a>
          ) : 'Consulting & Engineering'}
        </h2>
        <button type="button" aria-expanded={expanded} aria-controls={id + '-list'}
          aria-label={insights ? 'Details for technical insights' : 'Details for consulting and engineering services'}
          onClick={() => setExpanded(value => !value)}>
          Details <ChevronDown aria-hidden="true" />
        </button>
      </div>
      <ul id={id + '-list'}>
        {links.map(link => {
          const [name, Icon] = serviceNames[link.slug] ?? [link.label, ChartNoAxesCombined];
          const [title, kind] = guideNames[link.slug] ?? [link.label, 'Article'];
          return (
            <li key={link.href}>
              <a href={link.href} className="vt-dir-link" title={link.label}>
                {insights ? <span className="vt-dir-type">{kind}</span> :
                  <Icon className="vt-dir-icon" aria-hidden="true" />}
                <span className="vt-dir-copy">
                  <span>{insights ? title : name}</span>
                  {expanded && <span className="vt-dir-description">{link.description}</span>}
                </span>
                <ArrowUpRight className="vt-dir-arrow" aria-hidden="true" />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ServiceDirectory() {
  const [selected, setSelected] = useState<Collection>('services');
  return (
    <div className="vt-directory" data-selected={selected}>
      <div className="vt-dir-switch" role="group" aria-label="Browse services or insights">
        <button type="button" aria-pressed={selected === 'services'} aria-controls="directory-services"
          onClick={() => setSelected('services')}><Layers aria-hidden="true" /> Services</button>
        <button type="button" aria-pressed={selected === 'insights'} aria-controls="directory-insights"
          onClick={() => setSelected('insights')}><BookOpen aria-hidden="true" /> Insights</button>
      </div>
      <DirectoryPanel collection="services" />
      <DirectoryPanel collection="insights" />
    </div>
  );
}
