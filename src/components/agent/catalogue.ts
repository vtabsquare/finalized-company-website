import type { Product } from '../../types';
import { agentProducts } from '../../data/agentProducts';
import { PLAIN_SUMMARIES } from '../../data/plainSummaries';
import { storyFor } from '../../data/productStories';
import { seoServices } from '../../data/seoServices.mjs';
import { media } from './logic.mjs';

const primary = [
  ['ai-migration-factory-databricks-control-plane', 'SQL Server to Databricks', 'SQL Server to Databricks'],
  ['qlik-to-powerbi-migration', 'QlikView to Power BI', 'Qlik to Power BI'],
  ['tableau2pbi-enterprise-bi-migration-workbench', 'Tableau to Power BI', 'Tableau to Power BI'],
  ['ai-reporting-platform', 'VTAB Reporting Studio', 'Power BI consulting'],
  ['power-bi-testing-services', 'Power BI QA', 'Power BI testing'],
  ['qa-ai-autonomous-testing-platform', 'QA-AI · Web & Windows', 'Custom software'],
  ['postgresql-to-sqlserver-migration', 'PostgreSQL to SQL Server', 'Data engineering'],
];
export function catalogue(live: Product[]) {
  const records = new Map([...agentProducts(), ...live].map((p) => [p.id, p]));
  const others = Array.from(records.values())
    .filter((p) => !primary.some(([id]) => id === p.id))
    .map((p) => [p.id, p.title, /agent/i.test(p.title) ? 'AI applications' : 'Other']);
  return [...primary, ...others].map(([id, title, topic]) => {
    const product = records.get(id);
    const story = storyFor(
      product || ({ id, title, keyFeatures: [], techStack: [], shortDescription: '' } as unknown as Product),
    );
    const saved = product?.detailContent,
      snippet = product?.demoSnippet;
    const qa = id === 'power-bi-testing-services' ? seoServices['power-bi-testing-services'] : null;
    const sources = [
      saved?.demoVideoUrl,
      snippet?.demoVideoUrl,
      story.demoVideoUrl,
      ...(story.showVideo === false ? [] : [saved?.videoUrl, snippet?.videoUrl, story.videoUrl]),
    ];
    const recording = sources.map((s) => media(s, location.origin)).find(Boolean);
    const summary = qa?.description || PLAIN_SUMMARIES[id] || product?.shortDescription || story.headline;
    const features = qa ? qa.sections.map((s) => s.title) : story.features.map((f) => f.title);
    const savings = qa ? 'Estimate time spent repeating DAX, filter and KPI checks.' : story.savings[0]?.text;
    return {
      id,
      title,
      product,
      topic,
      summary,
      recording,
      features,
      savings,
      story,
      link: qa
        ? '/power-bi-testing-services/'
        : live.some((p) => p.id === id)
          ? '/architecture/' + encodeURIComponent(id)
          : '',
    };
  });
}
export type Item = ReturnType<typeof catalogue>[number];
