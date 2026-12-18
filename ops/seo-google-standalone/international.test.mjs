import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {internationalReport,marketPlan,MARKETS} from './international.mjs';
import worker from './worker.mjs';
const google={sub:'test',searchReady:true,accessToken:'private-test-token',expiresAt:Date.now()+3e6,scopes:['https://www.googleapis.com/auth/webmasters.readonly','https://www.googleapis.com/auth/analytics.readonly']};
const row=(keys,clicks=2,impressions=20,position=12)=>({keys,clicks,impressions,ctr:clicks/impressions,position});
const ga=(d,m,rows=[],metadata={})=>Response.json({dimensionHeaders:d.map(name=>({name})),metricHeaders:m.map(name=>({name})),rows,metadata});
test('nine target markets, fixed research links and evidence labels; no Ads dependency',()=>{
  assert.equal(MARKETS.length,9);
  for(const m of MARKETS){const p=marketPlan(m.code);assert.equal(p.seeds.length,7);assert.ok(p.seeds.every(s=>s.observed===null&&new URL(s.trends).searchParams.get('geo')===m.geo));}
  assert.throws(()=>marketPlan('other'),{code:400});
});
test('country-specific Search Console and organic GA4 data, prior trends, specific landing pages and no invented search volume',async()=>{
  const calls=[];
  const fetcher=async(u,o)=>{const b=JSON.parse(o.body);calls.push({u,b});assert.equal(o.headers.authorization,'Bearer '+google.accessToken);
    if(u.includes('webmasters/v3')){
      assert.deepEqual(b.dimensionFilterGroups[0].filters,[{dimension:'country',operator:'equals',expression:'irl'}]);
      assert.equal(b.dataState,'final');assert.equal(b.type,'web');const d=b.dimensions[0];let rows;
      if(d==='query')rows=[row(['Qlik to Power BI migration'],1,20,15),row(['sql server to databricks migration'],1,1,23),row(['Power BI testing services']),row(['Tableau to Power BI migration']),row(['<img src=x onerror=alert(1)>'])];
      else if(d==='page')rows=[row(['https://www.vtabsquare.com/qlik-to-power-bi-migration/'])];else rows=[row([],8,200,12)];
      return Response.json({responseAggregationType:'auto',rows});
    }
    assert.match(u,/properties\/494296905:runReport$/);
    const fs=b.dimensionFilter.andGroup.expressions.map(x=>x.filter);
    assert.equal(fs.find(x=>x.fieldName==='countryId').stringFilter.value,'IE');
    assert.equal(fs.find(x=>x.fieldName==='sessionDefaultChannelGroup').stringFilter.value,'Organic Search');
    if(b.metrics[0].name==='sessions'){assert.deepEqual(b.dimensions.map(x=>x.name),['countryId','sessionDefaultChannelGroup']);return ga(['countryId','sessionDefaultChannelGroup'],['sessions'],[{dimensionValues:[{value:'IE'},{value:'Organic Search'}],metricValues:[{value:'15'}]}]);}
    assert.deepEqual(fs[2].inListFilter.values,['demo_cta_click','generate_lead']);
    return ga(['eventName'],['eventCount'],[{dimensionValues:[{value:'generate_lead'}],metricValues:[{value:'2'}]},{dimensionValues:[{value:'demo_cta_click'}],metricValues:[{value:'5'}]}]);
  };
  const out=await internationalReport(google,'494296905',28,'irl',fetcher);
  assert.equal(calls.length,7);assert.equal(out.warnings.length,0);
  assert.equal(out.search.impressions,200);assert.equal(out.analytics.sessions,15);assert.equal(out.analytics.leadEvents,2);assert.equal(out.analytics.leadRate,2/15);
  assert.equal(out.queries.find(q=>q.query.startsWith('Qlik')).page,'https://www.vtabsquare.com/qlik-to-power-bi-migration/');
  assert.equal(out.queries.find(q=>q.query.includes('testing')).page,'https://www.vtabsquare.com/power-bi-testing-services/');
  assert.equal(out.queries.find(q=>q.query.startsWith('Tableau')).page,'https://www.vtabsquare.com/tableau-to-power-bi-migration/');
  assert.equal(out.seeds.find(s=>s.seed==='Qlik to Power BI migration').observed.impressions,20);
  assert.equal(out.seeds.find(s=>s.seed==='SQL Server to Databricks migration services').observed,null);
  assert.match(out.queries.find(q=>q.query==='sql server to databricks migration').action,/Early buyer-intent signal/);assert.ok(!JSON.stringify(out).includes(google.accessToken));assert.equal(out.pages.length,1);
  assert.ok(calls.every(c=>new URL(c.u).hostname.endsWith('googleapis.com')));
  const html=await(await worker.fetch(new Request('http://127.0.0.1/'),{},{google})).text();
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const elements=new Map(),document={querySelector(k){if(!elements.has(k))elements.set(k,{innerHTML:'',textContent:'',classList:{toggle(){}}});return elements.get(k)},querySelectorAll(){return []},addEventListener(){}};
  const ctx=vm.createContext({document,window:{scrollTo(){}},URL,fetch:async()=>Response.json({email:'test',searchReady:false}),console,localStorage:{getItem(){return null}},setTimeout,Response,Blob});
  vm.runInContext(script,ctx);
  assert.match(vm.runInContext('views.international()',ctx),/Ireland/);
  vm.runInContext('international='+JSON.stringify(out),ctx);
  const view=vm.runInContext('views.international()',ctx);
  assert.match(view,/Qlik to Power BI migration/);assert.match(view,/&lt;img/);assert.ok(!view.includes('<img src=x'));assert.match(view,/13\.33%/);
  await new Promise(r=>setImmediate(r));
});
test('missing access, failed/thresholded data, and valid empty reports remain distinct',async()=>{
  const unauth=await internationalReport({},'494296905',28,'gbr',()=>{throw Error('Should not call Google')});
  assert.equal(unauth.search,null);assert.equal(unauth.analytics.leadEvents,null);assert.equal(unauth.queries,null);assert.equal(unauth.warnings.length,7);
  const empty=await internationalReport(google,'494296905',28,'gbr',async(u,o)=>{
    const b=JSON.parse(o.body);return u.includes('webmasters')?Response.json({responseAggregationType:'auto'}):ga(b.dimensions.map(d=>d.name),b.metrics.map(m=>m.name),[],b.metrics[0].name==='sessions'?{subjectToThresholding:true}:{});
  });
  assert.equal(empty.search.impressions,0);assert.equal(empty.analytics.sessions,null);assert.match(empty.warnings.join(' '),/privacy thresholding/);assert.equal(empty.analytics.leadEvents,0);assert.equal(empty.analytics.leadRate,null);assert.deepEqual(empty.queries,[]);
  assert.ok(empty.seeds.every(s=>s.observed===null));
  const invalid=await internationalReport(google,'494296905',28,'gbr',async()=>Response.json({bogus:true}));
  assert.equal(invalid.search,null);assert.equal(invalid.analytics.leadEvents,null);
});
test('new API requires authenticated same-origin POST and rejects unsupported markets',async()=>{
  const request=()=>new Request('https://www.vtabsquare.com/api/v3/international',{method:'POST',headers:{origin:'https://www.vtabsquare.com','x-vtab-request':'1','content-type':'application/json'},body:JSON.stringify({market:'bogus'})});
  assert.equal((await worker.fetch(request(),{},{ })).status,401);
  assert.equal((await worker.fetch(request(),{},{google})).status,400);
  const wrong=new Request('https://www.vtabsquare.com/api/v3/international',{method:'POST',headers:{origin:'https://evil.example','x-vtab-request':'1'}});
  assert.equal((await worker.fetch(wrong,{},{google})).status,403);
});

test('session request compatibility fallback and sanitized errors; thresholding never retried',async()=>{
  const make=async(first,second)=>{
    let calls=0;
    const report=await internationalReport(google,'494296905',90,'irl',async(u,o)=>{
      if(u.includes('webmasters'))return Response.json({responseAggregationType:'auto'});
      const b=JSON.parse(o.body);
      if(b.metrics[0].name!=='sessions')return ga(['eventName'],['eventCount']);
      calls++;
      return calls===1?first():second();
    });
    return {report,calls};
  };
  let {report,calls}=await make(()=>Response.json({error:{message:'secret provider message'}},{status:400}),()=>ga([],['sessions'],[{metricValues:[{value:'8'}]}]));
  assert.equal(calls,2);assert.equal(report.analytics.sessions,8);assert.equal(report.analytics.leadRate,0);
  ({report,calls}=await make(()=>ga(['countryId','sessionDefaultChannelGroup'],['sessions'],[],{subjectToThresholding:true}),()=>{throw Error('should not retry thresholded report')}));
  assert.equal(calls,1);assert.equal(report.analytics.sessions,null);assert.match(report.warnings.join(' '),/privacy thresholding/);
  ({report,calls}=await make(()=>Response.json({error:{message:'secret provider message'}},{status:403}),()=>{throw Error('should not retry access denied')}));
  assert.equal(calls,1);assert.equal(report.analytics.sessions,null);assert.match(report.warnings.join(' '),/Google HTTP 403/);assert.ok(!JSON.stringify(report).includes('secret provider message'));
  ({report,calls}=await make(()=>ga(['countryId','sessionDefaultChannelGroup'],['sessions'],[{dimensionValues:[{value:'GB'},{value:'Organic Search'}],metricValues:[{value:'9'}]}]),()=>{throw Error('should not retry mismatched market')}));
  assert.equal(calls,1);assert.equal(report.analytics.sessions,null);assert.match(report.warnings.join(' '),/different country/);
  ({report,calls}=await make(()=>ga(['countryId','sessionDefaultChannelGroup'],['sessions'],[]),()=>{throw Error('should not retry empty report')}));
  assert.equal(calls,1);assert.equal(report.analytics.sessions,0);assert.equal(report.analytics.leadRate,null);
});
