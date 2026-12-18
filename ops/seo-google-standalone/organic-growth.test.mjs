import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import vm from 'node:vm';
import worker from './worker.mjs';
import {weeklyRange,weeklyReport,captureOrganicWeek,growthState,needsOrganicWeek,setOutreach,KEYWORDS,OUTREACH} from './organic-growth.mjs';
const google={sub:'test',searchReady:true,expiresAt:Date.now()+3600000,accessToken:'private-test-token',scopes:['https://www.googleapis.com/auth/webmasters.readonly']};
const now=Date.parse('2026-12-19T12:00:00Z');
const row=(keys,impressions=4,clicks=1,position=23)=>({keys,impressions,clicks,ctr:clicks/impressions,position});
const calls=[];
const fake=async(url,options)=>{
  assert.equal(url,'https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Avtabsquare.com/searchAnalytics/query');
  assert.equal(options.headers.authorization,'Bearer private-test-token');
  const body=JSON.parse(options.body);calls.push(body);
  assert.equal(body.dataState,'final');assert.equal(body.type,'web');
  if(body.dimensions.length===2){
    const filter=body.dimensionFilterGroups[0].filters[0];
    assert.equal(filter.dimension,'query');
    assert.equal(filter.operator,'includingRegex');
    assert.match(filter.expression,/sql server to databricks migration/);
    return Response.json({responseAggregationType:'byProperty',rows:[row(['irl','sql server to databricks migration']),row(['irl','private user-entered text']),row(['ind','sql server to databricks migration'])]});
  }
  return Response.json({responseAggregationType:'byProperty',rows:[row(['irl']),row(['ind'])]});
};
test('weekly comparisons: exact fixed terms, full finalized week, nine markets, omitted rows unknown',async()=>{
  assert.deepEqual(weeklyRange(now),{startDate:'2026-12-07',endDate:'2026-12-13',previousStartDate:'2026-11-30',previousEndDate:'2026-12-06'});
  assert.deepEqual(weeklyRange(Date.parse('2026-12-20T12:00:00Z')),weeklyRange(now));
  const r=await weeklyReport(google,fake,now);
  assert.equal(r.markets.length,9);
  assert.equal(r.markets.find(m=>m.code==='irl').keywords[0].current.clicks,1);
  assert.equal(r.markets.find(m=>m.code==='irl').keywords[1].current,null);
  assert.equal(r.markets.find(m=>m.code==='gbr').current,null);
  assert.equal(r.markets[0].keywords.length,KEYWORDS.length);
  assert.equal(calls.length,4);
  assert.ok(!JSON.stringify(r).includes('private user-entered text'));
  assert.ok(!JSON.stringify(r).includes(google.accessToken));
  await assert.rejects(weeklyReport({},fake),{code:403});
  await assert.rejects(weeklyReport(google,async()=>Response.json({error:{message:'private'}},{status:429}),now),{code:502});
});
test('weekly snapshot saved once per period; optional schedule and durable outreach state, no inferred links',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'organic-growth-test-'));const env={SEO_STATE_DIR:dir,SEO_SCHEDULE:'1',SEO_SERVICE_ACCOUNT_FILE:'/test/creds'};
  try{
    assert.equal(await needsOrganicWeek(env,now),true);
    assert.equal(await needsOrganicWeek({...env,SEO_SERVICE_ACCOUNT_FILE:''},now),false);
    await captureOrganicWeek(env,google,fake,now);
    const second=await captureOrganicWeek(env,google,fake,now);
    assert.equal(second.weeks.length,1);assert.equal(await needsOrganicWeek(env,now),false);
    assert.equal((await stat(join(dir,'organic-growth.json'))).mode&0o777,0o600);
    assert.equal(second.outreach.length,9);assert.ok(second.outreach.every(o=>o.status==='Research'&&o.publishedUrl===null));
    await assert.rejects(setOutreach(env,{id:'dublin',status:'Published (reported)',publishedUrl:'javascript:alert(1)'}),{code:400});
    await assert.rejects(setOutreach(env,{id:'dublin',status:'Published (reported)',publishedUrl:'https://www.vtabsquare.com/'}),{code:400});
    await setOutreach(env,{id:'dublin',status:'Contacted'});
    assert.equal((await growthState(env)).outreach[0].status,'Contacted');
    await setOutreach(env,{id:'dublin',status:'Published (reported)',publishedUrl:'https://example.org/example'});
    assert.equal((await growthState(env)).outreach[0].publishedUrl,'https://example.org/example');
    assert.equal(OUTREACH.filter(o=>o.name.startsWith('Research')).length,3);
    await assert.rejects(captureOrganicWeek(env,google,async()=>Response.json({error:{}},{status:500}),now),{code:502});
    assert.equal((await growthState(env)).weeks.length,1);
  }finally{await rm(dir,{recursive:true,force:true})}
});
test('private V4 API boundaries and growth view render',async()=>{
  const url='https://www.vtabsquare.com/api/v4/growth';
  const r=()=>new Request(url,{method:'POST',headers:{origin:'https://www.vtabsquare.com','x-vtab-request':'1'},body:'{}'});
  assert.equal((await worker.fetch(r(),{},{})).status,401);
  assert.equal((await worker.fetch(r(),{},{google})).status,200);
  const bad=new Request(url,{method:'POST',headers:{origin:'https://invalid.example','x-vtab-request':'1'}});
  assert.equal((await worker.fetch(bad,{},{google})).status,403);
  const html=await(await worker.fetch(new Request('https://www.vtabsquare.com/'),{},{google})).text();
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const elements=new Map(),document={querySelector(k){if(!elements.has(k))elements.set(k,{innerHTML:'',textContent:'',classList:{toggle(){}}});return elements.get(k)},querySelectorAll(){return []},addEventListener(){}};
  const ctx=vm.createContext({document,window:{scrollTo(){}},URL,fetch:async()=>Response.json({email:'test',searchReady:false}),console,localStorage:{getItem(){return null}},setTimeout,Response,Blob});
  vm.runInContext(script,ctx);
  let view=vm.runInContext('views.organicGrowth()',ctx);assert.match(view,/Weekly backlink opportunity tracker/);assert.match(view,/Dublin Power BI User Group/);
  const report=await weeklyReport(google,fake,now);const state=await growthState({});
  vm.runInContext('organicGrowth='+JSON.stringify({...state,weeks:[report]}),ctx);
  view=vm.runInContext('views.organicGrowth()',ctx);assert.match(view,/sql server to databricks migration/);assert.match(view,/2026-12-07/);
  await new Promise(r=>setImmediate(r));
});
