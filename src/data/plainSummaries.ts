import type { Product } from '../types';
import { PRODUCTS_DATA } from './contentData';
import { applyServiceGroup } from './services';
import { displayTitle } from '../utils/displayTitle';

/**
 * Plain-language card summaries, written for visitors without a technical background.
 * Keyed by product id. These replace the short description stored in the `products`
 * table, so edit the text here. A product with no entry keeps its database text.
 * Keep each one under about 150 characters so it fits on the card without being cut.
 */
export const PLAIN_SUMMARIES: Record<string, string> = {
  // Applications
  'ai-l1-support-agent':
    'An AI service desk agent that resolves L1 tickets, such as password resets and VPN issues, and escalates the rest to your IT team.',
  'ai-marketing-agent-':
    'Ten AI agents plan, write and design your campaigns, publish them to Facebook, Instagram and WhatsApp, and draft replies to customers.',
  'ai-recruitment-agent':
    'Hire faster with AI resume screening, candidate shortlists, interview scheduling and offer letters in one place.',
  'ai-migration-factory-databricks-control-plane':
    'Migrates SQL Server to the Databricks Lakehouse with a Medallion architecture, T-SQL to Spark conversion and data reconciliation.',
  'qlik-to-powerbi-migration':
    'Converts QlikView apps to Power BI: load scripts to Power Query, Set Analysis to DAX, with the same figures and layout.',
  'tableau2pbi-enterprise-bi-migration-workbench':
    'Migrates Tableau workbooks to Power BI, converting calculated fields to DAX, so your team can switch without starting again.',
  'postgresql-to-sqlserver-migration':
    'Migrates PostgreSQL to SQL Server: schema, PL/pgSQL to T-SQL and CDC sync, validated so nothing is lost.',
  'ai-reporting-platform':
    'Build governed reports with drag-and-drop and natural-language queries, then publish them for your team on the web.',
  'smart-invoice-management-system':
    'GST-ready invoicing in one place. It calculates tax and totals for you and exports each invoice as a branded PDF.',
  'vtab-office-suite-365-unified-enterprise-workspace-sso-hub':
    'All your business applications in one portal. Staff use single sign-on (SSO) to reach HR, payroll, appraisals and meetings.',
  'buildsmart-estimator':
    'Construction cost estimating for builders: a bill of quantities (BOQ) for materials and a priced quotation.',
  'faceauth':
    'Touchless attendance with facial recognition and liveness detection. No badges or passwords needed.',
  'gbti-smart-home-builder':
    'Helps builders plan a home, estimate the cost, track the work and keep the customer informed.',
  'packaging-optimization-platform':
    'Finds the right box size and the best way to load goods, so you spend less on packaging and transport.',
  'qa-ai-autonomous-testing-platform':
    'AI test automation for web and Windows apps. Write tests in plain English; it runs them and reports the root cause of each failure.',

  // Dashboards
  'all-phase-dashboard':
    'A Power BI view of the full manufacturing process, from procurement and supplier pricing to rejections and final inspection.',
  'application-analysis-report':
    'Tracks a SaaS business in Power BI: customer acquisition, active subscriptions, revenue and engagement.',
  'e-grow-analysis-dashboard':
    'Shows marketplace sellers their top products, search rank, organic vs paid share and competitor benchmarks.',
  'energy-consumption-dashboard':
    'Tracks electricity, gas and solar consumption by building and department, so you can see where energy is wasted.',
  'final-quality-inspection-dashboard':
    'Shows pass, rework and reject rates from the final quality inspection, by part and production line.',
  'food-inspection-dashboard':
    'Combines food safety inspections and laboratory test results, so high-risk areas are found and fixed quickly.',
  'google-analytics-dashboard':
    'Google Analytics (GA4) in Power BI: traffic, acquisition channels, page performance and engagement.',
  'hr-analytics-dashboard':
    'One view of headcount, absenteeism, payroll costs and attrition risk across departments.',
  'hva-score-analysis-dashboard':
    'Scores high-value actions (HVA) on your website or app, and tracks how those scores change each month.',
};

/** Product names written the same way everywhere on the site. */
const DISPLAY_TITLES: Record<string, string> = {
  'ai-reporting-platform': 'VTAB Reporting Platform',
  'ai-marketing-agent-': 'AI Marketing Agent',
  'qlik-to-powerbi-migration': 'QlikView to Power BI Migration',
  'tableau2pbi-enterprise-bi-migration-workbench': 'Tableau to Power BI Migration',
  'vtab-office-suite-365-unified-enterprise-workspace-sso-hub': 'VTAB Office Suite 365',
};

/** Labels every product carried, so they told visitors nothing. */
const REPEATED_TAGS = new Set(['new', 'beta']);

/**
 * Filler saved against nearly every product when its record was created. It repeats
 * word for word from page to page, so it is dropped. Product-specific text is kept.
 */
const REPEATED_HEADLINES = new Set([
  'Deterministic Autonomous Synthesis',
  'Dynamic Policy & Rules Engine',
  'OpenTelemetry Distributed Observability',
  'Federated Enterprise Cloud Sync',
  'Audit-Ready PDF & Document Synthesis',
  'Multi-Channel Alerting & Webhooks',
  'Enterprise-grade ingestion & protocol federation.',
  'Deterministic AST compilation & semantic validation.',
  'High-throughput computational core & reconciliation.',
  'Encrypted persistence, audit trails, and multi-tenant isolation.',
]);
const REPEATED_SUBTITLES = new Set([
  'Local-first execution for engineering and technical teams',
  'Multi-tenant cloud cluster with SLA guarantee and SSO security',
]);
const REPEATED_BENCHMARKS = new Set([
  '99th percentile response time across distributed edge nodes.',
  'Multi-region active-active replication with automated failover.',
  'Auto-scaling worker pods handling burst data ingestion spikes.',
]);

const isRepeated = (entry: any): boolean =>
  REPEATED_HEADLINES.has(entry?.headline) ||
  REPEATED_SUBTITLES.has(entry?.subtitle) ||
  REPEATED_BENCHMARKS.has(entry?.desc);

const LISTS = ['benchmarks', 'capabilities', 'deepDiveLayers', 'editions'];

function withoutRepeatedText<T>(content: T): T {
  if (!content || typeof content !== 'object') return content;
  const result: any = { ...content };
  for (const key of LISTS) {
    if (Array.isArray(result[key])) result[key] = result[key].filter((entry: any) => !isRepeated(entry));
  }
  if (result.architectureData) result.architectureData = withoutRepeatedText(result.architectureData);
  return result;
}

/** Apply the site's wording to a product, whether it came from the database or the bundled list. */
export function applySiteCopy(product: Product): Product {
  const summary = PLAIN_SUMMARIES[product.id];
  return applyServiceGroup({
    ...product,
    title: DISPLAY_TITLES[product.id] ?? displayTitle(product.title),
    shortDescription: summary ?? product.shortDescription,
    // Some records store the same technical paragraph as both the short and full text.
    fullDescription:
      summary && product.fullDescription === product.shortDescription ? summary : product.fullDescription,
    tags: product.tags.filter(tag => !REPEATED_TAGS.has(tag.trim().toLowerCase())),
    detailContent: withoutRepeatedText(product.detailContent),
  });
}

/** The bundled product list with the site's wording, for links that open before live data loads. */
export const SITE_PRODUCTS: Product[] = PRODUCTS_DATA.map(applySiteCopy);
