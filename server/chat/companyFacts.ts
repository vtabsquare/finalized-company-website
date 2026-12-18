/**
 * Company facts the assistant may state. Keep these in step with the footer
 * (src/components/Footer.tsx) and the "Why Choose VTAB Square" section.
 * Anything not written here or in the site's content files is something the
 * assistant must not claim.
 */
export const COMPANY = {
  name: 'VTAB Square',
  email: 'Information@vtabsquare.com',
  phone: '+91 99625 97975',
  offices: [
    { city: 'Coimbatore, India', address: 'No:253, SS Square, 2nd Floor, Avarampalayam Road, New Siddhapudur, Coimbatore 641008, Tamil Nadu, India' },
    { city: 'Wausau, USA', address: '11 Scott Street, Wausau, WI 54403, USA' },
  ],
  youtube: 'https://www.youtube.com/@vtabsquarepvtltd3512',
};

/**
 * Short answers to questions visitors ask that no product page covers.
 * Each entry is written as site copy: plain, specific, no invented figures.
 */
export const COMPANY_FAQ: { id: string; title: string; text: string; url?: string }[] = [
  {
    id: 'faq-pricing',
    title: 'Pricing and quotes',
    text:
      'VTAB Square does not publish fixed prices. Each engagement is quoted after a short scoping call, because cost depends on the number of reports, tables or users, the source and target platforms, and the timeline. You can book a scoping call, or send your enquiry from this chat, and the team will prepare a written quotation.',
  },
  {
    id: 'faq-engagement',
    title: 'How an engagement works',
    text:
      'A typical engagement runs: a discovery call about your data sources, KPIs and goals; a scoping document and quotation; build or migration in stages with regular reviews; reconciliation of figures against the originals; then hand-over, training and support for changes.',
  },
  {
    id: 'faq-demo',
    title: 'Demos and trials',
    text:
      'Several products have a live, working demo on the website that you can open from the product\'s See Details page. For a guided walkthrough on your own use case, book a demo and the team will arrange a call.',
  },
  {
    id: 'faq-contact',
    title: 'Contact and talking to a person',
    text:
      'To reach a person at VTAB Square, email Information@vtabsquare.com, call +91 99625 97975, or book a demo through the website. Offices are in Coimbatore, India and Wausau, USA, so the team covers India and US business hours.',
    url: '/contact',
  },
  {
    id: 'faq-industries',
    title: 'Industries served',
    text:
      'The dashboards and products on the site come from work in manufacturing (production and quality inspection), SaaS businesses, e-commerce marketplaces, energy management, food safety and inspection, HR and people analytics, construction cost estimating, and IT support.',
  },
  {
    id: 'faq-data-security',
    title: 'Data handling and security',
    text:
      'Migrations are reconciled with row counts, checksums and KPI totals before cut-over, and Power BI reports are published with row-level security (RLS). Specific security, compliance or hosting requirements are agreed during scoping; the team can answer detailed questions on a call.',
  },
  {
    id: 'faq-support',
    title: 'Deployment, hand-over and post-deployment support',
    text:
      'Yes. Every engagement ends with hand-over, training for your team and support for changes after go-live. Migrations go live only after the figures are reconciled against the original system, and your team keeps using the old system until the new one is signed off. The level and length of ongoing support, and where the solution is deployed or hosted, are agreed during scoping and written into the quotation.',
  },
  {
    id: 'faq-flagship',
    title: 'Main products, most popular and best-selling offerings',
    text:
      'VTAB Square does not publish sales rankings. The main offerings, with the results shown on the site, are: AI Migration Factory & Databricks Control Plane (85% faster cloud migration); Qlik to Power BI Migration (80% reduction in migration cost); Tableau to Power BI Migration (70% faster migration); L1 Automation Agent for IT support (75% of L1 tickets auto-resolved); VTAB Onboarding Agent for hiring (70% faster hiring); AI Marketing Agent; VTAB Reporting Platform (10x faster executive reporting); and custom Power BI dashboards built for clients.',
  },
  {
    id: 'faq-timelines',
    title: 'How long a project or migration takes',
    text:
      'The site does not publish fixed timelines. The duration depends on the number of reports, tables or users and the platforms involved, and it is set out in the scoping document after the discovery call. Migrations run in stages, and teams keep using their current system until the new one has been reconciled and signed off.',
  },
  {
    id: 'faq-trial',
    title: 'Free trial',
    text:
      'The site does not offer a self-service free trial. Several products have a live, working demo on their See Details page, and the team can arrange a guided demo on your own use case.',
  },
  {
    id: 'faq-team-confirms',
    title: 'Certifications, NDA, compliance, on-premise hosting, clients and team size',
    text:
      'The website footer shows a SOC 2 Compliant badge. It does not publish other certifications (such as ISO), certificates or audit reports, compliance statements (GDPR, HIPAA), NDA terms, on-premise or self-hosted deployment options, client names, team size or company age. These are answered directly by the team during scoping; contact Information@vtabsquare.com or book a call.',
  },
  {
    id: 'faq-careers',
    title: 'Careers',
    text: 'Open roles are listed on the Careers page, where candidates can apply with a resume.',
    url: '/careers',
  },
];

/** Site pages the assistant may link to or open. */
export const SITE_PAGES: Record<string, string> = {
  '/': 'Home',
  '/solutions': 'Services',
  '/#section-bi-dashboards': 'Power BI dashboards',
  '/#ai-agents-section': 'AI agents',
  '/careers': 'Careers',
  '/contact': 'Contact',
  '/about': 'About us',
  '/sql-server-to-databricks-migration/': 'SQL Server to Databricks Migration',
  '/power-bi-consulting-services/': 'Power BI Consulting',
  '/ai-application-development/': 'AI Application Development',
  '/case-studies/sql-server-to-databricks-migration-factory': 'Databricks migration case study',
};

/**
 * What each product is for, in the words visitors use when they do not know its name
 * ("a reporting tool", "something for HR", "analytics app"). Used by search and shown to the model.
 * Keep to what the product really does; add a line when a product is added.
 */
export const PRODUCT_PURPOSE: Record<string, string> = {
  'ai-reporting-platform': 'The reporting and analytics tool VTAB Square offers: a reporting tool, analytics application and self-service BI platform for building dashboards and reports, KPI tracking, business intelligence, management and executive reporting, replacing slow manual Excel and spreadsheet reporting that takes days to prepare, asking questions of your data in plain English, scheduled report refresh, one version of the numbers across departments, a web-based alternative for sharing Power BI style reports.',
  'insight-ai': 'Desktop reporting tool and analytics application for building dashboards and reports from raw data, with AI insights and natural-language questions; business intelligence and KPI reporting.',
  'ai-l1-support-agent': 'IT support and helpdesk automation, service desk AI agent, IT ticket automation, password resets, account unlocks, VPN issues, ServiceNow and Jira tickets, Microsoft Teams and Slack support bot.',
  'ai-recruitment-agent': 'HR and hiring application: recruitment software, applicant tracking, resume and CV screening, interview scheduling, coding interviews, offer letters and employee onboarding.',
  'ai-marketing-agent-': 'Marketing and commercial application: social media marketing, campaign creation, ad copy and creative design, Instagram, Facebook and WhatsApp publishing, replying to customer comments and messages, sales and marketing automation.',
  'tableau2pbi-enterprise-bi-migration-workbench': 'Moving reports from Tableau to Power BI: Tableau migration, converting Tableau workbooks and calculated fields to DAX, retiring Tableau licences.',
  'qlik-to-powerbi-migration': 'Moving reports from QlikView or Qlik to Power BI: Qlik migration, converting Set Analysis to DAX and load scripts to Power Query, retiring Qlik licences.',
  'ai-migration-factory-databricks-control-plane': 'Cloud data migration: moving an old or slow SQL Server (or Oracle, MySQL, PostgreSQL) data warehouse to the Databricks lakehouse, converting stored procedures and T-SQL to Spark, data modernization.',
  'postgresql-to-sqlserver-migration': 'Database migration from PostgreSQL (Postgres) to Microsoft SQL Server (MSSQL), converting PL/pgSQL to T-SQL with zero data loss.',
  'faceauth': 'HR attendance application: face recognition attendance, time and attendance, clocking in and out, biometric attendance without hardware, stopping buddy punching, attendance for remote and field staff.',
  'smart-invoice-management-system': 'Finance and accounting application: invoicing and billing software, GST invoices, client billing for small and mid-size businesses, invoice records.',
  'buildsmart-estimator': 'Construction application: construction cost estimation, house building cost estimate, bill of quantities (BOQ), quotations for builders and contractors.',
  'vtab-office-suite-365-unified-enterprise-workspace-sso-hub': 'HR and office application: employee portal with single sign-on (SSO), HR, payroll, appraisals and performance reviews, meetings, one login for all company apps.',
  'hr-analytics-dashboard': 'HR dashboard and people analytics in Power BI: workforce, headcount, attendance, employee performance and engagement reporting.',
  'all-phase-dashboard': 'Manufacturing operations dashboard in Power BI: procurement, supplier performance, material inspection, quality, rejection, rework and production reporting.',
  'final-quality-inspection-dashboard': 'Manufacturing quality dashboard in Power BI: final inspection results, rejection and rework rates, quality compliance.',
  'energy-consumption-dashboard': 'Energy dashboard in Power BI: electricity, gas and solar consumption across sites and plants, energy cost and sustainability reporting.',
  'e-grow-analysis-dashboard': 'E-commerce dashboard in Power BI: online marketplace (such as Amazon) sales, product performance, search rankings, market share and brand visibility for sellers.',
  'google-analytics-dashboard': 'Website analytics dashboard in Power BI: Google Analytics website traffic, visitors, acquisition channels and engagement.',
  'food-inspection-dashboard': 'Food safety dashboard in Power BI: food inspections, laboratory results, compliance and regulatory reporting.',
  'application-analysis-report': 'SaaS and subscription analytics dashboard in Power BI: customer growth, subscriptions, revenue trends and user engagement for a digital platform or app.',
  'hva-score-analysis-dashboard': 'User activity scoring dashboard in Power BI: High Value Action (HVA) scores, user engagement and performance trends.',
};

/** When each service is the answer, in visitors' words. */
export const SERVICE_PURPOSE: Record<string, string> = {
  migration: 'Use it when: moving off a legacy database or BI tool, migrating old reports, changing platforms, moving to the cloud.',
  reporting: 'Use it when: you need custom Power BI dashboards or reports built for your data, Power BI consulting, or slow Power BI reports tuned.',
  agents: 'Use it when: you want AI agents or automation for repeated daily work in IT support, hiring or marketing.',
  applications: 'Use it when: you need ready-made or custom business software for attendance, invoicing, HR, payroll or construction estimates.',
  testing: 'Use it when: bugs reach customers, manual regression testing is slow, you want automated testing of web or Windows apps, or a Power BI report shows a wrong number or figure and you need the root cause found.',
};
