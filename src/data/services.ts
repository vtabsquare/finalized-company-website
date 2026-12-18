import type { Product } from '../types';

/**
 * The company's services. This is the single list used by the home page, the Services
 * page and the product filters, so visitors see the same grouping everywhere.
 */
export interface Service {
  id: string;
  name: string;
  /** One or two words, used on the services orbit. */
  shortName: string;
  summary: string;
  includes: string[];
  /** Products shown as examples. Any that are not in the live catalog are skipped. */
  productIds: string[];
  link?: { label: string; href: string };
}

export const SERVICES: Service[] = [
  {
    id: 'migration',
    name: 'Data & BI Migration',
    shortName: 'Migration',
    summary:
      'Moving off a legacy platform should not mean starting again. We migrate your databases and BI reports to a modern platform, then reconcile the results against the originals.',
    includes: [
      'QlikView and Tableau to Power BI (Set Analysis and calculated fields to DAX)',
      'SQL Server to Databricks Lakehouse (Medallion architecture, Unity Catalog)',
      'PostgreSQL to SQL Server (schema, PL/pgSQL to T-SQL, CDC sync)',
      'Row-count, checksum and KPI reconciliation before cut-over',
    ],
    productIds: [
      'ai-migration-factory-databricks-control-plane',
      'qlik-to-powerbi-migration',
      'tableau2pbi-enterprise-bi-migration-workbench',
      'postgresql-to-sqlserver-migration',
    ],
    link: { label: 'About SQL Server to Databricks Migration', href: '/sql-server-to-databricks-migration/' },
  },
  {
    id: 'reporting',
    name: 'Power BI & Reporting',
    shortName: 'Reports',
    summary:
      'We turn the data in your systems into Power BI reports your leadership can read at a glance, so decisions are based on what is really happening.',
    includes: [
      'Power BI dashboards with star-schema data models and DAX measures',
      'Data integration from ERP, CRM, SQL and Excel through Power Query',
      'Publishing to the Power BI Service with row-level security (RLS)',
      'Performance tuning of existing reports and data models',
    ],
    productIds: ['ai-reporting-platform', 'hr-analytics-dashboard', 'all-phase-dashboard', 'energy-consumption-dashboard'],
    link: { label: 'About Our Power BI Consulting', href: '/power-bi-consulting-services/' },
  },
  {
    id: 'agents',
    name: 'AI Agents',
    shortName: 'AI Agents',
    summary:
      'AI agents that take on repeated daily work, such as resolving L1 IT tickets, screening candidates or producing marketing campaigns.',
    includes: [
      'L1 IT service desk automation (Jira, ServiceNow, Entra ID)',
      'AI resume screening and interview scheduling',
      'Multi-agent campaign creation and social publishing',
    ],
    productIds: ['ai-l1-support-agent', 'ai-recruitment-agent', 'ai-marketing-agent-'],
    link: { label: 'About Our AI Application Development', href: '/ai-application-development/' },
  },
  {
    id: 'applications',
    name: 'Business Applications',
    shortName: 'Applications',
    summary:
      'Ready-made and custom software for the everyday running of a company, from invoices and attendance to cost estimates and HR.',
    includes: [
      'Single sign-on (SSO) portal for HR, payroll, appraisals and meetings',
      'GST-ready invoicing and client records',
      'Facial-recognition attendance with liveness detection',
      'Construction cost estimates and bills of quantities (BOQ)',
    ],
    productIds: [
      'vtab-office-suite-365-unified-enterprise-workspace-sso-hub',
      'smart-invoice-management-system',
      'faceauth',
      'buildsmart-estimator',
    ],
    link: { label: 'About Custom Software Development', href: '/custom-software-development/' },
  },
  {
    id: 'testing',
    name: 'Testing & Root-Cause Analysis',
    shortName: 'Testing',
    summary:
      'We test your software before release, and when a figure or a feature goes wrong, we trace it to its root cause.',
    includes: [
      'Automated regression testing for web and Windows applications (Playwright, Windows UIA)',
      'Power BI root-cause analysis (RCA): tracing a wrong figure through visuals, DAX measures, the data model and Power Query to the source',
      'Defect reports with the failing step, evidence and root cause',
    ],
    productIds: ['qa-ai-autonomous-testing-platform'],
    link: { label: 'About Power BI Testing & RCA', href: '/power-bi-testing-services/' },
  },
];

const serviceName = (id: string) => SERVICES.find(service => service.id === id)!.name;

/** Which service each application belongs to. */
const APPLICATION_SERVICE: Record<string, string> = {
  'ai-migration-factory-databricks-control-plane': 'migration',
  'qlik-to-powerbi-migration': 'migration',
  'tableau2pbi-enterprise-bi-migration-workbench': 'migration',
  'postgresql-to-sqlserver-migration': 'migration',
  'ai-reporting-platform': 'reporting',
  'ai-l1-support-agent': 'agents',
  'ai-recruitment-agent': 'agents',
  'ai-marketing-agent-': 'agents',
  'vtab-office-suite-365-unified-enterprise-workspace-sso-hub': 'applications',
  'smart-invoice-management-system': 'applications',
  'faceauth': 'applications',
  'buildsmart-estimator': 'applications',
  'gbti-smart-home-builder': 'applications',
  'packaging-optimization-platform': 'applications',
  'qa-ai-autonomous-testing-platform': 'testing',
};

/** Which part of a business each dashboard is for. */
const DASHBOARD_AREA: Record<string, string> = {
  'all-phase-dashboard': 'Manufacturing',
  'final-quality-inspection-dashboard': 'Manufacturing',
  'food-inspection-dashboard': 'Food Safety',
  'energy-consumption-dashboard': 'Energy',
  'e-grow-analysis-dashboard': 'Sales & Marketing',
  'google-analytics-dashboard': 'Sales & Marketing',
  'application-analysis-report': 'Customers',
  'hva-score-analysis-dashboard': 'Customers',
  'hr-analytics-dashboard': 'People & HR',
};

/** Replace a product's stored category with the site's own grouping. Unknown products keep theirs. */
export function applyServiceGroup(product: Product): Product {
  const service = APPLICATION_SERVICE[product.id];
  if (service) return { ...product, category: serviceName(service), subcategory: undefined };
  const area = DASHBOARD_AREA[product.id];
  if (area) return { ...product, subcategory: area };
  return product;
}

/** Sort position of a category: services first, in the order above, then anything else. */
export function serviceOrder(category: string): number {
  const index = SERVICES.findIndex(service => service.name === category);
  return index === -1 ? SERVICES.length : index;
}
