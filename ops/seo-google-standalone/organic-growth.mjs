/** Private weekly organic growth snapshots, fixed keyword watchlist and ethical outreach queue. */
import {mkdir,stat,readFile,writeFile,rename} from 'node:fs/promises';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {MARKETS} from './international.mjs';
const ROOT='https://www.vtabsquare.com';
const SEARCH='https://www.googleapis.com/auth/webmasters.readonly';
const SEARCH_URL='https://www.googleapis.com/webmasters/v3/sites/'+encodeURIComponent('sc-domain:vtabsquare.com')+'/searchAnalytics/query';
export const KEYWORDS=[
  ['sql server to databricks migration','/sql-server-to-databricks-migration/'],
  ['sql server to databricks migration services','/sql-server-to-databricks-migration/'],
  ['ssis to databricks migration','/sql-server-to-databricks-migration/'],
  ['power bi consulting services','/power-bi-consulting-services/'],
  ['power bi consultant','/power-bi-consulting-services/'],
  ['qlik to power bi migration','/qlik-to-power-bi-migration/'],
  ['qlikview to power bi migration','/qlik-to-power-bi-migration/'],
  ['tableau to power bi migration','/tableau-to-power-bi-migration/'],
  ['power bi testing services','/power-bi-testing-services/'],
  ['power bi testing and qa automation','/power-bi-testing-services/'],
  ['ai application development services','/ai-application-development/'],
  ['offshore data engineering services',null],
].map(([query,path])=>({query,page:path?ROOT+path:null}));
const example='/insights/legacy-bi-migration-validation-case-study/';
const qa='/insights/power-bi-semantic-model-qa-case-study/';
const db='/insights/databricks-migration-reconciliation-case-study/';
const community='https://community.fabric.microsoft.com/group/';
export const OUTREACH=[
  {id:'dublin',market:'Ireland',name:'Dublin Power BI User Group',url:community+'DublinPowerBIUserGroup',resource:example,action:'Check current group activity and rules. Offer an educational session or worked migration example only if welcome.'},
  {id:'london',market:'United Kingdom',name:'Power BI User Group London',url:community+'pbi_LondonPBI_usergroup',resource:qa,action:'Review organizer submission guidelines; offer a practical measure testing session, not a sales pitch.'},
  {id:'singapore',market:'Singapore',name:'AI-Driven BI & Fabric Community – Singapore Chapter',url:community+'ai-drivenbifabriccommunity-singaporechapter',resource:db,action:'Ask organizers whether a reconciliation or analytics engineering walkthrough would help members.'},
  {id:'auckland',market:'New Zealand',name:'Auckland Power BI and Analytics',url:community+'AucklandPowerBIandAnalytics',resource:qa,action:'Check speaker opportunities and submit a useful, non-promotional session if permitted.'},
  {id:'nyc',market:'United States',name:'Fabric NYC User Group',url:community+'FabricNYCUserGroup',resource:qa,action:'Offer a tested semantic-model regression example for practitioners, subject to organizer approval.'},
  {id:'johannesburg',market:'South Africa',name:'Johannesburg Fabric and Power BI User Group',url:community+'pbi_johannesburg_usergroup',resource:example,action:'Participate in relevant discussions and ask about educational presentation opportunities.'},
  {id:'austria',market:'Austria',name:'Research a relevant Austrian BI community',url:'https://community.fabric.microsoft.com/',resource:example,action:'Find an active local group and verify language and organizer rules before offering an original guide.'},
  {id:'botswana',market:'Botswana',name:'Research a local analytics community',url:'https://community.fabric.microsoft.com/',resource:qa,action:'Validate a relevant local practitioner group, then offer a useful example only with permission.'},
  {id:'jamaica',market:'Jamaica',name:'Research a local data and BI community',url:'https://community.fabric.microsoft.com/',resource:db,action:'Identify local community organizers and seek permission before sharing any resource.'},
].map(v=>({...v,resource:ROOT+v.resource}));
const statuses=['Research','Ready','Contacted','Accepted','Published (reported)','Declined'];
const iso=d=>d.toISOString().slice(0,10);
const day=86400000;
export function weeklyRange(now=Date.now()){
  // Most recent completed Monday–Sunday week with at least three days' reporting lag.
  const cutoff=new Date(now-3*day);cutoff.setUTCHours(0,0,0,0);
  const end=new Date(cutoff.getTime()-cutoff.getUTCDay()*day);
  return {startDate:iso(new Date(end.getTime()-6*day)),endDate:iso(end),previousStartDate:iso(new Date(end.getTime()-13*day)),previousEndDate:iso(new Date(end.getTime()-7*day))};
}
const num=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0?n:null;
const metrics=r=>r?{clicks:num(r.clicks),impressions:num(r.impressions),ctr:num(r.ctr),position:num(r.position)}:null;
const error=(code,message)=>Object.assign(Error(message),{code});
async function request(google,dims,startDate,endDate,fetcher,filters=[]){
  const body={startDate,endDate,dimensions:dims,type:'web',dataState:'final',rowLimit:25000};
  if(filters.length)body.dimensionFilterGroups=[{groupType:'and',filters}];
  const response=await fetcher(SEARCH_URL,{method:'POST',headers:{authorization:'Bearer '+google.accessToken,'content-type':'application/json'},redirect:'error',signal:AbortSignal.timeout(20000),body:JSON.stringify(body)});
  if(!response.ok)throw error(502,'Search Console weekly request unavailable (HTTP '+response.status+'). Retry later.');
  const j=await response.json(),rows=j?.rows??[];
  if(typeof j?.responseAggregationType!=='string'||!Array.isArray(rows)||rows.length>=25000||rows.some(r=>!Array.isArray(r.keys)||r.keys.length!==dims.length||!r.keys.every(k=>typeof k==='string')||Object.values(metrics(r)).some(x=>x===null)))throw error(502,'Weekly Search Console report incomplete or invalid; no snapshot saved.');
  return rows;
}
export async function weeklyReport(google,fetcher=fetch,now=Date.now()){
  if(!google?.searchReady||!google?.accessToken||google.expiresAt<=Date.now()||!google.scopes?.includes(SEARCH))throw error(403,'Search Console read-only authorization required.');
  const range=weeklyRange(now),{startDate,endDate,previousStartDate,previousEndDate}=range;
  const terms=KEYWORDS.map(k=>k.query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
  const filter=[{dimension:'query',operator:'includingRegex',expression:'(?i)^(?:'+terms+')$'}];
  const [current,previous,queries,oldQueries]=await Promise.all([
    request(google,['country'],startDate,endDate,fetcher),request(google,['country'],previousStartDate,previousEndDate,fetcher),
    request(google,['country','query'],startDate,endDate,fetcher,filter),request(google,['country','query'],previousStartDate,previousEndDate,fetcher,filter)
  ]);
  const country=(rows,c)=>metrics(rows.find(r=>r.keys[0].toLowerCase()===c));
  const query=(rows,c,q)=>{
    // Preserve unknown when GA/GSC omits a row. Do not sum arbitrary variants.
    const matches=rows.filter(r=>r.keys[0].toLowerCase()===c&&r.keys[1].toLowerCase()===q);
    if(matches.length!==1)return null;
    return metrics(matches[0]);
  };
  return {range,capturedAt:new Date().toISOString(),markets:MARKETS.map(m=>({name:m.name,code:m.code,current:country(current,m.code),previous:country(previous,m.code),keywords:KEYWORDS.map(k=>({...k,current:query(queries,m.code,k.query),previous:query(oldQueries,m.code,k.query)}))}))};
}
function statePath(env){return env.SEO_STATE_DIR?join(env.SEO_STATE_DIR,'organic-growth.json'):null}
const initial=()=>({weeks:[],outreach:{}});
async function load(env){
  const p=statePath(env);if(!p)return initial();
  try{
    const s=await stat(p);if(s.size>4e6||!s.isFile())throw error(503,'Organic growth state exceeds safe size.');
    const x=JSON.parse(await readFile(p,'utf8'));
    if(!Array.isArray(x?.weeks)||!x?.outreach||typeof x.outreach!=='object'||Array.isArray(x.outreach))throw error(503,'Organic growth state is invalid.');
    return x;
  }catch(e){if(e.code==='ENOENT')return initial();throw e}
}
let pending=Promise.resolve();
function mutate(env,fn){
  const p=statePath(env);if(!p)throw error(503,'Private server state is not configured.');
  const run=async()=>{
    const x=await load(env),result=await fn(x);
    await mkdir(env.SEO_STATE_DIR,{recursive:true,mode:0o700});
    const tmp=p+'.'+randomBytes(8).toString('hex');
    await writeFile(tmp,JSON.stringify(x),{mode:0o600,flag:'wx'});await rename(tmp,p);return result;
  };
  const task=pending.then(run,run);pending=task.catch(()=>{});return task;
}
export async function growthState(env){
  const x=await load(env);
  return {weeks:x.weeks,outreach:OUTREACH.map(o=>({...o,status:x.outreach[o.id]?.status||'Research',publishedUrl:x.outreach[o.id]?.publishedUrl||null})),storage:!!statePath(env),automation:env.SEO_SCHEDULE==='1'&&!!env.SEO_SERVICE_ACCOUNT_FILE,latestPeriod:weeklyRange()};
}
export async function captureOrganicWeek(env,google,fetcher=fetch,now=Date.now()){
  if(!statePath(env))throw error(503,'Private server state is not configured.');
  const report=await weeklyReport(google,fetcher,now);
  await mutate(env,x=>{x.weeks=[report,...x.weeks.filter(r=>r.range.endDate!==report.range.endDate)].sort((a,b)=>b.range.endDate.localeCompare(a.range.endDate)).slice(0,26)});
  return growthState(env);
}
export async function needsOrganicWeek(env,now=Date.now()){
  if(!statePath(env)||env.SEO_SCHEDULE!=='1'||!env.SEO_SERVICE_ACCOUNT_FILE)return false;
  return !(await load(env)).weeks.some(r=>r.range.endDate===weeklyRange(now).endDate);
}
export async function setOutreach(env,{id,status,publishedUrl}){
  if(!OUTREACH.some(o=>o.id===id)||!statuses.includes(status))throw error(400,'Choose an outreach item and valid status.');
  let url=null;
  if(status==='Published (reported)'){
    try{if(typeof publishedUrl!=='string'||publishedUrl.length>500)throw Error();const p=new URL(publishedUrl);if(p.protocol!=='https:'||p.username||p.password||p.port||!p.hostname.includes('.')||/^(localhost|127\.|10\.|192\.168\.|172\.|\[)/i.test(p.hostname)||p.hostname.endsWith('.local')||p.hostname==='www.vtabsquare.com'||p.hostname==='vtabsquare.com')throw Error();url=p.href}catch{throw error(400,'Enter the external HTTPS page where the resource was published.')}
  }
  await mutate(env,x=>{x.outreach[id]={status,publishedUrl:url}});
  return growthState(env);
}
