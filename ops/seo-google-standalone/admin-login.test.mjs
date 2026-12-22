import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import worker from './worker.mjs';

const env={SEO_GA_PROPERTY_ID:'494296905'};
const google={sub:'123',email:'admin+site@example.org',scopes:['https://www.googleapis.com/auth/analytics.readonly'],accessToken:'mock-token',expiresAt:Date.now()+60000};
const origin='https://www.vtabsquare.com';
const get=ctx=>worker.fetch(new Request(origin+'/'),env,ctx);
const ga=ctx=>worker.fetch(new Request(origin+'/api/ga',{method:'POST',headers:{origin,'x-vtab-request':'1'},body:'{"property":"9999999"}'}),env,ctx);

test('desktop and mobile admin controls are separate from More, without Google details',()=>{
  const src=readFileSync(new URL('../../src/components/Navbar.tsx',import.meta.url),'utf8');
  assert.match(src,/href="\/seo-intelligence\/"/);
  assert.doesNotMatch(src,/@gmail|AccountChooser|\/auth\/start|search\.google|analytics\.google|494296905/);
  assert.equal(src.match(/\{adminLogin\}/g)?.length,2);
  assert.doesNotMatch(src.match(/<nav[\s\S]*?<\/nav>/)[0],/adminLogin|seo-intelligence/);
});

test('private home links use the signed-in Google account and the exact GA4 report',async()=>{
  assert.equal((await get({})).status,401);
  assert.equal((await ga({})).status,401);
  const html=await(await get({google})).text();
  assert.doesNotMatch(html,/mock-token|authuser=3|<iframe/);
  const el=new Map(),listeners={},calls=[];
  const document={querySelector(k){if(!el.has(k))el.set(k,{classList:{toggle(){}}});return el.get(k)},querySelectorAll(){return []},addEventListener(k,f){listeners[k]=f}};
  const ctx=vm.createContext({document,window:{scrollTo(){}},URL,console,Response,fetch:async(url,opts)=>{
    calls.push([url,JSON.parse(opts.body).days]);
    if(url==='./api/leads')return Response.json({page:0,total:1,counts:[0,1,0],rows:[{name:'<b>Example</b>',email:'person@example.org',id:'test',score:50,tier:'Warm',topic:'Other',timeline:'Within 90 days',created:1,expires:90000,status:'New'}]});
    if(url==='./api/status')return Response.json({email:google.email,gaId:env.SEO_GA_PROPERTY_ID,gaReady:true,searchReady:true});
    if(url==='./api/ga')return Response.json({range:{startDate:'2026-12-01',endDate:'2026-12-07'},totals:{activeUsers:523,sessions:730,screenPageViews:982,keyEvents:7},rows:[],leads:null});
    return Response.json({error:'Unavailable'},{status:403});
  }});
  const settle=()=>new Promise(r=>setImmediate(r));
  vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
  await settle();
  const view=()=>el.get('#view').innerHTML;
  assert.match(view(),/Admin workspace/);
  const links=Array.from(view().matchAll(/href="(https:[^"]+)"/g),m=>new URL(m[1].replaceAll('&amp;','&')));
  assert.equal(links.length,2);
  for(const u of links)assert.equal(u.searchParams.get('authuser'),google.email);
  assert.equal(links[0].hostname,'search.google.com');
  assert.equal(links[0].searchParams.get('resource_id'),'sc-domain:vtabsquare.com');
  assert.equal(links[1].hostname,'analytics.google.com');
  assert.equal(links[1].hash,'#/a359427274p494296905/reports/intelligenthome?params=_u..nav%3Dmaui');
  const click=async action=>{listeners.click({target:{closest:s=>s==='[data-action]'?{dataset:{action}}:null}});await settle()};
  await click('analytics');
  assert.match(view(),/Active users/);assert.match(view(),/>523</);
  listeners.change({target:{id:'duration',value:'7'}});await settle();
  assert.deepEqual(calls.slice(1),[['./api/ga',28],['./api/ga',7]]);
  await click('admin');await click('performance');
  assert.equal(calls.at(-1)[0],'./api/gsc');
  assert.equal(el.get('#notice').textContent,'Unavailable');
  await click('inbox');
  assert.match(view(),/person@example.org/);
  assert.doesNotMatch(view(),/<b>Example/);
  assert.match(view(),/&lt;b&gt;Example/);
  listeners.change({target:{dataset:{lead:'test'},value:'Qualified'}});await settle();
  assert.equal(calls.at(-1)[0],'./api/leads');
  await click('admin');
  assert.equal(vm.runInContext('inbox',ctx),null);
  assert.equal(vm.runInContext('gaId="111111";googleReport("analytics")',ctx),'');
});

test('GA4 property totals are retrieved without channel grouping and respect thresholds',async t=>{
  const old=globalThis.fetch;t.after(()=>{globalThis.fetch=old});
  let threshold=false;
  globalThis.fetch=async(url,opts)=>{
    assert.match(String(url),/properties\/494296905:runReport$/);
    const b=JSON.parse(opts.body);
    if(b.dimensions.length)return Response.json({rows:[]});
    assert.deepEqual(b.metrics.map(m=>m.name),['activeUsers','sessions','screenPageViews','keyEvents']);
    return Response.json({metadata:{subjectToThresholding:threshold},rows:[{metricValues:['4','5','6','0'].map(value=>({value}))}]});
  };
  assert.deepEqual((await(await ga({google})).json()).totals,{activeUsers:4,sessions:5,screenPageViews:6,keyEvents:0});
  threshold=true;
  assert.equal((await(await ga({google})).json()).totals,null);
});
