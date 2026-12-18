/** Organic market research: first-party reports only, no Ads account or paid keyword provider. */
import {ranges} from './intelligence.mjs';
export const MARKETS = [
  {name:'Ireland',code:'irl',geo:'IE',focus:'Primary market; emphasize remote delivery, migration assessment and technical evidence.'},
  {name:'United Kingdom',code:'gbr',geo:'GB',focus:'Primary market; emphasize migration planning, quality assurance and support.'},
  {name:'Austria',code:'aut',geo:'AT',focus:'Validate German-language demand before commissioning native-reviewed localized content.'},
  {name:'Singapore',code:'sgp',geo:'SG',focus:'Validate enterprise data modernization and reporting demand.'},
  {name:'New Zealand',code:'nzl',geo:'NZ',focus:'Validate modernization and remote delivery demand.'},
  {name:'United States',code:'usa',geo:'US',focus:'Validate specialized migration and engineering demand by service.'},
  {name:'Botswana',code:'bwa',geo:'BW',focus:'Validate analytics and reporting demand before local expansion.'},
  {name:'Jamaica',code:'jam',geo:'JM',focus:'Validate reporting modernization and offshore engineering demand.'},
  {name:'South Africa',code:'zaf',geo:'ZA',focus:'Validate enterprise BI and migration demand before local expansion.'},
];
const ROOT='https://www.vtabsquare.com';
const SERVICES=[
  {name:'SQL Server to Databricks migration',seed:'SQL Server to Databricks migration services',regex:/databricks|sql server.*migration/i,path:'/sql-server-to-databricks-migration/',brief:'Migration assessment, source inventory, conversion, reconciliation, security and cutover. Link to the migration factory case study; invite an assessment.'},
  {name:'Qlik to Power BI migration',seed:'Qlik to Power BI migration',regex:/qlik/i,path:'/qlik-to-power-bi-migration/',brief:'Explain Qlik model and expression conversion, report parity and validation. Invite a migration discovery call.'},
  {name:'Tableau to Power BI migration',seed:'Tableau to Power BI migration',regex:/tableau/i,path:'/tableau-to-power-bi-migration/',brief:'Explain workbook inventory, calculation mapping, visual parity and rollout. Invite a migration assessment.'},
  {name:'Power BI testing and QA',seed:'Power BI testing and QA automation',regex:/power\s*bi.*(?:test|qa|quality|validation)|(?:test|qa|quality).*power\s*bi/i,path:'/power-bi-testing-services/',brief:'Explain automated data checks, measures, visual regression scope and failure reporting. Offer a QA demonstration.'},
  {name:'Power BI consulting',seed:'Power BI consulting services',regex:/power\s*bi|business intelligence/i,path:'/power-bi-consulting-services/',brief:'Describe semantic models, dashboard delivery, governance, performance optimization and engagement options. Invite a consultation.'},
  {name:'AI application development',seed:'AI application development services',regex:/ai application|ai development|artificial intelligence|generative ai/i,path:'/ai-application-development/',brief:'Describe use-case discovery, integration, evaluation, data controls and delivery. Invite a technical discovery session.'},
  {name:'Offshore data engineering',seed:'offshore data engineering services',regex:/data engineer|offshore.*data/i,path:null,brief:'Validate the offering and buyer demand, then publish a dedicated, substantiated data engineering page if justified. Do not claim local offices.'}
];
const order=[0,4,1,2,3,5,6];
const SEARCH='https://www.googleapis.com/auth/webmasters.readonly';
const GA='https://www.googleapis.com/auth/analytics.readonly';
const SITE='sc-domain:vtabsquare.com';
const valid=(g,s)=>!!g?.accessToken && g.expiresAt>Date.now() && g.scopes?.includes(s) && (s!==SEARCH||g.searchReady);
const num=x=>x!==null&&x!==undefined&&x!==''&&Number.isFinite(Number(x))&&Number(x)>=0?Number(x):null;
const metrics=r=>r?{clicks:num(r.clicks),impressions:num(r.impressions),ctr:num(r.ctr),position:num(r.position)}:null;
const normalize=q=>String(q).trim().toLowerCase().replace(/\s+/g,' ');
function serviceFor(q){return SERVICES.find(s=>s.regex.test(q))}
function suggestions(m,rows){
  const observed=new Map((rows||[]).map(r=>[normalize(r.query),r]));
  return order.map(i=>{const s=SERVICES[i],match=observed.get(normalize(s.seed));
    return {service:s.name,seed:s.seed,page:s.path?ROOT+s.path:null,brief:s.brief,observed:match?{clicks:match.clicks,impressions:match.impressions,ctr:match.ctr,position:match.position}:null,trends:'https://trends.google.com/trends/explore?geo='+m.geo+'&q='+encodeURIComponent(s.seed)};
  });
}
export function marketPlan(code='irl'){
  const market=MARKETS.find(m=>m.code===code);
  if(!market)throw Object.assign(Error('Select a supported target market.'),{code:400});
  return {market,seeds:suggestions(market,[]),marketList:MARKETS};
}
async function post(fetcher,url,token,body){
  const response=await fetcher(url,{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},redirect:'error',signal:AbortSignal.timeout(20000),body:JSON.stringify(body)});
  if(!response.ok)throw Object.assign(Error('Provider request failed'),{reportStatus:response.status});
  return response.json();
}
function searchRows(j,n){
  if(!j||typeof j.responseAggregationType!=='string'||!Array.isArray(j.rows??[]))throw Error('Invalid Search Console response');
  const rows=j.rows??[];
  if(rows.some(r=>(r.keys??[]).length!==n||!(r.keys??[]).every(k=>typeof k==='string')||Object.values(metrics(r)).some(x=>x===null)))throw Error('Invalid Search Console rows');
  return rows;
}
const unavailable=reason=>Object.assign(Error('Report unavailable'),{reportReason:reason});
function gaRows(j,dimensionNames,metricNames){
  // Never manufacture zero for partial, privacy-limited, or malformed provider results.
  if(j?.metadata?.subjectToThresholding)throw unavailable('thresholded');
  if(j?.metadata?.dataLossFromOtherRow)throw unavailable('data-loss');
  if(j?.metadata?.samplingMetadatas?.length)throw unavailable('sampled');
  if(!j||!Array.isArray(j.metricHeaders)||j.metricHeaders.map(x=>x.name).join('|')!==metricNames.join('|')||
    !Array.isArray(j.dimensionHeaders??[])||(j.dimensionHeaders??[]).map(x=>x.name).join('|')!==dimensionNames.join('|')||
    !Array.isArray(j.rows??[]))throw unavailable('shape');
  const rows=j.rows??[];
  if(j.rowCount!=null&&(!Number.isSafeInteger(j.rowCount)||j.rowCount!==rows.length))throw unavailable('incomplete');
  if(rows.some(r=>(r.dimensionValues??[]).length!==dimensionNames.length||!(r.dimensionValues??[]).every(v=>typeof v.value==='string')||!Array.isArray(r.metricValues)||r.metricValues.length!==metricNames.length||r.metricValues.some(v=>num(v.value)===null)))throw unavailable('shape');
  if(j.metadata?.emptyReason&&rows.length===0)throw unavailable('empty-reason');
  return rows;
}
// Only controlled reason codes and HTTP statuses cross the API boundary. Never expose provider bodies or tokens.
function reportWarning(name,reason){
  const hint={
    'not-configured':'verify the authorized Google account and configured property in Integrations.',
    'thresholded':'Google marked this report as subject to privacy thresholding. Try a longer period; it may remain unavailable.',
    'data-loss':'Google flagged potential aggregation data loss. This metric is not displayed as exact.',
    'sampled':'Google flagged a sampled report. This dashboard does not display it as an exact total.',
    'shape':'Google returned an unexpected report structure; retry or compare with the native Google report.',
    'incomplete':'Google returned an incomplete report; retry or compare with the native Google report.',
    'empty-reason':'Google returned an empty report with an availability reason; compare with the native Google report.',
    'wrong-market':'Google returned a different country or channel than requested; the result was discarded.'
  }[reason?.reportReason];
  const status=reason?.reportStatus;
  const httpHint={400:'report request rejected or dimensions are incompatible; retry or compare in GA4.',401:'Google authorization expired; sign out and sign in again.',403:'Google access or API permission denied; verify the authorized property and Analytics Data API.',429:'Google API usage limit reached; retry later.'}[status];
  return name+' unavailable: '+(hint||(Number.isInteger(status)&&status>=400&&status<=599?'Google HTTP '+status+' — '+(httpHint||'retry later.'):'provider request failed or timed out; retry.'));
}
const gaFilter=(fieldName,value)=>({filter:{fieldName,stringFilter:{matchType:'EXACT',value,caseSensitive:true}}});
const success=x=>x.status==='fulfilled'?x.value:null;
function opportunity(r,previous){
  const q=r.keys[0],m=metrics(r),s=serviceFor(q),p=previous?.get(q);
  const prev=p?metrics(p):null,change=prev?Math.round((m.position-prev.position)*10)/10:null;
  const low=m.impressions>=10&&m.ctr<0.03&&m.position<=20,near=m.impressions>=5&&m.position>8&&m.position<=30,early=!!s&&m.clicks>0&&m.impressions<5&&m.position>8;
  let action=low?'Improve title and description to match buyer intent':near?'Strengthen content, examples and internal links':change!==null&&change>=3?'Check ranking decline and page intent':early?'Early buyer-intent signal: review relevant content and collect more data':'Monitor';
  if(s&&!s.path)action='Validate demand and consider a dedicated service page';
  return {query:q.slice(0,300),...m,previousPosition:prev?.position??null,positionChange:change,service:s?.name??null,page:s?.path?ROOT+s.path:null,action,priority:low||near||change>=3||early?'Review':'Monitor',score:(low?3:0)+(near?2:0)+(change>=3?2:0)+(early?1:0)+(s?1:0)};
}
export async function internationalReport(google,id,days=28,code='irl',fetcher=fetch){
  const {market}=marketPlan(code),range=ranges([7,28,90].includes(days)?days:28),token=google?.accessToken;
  const gsc='https://www.googleapis.com/webmasters/v3/sites/'+encodeURIComponent(SITE)+'/searchAnalytics/query';
  const ga='https://analyticsdata.googleapis.com/v1beta/properties/'+id+':runReport';
  const gOK=valid(google,SEARCH),aOK=valid(google,GA)&&/^\d{3,15}$/.test(id||'');
  const sr=range.search,ar=range.analytics;
  const g=(d,startDate=sr.startDate,endDate=sr.endDate)=>post(fetcher,gsc,token,{startDate,endDate,dimensions:d,type:'web',dataState:'final',rowLimit:1000,dimensionFilterGroups:[{groupType:'and',filters:[{dimension:'country',operator:'equals',expression:market.code}]}]}).then(j=>searchRows(j,d.length));
  const base=[gaFilter('countryId',market.geo),gaFilter('sessionDefaultChannelGroup','Organic Search')];
  const a=(d,m,extra=[])=>post(fetcher,ga,token,{dateRanges:[{startDate:ar.startDate,endDate:ar.endDate}],dimensions:d.map(name=>({name})),metrics:m.map(name=>({name})),dimensionFilter:{andGroup:{expressions:[...base,...extra]}},limit:1000}).then(j=>gaRows(j,d,m));
  // Explicit returned country and channel make the selected-market session count verifiable.
  const organicSessions=async()=>{
    try{
      const r=await a(['countryId','sessionDefaultChannelGroup'],['sessions']);
      if(r.some(x=>x.dimensionValues[0].value!==market.geo||x.dimensionValues[1].value!=='Organic Search')||r.length>1)throw unavailable('wrong-market');
      return r;
    }catch(e){
      // Compatibility fallback only for a rejected request, never for privacy/quality warnings.
      if(e.reportStatus!==400)throw e;
      const r=await a([],['sessions']);
      if(r.length>1)throw unavailable('shape');
      return r;
    }
  };
  const run=(ok,fn)=>ok?fn():Promise.reject(unavailable('not-configured'));
  const results=await Promise.allSettled([
    run(gOK,()=>g([])),run(gOK,()=>g([],sr.prevStartDate,sr.prevEndDate)),run(gOK,()=>g(['query'])),run(gOK,()=>g(['query'],sr.prevStartDate,sr.prevEndDate)),run(gOK,()=>g(['page'])),
    run(aOK,organicSessions),run(aOK,()=>a(['eventName'],['eventCount'],[{filter:{fieldName:'eventName',inListFilter:{values:['demo_cta_click','generate_lead'],caseSensitive:true}}}]))
  ]);
  const [t,old,rows,prev,pages,sessions,events]=results.map(success);
  const prior=prev===null?null:new Map(prev.map(r=>[r.keys[0],r]));
  const all=rows?.map(r=>opportunity(r,prior))??null;
  const top=all?.sort((x,y)=>y.score-x.score||y.impressions-x.impressions).slice(0,100)??null;
  const total=x=>x===null?null:x[0]?metrics(x[0]):{clicks:0,impressions:0,ctr:null,position:null};
  const count=name=>events===null?null:events.filter(r=>r.dimensionValues[0].value===name).reduce((acc,r)=>acc+num(r.metricValues[0].value),0);
  const sessionCount=sessions===null?null:sessions[0]?num(sessions[0].metricValues[0].value):0;
  const leads=count('generate_lead');
  const names=['Current search totals','Previous search totals','Observed search queries','Previous search queries','Ranking pages','Organic sessions','Organic lead events'];
  const warnings=names.flatMap((name,i)=>results[i].status==='rejected'?[reportWarning(name,results[i].reason)]:[]);
  return {market,range,fetchedAt:new Date().toISOString(),warnings,search:total(t),previous:total(old),queries:top,queryCount:rows?.length??null,
    pages:pages?.filter(r=>r.keys[0].startsWith(ROOT+'/')).slice(0,50).map(r=>({url:r.keys[0],...metrics(r)}))??null,
    seeds:suggestions(market,all),analytics:{sessions:sessionCount,demoEvents:count('demo_cta_click'),leadEvents:leads,leadRate:sessionCount>0&&leads!==null?leads/sessionCount:null}};
}
