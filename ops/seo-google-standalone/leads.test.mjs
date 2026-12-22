import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {mkdtempSync,writeFileSync,readFileSync,statSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash,generateKeyPairSync,randomBytes,sign,webcrypto} from 'node:crypto';
import {leadStore,visitorConfig,providerPage,consultation} from './leads.mjs';

const code=()=>randomBytes(32).toString('base64url');
const request=(extra={})=>({code:code(),name:'Example',email:'test@example.org',phone:'',company:'',
  topic:'SQL Server to Databricks',timeline:'Within 30 days',website:'',consent:true,notice:'consult-v1',...extra});
function setup(t){
  const folder=mkdtempSync(join(tmpdir(),'vtab-test-'));
  t.after(()=>rmSync(folder,{recursive:true,force:true}));
  const key=randomBytes(32);
  writeFileSync(join(folder,'lead.key'),key,{mode:0o600});
  return {folder,key,store:leadStore(folder,key),env:{VTAB_LEAD_DIR:folder,CREDENTIALS_DIRECTORY:folder}};
}
test('consent, optional coordinates, validation and server-controlled priority',t=>{
  const {store}=setup(t);
  const location={lat:11.015,lon:76.95,accuracy:5.1};
  for(const fields of [{website:'spam'},{consent:false},{consent:'true'},{notice:'v0'},{email:'bad'},{phone:'345'},{location},
    {locationConsent:true,location:{...location,lon:185}},{name:'test\nline'},{timeline:'now'},{topic:'unknown'}])
    assert.throws(()=>store.submit(request(fields)));
  assert.equal(store.manage({action:'list'}).total,0);
  store.submit(request({location,locationConsent:true}));
  store.submit(request({timeline:'Within 90 days'}));
  store.submit(request({timeline:'Exploring',topic:'Other',name:'',score:100,tier:'Hot',status:'Qualified'}));
  const result=store.manage({action:'list'});
  assert.deepEqual(result.counts,[1,1,1]);
  assert.deepEqual(result.rows.map(r=>r.score),[20,70,100]);
  assert.equal(result.rows[0].status,'New');
  assert.equal(result.rows[0].location,null);
  assert.equal(result.rows[2].location.accuracy,6);
  assert.ok(result.rows.every(row=>!('proof' in row)));
});
test('encrypted restart, duplicate retries, privacy-safe alerts, status, erase, withdrawal and retention',t=>{
  const {folder,key,store}=setup(t);
  const now=Date.now(),a=request(),b=request({timeline:'Exploring'}),file=join(folder,'inbox.enc');
  store.submit(a,now);store.submit(a,now);store.submit(b,now);
  assert.equal(statSync(file).mode&0o777,0o600);
  assert.equal(readFileSync(file).includes(a.email),false);
  assert.equal(readFileSync(join(folder,'events.log'),'utf8'),['hot','cold'].map(t=>new Date(now).toISOString()+'|consult_'+t+'|\n').join(''));
  assert.throws(()=>leadStore(folder,randomBytes(32)).initialize());
  const reopened=leadStore(folder,key),list=()=>reopened.manage({action:'list'},now);
  assert.equal(list().total,2);
  const id=list().rows[0].id;
  assert.equal(reopened.manage({action:'status',id,status:'Qualified'},now).rows[0].status,'Qualified');
  assert.throws(()=>reopened.manage({action:'status',id,status:'Other'},now));
  reopened.withdraw({code:code()},now);assert.equal(list().total,2);
  reopened.withdraw(a,now);assert.equal(list().total,1);
  assert.equal(reopened.manage({action:'erase',id},now).total,0);
  reopened.submit(request(),now);
  assert.equal(reopened.manage({action:'list'},now+90*86400000).total,0);
  assert.equal(readFileSync(join(folder,'events.log'),'utf8'),'');
});
test('public actions have limited capabilities and refuse a replay',async t=>{
  const {env}=setup(t),desk=consultation(env);
  await assert.rejects(consultation({}).handle('options',{}),{publicStatus:503});
  assert.equal((await desk.handle('options',{})).google,'');
  await assert.rejects(desk.handle('manage',{action:'list'}));
  const form=request(await desk.handle('challenge',{}));
  await desk.handle('send',form);
  await assert.rejects(desk.handle('send',form));
  await desk.handle('withdraw',{...await desk.handle('challenge',{}),code:form.code});
  assert.equal((await desk.handle('manage',{action:'list'},true)).total,0);
  for(let i=0;i<118;i++)await desk.handle('challenge',{});
  await assert.rejects(desk.handle('challenge',{}),{publicStatus:429});
});
test('optional Google prefill verifies visitor client, signature and nonce without adding a lead',async t=>{
  const {env}=setup(t);
  const google='visitor.apps.googleusercontent.com';
  assert.equal(visitorConfig({VTAB_VISITOR_GOOGLE_ID:google,GOOGLE_CLIENT_ID:google}).google,'');
  const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
  const jwk={...publicKey.export({format:'jwk'}),kid:'test'};
  const desk=consultation({...env,VTAB_VISITOR_GOOGLE_ID:google},async()=>Response.json({keys:[jwk]}));
  const encode=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
  async function profile(extra={},wrong=false){
    const {nonce}=await desk.handle('challenge',{}),iat=Math.floor(Date.now()/1000);
    const data=encode({alg:'RS256',kid:'test'})+'.'+encode({iss:'https://accounts.google.com',aud:google,iat,exp:iat+300,sub:'123',email_verified:true,name:'Example',email:'test@example.org',nonce,...extra});
    return desk.handle('google',{nonce,credential:data+'.'+(wrong?'AA':sign('RSA-SHA256',Buffer.from(data),privateKey).toString('base64url'))});
  }
  for(const invalid of [{nonce:'other'},{email_verified:false},{aud:'other'},{exp:1}])await assert.rejects(profile(invalid));
  await assert.rejects(profile({},true));
  assert.deepEqual(await profile(),{name:'Example',email:'test@example.org'});
  assert.equal((await desk.handle('manage',{action:'list'},true)).total,0);
});
test('Microsoft prefill uses a single matching state and returns only editable fields',async()=>{
  const page=providerPage('microsoft','11111111-2222-3333-4444-555555555555');
  const script=page.html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const storage=new Map(),messages=[],calls=[];
  const ctx={URLSearchParams,TextEncoder,crypto:webcrypto,btoa,history:{replaceState(){}},
    sessionStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k),removeItem:k=>storage.delete(k)},
    document:{querySelector:()=>({})},location:{origin:'https://example.org',pathname:'/seo-intelligence/consult/microsoft',hash:'#channel='+code(),replace:url=>ctx.redirect=new URL(url)},
    BroadcastChannel:class{postMessage(v){messages.push({...v})}close(){}},setTimeout(){},
    fetch:async (url,opts)=>{
      calls.push({url,opts});
      return Response.json(url.endsWith('token')?{access_token:'fixture'}:{email:'person@example.org',name:'Person',sub:'hidden'});
    }};
  await vm.runInNewContext(script,ctx);
  assert.equal(ctx.redirect.searchParams.get('code_challenge_method'),'S256');
  assert.equal(ctx.redirect.origin+ctx.redirect.pathname,'https://login.microsoftonline.com/organizations/oauth2/v2.0/authorize');
  assert.equal(ctx.redirect.searchParams.get('response_mode'),'fragment');
  assert.equal(ctx.redirect.searchParams.get('response_type'),'code');
  assert.equal(ctx.redirect.searchParams.get('scope'),'openid profile email');
  assert.equal(ctx.redirect.searchParams.get('redirect_uri'),'https://example.org/seo-intelligence/consult/microsoft');
  const original=storage.get('vtab-ms');
  ctx.location.hash='#code=test&state=wrong';
  await vm.runInNewContext(script,ctx);assert.equal(messages.length,0);
  assert.equal(calls.length,0);
  storage.set('vtab-ms',JSON.stringify({...JSON.parse(original),until:1}));
  ctx.location.hash='#code=expired&state='+ctx.redirect.searchParams.get('state');
  await vm.runInNewContext(script,ctx);
  assert.equal(calls.length,0);
  storage.set('vtab-ms',original);
  ctx.location.hash='#code=test&state='+ctx.redirect.searchParams.get('state');
  await vm.runInNewContext(script,ctx);await vm.runInNewContext(script,ctx);
  assert.deepEqual(messages,[{email:'person@example.org',name:'Person'}]);
  assert.equal(storage.size,0);
  assert.deepEqual(calls.map(c=>c.url),['https://login.microsoftonline.com/organizations/oauth2/v2.0/token','https://graph.microsoft.com/oidc/userinfo']);
  const form=calls[0].opts.body;
  assert.equal(form.get('client_secret'),null);
  assert.equal(form.get('scope'),'openid profile email');
  assert.equal(form.get('redirect_uri'),ctx.redirect.searchParams.get('redirect_uri'));
  assert.equal(createHash('sha256').update(form.get('code_verifier')).digest('base64url'),ctx.redirect.searchParams.get('code_challenge'));
  assert.equal(calls[1].opts.headers.Authorization,'Bearer fixture');
});

test('public dialog only sends coordinates after a second choice and fires a lead event after acceptance',async t=>{
  // Use the real client with a small DOM fixture. No browser permission or network calls.
  const {readFileSync}=await import('node:fs');
  const source=readFileSync(new URL('../../src/lib/consultation.mjs',import.meta.url),'utf8');
  const nodes=new Map();
  const node=k=>{
    if(!nodes.has(k))nodes.set(k,{add(){},focus(){},setAttribute(){},addEventListener(){},showModal(){},querySelector:node,querySelectorAll:()=>[]});
    return nodes.get(k);
  };
  const {store,env}=setup(t);
  const desk=consultation(env);
  const values={name:'',phone:'',company:'',website:'',email:'test@example.org',consent:'on',topic:'Other',timeline:'Exploring'};
  node('form').elements={namedItem:node};
  let shared=0,success=0;
  const ctx=vm.createContext({
    document:{getElementById:()=>null,createElement:node,body:{append(){}}},window:{},crypto:webcrypto,btoa,AbortSignal,
    navigator:{geolocation:{getCurrentPosition(cb){shared++;cb({coords:{latitude:11,longitude:77,accuracy:35}})}}},
    Option:class{},FormData:class{[Symbol.iterator](){return Object.entries(values)[Symbol.iterator]()}},
    fetch:async (url,opts)=>{
      assert.equal(opts.credentials,'omit');
      const data=await desk.handle(url.split('/').at(-1),JSON.parse(opts.body));
      return Response.json(data);
    },success(){success++}
  });
  vm.runInContext(source.replaceAll('export function ','function '),ctx);
  for(const include of [false,true]){
    vm.runInContext('openConsultation({success})',ctx);
    await new Promise(r=>setImmediate(r));
    assert.equal(shared,include?1:0);
    node('#vt-locate').onclick();
    assert.match(node('#vt-preview').textContent,/35 m/);
    if(include)values.include='on';
    const before=success;
    await node('form').onsubmit({preventDefault(){}});
    assert.equal(success,before+1);
    const row=store.manage({action:'list'}).rows[0];
    assert.equal(!!row.location,include);
    assert.equal(node('code').textContent.length,43);
    node('#vt-remove').onclick();
    await node('form').onsubmit({preventDefault(){}});
    assert.equal(store.manage({action:'list'}).total,0);
  }
});
