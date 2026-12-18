import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const google={sub:'test',email:'test@example.org',accessToken:'test-only',scopes:['https://www.googleapis.com/auth/analytics.readonly'],expiresAt:Date.now()+60000};
const env={SEO_GA_PROPERTY_ID:'123456789'};
const call=(route,body={},ctx={google})=>worker.fetch(new Request('https://example.org/api/'+route,{method:'POST',headers:{origin:'https://example.org','x-vtab-request':'1'},body:JSON.stringify(body)}),env,ctx);

test('GA4 lead events are queried separately and invalid data is not represented as zero',async()=>{
  const old=globalThis.fetch;
  let unavailable=false;
  globalThis.fetch=async(url,opts)=>{
    assert.match(String(url),/analyticsdata\.googleapis\.com/);
    const b=JSON.parse(opts.body);
    if(b.dimensionFilter){
      assert.equal(b.dimensionFilter.filter.fieldName,'eventName');
      assert.equal(b.dimensionFilter.filter.stringFilter.value,'generate_lead');
      return unavailable?new Response('denied',{status:403}):Response.json({rows:[{dimensionValues:[{value:'Organic Search'}],metricValues:[{value:'2'}]}]});
    }
    return Response.json({rows:[{dimensionValues:[{value:'Organic Search'}],metricValues:[{value:'20'},{value:'18'},{value:'9'}]}]});
  };
  try{
    assert.equal((await call('ga',{},{})).status,401);
    let r=await call('ga');assert.equal(r.status,200);let result=await r.json();
    assert.equal(result.leads.total,2);assert.equal(result.leads.organic,2);assert.equal(result.leads.eventRate,.1);
    assert.equal(result.rows[0].keyEvents,9);
    unavailable=true;r=await call('ga');result=await r.json();assert.equal(result.leads,null);
  }finally{globalThis.fetch=old}
});
test('PageSpeed strategy is constrained to mobile and desktop and reports actual categories',async()=>{
  const old=globalThis.fetch;
  globalThis.fetch=async(url)=>{
    const u=new URL(url);assert.equal(u.searchParams.get('strategy'),'desktop');
    assert.equal(u.searchParams.get('url'),'https://www.vtabsquare.com/');
    assert.equal(u.searchParams.getAll('category').length,4);
    return Response.json({lighthouseResult:{categories:{performance:{score:.9},seo:{score:1}},audits:{}}});
  };
  try{
    assert.equal((await call('speed',{strategy:'invalid'})).status,400);
    const r=await call('speed',{strategy:'desktop'});assert.equal(r.status,200);
    const data=await r.json();assert.equal(data.scores.performance,90);assert.equal(data.scores.seo,100);assert.equal(data.scores.accessibility,null);
  }finally{globalThis.fetch=old}
});
