import test from 'node:test';
import assert from 'node:assert/strict';
import { estimate, intent, matches, bookingLink, media, safePath } from '../src/components/agent/logic.mjs';

test('typed actions and open questions stay distinct', () => {
  for (const [text, type] of [
    ['Book a demo', 'book'],
    ['Schedule a Tableau demo', 'book'],
    ['Can I play the Qlik demo video?', 'video'],
    ['How much cost can be saved with this accelerator?', 'roi'],
    ['Compare Qlik vs Tableau', 'compare'],
    ['Free consultation', 'consult'],
    ['What is the price?', 'ask'],
    ['How does Tableau migration work?', 'ask'],
    ['Show me a recording', 'video'],
    ['I want a live demo', 'book'],
    ['Tell me how to deploy it', 'ask'],
  ])
    assert.equal(intent(text), type, text);
});
test('product names and aliases, including distinct QA offerings', () => {
  const products = [
    'ai-migration-factory-databricks-control-plane',
    'qlik-to-powerbi-migration',
    'tableau2pbi-enterprise-bi-migration-workbench',
    'power-bi-testing-services',
    'qa-ai-autonomous-testing-platform',
    'postgresql-to-sqlserver-migration',
    'ai-reporting-platform',
  ].map((id) => ({ id }));
  const cases = [
    ['SQL Server to Databricks', [0]],
    ['QlikView vs Tableau', [1, 2]],
    ['PowerBI QA', [3]],
    ['QA-AI', [4]],
    ['PostgreSQL to SQL Server', [5]],
    ['Reporting Tool', [6]],
  ];
  for (const [text, expected] of cases)
    assert.deepEqual(
      matches(text, products),
      expected.map((i) => products[i]),
    );
});
test('monthly benefits and recurring costs scale, one-time figures count once', () => {
  const values = {
    months: 12,
    hours: 400,
    rate: 50,
    reduction: 40,
    setup: 5000,
    monthly: 200,
    capex: 1000,
    opex: 100,
  };
  const r = estimate(values);
  assert.deepEqual(r, {
    time: 1920,
    labor: 96000,
    operating: 1200,
    capex: 1000,
    gross: 98200,
    costs: 7400,
    net: 90800,
    roi: (100 * 90800) / 7400,
  });
  assert.equal(estimate({ ...values, monthly: 0, setup: 0 }).roi, null);
  assert.equal(estimate({ ...values, months: 1, reduction: 0 }).net, -4100);
  for (const invalid of [
    { rate: -1 },
    { hours: NaN },
    { months: 0 },
    { months: 1.5 },
    { months: 121 },
    { setup: Infinity },
    { reduction: 101 },
  ])
    assert.equal(estimate({ ...values, ...invalid }), null);
});
test('only trusted media and calendars, and local page links', () => {
  const origin = 'https://www.vtabsquare.com';
  assert.equal(media('/media/Reporting Tool AV.mp4', origin).kind, 'clip');
  assert.equal(
    media(
      'https://pxkwgedplrygvqxbckxf.supabase.co/storage/v1/object/public/videos/Reporting%20tool.mp4',
      origin,
    ).kind,
    'clip',
  );
  assert.equal(media('https://youtu.be/abcdefghijk', origin).kind, 'embed');
  assert.ok(bookingLink('https://outlook.office.com/book/test/'));
  for (const u of [
    'https://outlook.office.com.example.org/x.mp4',
    'javascript:alert(1)',
    'https://other.example/video.mp4',
    '//untrusted.example',
    '/\\attacker',
  ]) {
    assert.equal(bookingLink(u), undefined);
    assert.equal(media(u, origin), undefined);
    assert.equal(safePath(u), false);
  }
  assert.ok(safePath('/architecture/qlik-to-powerbi-migration'));
});
