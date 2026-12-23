import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
import { consultation } from '../ops/seo-google-standalone/leads.mjs';
import { createChatHandler } from '../server/chat/http.ts';
const { chromium } = createRequire(import.meta.url)('playwright');
const logs = [],
  calls = [];
const calendar = process.env.TEST_BOOKINGS === '1';
const bookingStub = 'https://outlook.office.com/book/agent-test/';
const build = calendar ? 'dist-test-calendar' : 'dist';
let rejected = false;
const dir = mkdtempSync('/tmp/agent-check-');
execFileSync('ffmpeg', [
  '-loglevel',
  'error',
  '-f',
  'lavfi',
  '-i',
  'color=c=navy:s=640x360:r=15:d=5',
  '-c:v',
  'libvpx',
  dir + '/sample.webm',
]);
writeFileSync(dir + '/lead.key', randomBytes(32), { mode: 0o600 });
const lead = consultation({ VTAB_LEAD_DIR: dir, CREDENTIALS_DIRECTORY: dir });
let chat;
const srv = createServer(async (req, res) => {
  try {
    if (req.url.startsWith('/api/chat')) return await chat(req, res);
    if (req.method === 'POST') {
      let body = '';
      for await (let part of req) body += part;
      const fields = JSON.parse(body);
      res.setHeader('content-type', 'application/json');
      if (req.url === '/api/enquiry') {
        if (calendar && !rejected) {
          rejected = true;
          res.writeHead(503);
          res.end('{}');
          return;
        }
        calls.push(fields);
        res.end(JSON.stringify({ received: true }));
        return;
      }
      if (req.url.startsWith('/seo-intelligence/consult/')) {
        assert.equal(req.headers['x-vtab-consult'], '1');
        res.end(JSON.stringify(await lead.handle(req.url.split('/').pop(), fields)));
        return;
      }
    }
    const path = req.url === '/' ? '/index.html' : req.url.split('?')[0];
    if (!/^\/[A-Za-z0-9_.\/-]+$/.test(path) || path.includes('..')) throw Error();
    const data = readFileSync(build + path);
    res.setHeader(
      'Content-Type',
      { css: 'text/css', js: 'application/javascript', svg: 'image/svg+xml', html: 'text/html' }[
        path.split('.').pop()
      ] || 'application/octet-stream',
    );
    res.end(data);
  } catch (e) {
    if (req.method === 'POST' && !req.url.includes('undefined')) console.error(e);
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + srv.address().port;
chat = createChatHandler({ logging: false, semanticSearch: false, allowedOrigins: [origin] });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
let page;
try {
  for (let [width, height] of calendar
    ? [[412, 880]]
    : [
        [1440, 900],
        [390, 844],
        [320, 640],
        [768, 1024],
      ]) {
    page = await browser.newPage({ viewport: { width, height } });
    page.on('pageerror', (e) => {
      logs.push(e.message);
      console.log(e.message.slice(0, 245));
    });
    page.setDefaultTimeout(9000);
    await page.route('**/*', (r) => {
      const url = r.request().url();
      if (url === bookingStub)
        return r.fulfill({ contentType: 'text/html', body: '<p>Calendar fixture</p>' });
      if (url.startsWith(origin + '/undefined/')) return r.fulfill({ status: 204 });
      if (url.startsWith(origin + '/')) return r.continue();
      if (url.includes('/videos/') && url.endsWith('.mp4'))
        return r.fulfill({ contentType: 'video/webm', body: readFileSync(dir + '/sample.webm') });
      return r.abort();
    });
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    const btn = (name) =>
      (['Open VTAB Square AI Agent', 'Decline'].includes(name) ? page : page.locator('.va-dialog')).getByRole(
        'button',
        { name, exact: true },
      );
    const click = (name) => btn(name).first().click();
    const dialog = page.locator('.va-dialog');
    const size = async () =>
      assert.ok(
        await dialog.evaluate((d) =>
          [d, ...d.querySelectorAll('.va-feed,.va-shell')].every((e) => e.scrollWidth <= e.clientWidth + 2),
        ),
      );
    const ask = async (text) => {
      await page.getByLabel('Ask VTAB', { exact: true }).fill(text);
      await click('Send question');
    };
    await btn('Open VTAB Square AI Agent').waitFor();
    if(await btn('Decline').isVisible()) await click('Decline');
    await click('Open VTAB Square AI Agent');
    await dialog.waitFor();
    await size();
    await click('Watch a demo');
    await dialog.getByText('SQL Server to Databricks', { exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.va-media')?.currentTime > 0);
    await size();
    await click('Calculate ROI');
    const fill = (k, v) => dialog.locator('[name="' + k + '"]').fill(v);
    const nums = dialog.locator('input[type=number]');
    for (const [i, n] of [400, 50, 40, 12, 100, 1000, 5000, 200].entries()) await nums.nth(i).fill(String(n));
    await dialog.getByText('$90,800.00', { exact: true }).waitFor();
    await size();
    const download = page.waitForEvent('download');
    await click('Download estimate');
    assert.match(readFileSync(await (await download).path(), 'utf8'), /90,800/);
    await click('Discuss this estimate');
    await fill('fullName', 'Test Visitor');
    await fill('workEmail', 'visitor' + width + '@example.org');
    await fill('companyName', 'Test Org');
    await dialog.locator('select[name=teamSize]').selectOption({ index: 1 });
    if (!calendar) {
      await fill('preferredDate', '2020-01-01');
      await fill('time', '11:00');
      await click('Review request');
      assert.equal(await dialog.locator('input[type=date]').evaluate((el) => el.validity.valid), false);
      await fill('preferredDate', String(new Date().getFullYear() + 1) + '-12-28');
    }
    await dialog.locator('input[type=checkbox]').check();
    await size();
    await click('Review request');
    assert.ok(await dialog.getByText('Review your request').isVisible());
    if (calendar) {
      await click('Send and view availability');
      await dialog.locator('[role=alert]').waitFor();
      assert.equal(await dialog.locator('iframe').count(), 0);
      assert.equal((await lead.handle('manage', { action: 'list' }, true)).total, 0);
      await click('Send and view availability');
      await dialog.frameLocator('iframe').getByText('Calendar fixture').waitFor();
      assert.equal(await dialog.locator('iframe').getAttribute('src'), bookingStub);
    } else await click('Send demo request');
    await dialog.locator('summary').waitFor();
    await size();
    assert.equal(calls.at(-1).interestArea, 'SQL Server to Databricks');
    assert.equal(
      (await lead.handle('manage', { action: 'list' }, true)).rows.some(
        (row) => row.email === 'visitor' + width + '@example.org' && row.topic === 'SQL Server to Databricks',
      ),
      true,
    );
    await click('Menu');
    await ask('Compare Qlik and Tableau');
    await dialog.locator('.va-overview').nth(1).waitFor();
    await size();
    await click('Menu');
    await ask('Play a demo video of Qlik');
    await page.waitForFunction(() => document.querySelector('.va-media')?.currentTime > 0);
    await click('Minimize');
    assert.equal(await page.locator('.va-media').count(), 0);
    await click('Open VTAB Square AI Agent');
    await click('Menu');
    await ask('How much can I save?');
    await dialog.getByText('Estimate your savings').waitFor();
    assert.ok((await dialog.innerText()).includes('QlikView to Power BI'));
    await click('New conversation');
    await click('Book a demo');
    await ask('Tableau');
    await dialog.locator('input[name=workEmail]').waitFor();
    await click('New conversation');
    await click('How does pricing work?');
    await dialog.locator('.va-answer').waitFor();
    assert.match(await dialog.innerText(), /quoted|scoping|prices/i);
    await ask('What is VTAB Reporting Platform?');
    await dialog.locator('.va-answer').nth(1).waitFor();
    assert.match(await dialog.locator('.va-answer').nth(1).innerText(), /report/i);
    await size();
    await click('New conversation');
    await ask('Play a Power BI QA video');
    await dialog.getByText(/no published recording/).waitFor();
    assert.equal(await dialog.locator('video').count(), 0);
    await click('Menu');
    await click('Free consultation');
    await page.locator('#vt-consult form').waitFor();
    await page.keyboard.press('Escape');
    await page.close();
    console.log('PASS', width, height);
  }
  assert.deepEqual(logs, []);
  assert.equal(calls.length, calendar ? 1 : 4);
} catch (e) {
  console.log((await page.locator('body').innerText()).slice(-630));
  throw e;
} finally {
  await browser.close();
  srv.close();
  rmSync(dir, { recursive: true, force: true });
}
