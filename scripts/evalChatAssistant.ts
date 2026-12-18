// Accuracy test for the website assistant, without the language model.
// Each question is phrased the way visitors type; the answer counts as correct when it
// recommends one of the expected products (as a button or among the first ones named),
// or, for non-product questions, when the reply says what it should.
// Run: npm run chat:eval            (add -- --verbose to print every answer)
import dotenv from 'dotenv';
import { Assistant } from '../server/chat/assistant';
import { chatConfigFromEnv } from '../server/chat/http';

dotenv.config();
const verbose = process.argv.includes('--verbose');
const cfg = { ...chatConfigFromEnv(process.env), geminiApiKey: undefined, logging: false };

const REPORTING = ['ai-reporting-platform', 'insight-ai'];
const DASHBOARDS = ['hr-analytics-dashboard', 'all-phase-dashboard', 'final-quality-inspection-dashboard', 'energy-consumption-dashboard', 'e-grow-analysis-dashboard', 'google-analytics-dashboard', 'food-inspection-dashboard', 'application-analysis-report', 'hva-score-analysis-dashboard'];
const AGENTS = ['ai-l1-support-agent', 'ai-recruitment-agent', 'ai-marketing-agent-'];

type Case = { q: string; page?: string; products?: string[]; text?: RegExp };
const CASES: Case[] = [
  // Reporting and analytics, asked many ways
  { q: 'i want to do some reporting kindly show me which tool suits me best?', products: REPORTING },
  { q: 'do you sell any reporting tool for building dashboard?', products: REPORTING },
  { q: 'show me analytics or reporting applications', products: REPORTING },
  { q: 'do you have any analytics application', products: REPORTING },
  { q: 'we need self service BI for our managers', products: REPORTING },
  { q: 'tool to ask questions to my data in plain english', products: REPORTING },
  { q: 'our reports take days to prepare every month', products: REPORTING },
  { q: 'every department has different numbers', products: REPORTING },
  { q: 'leadership wants one screen to see the business', products: [...REPORTING, ...DASHBOARDS] },
  { q: 'kpi tracking software', products: [...REPORTING, ...DASHBOARDS] },
  { q: 'can reports refresh automatically', products: REPORTING },
  { q: 'alternative to power bi for web reports', products: REPORTING },
  // Dashboards by domain
  { q: 'do you have an hr dashboard', products: ['hr-analytics-dashboard'] },
  { q: 'employee attendance and performance analytics', products: ['hr-analytics-dashboard', 'faceauth'] },
  { q: 'manufacturing quality dashboard', products: ['final-quality-inspection-dashboard', 'all-phase-dashboard'] },
  { q: 'rejection and rework tracking', products: ['final-quality-inspection-dashboard', 'all-phase-dashboard'] },
  { q: 'energy usage dashboard for our plants', products: ['energy-consumption-dashboard'] },
  { q: 'electricity and solar consumption report', products: ['energy-consumption-dashboard'] },
  { q: 'amazon seller sales analytics', products: ['e-grow-analysis-dashboard'] },
  { q: 'ecommerce analytics', products: ['e-grow-analysis-dashboard'] },
  { q: 'google analytics in power bi', products: ['google-analytics-dashboard'] },
  { q: 'website traffic report', products: ['google-analytics-dashboard'] },
  { q: 'food safety inspection reports', products: ['food-inspection-dashboard'] },
  { q: 'subscription and revenue analytics for our saas', products: ['application-analysis-report'] },
  { q: 'procurement and supplier performance dashboard', products: ['all-phase-dashboard'] },
  { q: 'show me your power bi dashboards', products: DASHBOARDS },
  { q: 'sample dashboards please', products: DASHBOARDS },
  // AI agents
  { q: 'im looking for ai agents application', products: AGENTS },
  { q: 'too many password reset tickets', products: ['ai-l1-support-agent'] },
  { q: 'our helpdesk is overloaded', products: ['ai-l1-support-agent'] },
  { q: 'it support automation', products: ['ai-l1-support-agent'] },
  { q: 'does it work with servicenow', products: ['ai-l1-support-agent'] },
  { q: 'hiring takes too long', products: ['ai-recruitment-agent'] },
  { q: 'can ai screen resumes', products: ['ai-recruitment-agent'] },
  { q: 'do you have something for hr', products: ['ai-recruitment-agent', 'hr-analytics-dashboard', 'vtab-office-suite-365-unified-enterprise-workspace-sso-hub'] },
  { q: 'hr related applications', products: ['ai-recruitment-agent', 'hr-analytics-dashboard', 'vtab-office-suite-365-unified-enterprise-workspace-sso-hub'] },
  { q: 'employee onboarding software', products: ['ai-recruitment-agent'] },
  { q: 'we spend hours creating social media posts', products: ['ai-marketing-agent-'] },
  { q: 'ai for instagram and facebook marketing', products: ['ai-marketing-agent-'] },
  { q: 'commercial or marketing applications', products: ['ai-marketing-agent-', ...REPORTING, 'smart-invoice-management-system'] },
  { q: 'sales and marketing tools', products: ['ai-marketing-agent-', ...REPORTING] },
  // Migration
  { q: 'tablue to powerbi', products: ['tableau2pbi-enterprise-bi-migration-workbench'] },
  { q: 'we use tableau, can you move us to power bi', products: ['tableau2pbi-enterprise-bi-migration-workbench'] },
  { q: 'qlikview licence is too expensive', products: ['qlik-to-powerbi-migration'] },
  { q: 'move from qlik to power bi', products: ['qlik-to-powerbi-migration'] },
  { q: 'our sql server is old and slow', products: ['ai-migration-factory-databricks-control-plane'] },
  { q: 'we want to move to the cloud', products: ['ai-migration-factory-databricks-control-plane'] },
  { q: 'lakehouse migration', products: ['ai-migration-factory-databricks-control-plane'] },
  { q: 'postgres to mssql', products: ['postgresql-to-sqlserver-migration'] },
  { q: 'convert stored procedures to spark', products: ['ai-migration-factory-databricks-control-plane'] },
  { q: 'can you migrate our old reports', products: ['qlik-to-powerbi-migration', 'tableau2pbi-enterprise-bi-migration-workbench'] },
  // Business applications
  { q: 'attendance software', products: ['faceauth'] },
  { q: 'employees punch in for each other', products: ['faceauth'] },
  { q: 'face recognition clock in for remote staff', products: ['faceauth'] },
  { q: 'invoicing software with gst', products: ['smart-invoice-management-system'] },
  { q: 'billing app for small business', products: ['smart-invoice-management-system'] },
  { q: 'invoices take too long in excel', products: ['smart-invoice-management-system'] },
  { q: 'accounting or finance application', products: ['smart-invoice-management-system', ...REPORTING] },
  { q: 'construction cost estimation tool', products: ['buildsmart-estimator'] },
  { q: 'can i get a boq for my house', products: ['buildsmart-estimator'] },
  { q: 'software for home builders to estimate costs', products: ['buildsmart-estimator'] },
  { q: 'hr payroll and appraisal in one place', products: ['vtab-office-suite-365-unified-enterprise-workspace-sso-hub'] },
  { q: 'single sign on for all our apps', products: ['vtab-office-suite-365-unified-enterprise-workspace-sso-hub'] },
  // Testing
  { q: 'bugs reach customers after every release', text: /test/i },
  { q: 'can ai test my web app automatically', text: /test/i },
  { q: 'automated testing for windows desktop apps', text: /test/i },
  { q: 'my power bi report shows the wrong number', text: /root.cause|RCA/i },
  // Media and enquiries
  { q: 'show me the demo video of the l1 agent', products: ['ai-l1-support-agent'] },
  { q: 'give me the ppt for this application', page: '/architecture/faceauth', products: ['faceauth'] },
  { q: 'let the company know im looking for this application', page: '/architecture/ai-marketing-agent-', text: /send your enquiry/i },
  { q: 'i am interested, please contact me', text: /send your enquiry/i },
  // Company questions
  { q: 'price?', text: /quot/i },
  { q: 'how much does a dashboard cost', text: /quot/i },
  { q: 'do you provide post deployment support?', text: /support/i },
  { q: 'how long does a migration take', text: /timeline|scoping/i },
  { q: 'are you hiring?', text: /role|career/i },
  { q: 'where are your offices', text: /Coimbatore/i },
  { q: 'talk to a person', text: /enquiry|Information@vtabsquare\.com/i },
  { q: 'is our data safe with you', text: /reconcil|security|RLS|row-level/i },
  { q: 'which industries do you work with', text: /manufacturing/i },
  { q: 'is there a free trial', text: /trial|demo/i },
  { q: 'are you iso certified', text: /team|SOC 2|certif/i },
  { q: 'what are your top selling products', text: /sales rankings|main offerings/i },
  { q: 'what do you offer', text: /migration|Power BI|agent/i },
  { q: 'hi', text: /welcome/i },
];

const assistant = new Assistant(cfg);
await assistant.store.ensureFresh();
const titles = Object.fromEntries(assistant.store.catalog().map(c => [c.id, c.title]));

let pass = 0;
const misses: string[] = [];
for (const c of CASES) {
  const r = await assistant.reply({ sessionId: 'eval', page: c.page || '/', messages: [{ role: 'user', text: c.q }] });
  let ok = false;
  let got = '';
  if (c.products) {
    // Recommended: product buttons first, then products named early in the reply (in order of appearance).
    const fromButtons = r.actions.filter(a => a.type === 'open_product').map(a => (a as any).productId as string);
    const head = r.reply.slice(0, 500).toLowerCase();
    const named = Object.entries(titles)
      .map(([id, t]) => [id, head.indexOf(t.toLowerCase())] as const)
      .filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1]).map(([id]) => id);
    const recommended = [...new Set([...fromButtons, ...named])].slice(0, 3);
    ok = recommended.some(id => c.products!.includes(id));
    got = recommended.join(', ') || '(no product)';
  } else if (c.text) {
    ok = c.text.test(r.reply);
    got = r.reply.slice(0, 90).replace(/\s+/g, ' ');
  }
  if (ok) pass++;
  else misses.push(`MISS  ${c.q}\n      got: ${got}`);
  if (verbose) console.log(`${ok ? 'ok  ' : 'MISS'}  ${c.q}\n      ${r.reply.slice(0, 160).replace(/\s+/g, ' ')}\n      buttons: ${r.actions.map(a => a.label).join(' | ')}`);
}

console.log(misses.join('\n'));
console.log(`\nScore: ${pass}/${CASES.length} (${Math.round((pass / CASES.length) * 100)}%)`);
process.exit(0);
