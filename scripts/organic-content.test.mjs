import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,copyFileSync,mkdirSync,mkdtempSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {migrationFactoryStudy,newGuides,serviceGrowth} from '../src/data/organicGrowthContent.mjs';
import {seoServices} from '../src/data/seoServices.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const escape=v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
test('original case content, service enhancements, ungated CSV and internal discovery are emitted',()=>{
  const dir=mkdtempSync(join(tmpdir(),'organic-seo-'));
  try{
    mkdirSync(join(dir,'dist'));copyFileSync(join(root,'index.html'),join(dir,'dist/index.html'));
    execFileSync(process.execPath,[join(root,'scripts/generate-service-seo.mjs')],{cwd:dir});
    const html=readFileSync(join(dir,'dist/case-studies/sql-server-to-databricks-migration-factory/index.html'),'utf8');
    for(const section of migrationFactoryStudy.sections)assert.ok(html.includes(escape(section.body)));
    const site=readFileSync(join(root,'public/sitemap.xml'),'utf8');
    for(const [slug,g] of Object.entries(newGuides)){
      assert.ok(site.includes('/insights/'+slug+'/'));
      const p=readFileSync(join(dir,'dist/insights',slug,'index.html'),'utf8');
      assert.ok(/illustrative|hypothetical/i.test(p));
      for(const section of g.sections)assert.ok(p.includes(escape(section.body)));
      assert.ok(p.includes('href="/contact"'));
      if(g.resource)assert.ok(p.includes(g.resource));
    }
    for(const [slug,g] of Object.entries(serviceGrowth)){
      assert.ok(seoServices[slug].sections.includes(g.section));
      const p=readFileSync(join(dir,'dist',slug,'index.html'),'utf8');
      assert.ok(p.includes(escape(g.section.body)));
      for(const link of g.links)assert.ok(p.includes(link.href));
    }
    assert.ok(existsSync(join(root,'public/resources/migration-assessment-checklist.csv')));
  }finally{rmSync(dir,{recursive:true,force:true})}
});
test('lead event remains conditioned on confirmed delivery; no duplicate submit, email fallback and consent gating',()=>{
  const modal=readFileSync(join(root,'src/components/DemoModal.tsx'),'utf8');
  assert.match(modal,/if \(submitting.current \|\| submitted\) return/);
  assert.match(modal,/if \(response.ok && result.received === true\) \{\s*trackGa4Event\('generate_lead'\)/);
  assert.equal(modal.match(/trackGa4Event\('generate_lead'\)/g)?.length,1);
  assert.match(modal,/demo_submit_attempt/);assert.match(modal,/demo_submit_error/);
  assert.match(modal,/mailto:Contactsales@vtabsquare.com/);
  const ga=readFileSync(join(root,'src/lib/ga4.ts'),'utf8');
  assert.match(ga,/preference !== 'granted'\) return/);
});
