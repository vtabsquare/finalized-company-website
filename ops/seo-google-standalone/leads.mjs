// The public flow only prepares editable contact fields. It never creates an admin session.
import {createHash,createCipheriv,createDecipheriv,randomBytes,createPublicKey,verify} from 'node:crypto';
import {readFileSync,writeFileSync,renameSync,unlinkSync,existsSync} from 'node:fs';
import {join} from 'node:path';

const day=86400000;
const token=()=>randomBytes(32).toString('base64url');
const digest=value=>createHash('sha256').update(value).digest('hex');
const topics=['SQL Server to Databricks','Power BI consulting','Qlik to Power BI','Tableau to Power BI','Power BI testing','AI applications','Data engineering','Custom software','Other'];
const timelines=['Exploring','Within 90 days','Within 30 days'];
const states=['New','Contacted','Qualified','Closed'];
const fail=(message='Please review the information and try again.',status=400)=>{throw Object.assign(new Error(message),{publicStatus:status})};
function field(value,max,required=false){
  if(typeof value!=='string'||value.length>max||/[\x00-\x1f\x7f]/.test(value)||required&&!value.trim())fail();
  return value.trim();
}
function select(value,choices){
  if(!choices.includes(value))fail();
  return value;
}
function position(p){
  if(!p||![p.lat,p.lon,p.accuracy].every(Number.isFinite)||Math.abs(p.lat)>90||Math.abs(p.lon)>180||p.accuracy<0||p.accuracy>1000000)fail('Remove or refresh your location.');
  return {lat:+p.lat.toFixed(5),lon:+p.lon.toFixed(5),accuracy:Math.ceil(p.accuracy)};
}
function normalize(b,now){
  if(b.consent!==true||b.notice!=='consult-v1'||b.website!=='')fail('Please confirm your request.');
  const name=field(b.name,100),email=field(b.email,254,true).toLowerCase(),company=field(b.company,120),phone=field(b.phone,32);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail('Enter a valid email.');
  if(phone&&(!/^\+?[0-9 ().-]+$/.test(phone)||!/^\d{7,15}$/.test(phone.replace(/\D/g,''))))fail('Check the phone number or leave it blank.');
  const topic=select(b.topic,topics),timeline=select(b.timeline,timelines);
  const location=b.locationConsent===true?position(b.location):null;
  if(!location&&b.location!=null)fail('Confirm or remove the location.');
  // Follow-up priority is an indication, never a verified identity or sales prediction.
  const score=20+(topic==='Other'?0:20)+timelines.indexOf(timeline)*30;
  return {name,email,phone,company,topic,timeline,location,score,tier:score>=80?'Hot':score>=50?'Warm':'Cold',
    status:'New',created:now,expires:now+90*day,consent:b.notice,sharedLocation:!!location};
}
function atomic(file,body){
  const tmp=file+'.tmp';
  try{writeFileSync(tmp,body,{mode:0o600,flag:'w'});renameSync(tmp,file)}
  finally{try{unlinkSync(tmp)}catch{}}
}
export function leadStore(folder,key){
  if(!Buffer.isBuffer(key)||key.length!==32)throw Error('Missing lead storage key');
  const path=join(folder,'inbox.enc'),signal=join(folder,'events.log');
  function load(){
    if(!existsSync(path))return {rows:[],events:[]};
    const data=readFileSync(path);
    const d=createDecipheriv('aes-256-gcm',key,data.subarray(0,12));
    d.setAuthTag(data.subarray(12,28));
    return JSON.parse(Buffer.concat([d.update(data.subarray(28)),d.final()]).toString('utf8'));
  }
  function save(db){
    const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv);
    const bytes=Buffer.concat([c.update(JSON.stringify(db),'utf8'),c.final()]);
    atomic(path,Buffer.concat([iv,c.getAuthTag(),bytes]));
    // Keep a successful request even if the separate Telegram adapter is unavailable.
    try{atomic(signal,db.events.map(e=>new Date(e.at).toISOString()+'|consult_'+e.tier.toLowerCase()+'|\n').join(''))}
    catch{console.error('Consultation notification feed unavailable')}
  }
  function fresh(now){
    const db=load(),count=db.rows.length+db.events.length;
    db.rows=db.rows.filter(r=>r.expires>now);
    db.events=db.events.filter(e=>e.at>now-2*day);
    if(db.rows.length+db.events.length!==count)save(db);
    return db;
  }
  function receipt(code){
    if(typeof code!=='string'||!/^[-_a-zA-Z0-9]{43}$/.test(code))fail('Please use the complete private request code.');
    return digest(code);
  }
  return {
    initialize(){const db=fresh(Date.now());if(!existsSync(path)||!existsSync(signal))save(db)},
    purge:()=>fresh(Date.now()),
    submit(b,now=Date.now()){
      const proof=receipt(b.code),row=normalize(b,now),db=fresh(now);
      if(db.rows.some(r=>r.proof===proof))return {received:true};
      if(db.rows.length>=2000||db.rows.filter(r=>r.email===row.email&&now-r.created<3600000).length>=4)
        fail('Please try again later or email our team.',429);
      db.rows.unshift({...row,id:token(),proof});
      db.events.push({at:now,tier:row.tier});
      save(db);
      return {received:true};
    },
    withdraw(b,now=Date.now()){
      const proof=receipt(b.code),db=fresh(now);
      if(db.rows.some(r=>r.proof===proof)){
        db.rows=db.rows.filter(r=>r.proof!==proof);
        save(db);
      }
      return {processed:true};
    },
    manage(b,now=Date.now()){
      const db=fresh(now);
      if(b.action==='status'||b.action==='erase'){
        const row=db.rows.find(r=>r.id===b.id);
        if(!row)fail('This request is no longer available.',404);
        if(b.action==='erase')db.rows=db.rows.filter(r=>r!==row);
        else row.status=select(b.status,states);
        save(db);
      }else if(b.action!=='list')fail();
      const page=Math.max(0,Math.min(Number.isSafeInteger(b.page)?b.page:0,Math.ceil(db.rows.length/25)-1));
      return {page,total:db.rows.length,counts:['Hot','Warm','Cold'].map(t=>db.rows.filter(r=>r.tier===t).length),
        rows:db.rows.slice(page*25,page*25+25).map(({proof,...row})=>row)};
    }
  };
}

export function visitorConfig(env){
  const google=env.VTAB_VISITOR_GOOGLE_ID||'',ms=env.VTAB_VISITOR_MICROSOFT_ID||'';
  return {topics,timelines,google:/^[\w-]+\.apps\.googleusercontent\.com$/.test(google)&&google!==env.GOOGLE_CLIENT_ID?google:'',
    microsoft:/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(ms)?ms:''};
}
async function googleProfile(credential,nonce,clientId,fetcher){
  if(!clientId||typeof credential!=='string'||credential.length>8192)fail();
  const parts=credential.split('.');
  if(parts.length!==3)fail();
  const [a,b,s]=parts;
  const head=JSON.parse(Buffer.from(a,'base64url')),claims=JSON.parse(Buffer.from(b,'base64url'));
  const now=Date.now()/1000;
  if(head.alg!=='RS256'||typeof head.kid!=='string'||claims.aud!==clientId||
    !['accounts.google.com','https://accounts.google.com'].includes(claims.iss)||claims.nonce!==nonce||
    (claims.azp&&claims.azp!==clientId)||!claims.sub||claims.email_verified!==true||
    !Number.isFinite(claims.exp)||claims.exp<=now||!Number.isFinite(claims.iat)||claims.iat>now+60||claims.iat<now-600)fail();
  const res=await fetcher('https://www.googleapis.com/oauth2/v3/certs',{redirect:'error',signal:AbortSignal.timeout(8000)});
  if(!res.ok)fail();
  const jwk=(await res.json()).keys.find(k=>k.kid===head.kid&&k.kty==='RSA'&&(!k.use||k.use==='sig')&&(!k.alg||k.alg==='RS256'));
  if(!jwk||!verify('RSA-SHA256',Buffer.from(a+'.'+b),createPublicKey({key:jwk,format:'jwk'}),Buffer.from(s,'base64url')))fail();
  return {name:field(claims.name||'',100),email:field(claims.email,254,true)};
}

export function consultation(env,fetcher){
  const config=visitorConfig(env);
  let store;
  if(env.VTAB_LEAD_DIR&&env.CREDENTIALS_DIRECTORY){
    store=leadStore(env.VTAB_LEAD_DIR,readFileSync(join(env.CREDENTIALS_DIRECTORY,'lead.key')));
    store.initialize();
  }
  const pending=new Map(),limits=new Map();
  function limit(action,max){
    const now=Date.now();
    const t=limits.get(action)||{count:0,end:now+60000};
    if(now>=t.end){t.count=0;t.end=now+60000}
    limits.set(action,t);
    if(++t.count>max)fail('Please try again in a minute.',429);
  }
  return {config,clean(){store?.purge()},async handle(action,b,admin=false){
    if(!store)fail('Consultations are unavailable. Please use the demo form.',503);
    if(admin)return store.manage(b);
    if(action==='options'){limit(action,300);return config}
    if(action==='challenge'){
      limit(action,120);
      for(const [k,v] of pending)if(v.until<=Date.now())pending.delete(k);
      if(pending.size>=1000)fail('Please retry shortly.',429);
      const nonce=token();
      pending.set(nonce,{until:Date.now()+10*60000});
      return {nonce};
    }
    if(!['google','send','withdraw'].includes(action))fail('Unknown action.',404);
    limit(action,action==='send'?30:60);
    const challenge=pending.get(b.nonce);
    pending.delete(b.nonce);
    if(!challenge||challenge.until<Date.now())fail('Your request expired. Try again.');
    if(action==='google')return googleProfile(b.credential,b.nonce,config.google,fetcher);
    if(action==='withdraw')return store.withdraw(b);
    return store.submit(b);
  }};
}

// Run in a separate same-origin window with no analytics and no window.opener.
// Only the editable name and email go back to the requesting form.
async function popup(provider,id){
  const status=document.querySelector('p');
  const fragment=new URLSearchParams(location.hash.slice(1));
  const callback=location.origin+location.pathname;
  history.replaceState(null,'',location.pathname);
  const channel=fragment.get('channel');
  const random=()=>encode(crypto.getRandomValues(new Uint8Array(32)));
  function encode(bytes){return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
  const valid=s=>/^[a-zA-Z0-9_-]{43}$/.test(s||'');
  function ready(key,p){
    if(!valid(key))throw Error();
    const pipe=new BroadcastChannel('vtab-'+key);
    pipe.postMessage({name:String(p.name||'').slice(0,100),email:String(p.email||'').slice(0,254)});
    pipe.close();
    status.textContent='Review your details on the consultation form. You can close this window.';
    setTimeout(()=>window.close(),350);
  }
  const error=()=>{status.textContent='Sign-in was not completed. Close this window to enter your details manually.'};
  async function post(path,body={}){
    const r=await fetch('./'+path,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json','X-Vtab-Consult':'1'},body:JSON.stringify(body)});
    if(!r.ok)throw Error();
    return r.json();
  }
  try{
    if(provider==='google'){
      if(!valid(channel))throw Error();
      const {nonce}=await post('challenge');
      const script=document.createElement('script');
      script.src='https://accounts.google.com/gsi/client';
      await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=reject;document.head.append(script)});
      google.accounts.id.initialize({client_id:id,nonce,auto_select:false,callback:async r=>{
        try{ready(channel,await post('google',{nonce,credential:r.credential}))}catch{error()}
      }});
      status.textContent='Select your Google account to fill in your name and email.';
      google.accounts.id.renderButton(document.querySelector('main'),{type:'standard',size:'large',text:'continue_with'});
      google.accounts.id.prompt();
      return;
    }
    const base='https://login.microsoftonline.com/organizations/oauth2/v2.0/';
    const scope='openid profile email';
    if(channel){
      if(!valid(channel))throw Error();
      const state=random(),verifier=random();
      const challenge=encode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
      sessionStorage.setItem('vtab-ms',JSON.stringify({channel,state,verifier,until:Date.now()+600000}));
      location.replace(base+'authorize?'+new URLSearchParams({client_id:id,response_type:'code',response_mode:'fragment',
        redirect_uri:callback,scope,state,code_challenge:challenge,code_challenge_method:'S256',prompt:'select_account'}));
      return;
    }
    const flow=JSON.parse(sessionStorage.getItem('vtab-ms')||'null');
    sessionStorage.removeItem('vtab-ms');
    const code=fragment.get('code');
    if(!flow||flow.until<Date.now()||flow.state!==fragment.get('state')||!code)throw Error();
    const response=await fetch(base+'token',{method:'POST',credentials:'omit',redirect:'error',
      body:new URLSearchParams({client_id:id,grant_type:'authorization_code',code,code_verifier:flow.verifier,redirect_uri:callback,scope})});
    if(!response.ok)throw Error();
    const {access_token}=await response.json();
    if(!access_token)throw Error();
    const info=await fetch('https://graph.microsoft.com/oidc/userinfo',{credentials:'omit',redirect:'error',headers:{Authorization:'Bearer '+access_token}});
    if(!info.ok)throw Error();
    ready(flow.channel,await info.json());
  }catch{error()}
}

export function providerPage(provider,id){
  const script='('+popup.toString()+')('+JSON.stringify(provider)+','+JSON.stringify(id)+')';
  const sha=createHash('sha256').update(script).digest('base64');
  const gis=provider==='google'?' https://accounts.google.com':'';
  const connect=gis||' https://login.microsoftonline.com https://graph.microsoft.com';
  return {
    html:'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VTAB Square consultation</title><style>body{margin:10% auto;padding:24px;max-width:440px;color:#142841;font:16px/1.5 system-ui}h1{font-size:24px}</style><main><h1>VTAB Square consultation</h1><p>Opening your account provider…</p></main><script>'+script+'</script></html>',
    csp:"default-src 'none'; script-src 'sha256-"+sha+"'"+gis+"; style-src 'unsafe-inline'"+gis+"; frame-src 'self'"+gis+"; connect-src 'self'"+connect+"; img-src 'self' data:"+gis+"; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
  };
}
