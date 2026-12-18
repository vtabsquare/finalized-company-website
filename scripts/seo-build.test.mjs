import { seoGuides, guideLinks } from '../src/data/seoGuides.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { seoServices, serviceLinks, hrAnalyticsCaseStudy } from '../src/data/seoServices.mjs';

const repo = fileURLToPath(new URL('../', import.meta.url));
const base = 'https://www.vtabsquare.com';
const esc = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');

test('crawlable page generator emits unique metadata, service content and discovery links for all sitemap URLs', () => {
  const builtDist = process.env.SEO_DIST_PATH ? resolve(repo, process.env.SEO_DIST_PATH) : null;
  const stage = builtDist ? null : mkdtempSync(join(tmpdir(), 'vtab-seo-test-'));
  const dist = builtDist || join(stage, 'dist');
  try {
    if (stage) {
      mkdirSync(dist);
      copyFileSync(join(repo,'index.html'),join(dist,'index.html'));
      execFileSync(process.execPath,[resolve(repo,'scripts/generate-service-seo.mjs')],{cwd:stage});
    }
    const sitemap=readFileSync(join(repo,'public/sitemap.xml'),'utf8');
    const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
    assert.equal(urls.length,new Set(urls).size);
    assert(!urls.some(url=>url.includes('/seo-intelligence')));
    const titles=new Set(), descriptions=new Set();
    for (const url of urls) {
      const path=new URL(url).pathname.replace(/^\/|\/$/g,'');
      const html=readFileSync(join(dist,path,'index.html'),'utf8');
      const title=html.match(/<title>([^<]+)<\/title>/)?.[1];
      const description=html.match(/<meta name="description" content="([^"]+)"/)?.[1];
      assert(title&&!titles.has(title),url);titles.add(title);
      assert(description&&!descriptions.has(description),url);descriptions.add(description);
      assert(html.includes('<link rel="canonical" href="'+url+'"'),url);
      assert(html.includes('<meta property="og:url" content="'+url+'"'),url);
      assert(html.includes('<meta property="og:title" content="'+title+'"'),url);
      assert(html.includes('<meta name="twitter:title" content="'+title+'"'),url);
      assert.equal([...html.matchAll(/<h1>/g)].length,1,url);
      const ld=[...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)];
      assert(ld.length,url);
      for(const match of ld) JSON.parse(match[1]);
    }
    for(const link of guideLinks){
      assert(urls.includes(base+link.href));
      const html=readFileSync(join(dist,'insights',link.slug,'index.html'),'utf8'),guide=seoGuides[link.slug];
      for(const section of guide.sections)assert(html.includes(esc(section.body)),section.title);
      assert(html.includes('href="'+guide.service+'"'));
      assert(html.includes('href="/contact"'));
      assert(readFileSync(join(dist,'index.html'),'utf8').includes('href="'+link.href+'"'));
      assert(readFileSync(join(dist,'insights/index.html'),'utf8').includes('href="'+link.href+'"'));
    }
    const hrUrl=base+'/'+hrAnalyticsCaseStudy.slug+'/';
    assert(urls.includes(hrUrl), 'Historical case study must remain discoverable');
    const hrHtml=readFileSync(join(dist,hrAnalyticsCaseStudy.slug,'index.html'),'utf8');
    for (const section of hrAnalyticsCaseStudy.sections) assert(hrHtml.includes(esc(section.body)),section.title);
    assert(hrHtml.includes('href="/power-bi-consulting-services/"'));
    assert(hrHtml.includes('href="/contact"'));
    const dbHtml=readFileSync(join(dist,'sql-server-to-databricks-migration','index.html'),'utf8');
    assert(dbHtml.includes('Convert SQL Scripts to Databricks'));
    assert(dbHtml.includes('Microsoft SSIS packages'));
    assert(readFileSync(join(dist,'power-bi-consulting-services','index.html'),'utf8').includes('href="/'+hrAnalyticsCaseStudy.slug+'/"'));
    for (const link of serviceLinks) {
      const page=seoServices[link.slug];
      assert(urls.includes(base+link.href),link.slug);
      const html=readFileSync(join(dist,link.slug,'index.html'),'utf8');
      for (const section of page.sections) {
        assert(html.includes(esc(section.body)),section.title);
        for (const point of section.points) assert(html.includes(esc(point)),point);
      }
      for (const [q,a] of page.faq) {
        assert(html.includes(esc(q)),q);
        assert(html.includes(esc(a)),a);
      }
      assert(html.includes('href="/contact"'),link.slug);
      for (const route of ['', 'solutions']) {
        const pageHtml=readFileSync(join(dist,route,'index.html'),'utf8');
        assert(pageHtml.includes('href="'+link.href+'"'),route+' : '+link.href);
      }
    }
  } finally {
    if (stage) rmSync(stage,{recursive:true,force:true});
  }
});

test('SEO route changes notify the app even when Home is already the active tab', async () => {
  const { getSitePath, subscribeToSitePath, pushSitePath } = await import('../src/lib/siteNavigation.mjs');
  const oldWindow = globalThis.window;
  const browser = new EventTarget();
  const entries = [
    '/power-bi-consulting-services/',
    '/ai-application-development/',
  ];
  let position = 0;
  browser.location = new URL(entries[position], base);
  browser.history = {
    pushState(state, unused, path) {
      entries.splice(position + 1, entries.length, path);
      position += 1;
      browser.location = new URL(path, base);
    },
    back() {
      position -= 1;
      browser.location = new URL(entries[position], base);
      browser.dispatchEvent(new Event('popstate'));
    },
    forward() {
      position += 1;
      browser.location = new URL(entries[position], base);
      browser.dispatchEvent(new Event('popstate'));
    },
  };
  globalThis.window = browser;
  let unsubscribe;
  try {
    const seen = [];
    unsubscribe = subscribeToSitePath(() => seen.push(getSitePath()));
    assert.equal(getSitePath(), '/power-bi-consulting-services');
    pushSitePath('/', { view: 'tab', tab: 'home' });
    assert.equal(getSitePath(), '/');
    browser.history.back();
    assert.equal(getSitePath(), '/power-bi-consulting-services');
    browser.history.forward();
    assert.equal(getSitePath(), '/');
    pushSitePath('/ai-application-development/', { view: 'seo' });
    pushSitePath('/', { view: 'tab', tab: 'home' });
    assert.deepEqual(seen, ['/', '/power-bi-consulting-services', '/', '/ai-application-development', '/']);
    unsubscribe();
    pushSitePath('/solutions', { view: 'tab', tab: 'solutions' });
    assert.equal(seen.length, 5);
  } finally {
    unsubscribe?.();
    if (oldWindow === undefined) delete globalThis.window;
    else globalThis.window = oldWindow;
  }
});
