// Checks for the website assistant. Run: npm run chat:test
// - Retrieval: each customer question must find the right site content.
// - Safety: invented products, pages and outside links from the model are removed.
// - Live: with GEMINI_API_KEY set, prints the real answers (add -- --live).
import dotenv from 'dotenv';
import { Assistant } from '../server/chat/assistant';
import { KnowledgeStore } from '../server/chat/knowledge';
import { chatConfigFromEnv } from '../server/chat/http';

dotenv.config();
const cfg = { ...chatConfigFromEnv(process.env), logging: false };

const CASES: [string, string][] = [
  ['Do you do SQL Server to Databricks migration?', 'databricks'],
  ['Can you migrate Tableau to Power BI?', 'tableau'],
  ['I need Power BI consulting for my leadership dashboards', 'reporting'],
  ['What is the VTAB Reporting Platform?', 'ai-reporting-platform'],
  ['Do you have an AI marketing agent?', 'marketing'],
  ['Tell me about your onboarding / hiring agent', 'recruitment'],
  ['What is Invoice Flow?', 'invoice'],
  ['What is VTAB Office Suite 365?', 'office-suite'],
  ['Do you provide QA testing services?', 'testing'],
  ['How much does it cost?', 'faq-pricing'],
  ['Where are your offices?', 'company:about'],
  ['Can I talk to a human?', 'faq-contact'],
  ['What industries do you serve?', 'faq-industries'],
  ['Show me your Power BI dashboards', 'dashboard'],
  ['Do you offer root-cause analysis?', 'testing'],
  ['How do you migrate QlikView set analysis to DAX?', 'qlik'],
  ['Touchless attendance with face recognition', 'faceauth'],
  ['Construction BOQ estimate software', 'buildsmart'],
  ['Our IT helpdesk gets too many password reset tickets', 'l1'],
  ['Are you hiring developers?', 'career'],
];

let failures = 0;
const store = new KnowledgeStore(cfg);
await store.ensureFresh();
console.log('Knowledge:', store.status);
console.log('\nRetrieval');
for (const [q, expect] of CASES) {
  const top = store.search(q, 3).map(h => h.doc.id);
  const ok = top.some(id => id.toLowerCase().includes(expect));
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${q}  ->  ${top.join(', ') || '(none)'}`);
}

console.log('\nSafety filters (stubbed model)');
const stub = new Assistant({
  ...cfg,
  generate: async () => JSON.stringify({
    reply: 'See [FaceAuth](/architecture/faceauth), [evil](https://evil.example) and [fake](/admin).',
    topic: 'test', confidence: 'high', needsHuman: false,
    actions: [
      { type: 'open_product', label: 'Fake', productId: 'packaging-optimizer-9000' },
      { type: 'open_product', label: 'FaceAuth', productId: 'faceauth' },
      { type: 'open_page', label: 'Admin', path: '/admin' },
      { type: 'book_demo', label: 'Book', interest: 'FaceAuth' },
    ],
    suggestions: ['How does liveness work?'],
  }),
});
const r = await stub.reply({ sessionId: 'test', messages: [{ role: 'user', text: 'FaceAuth?' }] });
const checks: [string, boolean][] = [
  ['keeps site link', r.reply.includes('(/architecture/faceauth)')],
  ['drops outside link', !r.reply.includes('evil.example')],
  ['drops unknown page link', !r.reply.includes('(/admin)')],
  ['drops invented product', !r.actions.some(a => a.type === 'open_product' && a.productId.startsWith('packaging'))],
  ['drops unknown page action', !r.actions.some(a => a.type === 'open_page')],
  ['keeps valid actions', r.actions.length === 2],
];
for (const [name, ok] of checks) { if (!ok) failures++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); }

console.log('\nWithout AI (fallback answers)');
const fb = new Assistant({ ...cfg, geminiApiKey: undefined });
for (const q of ['hi', 'Can you migrate Tableau to Power BI?', 'How much does it cost?', 'what is the weather on mars']) {
  const a = await fb.reply({ sessionId: 'test', messages: [{ role: 'user', text: q }] });
  console.log(`> ${q}\n${a.reply}\n  actions: ${a.actions.map(x => x.label).join(', ')}\n`);
}

if (process.argv.includes('--live')) {
  if (!cfg.geminiApiKey) console.log('Live test skipped: GEMINI_API_KEY is not set.');
  else {
    console.log('\nLive answers');
    const live = new Assistant(cfg);
    for (const [q] of CASES) {
      const a = await live.reply({ sessionId: 'test-live', messages: [{ role: 'user', text: q }] });
      console.log(`> ${q}  [${a.mode}, ${a.confidence}]\n${a.reply}\n  actions: ${a.actions.map(x => `${x.type}:${x.label}`).join(', ')}\n`);
    }
  }
}

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
