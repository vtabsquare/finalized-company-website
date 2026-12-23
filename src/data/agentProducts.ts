import type { Product } from '../types';
import { SITE_PRODUCTS, applySiteCopy, PLAIN_SUMMARIES } from './plainSummaries';
import { PRODUCT_STORIES } from './productStories';

// Keep published stories searchable even if the database and its cached copy are unavailable.
export function agentProducts(): Product[] {
  const result = new Map(SITE_PRODUCTS.map((item) => [item.id, item]));
  for (const [id, story] of Object.entries(PRODUCT_STORIES)) {
    if (result.has(id) || !PLAIN_SUMMARIES[id]) continue;
    const dashboard = id.endsWith('dashboard') || id === 'application-analysis-report';
    result.set(
      id,
      applySiteCopy({
        id,
        title: id.replace(/-/g, ' ').trim().replace(/^ai /, 'AI '),
        category: dashboard ? 'Power BI Dashboards' : 'Applications',
        shortDescription: PLAIN_SUMMARIES[id],
        fullDescription: story.about[0] || '',
        keyFeatures: story.features.map((f) => f.title),
        techStack: story.worksWith,
        tags: [],
        iconName: '',
        impactMetric: '',
      }),
    );
  }
  return [...result.values()];
}
