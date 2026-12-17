import type { Product } from '../types';

/**
 * The text and pictures on each product's "See details" page, in plain language.
 * Keyed by product id. A product with no entry gets a shorter page built from its
 * database record (see `storyFor` at the end of this file).
 */
export interface Shot {
  src: string;
  alt: string;
  /** Short line shown under the picture. */
  note: string;
  /** True for a picture drawn with made-up figures, so the page can say so. */
  sample?: boolean;
  /** True for a still from an advert, which does not show the application itself. */
  film?: boolean;
}

export interface ProductStory {
  /** What the product does, as one short line. */
  headline: string;
  /** What it is, then the problem it solves. */
  about: string[];
  madeFor: string[];
  hero: Shot;
  features: { title: string; text: string; shot?: Shot }[];
  /** How it helps different people in a normal working day. */
  daily: { who: string; text: string }[];
  /** Where it saves time or money. */
  savings: { title: string; text: string }[];
  steps: { title: string; text: string }[];
  worksWith: string[];
  /** Set to false when the video saved against the product is wrong or unavailable. */
  showVideo?: boolean;
  /** The advert that plays at the top. Used instead of the video or demo link saved against the product. */
  videoUrl?: string;
  demoUrl?: string;
  /** A recording of how the application is used. Until there is one, the page shows a tour of its screens. */
  demoVideoUrl?: string;
  /** Set to false when visitors cannot open the presentation. */
  showSlides?: boolean;
}

const shot = (file: string, alt: string, note: string): Shot => ({ src: `/media/products/${file}.webp`, alt, note });
const sample = (file: string, alt: string, note: string): Shot => ({ ...shot(`sample-${file}`, alt, note), sample: true });

const film = (file: string, alt: string, note: string): Shot => ({ ...shot(file, alt, note), film: true });

/** Every dashboard is delivered the same way. */
const DASHBOARD_STEPS = [
  { title: 'Data Source Integration', text: 'We connect your databases, ERP and files to Power BI through Power Query, with a scheduled refresh.' },
  { title: 'KPI & Data Model Design', text: 'Together we agree the KPIs and how each is calculated, then build a star-schema model and DAX measures.' },
  { title: 'Build & Reconcile', text: 'We design the report pages in your branding and reconcile every figure against your source records.' },
  { title: 'Deploy & Hand Over', text: 'We publish to the Power BI Service with row-level security, train your users and stay on hand for changes.' },
];

export const PRODUCT_STORIES: Record<string, ProductStory> = {
  'ai-l1-support-agent': {
    headline: 'An AI service desk agent that resolves L1 tickets around the clock.',
    about: [
      'L1 Automation Agent is a virtual first-line (L1) member of your IT service desk. Staff describe the problem in normal words, and it resolves the common ones itself, such as password resets, account unlocks, VPN issues and shared-folder access, through Microsoft Graph and Active Directory.',
      'Most IT tickets are small and repeat every day, yet people still wait in a queue for them. The agent clears routine tickets straight away and escalates the rest, so your engineers have time for L2 and L3 work.',
    ],
    madeFor: ['IT Service Desk Teams', 'Enterprises with Large Workforces', 'Shift-Based Operations'],
    hero: sample('helpdesk-chat', 'A staff member asks the IT assistant to reset a password and it is done in the chat', 'Asking for help in a chat'),
    features: [
      { title: 'Automated Remediation', text: 'Resets passwords, unlocks Active Directory and Entra ID accounts, grants approved group access and walks users through VPN fixes in the chat.', shot: sample('helpdesk-requests', 'List of IT requests showing which were solved by the assistant', 'Solved and passed-on requests') },
      { title: 'ITSM Integration', text: 'Staff can ask through Slack, Microsoft Teams, email or the web. Tickets are created and updated both ways in Jira Service Management or ServiceNow.', shot: film('helpdesk-connections', 'The assistant connected to everyday work tools', 'From our product film') },
      { title: 'Smart Escalation', text: 'Anything risky or unusual goes to your engineers with a root-cause summary of what was tried, so nobody has to explain the problem twice.', shot: film('helpdesk-waiting', 'An employee waiting for IT support', 'The long wait this removes') },
      { title: 'Knowledge Base Search (RAG)', text: 'Answers come from your own SOPs and IT knowledge base, not from guesswork.' },
      { title: 'Approval Workflows', text: 'Policy guardrails decide which actions need a manager\'s approval first.' },
      { title: 'Full Audit Trail', text: 'Every ticket, answer and action is logged for compliance reviews.' },
    ],
    daily: [
      { who: 'Employee', text: 'Forgets a password before the first meeting of the day, asks in Teams and gets back to work without raising a ticket.' },
      { who: 'Service Desk Analyst', text: 'Starts the morning with the few tickets that need real attention, each with a clear summary.' },
      { who: 'IT Operations Manager', text: 'Sees the most frequent ticket types and fixes the root cause, instead of the same problem again and again.' },
    ],
    savings: [
      { title: 'Lower Ticket Volume', text: 'Routine L1 tickets are resolved without an engineer.' },
      { title: 'Faster Resolution', text: 'Staff are not locked out while a simple request sits in a queue.' },
      { title: '24/7 Coverage', text: 'Night and weekend requests get an answer without extra shifts.' },
    ],
    steps: [
      { title: 'Ask', text: 'An employee describes the problem in their own words.' },
      { title: 'Classify', text: 'The agent verifies the user, classifies the intent and finds the right SOP.' },
      { title: 'Resolve', text: 'It fixes the issue, or requests approval first if your policy says so.' },
      { title: 'Log', text: 'The ticket is closed with notes, or escalated to your team.' },
    ],
    worksWith: ['Microsoft Teams', 'Slack', 'Jira Service Management', 'ServiceNow', 'Microsoft Entra ID', 'Active Directory', 'Email'],
    demoVideoUrl: 'https://pxkwgedplrygvqxbckxf.supabase.co/storage/v1/object/public/videos/L1%20Automation%20Demo%20Video.mp4',
  },

  'ai-marketing-agent-': {
    headline: 'A full marketing team in one application.',
    about: [
      'AI Marketing Agent plans, writes, designs and publishes your marketing. You write a short brief, and a team of ten AI agents shares the work: one researches, one writes, one creates the visuals, one fact-checks, and so on.',
      'Small teams often jump between separate tools for copywriting, design and posting, and customer messages get missed. Here the whole campaign, and the replies to it, are managed in one place.',
    ],
    madeFor: ['Marketing Teams', 'Small Business Owners', 'Marketing Agencies'],
    hero: shot('marketing-home', 'Home screen of the marketing workspace with several finished campaigns', 'The campaign workspace'),
    features: [
      { title: 'Multi-Agent Campaign Team', text: 'Watch ten specialized AI agents collaborate in a shared thread, answer their questions and change direction at any time.', shot: shot('marketing-team', 'The helpers discussing a campaign, with the finished post shown beside it', 'The team at work on a campaign') },
      { title: 'Unified Social Inbox', text: 'Comments and messages from every channel arrive together. A reply is drafted for each one, and you approve, edit or reject it.', shot: shot('marketing-replies', 'Customer comments from several channels with suggested replies', 'Suggested replies waiting for approval') },
      { title: 'Brief-to-Campaign Generation', text: 'Say what you are promoting, the target audience and the goal. The plan, copy and creatives follow from that.', shot: { src: '/media/ai-marketing-poster.png', alt: 'A poster designed by the marketing agent', note: 'A poster made by the application' } },
      { title: 'Brand & Fact Check', text: 'A brand-guardian agent checks prices and claims against the information you supplied before anything goes out.' },
      { title: 'Omnichannel Publishing', text: 'Posts go to Facebook, Instagram and WhatsApp through the Meta Graph and WhatsApp Cloud APIs.' },
      { title: 'Campaign Performance Insights', text: 'Results are reviewed after each campaign and used to improve the next one.' },
    ],
    daily: [
      { who: 'Business Owner', text: 'Types a few lines about a new offer in the morning and reviews ready-made posts the same day.' },
      { who: 'Marketing Specialist', text: 'Approves replies to customers from one screen instead of opening every app.' },
      { who: 'Sales Representative', text: 'Hears about interested leads while they are still interested.' },
    ],
    savings: [
      { title: 'Fewer Tools', text: 'Copywriting, design, scheduling and replies no longer need their own subscriptions.' },
      { title: 'Less Agency Spend', text: 'Everyday content can be produced in-house.' },
      { title: 'Fewer Lost Leads', text: 'Messages are not left unanswered for hours.' },
    ],
    steps: [
      { title: 'Brief', text: 'Describe the campaign in a short form.' },
      { title: 'Create', text: 'The agents research, write and design it.' },
      { title: 'Approve', text: 'You review the result and request changes.' },
      { title: 'Publish & Engage', text: 'Posts go live and customer messages come back to one inbox.' },
    ],
    worksWith: ['Facebook', 'Instagram', 'WhatsApp', 'Meta Graph API', 'Google Gemini'],
  },

  'ai-recruitment-agent': {
    headline: 'From first application to signed offer, in one place.',
    about: [
      'VTAB Recruitment Agent is an AI hiring assistant for your talent acquisition team. It collects applications, screens every resume, builds the shortlist, schedules the interviews, runs them online and prepares the offer letter.',
      'Hiring takes long because recruiters spend days screening resumes and coordinating calendars. The application handles that routine work, and your team makes the hiring decisions.',
    ],
    madeFor: ['HR & Talent Acquisition Teams', 'Staffing Agencies', 'High-Volume Hiring Teams'],
    hero: { src: 'https://tszaospgtkugqzoqqdes.supabase.co/storage/v1/object/public/product-media/images/1797415540000-VTAB_AI_Recruitment_Agent_Banner.png', alt: 'VTAB Recruitment Agent shown on a laptop with each hiring stage', note: 'The hiring stages at a glance' },
    features: [
      { title: 'AI Resume Screening & Scoring', text: 'Each candidate is scored against the job requirements, with strengths and gaps written out. You approve the shortlist with one click.', shot: sample('recruit-shortlist', 'Shortlist of candidates with a match score and suggestion for each', 'A shortlist ready for approval') },
      { title: 'Automated Interview Scheduling', text: 'Candidates pick from open slots, invitations go to Google Calendar and reminders are sent. Double-booking is prevented.', shot: sample('recruit-interviews', 'Weekly calendar with booked interview times', 'A week of interviews') },
      { title: 'Built-In Video Interviews', text: 'Video calls, a timer, role-specific question sets and a coding assessment are built in.' },
      { title: 'Explainable, Fair Scoring', text: 'Every score is explained, and borderline candidates go to a recruiter for review.' },
      { title: 'Offer Letter Generation', text: 'Offer letters and policy documents are filled in for each person and accepted online.' },
      { title: 'Candidate Communication', text: 'Automated emails go out at each stage, so nobody is left wondering.' },
    ],
    daily: [
      { who: 'Recruiter', text: 'Opens a ranked shortlist in the morning instead of a folder of unread resumes.' },
      { who: 'Hiring Manager', text: 'Joins interviews from a calendar link, with the candidate summary already there.' },
      { who: 'Candidate', text: 'Picks a convenient time and hears back quickly, which leaves a good impression of your company.' },
    ],
    savings: [
      { title: 'Less Manual Screening', text: 'Hours of resume reading and scheduling are taken off your recruiters.' },
      { title: 'Shorter Time-to-Hire', text: 'The sooner a role is filled, the less work piles up on others.' },
      { title: 'Better Quality of Hire', text: 'Every candidate is measured against the same requirements.' },
    ],
    steps: [
      { title: 'Apply', text: 'Resumes arrive by email or through your careers page.' },
      { title: 'Shortlist', text: 'The application scores them and you approve.' },
      { title: 'Interview', text: 'Slots are booked and the interview is held online.' },
      { title: 'Offer', text: 'The offer letter is prepared, sent and accepted.' },
    ],
    worksWith: ['Gmail', 'Google Calendar', 'PDF and Word Resumes', 'Jitsi Video Calls', 'PostgreSQL'],
    showVideo: false, // no longer available on YouTube
  },

  'ai-migration-factory-databricks-control-plane': {
    headline: 'Migrate SQL Server to Databricks, one governed stage at a time.',
    about: [
      'This application migrates data and code from Microsoft SQL Server to the Databricks Lakehouse. It discovers your schemas and dependencies, designs a Medallion architecture (Bronze, Silver, Gold), converts T-SQL to Spark SQL and PySpark, and reconciles the result.',
      'Doing this by hand takes specialists months, and small mistakes are hard to spot. The application takes the team through fixed, governed stages from DEV to PROD, so nothing is skipped and every change can be reviewed.',
    ],
    madeFor: ['Data Engineering Teams', 'IT & Data Platform Leaders', 'Companies Moving to the Cloud'],
    hero: { src: '/media/ai-migration-factory-showcase.png', alt: 'Data moving from SQL Server to Databricks', note: 'From SQL Server to Databricks' },
    features: [
      { title: 'Migration Control Plane', text: 'Projects, progress, reviews and issues on a single screen. Each stage unlocks only when the one before it is complete.', shot: shot('databricks-home', 'Overview screen with the stages of the migration', 'The migration overview') },
      { title: 'Medallion Architecture', text: 'Tables are organized into Bronze (raw), Silver (cleansed) and Gold (business-ready) layers on Delta Lake, so the new platform is tidy from day one.', shot: shot('databricks-layers', 'Screen that sorts tables into bronze, silver and gold groups', 'Bronze, Silver and Gold layers') },
      { title: 'Schema Discovery', text: 'Connect each source once. The application reads its tables, keys and the dependencies between them.', shot: shot('databricks-sources', 'Screen for adding the databases to move', 'Adding your databases') },
      { title: 'T-SQL to Spark Conversion', text: 'Stored procedures and views are converted to Spark SQL and PySpark, with AI-assisted repair for your engineers to review.' },
      { title: 'DEV → TEST → UAT → PROD', text: 'Changes are promoted through four environments before they reach production.' },
      { title: 'Unity Catalog Governance', text: 'Access, lineage and approvals are recorded for audit.' },
    ],
    daily: [
      { who: 'Project Manager', text: 'Answers "how far along are we?" by opening one screen.' },
      { who: 'Data Engineer', text: 'Reviews generated code instead of hand-writing the same kind of script for every table.' },
      { who: 'Business Stakeholder', text: 'Keeps working on the old system until the new one has been reconciled.' },
    ],
    savings: [
      { title: 'Less Manual Coding', text: 'Repeated conversion work is automated.' },
      { title: 'Data Reconciliation', text: 'Row counts and checksums are compared before and after the move.' },
      { title: 'Retire Legacy Servers', text: 'After cut-over you stop paying for hardware and licenses you no longer need.' },
    ],
    steps: [
      { title: 'Connect', text: 'Link your SQL Server source and the Databricks workspace.' },
      { title: 'Design', text: 'Review every table and its Medallion layer.' },
      { title: 'Convert & Load', text: 'Generate, review and run the pipelines.' },
      { title: 'Reconcile & Cut Over', text: 'Compare the results, approve and go live.' },
    ],
    worksWith: ['Microsoft SQL Server', 'PostgreSQL', 'MySQL', 'Oracle', 'Databricks', 'Delta Lake', 'Unity Catalog'],
    demoUrl: 'https://databricks-migration-factory-9ym2.onrender.com/?embed=true',
    demoVideoUrl: 'https://pxkwgedplrygvqxbckxf.supabase.co/storage/v1/object/public/videos/SQL%20Server%20To%20Databricks.mp4',
  },

  'qlik-to-powerbi-migration': {
    headline: 'Bring your QlikView reports to Power BI without starting again.',
    about: [
      'This application converts QlikView applications into Microsoft Power BI reports. It parses the QlikView load script and expressions, translates Set Analysis into DAX measures, rebuilds the load logic in Power Query (M) and reconstructs the data model as a star schema.',
      'Companies often pay for QlikView long after they want to leave it, because rebuilding years of reports by hand is slow and risky. This gives you most of the work done, with a clear list of what still needs an expert.',
    ],
    madeFor: ['Companies Using QlikView', 'BI & Reporting Teams', 'IT Leaders Reducing License Costs'],
    hero: shot('qlik-analysis', 'Analysis of a QlikView file showing its sheets, charts and formulas', 'A QlikView report, fully analyzed'),
    features: [
      { title: 'QlikView Script Analysis', text: 'Upload your QlikView files and see every sheet, chart, expression, variable and data source counted and listed.', shot: shot('qlik-files', 'Upload screen showing how many files were read', 'Files read and ready') },
      { title: 'Set Analysis to DAX', text: 'QlikView expressions and Set Analysis are translated into DAX measures. Each one is marked as ready, or as needing review.', shot: film('qlik-film', 'Reports passing from one system to another', 'From our product film') },
      { title: 'Star-Schema Data Model', text: 'Tables and relationships are rebuilt so customers, orders and products stay connected the way your reports expect.' },
      { title: 'Load Script to Power Query (M)', text: 'QlikView ETL logic is regenerated as Power Query steps.' },
      { title: 'Reconciliation Testing', text: 'Converted measures are compared with QlikView totals and sub-totals before hand-over.' },
      { title: 'Power BI & Fabric Ready', text: 'You receive a package to open in Power BI Desktop or publish to Microsoft Fabric.' },
    ],
    daily: [
      { who: 'Business User', text: 'Opens a familiar report in Power BI, next to the other Microsoft tools used every day.' },
      { who: 'BI Developer', text: 'Spends time improving reports instead of re-typing old expressions.' },
      { who: 'IT Manager', text: 'Supports one BI platform instead of two.' },
    ],
    savings: [
      { title: 'One License, Not Two', text: 'You can retire QlikView once the move is complete.' },
      { title: 'Less Rebuilding', text: 'Logic that was built once does not have to be rebuilt by hand.' },
      { title: 'No Reporting Gap', text: 'Teams keep using their QlikView reports until the Power BI versions are signed off.' },
    ],
    steps: [
      { title: 'Upload', text: 'Add your QlikView files. Section Access passwords are removed first.' },
      { title: 'Analyze', text: 'See what each application contains.' },
      { title: 'Convert', text: 'Expressions, data model and layouts are rebuilt.' },
      { title: 'Validate & Export', text: 'Reconcile the figures and open the result in Power BI.' },
    ],
    worksWith: ['QlikView', 'QlikView Scripts', 'Microsoft Power BI', 'DAX', 'Power Query (M)', 'Microsoft Fabric'],
    demoVideoUrl: 'https://pxkwgedplrygvqxbckxf.supabase.co/storage/v1/object/public/videos/qlik-to-powerbi-demo.mp4',
  },

  'tableau2pbi-enterprise-bi-migration-workbench': {
    headline: 'Switch from Tableau to Power BI with your reports intact.',
    about: [
      'This application migrates reports from Tableau to Microsoft Power BI. Upload your workbooks (TWB or TWBX) and it inventories what is inside, traces each data source, converts calculated fields to DAX and prepares the Power BI version.',
      'Changing BI platforms usually means rebuilding every report one by one. Here the routine part is prepared for you, and the parts that need expert judgment are clearly flagged.',
    ],
    madeFor: ['Companies Using Tableau', 'BI & Reporting Teams', 'IT Leaders Reducing License Costs'],
    hero: shot('tableau-home', 'Start screen of the Tableau to Power BI workbench', 'The migration workbench'),
    features: [
      { title: 'Workbook Assessment', text: 'It recognizes what you uploaded, scores how well it can be converted and recommends the best migration route.', shot: shot('tableau-check', 'Results of checking an uploaded Tableau package', 'The check after uploading') },
      { title: 'Extract to Live Source', text: 'Tableau extracts (.hyper) hold only a copy of the data. The application traces them back to the original source, so the new report stays current.' },
      { title: 'Calculated Fields to DAX', text: 'Tableau calculations and LOD expressions are rewritten as DAX measures and listed for review.' },
      { title: 'Visual Mapping', text: 'For each Tableau visual you see the Power BI visual that suits it best.' },
      { title: 'Data Model Rebuild', text: 'Relationships between your tables are read and rebuilt in the Power BI model.' },
      { title: 'Clear Migration Gaps', text: 'Complex calculations, row-level security and pixel-exact layouts are flagged for an expert to confirm.' },
    ],
    daily: [
      { who: 'BI Developer', text: 'Starts from a prepared report instead of a blank canvas.' },
      { who: 'Business User', text: 'Finds the same figures in the new platform and can trust them.' },
      { who: 'IT Manager', text: 'Knows before the project begins which reports are simple and which need more effort.' },
    ],
    savings: [
      { title: 'Lower License Costs', text: 'You can retire Tableau once your reports have moved.' },
      { title: 'Accurate Estimates', text: 'You see the effort before you commit to it.' },
      { title: 'Less Rework', text: 'Existing reports are reused, not rebuilt from scratch.' },
    ],
    steps: [
      { title: 'Discover', text: 'Upload your workbooks and see what is in them.' },
      { title: 'Prepare', text: 'Map the data sources and table relationships.' },
      { title: 'Convert', text: 'Generate the DAX measures and visuals.' },
      { title: 'Validate & Deliver', text: 'Reconcile the figures and export the new report.' },
    ],
    worksWith: ['Tableau', 'Tableau Prep', 'Microsoft Power BI', 'DAX', 'Excel and CSV Files'],
    demoVideoUrl: 'https://pxkwgedplrygvqxbckxf.supabase.co/storage/v1/object/public/videos/tableau-to-powerbi-demo.mp4',
  },

  'postgresql-to-sqlserver-migration': {
    headline: 'Change your database and keep every record.',
    about: [
      'This tool migrates your database from PostgreSQL to Microsoft SQL Server. It converts the schema and data types, translates PL/pgSQL functions, procedures and triggers into T-SQL, moves the data and validates the result.',
      'Companies often put off this move because they fear data loss or downtime. The tool keeps both databases in sync with Change Data Capture (CDC) while you keep working, then compares both sides to prove everything arrived.',
    ],
    madeFor: ['IT & Database Teams', 'Companies Standardizing on Microsoft', 'Software Product Owners'],
    hero: sample('db-compare', 'Table by table comparison of the old and new databases', 'Comparing old and new'),
    features: [
      { title: 'Data Validation', text: 'Row counts and checksums are compared table by table. Differences are listed, so you know exactly what to look at.', shot: shot('postgres-checks', 'List of checks completed during the move', 'From our product film') },
      { title: 'Change Data Capture (CDC)', text: 'New changes are replicated as they happen, which keeps the final cut-over window short.', shot: shot('postgres-progress', 'Progress of the transfer', 'From our product film') },
      { title: 'PL/pgSQL to T-SQL', text: 'Functions, stored procedures and triggers are translated for SQL Server, with a side-by-side diff to review.', shot: shot('postgres-servers', 'IT team working in a server room', 'The manual work this replaces') },
      { title: 'Parallel Bulk Load', text: 'Large tables are transferred in parallel to save time.' },
      { title: 'Sandbox Dry Run', text: 'The converted schema is tested in a SQL Server sandbox before go-live, and your source stays untouched.' },
      { title: 'Migration Report', text: 'You receive a record of everything moved and validated, plus a .BAK backup.' },
    ],
    daily: [
      { who: 'Finance Team', text: 'Continues to post payments while the migration runs in the background.' },
      { who: 'Database Administrator', text: 'Maintains one database platform, with one set of skills and backups.' },
      { who: 'Business Owner', text: 'Gets proof that no customer or order went missing.' },
    ],
    savings: [
      { title: 'Minimal Downtime', text: 'A short cut-over means less lost work.' },
      { title: 'Less Manual Rewriting', text: 'Specialists review the translation instead of writing it all.' },
      { title: 'Simpler Maintenance', text: 'Fewer platforms to support and license.' },
    ],
    steps: [
      { title: 'Analyze', text: 'The tool reads your PostgreSQL schema and code.' },
      { title: 'Translate', text: 'Tables, data types and PL/pgSQL are converted for SQL Server.' },
      { title: 'Replicate', text: 'Data is bulk-loaded and kept in sync with CDC.' },
      { title: 'Validate & Cut Over', text: 'Both sides are reconciled, then you switch over.' },
    ],
    worksWith: ['PostgreSQL', 'Microsoft SQL Server', 'T-SQL'],
    demoVideoUrl: 'https://pxkwgedplrygvqxbckxf.supabase.co/storage/v1/object/public/videos/postgres-to-sqlserver-demo.mp4',
  },

  'ai-reporting-platform': {
    headline: 'Your business KPIs, in reports everyone can read.',
    about: [
      'VTAB Reporting Platform is where your company builds, publishes and governs its reports. Connect your data sources, model the data, drag visuals onto a page and publish it to the web, where colleagues open it in a browser.',
      'In many companies each department keeps its own spreadsheet, and meetings begin with a debate about whose number is right. With one governed semantic layer, everybody works from a single source of truth.',
    ],
    madeFor: ['Leadership Teams', 'Sales & Marketing Teams', 'Finance Teams', 'BI & Reporting Teams'],
    hero: shot('reporting-map', 'A report with charts, a map and a table in VTAB Reporting Studio', 'A published report'),
    features: [
      { title: 'Drag-and-Drop Report Builder', text: 'Choose a visual, place it on the page and pick the measures. Maps, tables and KPI cards are added the same way.', shot: shot('reporting-build', 'Placing charts on a new report', 'Creating a new report') },
      { title: 'Natural-Language Queries', text: 'Type a question such as "sales by region last month" and the platform generates the SQL or DAX and returns the answer as a chart.', shot: shot('reporting-dashboard', 'A dashboard with many kinds of charts', 'Many chart types on one page') },
      { title: 'Role-Based Access & Usage Analytics', text: 'Give each user or team access to their own reports with role-based security, and track how the platform is being used.', shot: shot('reporting-admin', 'Administration screen with users and access', 'Managing people and access') },
      { title: 'Scheduled Data Refresh', text: 'Reports refresh on a schedule, so nobody has to rebuild them each week.' },
      { title: 'Anomaly Detection & Alerts', text: 'Unusual changes in your KPIs are flagged early.' },
      { title: 'AI Trend Narratives', text: 'A short written summary explains what changed, next to the chart.' },
    ],
    daily: [
      { who: 'Leadership Team', text: 'Opens one link before a meeting and sees how the business is performing.' },
      { who: 'Sales & Marketing Team', text: 'Checks which region or campaign needs attention without asking anyone for a file.' },
      { who: 'Business Analyst', text: 'No longer spends Monday morning merging spreadsheets.' },
    ],
    savings: [
      { title: 'Less Report Preparation', text: 'A report is built once and then refreshes itself.' },
      { title: 'Faster Decisions', text: 'Issues are spotted while there is still time to act.' },
      { title: 'Fewer Errors', text: 'Figures are not copied by hand from file to file.' },
    ],
    steps: [
      { title: 'Connect', text: 'Link your databases and files.' },
      { title: 'Model & Build', text: 'Model the data and build the report, or ask for it in plain words.' },
      { title: 'Publish', text: 'Share it with the right people.' },
      { title: 'Consume', text: 'Open it in a browser, always with the latest data.' },
    ],
    worksWith: ['PostgreSQL', 'Microsoft Azure', 'Azure Synapse', 'Power BI', 'Web Browsers'],
    videoUrl: '/media/Reporting Tool AV.mp4',
    demoVideoUrl: 'https://pxkwgedplrygvqxbckxf.supabase.co/storage/v1/object/public/videos/Reporting%20tool.mp4',
    demoUrl: 'https://reportservices.vtabsquare.com/?workspace=1&report=8682b28d-7505-4fcf-a377-3df8664f6369&embed=1',
  },

  'smart-invoice-management-system': {
    headline: 'Professional invoices without the paperwork.',
    about: [
      'Invoice Flow is a GST-ready billing application. Choose a client, add the line items, and it calculates the tax and totals, then generates a branded PDF invoice with your company details.',
      'Invoices made in spreadsheets take time, and one wrong total can delay a payment. Here client details and calculations are filled in for you, and every invoice is stored where you can find it.',
    ],
    madeFor: ['Small & Mid-Size Businesses', 'Finance & Accounts Teams', 'Professional Services Firms'],
    hero: shot('invoice-ready', 'A finished invoice shown in Invoice Flow', 'A finished invoice'),
    features: [
      { title: 'Client Directory', text: 'Names, billing addresses and tax IDs are kept in one list and filled in automatically.', shot: shot('invoice-client', 'Choosing a saved customer for a new invoice', 'Picking a customer') },
      { title: 'Branded PDF Export', text: 'Get a clean, branded document that is ready to email or print.', shot: shot('invoice-pdf', 'An invoice being saved as a PDF file', 'Saving as a PDF') },
      { title: 'Automatic GST & Totals', text: 'GST, subtotals and the final amount are calculated as you type.', shot: film('invoice-problem', 'Two people working late over spreadsheets and papers', 'The manual work this replaces') },
      { title: 'Multi-Entity Billing', text: 'Manage invoices for several companies or branches in one place.' },
      { title: 'Searchable Invoice Archive', text: 'Past invoices can be found and reopened at any time.' },
      { title: 'Digital Signature & Stamp', text: 'Add them to the invoice without printing and scanning.' },
    ],
    daily: [
      { who: 'Small Business Owner', text: 'Sends the invoice the day the job is finished, not at the end of the month.' },
      { who: 'Accountant', text: 'Finds any past invoice without searching through folders.' },
      { who: 'Client', text: 'Receives a clear invoice with nothing to question.' },
    ],
    savings: [
      { title: 'Less Data Entry', text: 'Details are entered once and reused.' },
      { title: 'Fewer Billing Errors', text: 'Correct totals mean fewer disputes and credit notes.' },
      { title: 'Faster Payment', text: 'The sooner an invoice goes out, the sooner you get paid.' },
    ],
    steps: [
      { title: 'Select', text: 'Choose your company and the client.' },
      { title: 'Add', text: 'Enter the products or services sold.' },
      { title: 'Review', text: 'Tax and totals are calculated automatically.' },
      { title: 'Send', text: 'Save the PDF and share it.' },
    ],
    worksWith: ['PDF', 'Google Sheets', 'Email'],
    showSlides: false, // the presentation asks visitors to sign in
  },

  'vtab-office-suite-365-unified-enterprise-workspace-sso-hub': {
    headline: 'Sign in once and open every business application.',
    about: [
      'VTAB Office Suite 365 is a single portal for your company\'s software with single sign-on (SSO). Staff sign in once and open HR, payroll, performance reviews, meetings and other tools from the same screen.',
      'When every tool has its own URL and password, people forget them, share them and lose time. One identity is easier for staff and simpler for IT to secure.',
    ],
    madeFor: ['Growing Companies', 'HR & Admin Teams', 'IT Administrators'],
    hero: shot('office-dark', 'Home screen of VTAB Office Suite 365 with all applications', 'The home screen'),
    features: [
      { title: 'Unified App Launcher', text: 'Recent apps are at the top, and the rest are grouped by purpose with a short description. A search box finds anything quickly.', shot: shot('office-light', 'The same home screen in light colors', 'Light and dark themes') },
      { title: 'Integrated HR, Payroll & Appraisals', text: 'Employee records are entered once and shared across the suite.' },
      { title: 'Meetings Built In', text: 'Schedule and join meetings from the same place.' },
      { title: 'Role-Based Access Control', text: 'People see only the applications their role needs.' },
      { title: 'Onboarding & Offboarding', text: 'One change grants a new hire access, or revokes it everywhere when someone leaves.' },
      { title: 'Extensible Platform', text: 'New applications can be added to the same portal later.' },
    ],
    daily: [
      { who: 'Employee', text: 'Signs in each morning and reaches every application with one click.' },
      { who: 'HR Generalist', text: 'Moves from attendance to payroll without re-entering the same details.' },
      { who: 'IT Administrator', text: 'Provisions a new hire in one place on day one.' },
    ],
    savings: [
      { title: 'Less Lost Time', text: 'No hunting for links and no repeated sign-ins.' },
      { title: 'Fewer Password Resets', text: 'One password to remember means fewer to reset.' },
      { title: 'Lower Security Risk', text: 'When someone leaves, their access to everything ends at once.' },
    ],
    steps: [
      { title: 'Set Up', text: 'We configure your company, teams and applications.' },
      { title: 'Invite', text: 'Staff receive one account each.' },
      { title: 'Sign In', text: 'They see their own applications on the home page.' },
      { title: 'Manage', text: 'You change access whenever needed.' },
    ],
    worksWith: ['HR', 'Payroll', 'Performance Reviews', 'Meetings', 'VTAB Applications'],
    demoUrl: 'https://vtab360.vtabsquare.com/demo?theme=dark',
  },

  'buildsmart-estimator': {
    headline: 'Know what a building will cost before you start.',
    about: [
      'BuildSmart Estimator produces construction cost estimates. Enter the built-up area, floors, rooms and finish level, and it generates a bill of quantities (BOQ) for the materials and a priced quotation for the client.',
      'Estimates made by hand can take days, and a small miscalculation can turn a good job into a loss. BuildSmart uses the same parametric method every time, with the material rates for your district.',
    ],
    madeFor: ['Builders & General Contractors', 'Civil Engineers', 'Architects'],
    hero: shot('build-home', 'BuildSmart home screen with the new estimate button', 'The BuildSmart home screen'),
    features: [
      { title: 'Guided Six-Step Estimate', text: 'Choose a package, enter the building details, pick materials, add rooms and extras, then preview. No CAD or engineering software needed.', shot: shot('build-package', 'Choosing a construction package in a new estimate', 'Choosing a package') },
      { title: 'Bill of Quantities (BOQ)', text: 'See how much cement, steel, sand, brick and aggregate the project needs, with the cost of each.', shot: sample('estimate', 'Estimate with a list of materials, costs and payment stages', 'Materials, cost and payment stages') },
      { title: 'Four Finish Levels', text: 'Compare Base, Standard, Premium and Luxury for the same building.' },
      { title: 'District-Wise Rate Master', text: 'Prices are based on current material rates for the site location.' },
      { title: 'Stage-Wise Payment Schedule', text: 'The total is split into milestones, such as foundation, walls and roof.' },
      { title: 'Branded Quotation PDF', text: 'Create a professional PDF with your company name for the client.' },
    ],
    daily: [
      { who: 'General Contractor', text: 'Gives a client a price while they are still in the office.' },
      { who: 'Site Engineer', text: 'Orders the right quantity of material from a clear list.' },
      { who: 'Homeowner', text: 'Understands what they are paying for, and when.' },
    ],
    savings: [
      { title: 'Less Material Waste', text: 'Accurate quantities mean fewer leftovers and emergency orders.' },
      { title: 'Protected Margins', text: 'Costs are less likely to be missed in the quotation.' },
      { title: 'More Bids Won', text: 'Less time on each estimate lets you respond to more clients.' },
    ],
    steps: [
      { title: 'Describe', text: 'Enter the location, area and number of floors.' },
      { title: 'Choose', text: 'Pick a package, materials and extras.' },
      { title: 'Review', text: 'Check the quantities and the price.' },
      { title: 'Share', text: 'Send the quotation to your client.' },
    ],
    worksWith: ['Google Sheets', 'PDF', 'Email'],
    demoUrl: 'https://build-smart-application.onrender.com/demo',
    demoVideoUrl: 'https://pxkwgedplrygvqxbckxf.supabase.co/storage/v1/object/public/videos/Buildsmart%20Demo%20Video.mp4',
  },

  faceauth: {
    headline: 'Touchless attendance with facial recognition.',
    about: [
      'FaceAuth lets staff clock in by looking at a camera. It verifies the person with facial recognition and liveness detection, records the time and geo-location, and needs no card, password or fingerprint reader.',
      'Cards get lost, queues form at the machine, and one person can clock in for another (buddy punching). FaceAuth removes all three problems and works with an ordinary laptop or phone camera.',
    ],
    madeFor: ['Offices & Manufacturing Plants', 'Companies with Remote Staff', 'HR & Payroll Teams'],
    hero: film('face-scan', 'An employee recognised by FaceAuth while entering an office', 'From our product film'),
    features: [
      { title: 'Liveness Detection & Anti-Spoofing', text: 'It checks for a live face, so a photo or video held up to the camera is rejected.', shot: { film: true, src: '/media/faceauth-biometric-hero.jpg', alt: 'Illustration of a face being checked', note: 'How a face is checked' } },
      { title: 'Real-Time Attendance Dashboard', text: 'See who has arrived, who is late and who is in a meeting, all on one screen.', shot: sample('attendance', 'Attendance list showing arrival times, locations and status', 'Attendance today') },
      { title: 'Geo-Fenced Check-In', text: 'Staff at home or at a client site can clock in too, and the GPS location is recorded with the time.', shot: film('face-arrive', 'An employee walking into an office', 'From our product film') },
      { title: 'Meeting & Break Tracking', text: 'Client visits and breaks are logged with a tap, so nobody fills in a paper timesheet.' },
      { title: 'Privacy by Design', text: 'Faces are stored as encrypted numeric templates (embeddings), not as photographs.' },
      { title: 'Anomaly Alerts', text: 'Supervisors receive an email alert when something looks wrong.' },
    ],
    daily: [
      { who: 'Employee', text: 'Looks at the camera on the way in and starts work. No queue and no badge to forget.' },
      { who: 'Shift Supervisor', text: 'Knows by 9:15 who is in and can plan the day.' },
      { who: 'Payroll Team', text: 'Uses verified attendance records at the end of the month.' },
    ],
    savings: [
      { title: 'Accurate Hours', text: 'You pay only for time actually worked.' },
      { title: 'No Badges or Hardware', text: 'Standard cameras are enough, with nothing to print or replace.' },
      { title: 'Fewer Payroll Corrections', text: 'Payroll does not have to fix timesheets by hand.' },
    ],
    steps: [
      { title: 'Enroll', text: 'Each person registers their face once.' },
      { title: 'Scan', text: 'They look at the camera when they arrive or leave.' },
      { title: 'Verify', text: 'FaceAuth confirms the person, time and location.' },
      { title: 'Record', text: 'The entry appears in the attendance log.' },
    ],
    worksWith: ['Web Browsers', 'Laptop and Phone Cameras', 'Microsoft Dataverse'],
  },

  'gbti-smart-home-builder': {
    headline: 'Plan, price and track a home from the first drawing.',
    about: [
      'GBTI Smart Home Builder helps builders manage a residential project from plan to handover. It reads the floor plan, estimates the cost, tracks progress on site and gives the homeowner a client portal.',
      'Building a home involves many people, and information is often spread across drawings, calls and messages. The application keeps the plan, the costs and the progress together.',
    ],
    madeFor: ['Home Builders', 'Real Estate Developers', 'Homeowners'],
    hero: { src: '/media/homescape360-hero.jpg', alt: 'Three-dimensional view of a house plan', note: 'A home seen in 3D before it is built' },
    features: [
      { title: 'Stage-Wise Progress Tracking', text: 'See what is finished, what is next and whether the project is on schedule and within budget.', shot: sample('home-progress', 'Progress of each building stage', 'Progress of a home') },
      { title: 'Floor Plan Takeoff', text: 'Rooms and dimensions are extracted from the drawing, so you do not have to measure and type them.' },
      { title: 'Cost Estimation', text: 'Material and supplier prices are combined in one estimate.' },
      { title: '3D Walkthrough', text: 'Clients can explore a 3D model before work begins.' },
      { title: 'Client Portal', text: 'Homeowners check progress themselves, whenever they like.' },
      { title: 'Photo-Based Progress Updates', text: 'Site photos help confirm which stage has been reached.' },
    ],
    daily: [
      { who: 'Home Builder', text: 'Checks several sites from one screen before visiting any of them.' },
      { who: 'Homeowner', text: 'Sees this week\'s progress without having to call.' },
      { who: 'Procurement Manager', text: 'Orders materials in time for the next stage.' },
    ],
    savings: [
      { title: 'Fewer Change Orders', text: 'Clients approve the design before walls go up.' },
      { title: 'Fewer Delays', text: 'Slipping stages are noticed early.' },
      { title: 'Less Time on Updates', text: 'Clients find answers themselves.' },
    ],
    steps: [
      { title: 'Plan', text: 'Upload the floor plan of the home.' },
      { title: 'Price', text: 'Review the estimate and choose materials.' },
      { title: 'Build', text: 'Record progress as each stage is finished.' },
      { title: 'Hand Over', text: 'The client has followed the project throughout.' },
    ],
    worksWith: ['Floor Plans', 'Site Photos', 'Web Browsers'],
  },

  'packaging-optimization-platform': {
    headline: 'The right box for every order.',
    about: [
      'This application uses cartonization and load-planning algorithms to pick the best box size for each order and the best way to load boxes into a truck or container.',
      'Boxes that are too big waste cardboard and dunnage, and you pay to ship empty space. The application compares the options in advance, so your team simply follows the plan.',
    ],
    madeFor: ['Warehouses & Distribution Centers', 'E-commerce Sellers', 'Manufacturers & Exporters'],
    hero: sample('packing', 'Comparison of box sizes for one order', 'Choosing the best box'),
    features: [
      { title: 'Truck & Container Load Planning', text: 'Boxes are arranged to maximize space and in drop-off order for multi-stop routes.', shot: sample('loading', 'Loading plan for a truck with three stops', 'A loading plan with three stops') },
      { title: 'Cartonization', text: 'It compares your carton sizes for each order and shows the space utilization.' },
      { title: 'Dunnage Calculation', text: 'The amount of void fill needed to protect the goods is calculated too.' },
      { title: 'Waste Reporting', text: 'See how much material each option uses.' },
      { title: 'WMS Integration', text: 'Recommendations can appear in the warehouse management system your packers already use.' },
      { title: 'Box Size Rationalization', text: 'Find out which carton sizes are worth keeping in stock.' },
    ],
    daily: [
      { who: 'Packing Associate', text: 'Sees which box to use and what goes in first.' },
      { who: 'Warehouse Manager', text: 'Fills trucks fully without trial and error.' },
      { who: 'Customer', text: 'Receives the goods undamaged, in a sensibly sized box.' },
    ],
    savings: [
      { title: 'Less Packaging Material', text: 'Smaller boxes need less cardboard and void fill.' },
      { title: 'Lower Freight Costs', text: 'More orders fit in the same truck.' },
      { title: 'Less Damage', text: 'Well-packed goods are returned less often.' },
    ],
    steps: [
      { title: 'Add Items', text: 'Dimensions and weights come from your order.' },
      { title: 'Compare', text: 'The application tests your carton sizes.' },
      { title: 'Pack', text: 'Your team follows the suggested sequence.' },
      { title: 'Load', text: 'Boxes are placed using the load plan.' },
    ],
    worksWith: ['Warehouse Management Systems', 'ERP Systems'],
  },

  'qa-ai-autonomous-testing-platform': {
    headline: 'Tell it what to check. It tests your software and finds the root cause.',
    about: [
      'QA-AI is an AI test automation platform for web and Windows applications. You describe a test case in plain English, or record your screen, and it runs the steps through Playwright and Windows UI Automation, like a person would.',
      'Manual regression testing before every release is slow, so it often gets cut short and customers find the defects. QA-AI reruns the full suite as often as you like and, when a step fails, performs a root-cause analysis (RCA) using screenshots and OpenTelemetry traces.',
    ],
    madeFor: ['Software Companies', 'QA & Test Teams', 'DevOps Teams'],
    hero: sample('test-run', 'A test written in plain words with the result of each step', 'A test written in plain words'),
    features: [
      { title: 'Root-Cause Analysis (RCA)', text: 'Every failure is traced to its cause: it shows whether the defect is in the UI, the API or the backend service, with the trace and screenshot as evidence.', shot: sample('test-report', 'Report listing passed and failed tests', 'The report before a release') },
      { title: 'Natural-Language Test Cases', text: 'Write the test as you would explain it to a colleague. No scripting needed.' },
      { title: 'Record-to-Test', text: 'Record yourself doing the task once and it becomes a reusable test.' },
      { title: 'Web & Windows Automation', text: 'One test can move between a web app (Playwright) and a desktop app (Windows UIA).' },
      { title: 'Biometric Flow Testing', text: 'Face sign-in screens can be tested with recorded camera feeds, without a person in front of the camera.' },
      { title: 'CI/CD Integration', text: 'Run regression suites automatically on every build, with pass/fail reports in HTML, JSON and PDF.' },
    ],
    daily: [
      { who: 'QA Engineer', text: 'Starts the full regression suite in the evening and reads the results in the morning.' },
      { who: 'Developer', text: 'Gets the exact failing step, screenshot and root cause, not just "it does not work".' },
      { who: 'Product Owner', text: 'Makes the release decision with a clear test report in hand.' },
    ],
    savings: [
      { title: 'Less Manual Testing', text: 'People do not have to click through the same screens each release.' },
      { title: 'Defects Found Early', text: 'Bugs cost less to fix before customers see them.' },
      { title: 'Faster Releases', text: 'Testing is no longer the bottleneck everybody waits for.' },
    ],
    steps: [
      { title: 'Describe', text: 'Write or record what should be tested.' },
      { title: 'Review', text: 'Confirm the steps it has understood.' },
      { title: 'Execute', text: 'It runs the test against your application.' },
      { title: 'Analyze', text: 'Open the report and the root cause of each failure.' },
    ],
    worksWith: ['Web Applications', 'Windows Desktop Applications', 'Playwright', 'OpenTelemetry', 'Excel Test Case Lists'],
    demoUrl: 'https://qa-testing-application-new-1.onrender.com/',
    demoVideoUrl: 'https://pxkwgedplrygvqxbckxf.supabase.co/storage/v1/object/public/videos/qa-testing-demo.mp4',
  },

  'all-phase-dashboard': {
    headline: 'Your whole manufacturing process on one screen.',
    about: [
      'The All Phase Dashboard is a Power BI report that follows your products from procurement to the final quality inspection. Every stage has its own page, and all of them share one data model built on your ERP data.',
      'When purchasing, production and quality each keep separate records, it is hard to see where a problem started. This dashboard lets you drill through from a finished product back to the supplier.',
    ],
    madeFor: ['Plant Managers', 'Procurement Teams', 'Quality Teams'],
    hero: shot('phase-process', 'Dashboard page for items rejected during production', 'Rejections During Production'),
    features: [
      { title: 'Supplier Price Analysis', text: 'See what each supplier charges over time and whether the price stays stable.', shot: shot('phase-suppliers', 'Table of supplier prices', 'Supplier price history') },
      { title: 'Rejection & Rework Analysis', text: 'Accepted, rejected and reworked quantities are shown for each item and period.', shot: shot('phase-items', 'Rejected and repaired items by period', 'Rejected and repaired items') },
      { title: 'Final Inspection Results', text: 'The last page shows which parts failed most often before delivery.', shot: shot('phase-final', 'Final rejection details by part', 'Final check results') },
      { title: 'Drill-Through Detail', text: 'Go from a total to the individual item behind it.' },
      { title: 'Item & Part Slicers', text: 'Filter to only the products you are responsible for.' },
      { title: 'Single Source of Truth', text: 'Every department works from the same data model.' },
    ],
    daily: [
      { who: 'Plant Manager', text: 'Starts the day by checking which stage needs attention.' },
      { who: 'Procurement Manager', text: 'Goes into a supplier review with the real rejection and price history.' },
      { who: 'Quality Engineer', text: 'Finds the part that fails most and works on that first.' },
    ],
    savings: [
      { title: 'Less Scrap & Rework', text: 'Recurring defects are spotted and stopped.' },
      { title: 'Smarter Sourcing', text: 'Price and quality are evaluated together.' },
      { title: 'No Manual Reporting', text: 'Teams do not have to collect figures from each department.' },
    ],
    steps: DASHBOARD_STEPS,
    worksWith: ['Power BI', 'DAX', 'Power Query', 'SQL Server', 'ERP Systems', 'Excel'],
    videoUrl: '/media/videos/powerbi/all-phase-dashboard-web.mp4',
  },

  'application-analysis-report': {
    headline: 'See how your app or SaaS business is growing.',
    about: [
      'The Application Analysis Report is a Power BI report for subscription businesses. It tracks customer acquisition, active subscriptions, revenue and engagement over time.',
      'These metrics usually live in separate systems, so it is hard to tell whether growth is real. The report brings them together in one data model.',
    ],
    madeFor: ['SaaS & Software Companies', 'Subscription Businesses', 'Product Managers'],
    hero: shot('application-overview', 'Overview page with customers, income and subscriptions', 'Overview Page'),
    features: [
      { title: 'Active Customer Trends', text: 'Track active customers by month and year, and spot a decline before it becomes serious.', shot: shot('application-trend', 'Active customers shown as a line over the years', 'Active customers by year') },
      { title: 'Revenue KPIs', text: 'See total revenue and how it moves with your customer numbers.' },
      { title: 'Plan Performance', text: 'Find out which subscription plans customers actually choose.' },
      { title: 'Period & Plan Slicers', text: 'Focus on one period, plan or customer segment.' },
      { title: 'Retention & Churn', text: 'See who renews and who leaves.' },
    ],
    daily: [
      { who: 'Product Manager', text: 'Checks whether last month\'s release brought more active customers.' },
      { who: 'Founder / CEO', text: 'Answers an investor\'s question with a current figure.' },
      { who: 'Customer Success Lead', text: 'Reaches out to customers whose usage is dropping.' },
    ],
    savings: [
      { title: 'Lower Churn', text: 'Keeping a customer usually costs less than acquiring a new one.' },
      { title: 'Better Pricing', text: 'Plans nobody chooses are easy to see.' },
      { title: 'Automated Reporting', text: 'The report refreshes by itself.' },
    ],
    steps: DASHBOARD_STEPS,
    worksWith: ['Power BI', 'DAX', 'Power Query', 'SQL Server', 'Excel'],
  },

  'e-grow-analysis-dashboard': {
    headline: 'Find out what sells online, and why.',
    about: [
      'The E-Grow dashboard is a Power BI report for brands selling on online marketplaces. It shows what shoppers search for, where your products rank in the results and your share of shelf against competing brands.',
      'Sales figures alone do not explain why a product sells. Seeing them beside search rank and advertising shows what to improve.',
    ],
    madeFor: ['E-commerce Sellers', 'Brand Managers', 'E-commerce Teams'],
    hero: shot('egrow-search', 'Page showing winning searches and product rankings', 'Searches & Product Rankings'),
    features: [
      { title: 'Organic vs Paid Share of Search', text: 'See how often you appear because shoppers find you organically, and how often because of a paid ad.', shot: shot('egrow-share', 'Natural and paid share by category, shop and brand', 'Organic and paid share') },
      { title: 'Winning Keywords', text: 'Find the search terms that drive the most sales.' },
      { title: 'Product Rank Tracking', text: 'Follow how your products move up or down in the results.' },
      { title: 'Competitor Benchmarking', text: 'See your share in each category and marketplace.' },
      { title: 'Multi-Country View', text: 'Switch between the countries you sell in.' },
    ],
    daily: [
      { who: 'Brand Manager', text: 'Sees that a product has dropped in the rankings and acts the same day.' },
      { who: 'Paid Media Manager', text: 'Moves budget away from keywords that already bring organic traffic.' },
      { who: 'Category Manager', text: 'Chooses which products to promote next.' },
    ],
    savings: [
      { title: 'Smarter Ad Spend', text: 'Spend only where it makes a difference.' },
      { title: 'Better Inventory Decisions', text: 'Stock more of what shoppers are searching for.' },
      { title: 'One Report', text: 'No more merging sales and search files by hand.' },
    ],
    steps: DASHBOARD_STEPS,
    worksWith: ['Power BI', 'DAX', 'Power Query', 'SQL Server', 'Marketplace Data'],
  },

  'energy-consumption-dashboard': {
    headline: 'See where your energy goes, building by building.',
    about: [
      'This Power BI dashboard shows how much electricity, natural gas and solar energy each of your buildings uses. Compare sites, see them on a map and follow consumption month by month.',
      'Energy bills arrive as one large number, long after the energy was used. The dashboard shows which building or department is behind it, so you know where to act.',
    ],
    madeFor: ['Facilities Managers', 'Multi-Site Organizations', 'Sustainability Teams'],
    hero: sample('energy-overview', 'Electricity, gas and solar energy by month', '12-Month Energy Use'),
    features: [
      { title: 'Building Benchmarking', text: 'The highest consumers are at the top, and unusual spikes are easy to notice.', shot: sample('energy-buildings', 'Energy used by each building with a warning where it is unusually high', 'Which buildings need attention') },
      { title: 'Energy Source Breakdown', text: 'Electricity, natural gas and solar are shown together or separately.' },
      { title: 'Geospatial Map View', text: 'See all your sites and their consumption on a map.' },
      { title: 'Department-Level Analysis', text: 'Find out which teams or areas use the most.' },
      { title: 'Solar Generation Tracking', text: 'See how much of your demand you cover yourself.' },
    ],
    daily: [
      { who: 'Facilities Manager', text: 'Notices that one building uses too much at night and checks the HVAC.' },
      { who: 'Finance Team', text: 'Understands why this month\'s bill is higher.' },
      { who: 'Sustainability Lead', text: 'Reports ESG progress with real figures.' },
    ],
    savings: [
      { title: 'Lower Energy Bills', text: 'You can only cut waste once you can see it.' },
      { title: 'Targeted Capital Spend', text: 'Repair or replace equipment where it matters most.' },
      { title: 'Less Manual Work', text: 'Meter readings do not have to be combined by hand.' },
    ],
    steps: DASHBOARD_STEPS,
    worksWith: ['Power BI', 'DAX', 'Power Query', 'SQL Server', 'Meter Data', 'Maps'],
  },

  'final-quality-inspection-dashboard': {
    headline: 'Catch defects before your customer does.',
    about: [
      'This Power BI dashboard shows the results of the final quality inspection before products ship: how many passed, how many need rework and how many were rejected.',
      'Inspection results often stay on paper or in separate files, so the same defect can continue for weeks. Here the pattern is visible while there is still time to correct it.',
    ],
    madeFor: ['Quality Teams', 'Production Managers', 'Plant Leadership'],
    hero: sample('final-overview', 'Passed, repaired and rejected products this month', 'Final Inspection Results'),
    features: [
      { title: 'Rejection Analysis', text: 'See which part failed, how often and in which period.', shot: shot('phase-final', 'Final rejection details by part', 'Final rejection page') },
      { title: 'Pass, Rework & Reject Rates', text: 'The three outcomes are always in view, as counts and percentages.' },
      { title: 'Production Line Comparison', text: 'Find out whether a defect comes from one line or all of them.' },
      { title: 'Trend Monitoring', text: 'Check whether a corrective action really worked.' },
      { title: 'Rework Effort', text: 'See how much time goes into fixing finished products.' },
    ],
    daily: [
      { who: 'Quality Inspector', text: 'Knows which defect to look for most carefully today.' },
      { who: 'Production Supervisor', text: 'Reviews yesterday\'s results for their own line.' },
      { who: 'Plant Leadership', text: 'Gets an honest view of quality without asking for a report.' },
    ],
    savings: [
      { title: 'Fewer Returns', text: 'Defective products stay inside the plant.' },
      { title: 'Less Rework', text: 'Fix the root cause, not each product.' },
      { title: 'Stronger Brand', text: 'Customers stay when quality is consistent.' },
    ],
    steps: DASHBOARD_STEPS,
    worksWith: ['Power BI', 'DAX', 'Power Query', 'SQL Server', 'ERP Systems', 'Excel'],
    showVideo: false, // the saved video shows the Food Inspection Dashboard
  },

  'food-inspection-dashboard': {
    headline: 'Food safety results you can act on.',
    about: [
      'The Food Inspection Dashboard is a Power BI report that combines inspection visits, laboratory test results and product classifications. It shows what was inspected, what passed and what needs attention.',
      'Inspection reports and lab results are often stored in different systems, which delays decisions when speed matters. With both in one data model, high-risk products stand out.',
    ],
    madeFor: ['Food Safety Regulators', 'Food Manufacturers', 'Quality & Laboratory Teams'],
    hero: shot('food-summary', 'Summary page of food inspections by product, result and country', 'Summary Page'),
    features: [
      { title: 'Inspection Outcomes', text: 'See how many inspections ended in each result, by product, project and city.', shot: shot('food-classes', 'Inspection results by product and city', 'Inspection results by type') },
      { title: 'Inspections by Area of Work', text: 'Compare inspection volume in each area, and how the total changed year over year.', shot: shot('food-products', 'Number of inspections by area of work and by year', 'Inspections by area and year') },
      { title: 'Laboratory Test Results', text: 'Lab results are linked to the inspection they belong to.' },
      { title: 'Drill-Through to Detail', text: 'Open the list of inspections behind any figure.' },
      { title: 'Year-over-Year Comparison', text: 'Check whether compliance is improving.' },
    ],
    daily: [
      { who: 'Food Safety Inspector', text: 'Plans the next visits around the products with the most findings.' },
      { who: 'Lab Manager', text: 'Sees which tests are failing more often.' },
      { who: 'Leadership Team', text: 'Has the facts ready when a question comes from the public or the press.' },
    ],
    savings: [
      { title: 'Risk-Based Inspections', text: 'Inspectors spend their time where the risk is highest.' },
      { title: 'Faster Action', text: 'Less time passes between a failed result and a decision.' },
      { title: 'Automated Compliance Reporting', text: 'Regular reports no longer have to be compiled by hand.' },
    ],
    steps: DASHBOARD_STEPS,
    worksWith: ['Power BI', 'DAX', 'Power Query', 'SQL Server', 'Laboratory Records'],
  },

  'google-analytics-dashboard': {
    headline: 'Understand your website visitors in minutes.',
    about: [
      'This Power BI dashboard pulls data from Google Analytics (GA4) and presents it simply: how many people visit, when they come, which channels bring them and which pages they read.',
      'Google Analytics holds a lot of detail across many menus, and most people only need a few answers. This dashboard puts those answers on a handful of clear pages.',
    ],
    madeFor: ['Marketing Teams', 'E-commerce Stores', 'Website Owners'],
    hero: shot('analytics-summary', 'Summary page with visitors, busiest times and countries', 'Summary Page'),
    features: [
      { title: 'Traffic Source Analysis', text: 'Compare sessions from organic search, social media, paid ads and referrals.', shot: shot('analytics-traffic', 'Visits over time and by source', 'Visits over time and by source') },
      { title: 'Page Performance', text: 'See which pages people open, engagement time and where they exit.', shot: shot('analytics-pages', 'Visits and time spent on each page', 'Results for each page') },
      { title: 'Peak Days & Hours', text: 'Know when your visitors are online.' },
      { title: 'New vs Returning Users', text: 'See whether people come back.' },
      { title: 'Audience Demographics', text: 'Look at countries and audience segments.' },
    ],
    daily: [
      { who: 'Marketing Manager', text: 'Sees on Monday which campaign drove traffic last week.' },
      { who: 'Content Marketing Team', text: 'Improves the page where most visitors exit.' },
      { who: 'E-commerce Owner', text: 'Sends offers at the hour when customers are online.' },
    ],
    savings: [
      { title: 'Better Ad ROI', text: 'Stop paying for channels that bring few visitors.' },
      { title: 'Higher Conversion', text: 'Small page improvements can bring more inquiries.' },
      { title: 'Automated Monthly Reporting', text: 'The figures refresh on their own.' },
    ],
    steps: DASHBOARD_STEPS,
    worksWith: ['Google Analytics 4', 'Google Analytics API', 'Power BI', 'DAX', 'Power Query'],
  },

  'hr-analytics-dashboard': {
    headline: 'Know your workforce at a glance.',
    about: [
      'The HR Analytics Dashboard is a Power BI report that gives your HR team one view of the workforce: headcount by department, absenteeism, payroll costs and hiring, using data from your HRMS.',
      'HR data is usually kept in several files, so simple questions take days to answer. Here the answers are ready, and early signs of attrition are easier to see.',
    ],
    madeFor: ['HR Leaders', 'Leadership Teams', 'Department Heads'],
    hero: shot('hr-summary', 'Summary page with staff numbers, salaries and departments', 'Summary Page'),
    features: [
      { title: 'Attendance & Absenteeism', text: 'See absence by department, position and month, and notice where it is rising.', shot: shot('hr-attendance', 'Attendance and absence page', 'Attendance and absence') },
      { title: 'Payroll Cost Analysis', text: 'Understand how pay is distributed across positions and how it changes over the years.' },
      { title: 'Hiring & Attrition', text: 'Compare new hires and leavers, and see which sources bring your best hires.' },
      { title: 'Attrition Risk Flags', text: 'Find teams where low attendance or engagement may lead to people leaving.' },
      { title: 'Diversity Insights', text: 'Track gender balance across departments.' },
    ],
    daily: [
      { who: 'HR Manager', text: 'Answers leadership\'s question during the meeting, not two days later.' },
      { who: 'Department Head', text: 'Sees rising absence and talks with the team in good time.' },
      { who: 'Leadership Team', text: 'Plans next year\'s headcount from real figures.' },
    ],
    savings: [
      { title: 'Better Retention', text: 'Replacing someone costs far more than noticing a problem early.' },
      { title: 'Less Time on Reports', text: 'HR staff do not have to prepare the same tables each month.' },
      { title: 'Accurate Workforce Budgeting', text: 'Budgets are based on actual payroll.' },
    ],
    steps: DASHBOARD_STEPS,
    worksWith: ['Power BI', 'DAX', 'Excel', 'HRMS', 'Microsoft OneDrive'],
  },

  'hva-score-analysis-dashboard': {
    headline: 'Find the customer actions that matter most.',
    about: [
      'HVA stands for "high-value action": something a visitor does on your website or app that signals real intent, such as requesting support or starting a download. This Power BI dashboard scores each action and tracks it over time.',
      'Counting visits does not tell you who is interested. Scoring the important actions shows which pages and features truly drive conversions.',
    ],
    madeFor: ['Digital Marketing Teams', 'Product Managers', 'Website Owners'],
    hero: shot('hva-scores', 'Scores of customer actions by page and month', 'HVA Score Page'),
    features: [
      { title: 'HVA Definitions Glossary', text: 'Each action is defined on its own page, so everyone reads the score the same way.', shot: shot('hva-words', 'List explaining what each action means', 'What each action means') },
      { title: 'Top & Bottom Performers', text: 'The five best and five weakest actions are always visible.' },
      { title: 'Page-Level Scoring', text: 'See which pages lead visitors to act.' },
      { title: 'Monthly Trend Analysis', text: 'Check whether a website change raised the score.' },
      { title: 'Date Range Filters', text: 'Look at any page and any period.' },
    ],
    daily: [
      { who: 'Marketing Manager', text: 'Sees which page brings high-intent visitors and sends more traffic there.' },
      { who: 'Product Manager', text: 'Decides which feature to improve next.' },
      { who: 'UX Designer', text: 'Finds out whether the new call-to-action beats the old one.' },
    ],
    savings: [
      { title: 'Focused Effort', text: 'Improve the pages that make a difference.' },
      { title: 'Data-Driven Decisions', text: 'Discussions start from a shared score.' },
      { title: 'Better Campaign ROI', text: 'Pay for engaged visitors, not just clicks.' },
    ],
    steps: DASHBOARD_STEPS,
    worksWith: ['Power BI', 'DAX', 'Power Query', 'SQL Server', 'Website Activity Data'],
  },
};

/** A shorter page for products added later that do not have their own text yet. */
function basicStory(product: Product): ProductStory {
  const features = (product.detailContent?.features?.length
    ? product.detailContent.features.map(({ title, description }) => ({ title, text: description }))
    : product.keyFeatures.map(title => ({ title, text: '' }))
  ).slice(0, 6);
  return {
    headline: product.shortDescription,
    about: product.fullDescription && product.fullDescription !== product.shortDescription ? [product.fullDescription] : [],
    madeFor: [],
    hero: { src: product.imageUrl || '', alt: product.title, note: '' },
    features,
    daily: [],
    savings: [],
    steps: [],
    worksWith: product.techStack,
  };
}

export const storyFor = (product: Product): ProductStory => {
  const base = PRODUCT_STORIES[product.id] ?? basicStory(product);
  type SavedStory = NonNullable<Product['detailContent']>['storyData'];
  const saved: SavedStory =
    product.detailContent?.storyData ??
    (product.demoSnippet as { storyData?: SavedStory } | undefined)?.storyData;
  if (!saved) return base;

  const nonEmpty = <T,>(arr?: T[]) => (Array.isArray(arr) && arr.length > 0 ? arr : undefined);
  const savedAbout = nonEmpty(saved.about?.filter(p => Boolean(p?.trim())));
  const savedMadeFor = nonEmpty(saved.madeFor?.filter(s => Boolean(s?.trim())));
  const savedWorksWith = nonEmpty(saved.worksWith?.filter(s => Boolean(s?.trim())));
  const savedFeatures = nonEmpty(saved.features?.filter(f => Boolean(f?.title?.trim())));
  const savedDaily = nonEmpty(saved.daily?.filter(d => Boolean(d?.who?.trim() && d?.text?.trim())));
  const savedSavings = nonEmpty(saved.savings?.filter(s => Boolean(s?.title?.trim())));
  const savedSteps = nonEmpty(saved.steps?.filter(s => Boolean(s?.title?.trim())));

  const heroSrc = saved.heroShot?.src?.trim() || base.hero.src;
  const hero = heroSrc
    ? {
        src: heroSrc,
        alt: saved.heroShot?.alt?.trim() || base.hero.alt,
        note: saved.heroShot?.note !== undefined && saved.heroShot?.note !== '' ? saved.heroShot.note : base.hero.note,
        ...(saved.heroShot?.sample !== undefined ? { sample: saved.heroShot.sample } : base.hero.sample ? { sample: base.hero.sample } : {}),
        ...(saved.heroShot?.film !== undefined ? { film: saved.heroShot.film } : base.hero.film ? { film: base.hero.film } : {}),
      }
    : base.hero;

  return {
    ...base,
    headline: saved.headline?.trim() || base.headline,
    about: savedAbout ?? base.about,
    madeFor: savedMadeFor ?? base.madeFor,
    hero,
    features: savedFeatures ?? base.features,
    daily: savedDaily ?? base.daily,
    savings: savedSavings ?? base.savings,
    steps: savedSteps ?? base.steps,
    worksWith: savedWorksWith ?? base.worksWith,
    demoVideoUrl: saved.demoVideoUrl?.trim() || base.demoVideoUrl,
    showVideo: saved.showVideo !== undefined ? saved.showVideo : base.showVideo,
    showSlides: saved.showSlides !== undefined ? saved.showSlides : base.showSlides,
  };
};
