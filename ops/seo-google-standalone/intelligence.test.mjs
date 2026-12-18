import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {growthReport,realtimeReport,ranges,opportunities,readHistory,storeSnapshot,alerts,historyWorkbook,crmSummary,competitorReport,localAdvice} from './intelligence.mjs';
const google={accessToken:'TEST_SECRET_TOKEN',expiresAt:Date.now()+3600000,scopes:['https://www.googleapis.com/auth/webmasters.readonly','https://www.googleapis.com/auth/analytics.readonly'],searchReady:true};
const row=(key,clicks,impressions,position)=>({keys:[key],clicks,impressions,ctr:clicks/impressions,position});
const gaRow=(dims,metrics)=>({dimensionValues:dims.map(value=>({value})),metricValues:metrics.map(value=>({value:String(value)}))});
const gaResult=(body,rows)=>Response.json({metricHeaders:body.metrics,rows});
test('finalized GSC and recent GA4 dates, independent keyword, markets, funnel and event reports',async()=>{
 const seen=[];const fake=async(url,opts)=>{
  assert.equal(opts.headers.authorization,'Bearer TEST_SECRET_TOKEN');
  const body=JSON.parse(opts.body);seen.push(body);
  if(url.includes('searchAnalytics')){
   const d=body.dimensions[0];const prev=body.endDate===ranges(28).search.prevEndDate;
   return Response.json({rows:d==='query'?[row('power bi consulting',1,50,prev?8:12)]:d==='country'?[row('irl',1,10,6)]:[{clicks:10,impressions:100,ctr:.1,position:8}]});
  }
  assert.equal(Object.keys(body.dateRanges[0]).length,2);
  const d=body.dimensions.map(x=>x.name);return gaResult(body,d.length===0?[gaRow([],[10,8,40])]:d[0]==='country'?[gaRow(['Ireland'],[4,3])]:d[0]==='eventName'?[gaRow(['demo_cta_click'],[3]),gaRow(['generate_lead'],[1])]:d[0]==='landingPage'?[gaRow(['/contact/'],[3]),gaRow(['/bad?email=private'],[4])]:[gaRow(['Organic Search','generate_lead'],[1])]);
 };
 const r=await growthReport(google,'494296905',28,fake);
 assert.equal(r.keywords[0].positionChange,4);assert.equal(r.keywords[0].priority,'High');
 assert.equal(r.markets[0].search.clicks,1);assert.equal(r.markets[0].analytics.sessions,4);assert.equal(r.markets[1].search,null);
 assert.equal(r.funnel.enquiryEvents,1);assert.equal(r.funnel.demoEvents,3);assert.equal(r.funnel.sessions,10);assert.deepEqual(r.landing,[{page:'/contact/',sessions:3}]);assert.equal(r.content[0].service,'Power BI consulting');assert.equal(r.warnings.length,0);
 assert.equal(seen.length,10);assert.ok(!JSON.stringify(r).includes(google.accessToken));
});
test('failed, malformed, thresholded and unavailable Google results are not zero',async()=>{
 const r=await growthReport(google,'12345',7,async(u,o)=>u.includes('searchAnalytics')?Response.json({}):Response.json({metricHeaders:JSON.parse(o.body).metrics,metadata:{subjectToThresholding:true},rows:[]}));
 assert.equal(r.search,null);assert.equal(r.funnel.sessions,null);assert.equal(r.funnel.enquiryEvents,null);assert.equal(r.keywords,null);assert.ok(r.warnings.length);
 const empty=await growthReport(google,'12345',7,async(u,o)=>u.includes('searchAnalytics')?Response.json({responseAggregationType:'byProperty'}):gaResult(JSON.parse(o.body),[]));
 assert.equal(empty.search.clicks,0);assert.equal(empty.funnel.enquiryEvents,0);assert.equal(empty.funnel.sessions,0);
});
test('realtime reports verify supported dimensions, error and zero semantics',async()=>{
 let count=0;const live=await realtimeReport(google,'12345',async(u,o)=>{
  assert.match(u,/:runRealtimeReport$/);count++;const body=JSON.parse(o.body),d=body.dimensions[0]?.name;
  return d==='country'?Response.json({metricHeaders:body.metrics,metadata:{subjectToThresholding:true},rows:[]}):gaResult(body,d?[gaRow(['page_view'],[7])]:[gaRow([],[2,4,7])])});
 assert.equal(count,4);assert.deepEqual(live.totals,[2,4,7]);assert.equal(live.countries,null);assert.equal(live.events[0].count,7);
 await assert.rejects(realtimeReport({},'12345'),/read-only/);
});
test('atomic private aggregate storage, alert comparisons, workbook and exact CRM period',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'seo-v2-'));try{
 const env={SEO_STATE_DIR:dir,SEO_CRM_AGGREGATE_FILE:join(dir,'crm.json')};
 const range=ranges(7);
 const growth={search:{clicks:5,impressions:30},previous:{clicks:20,impressions:90},range,funnel:{sessions:10,enquiryEvents:1},keywords:[{query:'DO NOT STORE PRIVATE QUERY'}],accessToken:google.accessToken};
 await Promise.all([storeSnapshot(env,{growth}),storeSnapshot(env,{audit:{coverage:47,findings:[{}],checkedCount:12}})]);
 const h=await readHistory(env);assert.equal(h.length,2);assert.ok(alerts(h).length>=2);
 const raw=await readFile(join(dir,'snapshots.json'),'utf8');assert.ok(!raw.includes(google.accessToken));assert.ok(!raw.includes('DO NOT STORE'));assert.equal((await stat(join(dir,'snapshots.json'))).mode&0o777,0o600);
 const workbook=historyWorkbook(h);assert.equal(workbook.readUInt32LE(0),0x04034b50);assert.ok(workbook.includes(Buffer.from('SEO history')));
 await writeFile(env.SEO_CRM_AGGREGATE_FILE,JSON.stringify({startDate:range.analytics.startDate,endDate:range.analytics.endDate,enquiries:4,qualified:2,opportunities:1,won:1,attribution:'organic',email:'must-not-leak'}));
 const crm=await crmSummary(env,range.analytics);assert.equal(crm.data.qualified,2);assert.ok(!JSON.stringify(crm).includes('must-not-leak'));
 assert.equal((await crmSummary(env,ranges(28).analytics)).data,null);
 assert.equal(await readHistory({}),null);
 }finally{await rm(dir,{recursive:true,force:true})}
});
test('optional competitor and AI features fail closed without configuration',async()=>{
 const never=()=>{throw Error('unexpected network request')};
 assert.equal((await competitorReport({},never)).configured,0);assert.equal((await localAdvice({},null,never)).text,null);
 const r=await competitorReport({SEO_COMPETITOR_URLS:'http://127.0.0.1,https://example.com/'},async url=>{assert.equal(String(url),'https://example.com/');return new Response('<html><title>Example</title><h1>Platform</h1></html>',{headers:{'content-type':'text/html'}})});
 assert.equal(r.results[0].status,null);assert.equal(r.results[1].title,'Example');
});
test('all growth dashboard views render with unknown and returned data; malicious query escapes',async()=>{
 const {default:worker}=await import('./worker.mjs');const vm=await import('node:vm');
 const html=await(await worker.fetch(new Request('http://127.0.0.1/'),{},{google:{sub:'test'}})).text();
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 const elements=new Map();const document={querySelector(k){if(!elements.has(k))elements.set(k,{innerHTML:'',textContent:'',classList:{toggle(){}}});return elements.get(k)},querySelectorAll(){return []},addEventListener(){}};
 const ctx=vm.createContext({document,window:{scrollTo(){}},URL,fetch:async()=>Response.json({email:'test',searchReady:false}),console,localStorage:{getItem(){return null}},setTimeout,Response,Blob});
 vm.runInContext(script,ctx);
 for(const [name,needle] of [['realtime','Realtime analytics'],['growth','Keyword intelligence'],['funnel','Lead conversion intelligence'],['automation','Historical snapshots']])assert.match(vm.runInContext('views.'+name+'()',ctx),new RegExp(needle));
 vm.runInContext('v2={range:{search:{startDate:"2026-11-01",endDate:"2026-11-28"},analytics:{startDate:"2026-11-03",endDate:"2026-11-30"}},warnings:[],keywords:[{query:"<script>alert(1)</script>",priority:"High"}],markets:[],content:[],funnel:{sessions:10,enquiryEvents:1},channelEvents:[],landing:[],gaCountries:[]};',ctx);
 const view=vm.runInContext('views.growth()',ctx);assert.ok(view.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));assert.ok(!view.includes('<script>alert(1)</script>'));
 assert.match(vm.runInContext('views.funnel()',ctx),/10\.00%/);
 await new Promise(r=>setImmediate(r));
});
