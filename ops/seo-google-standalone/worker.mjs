import {growthState,captureOrganicWeek,needsOrganicWeek,setOutreach,OUTREACH} from "./organic-growth.mjs";
import {growthReport,realtimeReport,readHistory,storeSnapshot,alerts,crmSummary,competitorReport,localAdvice,serviceGoogle,historyWorkbook,ranges} from "./intelligence.mjs";
import {internationalReport,marketPlan,MARKETS as TARGET_MARKETS} from "./international.mjs";
const ROOT="https://www.vtabsquare.com";
const PROPERTY="sc-domain:vtabsquare.com";
const PRIORITY=[
  ["/sql-server-to-databricks-migration/","SQL Server → Databricks migration"],
  ["/power-bi-consulting-services/","Power BI consulting"],
  ["/ai-application-development/","Enterprise AI development"],
  ["/case-studies/sql-server-to-databricks-migration-factory/","Databricks migration case study"],
  ["/qlik-to-power-bi-migration/","Qlik migration"],
  ["/tableau-to-power-bi-migration/","Tableau migration"],
  ["/power-bi-testing-services/","Power BI testing"],
  ["/custom-software-development/","Custom software development"],
  ["/insights/","Technical insights"]
];
const HOSTS=new Set(["www.vtabsquare.com","vtabsquare.com"]);
const GOOG="https://www.googleapis.com/webmasters/v3/sites/"+encodeURIComponent(PROPERTY);
const scopes=["https://www.googleapis.com/auth/webmasters.readonly","https://www.googleapis.com/auth/analytics.readonly"];
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
const error=(code,message)=>Object.assign(new Error(message),{code});
function safeUrl(raw,base=ROOT){try{const u=new URL(raw,base);if(!HOSTS.has(u.hostname)||!["http:","https:"].includes(u.protocol)||u.username||u.password||u.port)return null;if(/^\/seo-intelligence(?:\/|$)/i.test(u.pathname))return null;u.hash="";return u.href}catch{return null}}
function decode(s=""){return s.replace(/&amp;/gi,"&").replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/&#(\d+);/g,(_,n)=>{try{return String.fromCodePoint(Number(n))}catch{return ""}})}
function plain(s=""){return decode(s.replace(/<[^>]+>/g," ")).replace(/\s+/g," ").trim()}
function attributes(tag){const obj={};for(const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))obj[m[1].toLowerCase()]=decode(m[2]??m[3]??m[4]??"");return obj}
function metadata(html,url){
  const metas={};for(const m of html.matchAll(/<meta\b[^>]*>/gi)){const a=attributes(m[0]);if(a.name||a.property)metas[(a.name||a.property).toLowerCase()]=a.content||""}
  let canonical="";for(const m of html.matchAll(/<link\b[^>]*>/gi)){const a=attributes(m[0]);if((a.rel||"").toLowerCase().split(/\s+/).includes("canonical")){canonical=a.href||"";break}}
  const title=plain(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]||"");
  const h1=[...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m=>plain(m[1])).filter(Boolean);
  const links=[...new Set([...html.matchAll(/<a\b[^>]*>/gi)].map(m=>safeUrl(attributes(m[0]).href||"",url)).filter(Boolean))];
  const body=plain((html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1]||html).replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,""));
  return {title,description:metas.description||"",canonical,robots:metas.robots||"",ogTitle:metas["og:title"]||"",ogDescription:metas["og:description"]||"",ogUrl:metas["og:url"]||"",h1,links,wordCount:body?body.split(/\s+/).length:0};
}
async function fetchBound(url,options={},ms=10000){return fetch(url,{...options,signal:AbortSignal.timeout(ms)})}
async function crawl(raw,budget,read=true){
  let u=safeUrl(raw);const chain=[];if(!u)return {url:raw,status:null,error:"Off-domain URL skipped",chain};
  try{for(let n=0;n<5;n++){
    if(budget.left--<=0)throw Error("Request budget reached");
    const r=await fetchBound(u,{redirect:"manual",headers:{"user-agent":"VTAB-SEO-Intelligence/1.0 (read-only website audit)","accept":"text/html,application/xml,text/plain,*/*"}},8000);
    const location=r.headers.get("location");chain.push({url:u,status:r.status});
    if([301,302,303,307,308].includes(r.status)&&location){const next=safeUrl(location,u);if(!next)return {url:raw,finalUrl:u,status:r.status,chain,error:"Redirect leaves VTAB domain"};if(chain.some(x=>x.url===next))throw Error("Redirect loop");u=next;continue}
    // Read bounded text only; no downloads or form submissions.
    let body="";
    if(read&&r.body){const reader=r.body.getReader();let size=0;const decoder=new TextDecoder();while(size<900000){const {done,value}=await reader.read();if(done)break;size+=value.length;body+=decoder.decode(value,{stream:true})}await reader.cancel().catch(()=>{});body+=decoder.decode()}
    return {url:raw,finalUrl:u,status:r.status,chain,body,type:r.headers.get("content-type")||"",xRobots:r.headers.get("x-robots-tag")||""};
  }throw Error("Too many redirects")}catch(e){return {url:raw,finalUrl:u,status:null,error:e.name==="AbortError"?"Request timed out":String(e.message).slice(0,150),chain}}
}
function urlsFromXML(body){return [...new Set([...body.matchAll(/<loc\b[^>]*>([\s\S]*?)<\/loc>/gi)].map(x=>safeUrl(decode(x[1].trim()))).filter(Boolean))]}
function checkPage(p){
  const m=metadata(p.body||"",p.finalUrl||p.url), issues=[];
  if(p.status!==200){issues.push(p.status===null?"HTTP response unavailable":"HTTP "+p.status);return {...p,body:undefined,...m,issues,outcome:p.status===null?"Unverified":"Attention"}}
  if(!/html/i.test(p.type||"")&&!/<html\b/i.test(p.body||""))issues.push("Response is not HTML");
  if(!m.title)issues.push("Missing title");else if(m.title.length>65)issues.push("Long title ("+m.title.length+" chars)");
  if(!m.description)issues.push("Missing meta description");else if(m.description.length>165)issues.push("Long description ("+m.description.length+" chars)");
  if(!m.canonical)issues.push("Missing canonical");else if(safeUrl(m.canonical,p.finalUrl)!==p.finalUrl)issues.push("Canonical differs from final URL");
  if(/noindex/i.test(m.robots+" "+p.xRobots))issues.push("Noindex directive");
  if(m.h1.length!==1)issues.push(m.h1.length?"Multiple H1 headings":"No crawler-visible H1");
  if(!m.ogTitle||!m.ogDescription||!m.ogUrl)issues.push("Incomplete Open Graph metadata");
  else if(safeUrl(m.ogUrl,p.finalUrl)!==p.finalUrl)issues.push("Open Graph URL differs from final URL");
  if(p.chain.length>1)issues.push("URL redirects ("+(p.chain.length-1)+" hop)");
  return {...p,body:undefined,...m,issues,outcome:issues.length?"Attention":"Pass"};
}
async function audit(){
  const budget={left:100}, started=new Date().toISOString();
  const [home,robots,sitemap,...redirects]=await Promise.all([
    crawl(ROOT+"/",budget),crawl(ROOT+"/robots.txt",budget),crawl(ROOT+"/sitemap.xml",budget),
    ...["http://vtabsquare.com/","http://www.vtabsquare.com/","https://vtabsquare.com/"].map(u=>crawl(u,budget,false))
  ]);
  let sitemapUrls=sitemap.status===200?urlsFromXML(sitemap.body):[];
  let nested=false;
  if(/<sitemapindex\b/i.test(sitemap.body||"")){nested=true;const maps=await Promise.all(sitemapUrls.slice(0,2).map(u=>crawl(u,budget)));sitemapUrls=[...new Set(maps.flatMap(m=>m.status===200?urlsFromXML(m.body):[]))]}
  const targets=[...new Set([ROOT+"/",...PRIORITY.map(p=>ROOT+p[0]),...sitemapUrls])].slice(0,40);
  const pages=[checkPage(home)];for(let i=1;i<targets.length;i+=6)pages.push(...await Promise.all(targets.slice(i,i+6).map(async u=>checkPage(await crawl(u,budget)))));
  for(const p of pages){if(p.status===200&&p.title&&pages.some(q=>q!==p&&q.status===200&&q.title===p.title&&q.finalUrl!==p.finalUrl)){p.issues.push("Duplicate title across checked pages");p.outcome="Attention"}}
  const homePage=pages[0];
  const robotText=robots.status===200&&/^\s*(#|user-agent:|sitemap:)/im.test(robots.body||"")&&!/<html\b/i.test(robots.body||"");
  const robotGroups=[];let agents=[],rules=[];for(const raw of (robots.body||"").split(/\r?\n/)){const line=raw.split("#")[0].trim(),m=line.match(/^(user-agent|allow|disallow):\s*(.*)$/i);if(!m)continue;if(m[1].toLowerCase()==="user-agent"){if(rules.length){robotGroups.push({agents,rules});agents=[];rules=[]}agents.push(m[2].toLowerCase())}else rules.push({action:m[1].toLowerCase(),path:m[2]})}if(agents.length)robotGroups.push({agents,rules});
  const blocked=robotGroups.filter(g=>g.agents.includes("*")||g.agents.includes("googlebot")).some(g=>g.rules.some(r=>r.action==="disallow"&&r.path==="/"));
  const sitemapMention=/^\s*sitemap:\s*https:\/\/www\.vtabsquare\.com\/sitemap\.xml\s*$/im.test(robots.body||"");
  const checks=[
    {name:"Homepage",url:ROOT+"/",status:home.status,verdict:home.status===200?"Pass":home.status===null?"Unverified":"Attention",detail:home.status===200?(homePage.title||"Missing title"):(home.error||"Unexpected HTTP response")},
    {name:"robots.txt",url:ROOT+"/robots.txt",status:robots.status,verdict:robots.status===null?"Unverified":robotText&&!blocked&&sitemapMention?"Pass":"Attention",detail:robots.status===null?robots.error:!robotText?"Unexpected robots response":blocked?"Broad Disallow: / rule found":!sitemapMention?"Preferred sitemap declaration missing":"Sitemap declaration found; no broad crawl block"},
    {name:"Sitemap XML",url:ROOT+"/sitemap.xml",status:sitemap.status,verdict:sitemap.status===null?"Unverified":sitemap.status===200&&sitemapUrls.length?"Pass":"Attention",detail:sitemap.status===null?sitemap.error:sitemapUrls.length+" allowed URL(s) found"+(nested?" (up to two child sitemaps sampled)":"")+(sitemapUrls.length>40?"; page checks capped":"")},
    ...redirects.map(r=>({name:"Host redirect",url:r.url,status:r.status,verdict:r.status===null?"Unverified":r.status===200&&r.finalUrl===ROOT+"/"&&r.chain.slice(0,-1).every(h=>[301,308].includes(h.status))?"Pass":"Attention",detail:r.error||r.chain.map(h=>h.status+" "+h.url).join(" → ")}))
  ];
  const known=new Set(pages.map(p=>p.url));
  const linkCandidates=[...new Set(pages.flatMap(p=>p.links))].filter(u=>!known.has(u)&&!/[?]|\.(pdf|zip|png|jpg|jpeg|svg|webp|mp4)$/i.test(u)).slice(0,6);
  const linkChecks=await Promise.all(linkCandidates.map(async u=>{const p=await crawl(u,budget,false);return {url:u,status:p.status,finalUrl:p.finalUrl,error:p.error,chain:p.chain,verdict:p.status===200?"Pass":p.status===null?"Unverified":"Attention"}}));
  const priority=PRIORITY.map(([path,name])=>{const url=ROOT+path,p=pages.find(p=>p.url===url);return {name,url,http:p?.status??null,listed:sitemap.status===200&&sitemapUrls.length?sitemapUrls.includes(url):null,linked:home.status===200?homePage.links.includes(url):null,canonical:p?.canonical||"",title:p?.title||"",issues:p?.issues||["Not checked"],indexing:"Not inspected"}});
  const findings=[...checks.filter(p=>p.verdict!=="Pass").map(x=>({level:x.verdict==="Unverified"?"Review":"High",title:x.name,detail:x.detail,url:x.url})),...pages.flatMap(p=>p.issues.map(i=>({level:/noindex|HTTP [45]|canonical differs/i.test(i)?"High":"Review",title:i,detail:p.title||p.url,url:p.url}))),...priority.filter(p=>p.listed===false||p.linked===false).map(p=>({level:"High",title:"Strengthen discoverability",detail:p.name+" is "+[p.listed===false?"absent from exact sitemap URLs":null,p.linked===false?"not directly linked in homepage HTML":null].filter(Boolean).join(" and "),url:p.url})),...linkChecks.filter(x=>x.verdict!=="Pass").map(x=>({level:"Review",title:"Internal link verification",detail:x.error||"HTTP "+x.status,url:x.url}))];
  const verified=checks.filter(x=>x.verdict!=="Unverified").length+pages.filter(x=>x.outcome!=="Unverified").length;
  const passed=checks.filter(x=>x.verdict==="Pass").length+pages.filter(x=>x.outcome==="Pass").length;
  return {source:"Public HTTP audit",started,finished:new Date().toISOString(),checks,pages:pages.map(p=>({...p,links:undefined,chain:p.chain})),priority,linkChecks,findings,sitemapUrls,sitemapCount:sitemapUrls.length||null,checkedCount:pages.length,indexedCount:null,coverage:verified?Math.round(passed/verified*100):null,verifiedCount:verified,unverifiedCount:checks.length+pages.length-verified,notes:"Bounded audit: up to 40 pages, 6 additional internal links, 100 requests; not a complete crawl or Google index report. Titles and descriptions are advisory. Robots rules are a simple broad-block check."};
}
function asError(e){return {error:e.code?e.message:"Operation failed or timed out. Check the integration and retry.",code:e.code||502}}
async function requestJSON(url,options,what,ms=15000){
  let r;try{r=await fetchBound(url,options,ms)}catch{throw error(502,what+" could not be reached.")}
  if(!r.ok)throw error(r.status===401||r.status===403?403:502,what+" returned HTTP "+r.status+". Check authorization/API enablement and retry.");
  return await r.json();
}
// OAuth context is supplied by the authenticated loopback server only.
async function token(google,scope=scopes[0]){
  if(!google?.accessToken||!google.scopes?.includes(scope))throw error(403,"Google did not grant the required read-only scope. Sign in again and approve access.");
  if(google.expiresAt<=Date.now())throw error(401,"Google session expired. Sign in again.");
  if(scope===scopes[0]&&!google.searchReady)throw error(403,"The authorized account has not been verified for sc-domain:vtabsquare.com. Check Search Console property access and sign in again.");
  return google.accessToken;
}
const auth=(t)=>({authorization:"Bearer "+t,"content-type":"application/json"});
const date=(d)=>d.toISOString().slice(0,10);
function dates(days){const end=new Date(Date.now()-3*86400000);const start=new Date(end.getTime()-(days-1)*86400000),prevEnd=new Date(start.getTime()-86400000),prevStart=new Date(prevEnd.getTime()-(days-1)*86400000);return {startDate:date(start),endDate:date(end),prevStartDate:date(prevStart),prevEndDate:date(prevEnd)}}
async function report(key,days){
  const t=await token(key),range=dates(days);
  const query=(dimension,startDate=range.startDate,endDate=range.endDate)=>requestJSON(GOOG+"/searchAnalytics/query",{method:"POST",headers:auth(t),body:JSON.stringify({startDate,endDate,dimensions:dimension?[dimension]:[],type:"web",dataState:"final",rowLimit:dimension==="date"?500:1000})},"Search Console "+(dimension||"totals"));
  const jobs=await Promise.allSettled([query(null),query(null,range.prevStartDate,range.prevEndDate),...["date","query","page","country","device"].map(d=>query(d))]);
  if(jobs[0].status!=="fulfilled")throw jobs[0].reason;
  function rows(i){return jobs[i].status==="fulfilled"?(jobs[i].value.rows||[]):null}
  const parts=["totals","previous","date","query","page","country","device"],data={};
  for(let i=2;i<jobs.length;i++)data[parts[i]]=rows(i);
  return {source:"Google Search Console API • finalized web search data",range,total:rows(0)?.[0]||{clicks:0,impressions:0,ctr:0,position:null},previous:rows(1)?.[0]??(rows(1)?{clicks:0,impressions:0,ctr:0,position:null}:null),data,failed:parts.filter((_,i)=>jobs[i].status==="rejected"),fetchedAt:new Date().toISOString(),note:"Google may omit anonymized or low-volume rows. Segmented rows are not used to calculate totals."};
}
async function inspect(key,urls){
  const t=await token(key);
  const results=[]; for(let i=0;i<Math.min(urls.length,40);i+=6) results.push(...await Promise.all(urls.slice(i,i+6).map(async u=>{try{const j=await requestJSON("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",{method:"POST",headers:auth(t),body:JSON.stringify({inspectionUrl:u,siteUrl:PROPERTY,languageCode:"en-US"})},"URL inspection"),x=j.inspectionResult?.indexStatusResult;if(!x)return {url:u,state:"Unverified"};return {url:u,state:x.verdict==="PASS"?"Indexed / eligible":x.verdict==="FAIL"?"Not indexed or blocked":"Review",verdict:x.verdict,coverage:x.coverageState,lastCrawl:x.lastCrawlTime,googleCanonical:x.googleCanonical,userCanonical:x.userCanonical,robots:x.robotsTxtState,indexing:x.indexingState}}catch(e){return {url:u,state:"Unverified",error:e.message}}})));return results;
}
async function githubIssues(){const ids=[3,4,5,9,23,29];return Promise.all(ids.map(async id=>{try{const j=await requestJSON("https://api.github.com/repos/vtabsquare/finalized-company-website/issues/"+id,{headers:{"user-agent":"VTAB-SEO-Intelligence","accept":"application/vnd.github+json"}},"GitHub");return {id,title:j.title,state:j.state,updated:j.updated_at,url:j.html_url,kind:j.pull_request?"Pull request":"Issue"}}catch{ return {id,title:({3:"Databricks SEO",4:"Lead capture",5:"Analytics",9:"Performance optimization",23:"Cloudflare staging",29:"Lead persistence"})[id],state:"Unavailable",url:"https://github.com/vtabsquare/finalized-company-website/issues/"+id,kind:id>5?"Tracked PR":"Tracked issue"}}}))}
async function analytics(key,id,days){
  if(!/^\d{3,15}$/.test(id))throw error(400,"Enter the numeric GA4 property ID.");
  const t=await token(key,scopes[1]),range=ranges(days).analytics;
  const url="https://analyticsdata.googleapis.com/v1beta/properties/"+id+":runReport";
  const common={dateRanges:[{startDate:range.startDate,endDate:range.endDate}],dimensions:[{name:"sessionDefaultChannelGroup"}],limit:100};
  const run=body=>requestJSON(url,{method:"POST",headers:auth(t),body:JSON.stringify({...common,...body})},"Google Analytics");
  const out=await run({metrics:["sessions","activeUsers","keyEvents"].map(name=>({name}))});
  const rows=(out.rows||[]).map(r=>({channel:r.dimensionValues[0].value,sessions:Number(r.metricValues[0].value),users:Number(r.metricValues[1].value),keyEvents:Number(r.metricValues[2].value)}));
  let leads=null;
  try{
    const leadReport=await run({metrics:[{name:"eventCount"}],dimensionFilter:{filter:{fieldName:"eventName",stringFilter:{matchType:"EXACT",value:"generate_lead",caseSensitive:true}}}});
    if(!out.metadata?.subjectToThresholding&&!out.metadata?.dataLossFromOtherRow&&!leadReport.metadata?.subjectToThresholding&&!leadReport.metadata?.dataLossFromOtherRow){
      const counts=(leadReport.rows||[]).map(r=>({channel:r.dimensionValues[0].value,count:Number(r.metricValues[0].value)}));
      const total=counts.reduce((sum,r)=>sum+r.count,0);
      const organic=counts.find(r=>r.channel==="Organic Search")?.count||0;
      const sessions=rows.find(r=>r.channel==="Organic Search")?.sessions||0;
      leads={total,organic,organicSessions:sessions,eventRate:sessions>0?organic/sessions:null,counts};
    }
  }catch{/* An unavailable lead report must not look like zero leads. */}
  // GA4 users can appear in several channels. Request property totals directly.
  let totals=null;
  try {
    const metrics=["activeUsers","sessions","screenPageViews","keyEvents"];
    const report=await run({dimensions:[],metrics:metrics.map(name=>({name})),limit:1});
    const values=report.rows?.[0]?.metricValues;
    if(!report.metadata?.subjectToThresholding && !report.metadata?.dataLossFromOtherRow &&
       values?.length===metrics.length && values.every(m=>typeof m.value==="string" && m.value.trim() && Number.isFinite(Number(m.value)))){
      totals=Object.fromEntries(metrics.map((name,i)=>[name,Number(values[i].value)]));
    }
  } catch { /* Channel and lead data remain available if totals cannot be read. */ }
  return {range,rows,leads,totals,fetchedAt:new Date().toISOString()};
}
async function speed(env,strategy="mobile"){
  if(!["mobile","desktop"].includes(strategy))throw error(400,"Choose mobile or desktop.");
  const url=new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  url.searchParams.set("url",ROOT+"/");url.searchParams.set("strategy",strategy);
  for(const category of ["performance","accessibility","best-practices","seo"])url.searchParams.append("category",category);
  if(env.PAGESPEED_API_KEY)url.searchParams.set("key",env.PAGESPEED_API_KEY);
  const j=await requestJSON(url,{headers:{accept:"application/json"}},"PageSpeed Insights",55000);
  const audits=j.lighthouseResult?.audits||{},scores={};
  for(const k of ["performance","accessibility","best-practices","seo"]){const score=j.lighthouseResult?.categories?.[k]?.score;scores[k]=score==null?null:Math.round(score*100)}
  return {strategy,scores,score:scores.performance,lcp:audits["largest-contentful-paint"]?.displayValue,cls:audits["cumulative-layout-shift"]?.displayValue,tbt:audits["total-blocking-time"]?.displayValue,field:j.loadingExperience?.metrics||null,fetchedAt:new Date().toISOString()};
}
const page=String.raw`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>VTAB SEO Intelligence</title>
<style>
:root{--ink:#162439;--muted:#65748a;--nav:#101e32;--nav2:#192b43;--blue:#3269ed;--sky:#eaf1ff;--green:#168669;--orange:#9d5b06;--red:#c0444c;--border:#e1e7ef;--bg:#f4f7fb;--white:#fff;--shadow:0 2px 12px #1a294a08;font:15px/1.5 Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:var(--ink)}
*{box-sizing:border-box}body{margin:0;background:var(--bg)}button,input,select{font:inherit}button{cursor:pointer}a{color:#285ccf;text-decoration:none}a:hover{text-decoration:underline}button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #86b2ff;outline-offset:3px}
.shell{display:grid;grid-template-columns:246px minmax(0,1fr);min-height:100vh}.sidebar{background:var(--nav);color:#d2deef;padding:24px 16px;position:sticky;top:0;height:100vh;display:flex;flex-direction:column;gap:24px}.brand{display:flex;align-items:center;gap:12px;padding:0 7px}.logo{width:43px;height:43px;background:linear-gradient(135deg,#5b8dff,#3469e0);border-radius:12px;display:grid;place-items:center;font-weight:800;font-size:22px;box-shadow:0 6px 18px #0004;color:white}.brand strong{font-size:17px;line-height:1.1;color:#fff;display:block}.brand small{font-size:12px;color:#99adc9;display:block;margin-top:5px}.sitepicker{border:1px solid #34475d;border-radius:10px;padding:12px;display:flex;align-items:center;gap:9px}.sitepicker .dot{background:#57d2a6;box-shadow:0 0 0 4px #57d2a619}.sitepicker b{font-size:14px}.sitepicker small{display:block;color:#9fb1c8;font-size:12px}.navlabel{font-size:11px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:#8ba1bd;padding:0 10px 8px}.nav{display:flex;flex-direction:column;gap:3px}.nav button{color:#c4d2e4;background:none;border:0;text-align:left;padding:11px 12px;border-radius:8px;display:flex;align-items:center;gap:10px;font-size:14px;font-weight:550}.nav button:hover,.nav button.active{background:#253b58;color:white}.nav button.active{box-shadow:inset 3px 0 #7f9fff}.nav .sym{width:18px;text-align:center;color:#9eb8df;font-size:17px}.bottom{margin-top:auto}.private{padding:13px 12px;border:1px solid #34475d;border-radius:10px;font-size:12px;color:#a0b1cc}.private b{display:block;color:#e1ecf9;font-size:14px;margin-bottom:3px}
main{min-width:0}.topbar{padding:18px 32px;background:#fff;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:69px}.topbar .breadcrumb{font-size:13px;color:var(--muted)}.topbar b{color:var(--ink)}.user{font-size:13px;color:var(--muted);display:flex;gap:8px;align-items:center;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.avatar{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:#e8effe;color:#2d62d3;font-weight:bold;flex-shrink:0}
.content{padding:27px 32px 45px;max-width:1600px;margin:auto}.heading{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;margin-bottom:22px}h1,h2,h3,p{margin:0}h1{font-size:29px;letter-spacing:-.035em;line-height:1.2}h2{font-size:18px;letter-spacing:-.018em}h3{font-size:15px}p{color:var(--muted);margin-top:6px}.actions{display:flex;gap:9px;align-items:center;flex-wrap:wrap;justify-content:flex-end}.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--blue);color:white;border:1px solid transparent;border-radius:8px;padding:9px 13px;font-weight:650;font-size:14px;white-space:nowrap;min-height:39px}.btn:hover{filter:brightness(.96)}.btn.secondary{background:white;border-color:#d8e1ed;color:#243957}.btn.ghost{background:var(--sky);color:#285bd1}.btn:disabled{opacity:.55;cursor:wait}.btn.danger{background:#fff;border-color:#f2b9bc;color:#b0303a}.select,input{background:#fff;border:1px solid #d4deed;border-radius:8px;padding:9px 11px;color:var(--ink);min-height:39px}select{appearance:none;padding-right:29px;background-image:linear-gradient(45deg,transparent 50%,#526783 50%),linear-gradient(135deg,#526783 50%,transparent 50%);background-position:calc(100% - 15px) 17px,calc(100% - 10px) 17px;background-size:5px 5px;background-repeat:no-repeat}
.banner{display:flex;align-items:center;gap:12px;background:#edf4ff;border:1px solid #d4e3ff;padding:13px 16px;border-radius:10px;margin-bottom:18px;font-size:14px;color:#244675}.banner.warn{background:#fff7e8;border-color:#f5dfb6;color:#855409}.banner.good{background:#eaf8f1;border-color:#c9ecd9;color:#156247}.banner .flex{flex:1}.banner strong{display:block}.banner button{flex-shrink:0}.banner small{font-size:13px;display:block;margin-top:3px}
.metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:17px}.metric,.panel{background:white;border:1px solid var(--border);border-radius:12px;box-shadow:var(--shadow)}.metric{padding:17px 18px;min-height:121px}.metric .name{font-size:13px;color:#586a81;font-weight:650;display:flex;justify-content:space-between;gap:5px}.metric .value{font-size:31px;font-weight:750;margin-top:10px;line-height:1.05;letter-spacing:-.05em;font-variant-numeric:tabular-nums}.metric .foot{color:var(--muted);font-size:12px;margin-top:9px;min-height:18px}.delta.good{color:var(--green);font-weight:650}.delta.bad{color:var(--red);font-weight:650}.panel{padding:19px;margin-bottom:16px;min-width:0}.panelhead{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:15px}.panelhead p{font-size:13px}.twocol{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);gap:15px}.equal{grid-template-columns:repeat(2,minmax(0,1fr))}.pill{border-radius:20px;padding:4px 9px;font-size:12px;font-weight:650;display:inline-flex;align-items:center;white-space:nowrap;background:#edf1f7;color:#65748a;gap:5px}.pill.good{background:#e2f7ee;color:#14765a}.pill.warn{background:#fff2d6;color:#8f5907}.pill.bad{background:#ffebed;color:#b43740}.pill.info{background:#e7efff;color:#285ccf}.dot{width:7px;height:7px;border-radius:50%;display:inline-block;flex-shrink:0}.pill .dot{background:currentColor}.empty{display:grid;place-content:center;text-align:center;min-height:224px;border:1px dashed #dbe4ef;border-radius:9px;background:linear-gradient(180deg,#fbfdff,#f7f9fc);padding:25px;color:#6a798e}.empty .mark{font-size:27px;color:#86a8df;margin-bottom:8px}.empty strong{color:#3a506d}.empty p{font-size:13px;max-width:350px}.empty button{justify-self:center;margin-top:12px}.chart{min-height:233px;display:flex;align-items:center}.chart svg{width:100%;height:auto;overflow:visible}.legend{display:flex;gap:16px;font-size:12px;color:#687b96;margin-bottom:8px}.legend span:before{content:"";display:inline-block;width:9px;height:9px;border-radius:3px;background:#396dea;margin-right:6px}.legend span:nth-child(2):before{background:#159b87}
.tablewrap{overflow:auto;margin:0 -3px}table{border-collapse:collapse;width:100%;font-size:13px;text-align:left}thead{background:#f5f7fb;color:#60728b;font-weight:650}td,th{padding:11px 10px;vertical-align:top;border-bottom:1px solid #e7edf4}th{white-space:nowrap;font-size:12px}tr:last-child td{border-bottom:0}td.num,th.num{text-align:right;font-variant-numeric:tabular-nums}td a{overflow-wrap:anywhere}td small,.sub{font-size:12px;color:var(--muted);display:block;margin-top:4px;overflow-wrap:anywhere}.rowtitle{font-size:13px;font-weight:650;color:#243956;overflow-wrap:anywhere}.list{display:flex;flex-direction:column;gap:11px}.listitem{border:1px solid #e1e7ef;border-radius:9px;padding:12px;display:flex;gap:11px;align-items:flex-start}.listitem>div:first-child{flex:1;min-width:0}.listitem p{font-size:13px;overflow-wrap:anywhere}.healthcircle{width:102px;height:102px;flex-shrink:0;border:9px solid #e7edf6;border-radius:50%;display:grid;place-content:center;text-align:center;font-size:26px;font-weight:750;color:#294662}.healthcircle small{font-size:10px;font-weight:600;color:#7185a0}.healthline{display:flex;align-items:center;gap:15px;margin:8px 0 17px}.healthline p{font-size:13px}.rule{height:1px;background:#e5ebf2;margin:13px 0}.kv{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #edf1f6;font-size:13px;gap:12px}.kv:last-child{border:0}.muted{color:var(--muted)}.note{font-size:12px;color:var(--muted);margin:10px 0 0}.notice{min-height:18px;font-size:13px;color:#215a99;margin:5px 0 16px}.notice.err{color:#b0303a}.notice:empty{display:none}.search{min-width:200px}.formgrid{display:grid;gap:12px}.field{display:flex;flex-direction:column;gap:5px;max-width:690px}.field label{font-weight:650;font-size:14px}.field small{color:var(--muted);font-size:12px}.steps{padding-left:20px;color:#40556e}.steps li{padding:6px 0}.statusbar{height:8px;border-radius:999px;background:#e7edf6;overflow:hidden}.statusbar div{height:100%;background:#3973e5}.mobilemenu{display:none}.hide{display:none!important}.mono{font-family:ui-monospace,monospace;font-size:12px;overflow-wrap:anywhere}.flex{flex:1}
@media(max-width:1100px){.shell{grid-template-columns:216px minmax(0,1fr)}.content,.topbar{padding-left:21px;padding-right:21px}.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.twocol{grid-template-columns:1fr}}
@media(max-width:740px){.shell{display:block}.sidebar{height:auto;position:relative;gap:13px;padding:16px}.sidebar .sitepicker,.sidebar .bottom{display:none}.brand{padding:0}.navlabel{display:none}.nav{flex-direction:row;overflow:auto;padding-bottom:4px}.nav button{white-space:nowrap;padding:9px;font-size:13px}.nav .sym{display:none}.content,.topbar{padding:16px}.topbar{min-height:53px}.heading{flex-direction:column}.actions{justify-content:flex-start}.metrics{gap:9px}.metric{padding:13px;min-height:110px}.metric .value{font-size:25px}.metric .name{font-size:12px}.panel{padding:14px}.banner{align-items:flex-start;flex-wrap:wrap}.user{max-width:45%}.healthline{align-items:center}}

.sidebar .nav{overflow-y:auto;max-height:calc(100vh - 215px)}@media(max-width:740px){.sidebar .nav{max-height:none;overflow-x:auto}}.reportnote{font-size:12px;color:var(--muted);margin-bottom:14px}.scorebar{height:7px;background:#e7edf6;border-radius:10px;overflow:hidden}.scorebar i{display:block;height:100%;background:#3973e5}@media print{.sidebar,.topbar,.actions,.notice,button,.nav{display:none!important}.shell{display:block}.content{padding:0}.panel,.metric{box-shadow:none;break-inside:avoid}.tablewrap{overflow:visible}body{background:white}h1{font-size:22px}}
 .tools{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:22px 0}
.tool{display:flex;flex-direction:column;align-items:flex-start;gap:14px;padding:22px;background:white;border:1px solid var(--border);border-radius:14px;box-shadow:var(--shadow)}
.tool h2{font-size:19px;line-height:1.25}.tool p{margin:0 0 auto;font-size:14px}.tool a,.provider-link{font-size:14px}
.tool svg{display:block;color:#245bd3;background:#eaf1ff;border-radius:11px;padding:10px;width:46px;height:46px}
.tool:nth-child(2) svg{color:#087c70;background:#e3f7f1}.tool:nth-child(3) svg{color:#ad5609;background:#fff1db}
.provider-link{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:0 0 18px}
#identity{overflow:hidden;text-overflow:ellipsis}.user .btn{flex-shrink:0}
@media(max-width:1050px){.tools{grid-template-columns:1fr}.tool{gap:10px;padding:18px}}
@media(max-width:740px){.topbar .breadcrumb{display:none}.topbar .user{width:100%;max-width:100%}.user .btn{margin-left:auto}.heading .actions{justify-content:flex-start}.nav button{flex:none}}
</style></head>
<body><div class="shell"><aside class="sidebar">
<div class="brand"><div class="logo">V</div><div><strong>VTAB SEO</strong><small>INTELLIGENCE</small></div></div>
<div class="sitepicker"><span class="dot"></span><div><b>vtabsquare.com</b><small>Monitored domain</small></div></div>
<div><div class="navlabel">Workspace</div><nav class="nav" aria-label="Main navigation" id="nav">
<button data-tab="admin" class="active"><span class="sym">⌂</span>Admin home</button>
<button data-tab="overview"><span class="sym">▦</span>Overview</button>
<button data-tab="performance"><span class="sym">⌁</span>Search performance</button>
<button data-tab="indexing"><span class="sym">◉</span>Indexing & sitemap</button>
<button data-tab="audit"><span class="sym">✓</span>Technical audit</button>
<button data-tab="pages"><span class="sym">▤</span>Service pages</button>
<button data-tab="analytics"><span class="sym">▥</span>Analytics</button>
<button data-tab="realtime"><span class="sym">◷</span>Realtime analytics</button>
<button data-tab="growth"><span class="sym">↗</span>Growth intelligence</button>
<button data-tab="international"><span class="sym">◎</span>International SEO</button>
<button data-tab="organicGrowth"><span class="sym">↗</span>Organic lead growth</button>
<button data-tab="inbox"><span class="sym">✉</span>Lead inbox</button>
<button data-tab="funnel"><span class="sym">▾</span>Lead funnel</button>
<button data-tab="automation"><span class="sym">◉</span>Reports & alerts</button>
<button data-tab="actions"><span class="sym">⚑</span>Action center</button>
<button data-tab="reports"><span class="sym">▧</span>Weekly reports</button>
<button data-tab="settings"><span class="sym">⚙</span>Integrations</button>
</nav></div>
<div class="bottom"><div class="private"><b>Private workspace</b>Protected with Google sign-in. Read-only provider access.</div></div>
</aside><main><header class="topbar"><div class="breadcrumb">VTAB Square &nbsp;/&nbsp; <b id="crumb">Overview</b></div><div class="user"><span class="avatar">V</span><span id="identity">Private account</span><button class="btn secondary" data-action="logout">Sign out</button></div></header><div class="content"><div id="notice" class="notice" role="status" aria-live="polite"></div><div id="view"></div></div></main></div>
<script>
"use strict";
const $=s=>document.querySelector(s);
const safe=v=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[x]);
const fmt=v=>v===null||v===undefined?"—":Number(v).toLocaleString("en-IN",{maximumFractionDigits:1});
const percent=v=>v===null||v===undefined?"—":(100*v).toFixed(2)+"%";
const dateTime=v=>v?new Date(v).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"}):"Not yet run";
function get(key,def=null){try{return JSON.parse(localStorage.getItem("vtab-seo-google:"+key))??def}catch{return def}}
function set(key,val){try{localStorage.setItem("vtab-seo-google:"+key,JSON.stringify(val))}catch{}}
function remove(key){try{localStorage.removeItem("vtab-seo-google:"+key)}catch{}}
const priorityPaths=["/sql-server-to-databricks-migration/","/power-bi-consulting-services/","/ai-application-development/","/case-studies/sql-server-to-databricks-migration-factory/","/qlik-to-power-bi-migration/","/tableau-to-power-bi-migration/","/power-bi-testing-services/","/custom-software-development/","/insights/"];
const priorityNames=["SQL Server → Databricks migration","Power BI consulting","Enterprise AI development","Databricks migration case study","Qlik migration","Tableau migration","Power BI testing","Custom software development","Technical insights"];
let tab="admin",duration=28,segment="query",search="",audit=get("audit"),history=get("history",[]),gsc=null,inspections=[],issues=null,ga=null,speed=null,desktopSpeed=null,searchReady=false,loading=false,gaId="",gaReady=false,googleEmail="",v2=null,live=null,crm=null,competitors=null,advice=null,archive=null,systemInfo=null;
const marketPlans=${JSON.stringify(TARGET_MARKETS.map(m=>marketPlan(m.code)))};
let selectedMarket="irl",internationalDays=28,international=null;
const outreachCandidates=${JSON.stringify(OUTREACH)};
let organicGrowth=null,organicMarket="irl",organicWeek="";
let inbox=null;
const labels={inbox:"Lead inbox",admin:"Admin home",organicGrowth:"Organic lead growth",international:"International SEO",overview:"Overview",performance:"Search performance",indexing:"Indexing & sitemap",audit:"Technical audit",pages:"Service pages",analytics:"Analytics",realtime:"Realtime analytics",growth:"Growth intelligence",funnel:"Lead funnel",automation:"Reports & alerts",actions:"Action center",reports:"Weekly reports",settings:"Integrations"};
function connected(){return searchReady}
function pill(x){const v=String(x??"Unverified"),c=/^(Pass|Connected|Indexed \/ eligible|closed|Live|Ready|Verified)$/i.test(v)?"good":/^(Attention|Not indexed|Not indexed or blocked|open|High|Blocked)$/i.test(v)?"warn":/^(Failed|Critical)$/i.test(v)?"bad":/^(Unverified|Unavailable|Not inspected|Not connected)$/i.test(v)?"":"info";return '<span class="pill '+c+'"><span class="dot"></span>'+safe(v)+'</span>'}
function ext(u,label){try{const z=new URL(u);if(z.protocol!=="https:"&&z.protocol!=="http:")return safe(label||u);return '<a href="'+safe(z.href)+'" target="_blank" rel="noopener noreferrer">'+safe(label||u)+'</a>'}catch{return safe(label||u)}}
function btn(label,action,kind="secondary"){return '<button type="button" class="btn '+kind+'" data-action="'+action+'"'+(loading?' disabled':'')+'>'+safe(label)+'</button>'}
function heading(title,desc,actions=""){return '<div class="heading"><div><h1>'+safe(title)+'</h1><p>'+safe(desc)+'</p></div><div class="actions">'+actions+'</div></div>'}
function panel(title,body,sub="",extra=""){return '<section class="panel"><div class="panelhead"><div><h2>'+safe(title)+'</h2>'+(sub?'<p>'+safe(sub)+'</p>':"")+'</div>'+extra+'</div>'+body+'</section>'}
function empty(title,desc,action="",label="Connect Google"){return '<div class="empty"><span class="mark">◉</span><strong>'+safe(title)+'</strong><p>'+safe(desc)+'</p>'+(action?btn(label,action,"ghost"):"")+'</div>'}
function table(head,rows){return '<div class="tablewrap"><table><thead><tr>'+head.map((h,i)=>'<th'+(i>0&&/Clicks|Impressions|CTR|Position|Sessions|Users|Events/.test(h)?' class="num"':'')+'>'+safe(h)+'</th>').join("")+'</tr></thead><tbody>'+(rows.length?rows.map(r=>'<tr>'+r.map((c,i)=>'<td'+(i>0&&/Clicks|Impressions|CTR|Position|Sessions|Users|Events/.test(head[i])?' class="num"':'')+'>'+c+'</td>').join("")+'</tr>').join(""):'<tr><td colspan="'+head.length+'" class="muted">No rows returned for this selection.</td></tr>')+'</tbody></table></div>'}
function rangeSelect(){return '<select class="select" id="duration" '+(loading?'disabled':'')+' aria-label="Date range">'+[7,28,90].map(n=>'<option value="'+n+'"'+(duration===n?" selected":"")+'>Last '+n+' days</option>').join("")+'</select>'}
function change(current,previous,key){if(current==null||previous==null)return 'No comparison available';if(key==="ctr"){const d=(current-previous)*100;return '<span class="delta '+(d>=0?"good":"bad")+'">'+(d>0?"+":"")+d.toFixed(2)+' pp</span> vs previous period'}if(key==="position"){const d=current-previous;return '<span class="delta '+(d<=0?"good":"bad")+'">'+(d>0?"+":"")+d.toFixed(1)+'</span> vs previous period'}if(!previous)return current===0?"No change":"Previous value was 0";const d=(current-previous)/previous*100;return '<span class="delta '+(d>=0?"good":"bad")+'">'+(d>0?"+":"")+d.toFixed(1)+'%</span> vs previous period'}
function metric(name,val,foot){return '<div class="metric"><div class="name">'+safe(name)+'</div><div class="value">'+val+'</div><div class="foot">'+foot+'</div></div>'}
function kpis(){const r=gsc?.total,pr=gsc?.previous;return '<div class="metrics">'+[["Search impressions","impressions"],["Organic clicks","clicks"],["Average CTR","ctr"],["Average position","position"]].map(([n,k])=>metric(n,r?(k==="ctr"?percent(r[k]):fmt(r[k])):"—",r?change(r[k],pr?.[k],k):"Search Console unavailable")).join("")+'</div>'}
function chart(){const rows=(gsc?.data?.date||[]).slice().sort((a,b)=>a.keys[0].localeCompare(b.keys[0]));if(!gsc)return empty("Search data is not connected","Connect the Google account authorized for vtabsquare.com to display actual search impressions and clicks.","settings");if(!rows.length)return empty("No daily rows","The selected date range returned no daily rows or the query was unavailable.");
const w=660,h=222,left=52,right=16,top=15,bottom=42,mx=Math.max(...rows.map(r=>r.impressions),1),mc=Math.max(...rows.map(r=>r.clicks),1),x=i=>left+(w-left-right)*(i/Math.max(rows.length-1,1)),y=(v,max)=>top+(h-top-bottom)*(1-v/max);
const line=(key,max)=>rows.map((r,i)=>(i?"L":"M")+x(i).toFixed(1)+" "+y(r[key],max).toFixed(1)).join(" ");
const grid=[0,.25,.5,.75,1].map(p=>'<g><line x1="'+left+'" x2="'+(w-right)+'" y1="'+y(mx*p,mx)+'" y2="'+y(mx*p,mx)+'" stroke="#e2e9f4" stroke-dasharray="4 4"/><text x="'+(left-8)+'" y="'+(y(mx*p,mx)+4)+'" text-anchor="end" font-size="12" fill="#71849e">'+fmt(mx*p)+'</text></g>').join("");
const ticks=[...new Set([0,Math.floor(rows.length/3),Math.floor(rows.length*2/3),rows.length-1])].map(i=>'<text x="'+x(i)+'" y="'+(h-13)+'" text-anchor="middle" font-size="11" fill="#71849e">'+safe(rows[i].keys[0].slice(5))+'</text>').join("");
return '<div class="legend"><span>Impressions (left scale)</span><span>Clicks (scaled, max '+fmt(mc)+')</span></div><div class="chart"><svg role="img" aria-label="Daily search impressions and clicks" viewBox="0 0 '+w+' '+h+'">'+grid+'<path d="'+line("impressions",mx)+'" fill="none" stroke="#3974ed" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="'+line("clicks",mc)+'" fill="none" stroke="#159b87" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'+ticks+'</svg></div><p class="note">'+safe(gsc.range.startDate)+' – '+safe(gsc.range.endDate)+' · Google finalized data · Clicks use independently scaled line.</p>'}
function gsctable(dim,limit=100){const data=gsc?.data?.[dim];if(!gsc)return empty("Private search metrics unavailable","Connect Search Console to retrieve actual dated results.","settings");if(data===null||data===undefined)return empty("Segment unavailable","Retry data refresh to retrieve this segment.");const rows=data.filter(r=>String(r.keys[0]).toLowerCase().includes(search.toLowerCase())).slice(0,limit);return table([({query:"Keyword",page:"Landing page",country:"Country",device:"Device"})[dim],"Clicks","Impressions","CTR","Position"],rows.map(r=>[dim==="page"?ext(r.keys[0],r.keys[0].replace("https://www.vtabsquare.com","")||"/"):safe(r.keys[0]),fmt(r.clicks),fmt(r.impressions),percent(r.ctr),fmt(r.position)]))}
function health(){if(!audit)return empty("No audit snapshot","Run a public HTTP audit to inspect homepage, robots, sitemap and priority pages.","run-audit","Run technical audit");return '<div class="healthline"><div class="healthcircle">'+(audit.coverage==null?"—":audit.coverage+"%")+'<small>CHECKS PASSED</small></div><div><h3>'+safe(audit.unverifiedCount?"Partial verification":audit.coverage===100?"Checks passed":"Needs attention")+'</h3><p>'+safe(audit.verifiedCount)+' verified checks · '+safe(audit.unverifiedCount)+' unverified</p></div></div><div class="kv">Homepage '+pill(audit.checks[0].verdict)+'</div><div class="kv">robots.txt '+pill(audit.checks[1].verdict)+'</div><div class="kv">Sitemap XML '+pill(audit.checks[2].verdict)+'</div><div class="kv">Sitemap URLs <b>'+fmt(audit.sitemapCount)+'</b></div><div class="kv">Inspected indexed URLs <b>'+ (inspections.length?inspections.filter(i=>i.verdict==="PASS").length+" / "+inspections.length:"—")+'</b></div><p class="note">Heuristic pass rate over verified checks; not a Google ranking or index coverage score.</p>'}
function listPriority(short=false){const ps=audit?.priority||priorityPaths.map((p,i)=>({name:priorityNames[i],url:"https://www.vtabsquare.com"+p,http:null,listed:null,linked:null,issues:["Not audited"]}));return table(short?["Priority service page","HTTP","Google index"]:["Priority service page","HTTP","In sitemap","Homepage link","Google index","Issues"],ps.map(p=>{const idx=inspections.find(i=>i.url===p.url);const name='<div class="rowtitle">'+ext(p.url,p.name)+'</div>'+(short?"":'<small>'+safe(p.url)+'</small>');const http=pill(p.http===200?"Pass":p.http==null?"Unverified":"Attention");const indexed=pill(idx?.state||"Not inspected");return short?[name,http,indexed]:[name,http,pill(p.listed===null?"Unverified":p.listed?"Pass":"Attention"),pill(p.linked===null?"Unverified":p.linked?"Pass":"Attention"),indexed,safe(p.issues?.join("; ")||"No issues detected")]}))}
function issuesList(limit=6){if(!issues)return empty("Repository status not refreshed","Fetch current public issue and pull request status.","github","Refresh GitHub");return table(["GitHub item","State","Last update"],issues.slice(0,limit).map(x=>[ext(x.url,"#"+x.id+" · "+x.title),pill(x.state),safe(x.updated?dateTime(x.updated):"Unavailable")]))}
function findingsList(limit=12){if(!audit)return empty("No audit findings yet","Start a read-only audit to generate prioritized recommendations.","run-audit","Run technical audit");if(!audit.findings.length)return '<div class="banner good">No issues found in the sampled checks. Indexing remains a separate verification.</div>';return '<div class="list">'+audit.findings.slice().sort((a,b)=>(a.level==="High"?0:1)-(b.level==="High"?0:1)).slice(0,limit).map(f=>'<div class="listitem"><div><h3>'+safe(f.title)+'</h3><p>'+safe(f.detail)+'</p><small class="sub">'+ext(f.url)+'</small></div>'+pill(f.level)+'</div>').join("")+'</div>'}
// Only rendered inside the authenticated workspace. Use the verified account,
// never a browser-specific numeric Google account slot or a client-supplied redirect.
function googleReport(kind){
  if(!googleEmail)return "";
  const ga=kind==="analytics";
  if(ga && gaId!=="494296905")return "";
  const target=new URL(ga
    ?"https://analytics.google.com/analytics/web/#/a359427274p494296905/reports/intelligenthome?params=_u..nav%3Dmaui"
    :"https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Avtabsquare.com");
  target.searchParams.set("authuser",googleEmail);
  return ext(target.href,ga?"Open full Google Analytics ↗":"Open full Search Console ↗");
}
function adminHome(){
  const cards=[
    ["SEO Intelligence","Review site health, indexing, keywords and international leads.","Overview","overview","M4 20V10m8 10V4m8 16v-7"],
    ["Google Search Console","See the queries and pages bringing visitors to VTAB Square.","Search performance","performance","M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0"],
    ["Google Analytics","Explore GA4 visitors, traffic channels, key events and enquiries.","Analytics overview","analytics","M4 16v4m8-10v10m8-17v17"]
  ];
  return heading("Admin workspace","Private reports for vtabsquare.com",btn("Lead inbox","inbox",""))+
    '<div class="tools">'+cards.map(([title,desc,label,view,path])=>
      '<section class="tool"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="'+path+'"/></svg><h2>'+safe(title)+'</h2><p>'+safe(desc)+'</p>'+
      btn(label,view,"")+(view==="overview"?'<a href="/">Return to website</a>':googleReport(view))+'</section>'
    ).join("")+'</div>';
}
function analyticsSummary(){
  const totals=ga?.totals;
  if(!gaReady)return empty("Google Analytics access required","Check the GA4 property and grant read-only access with your company account.","settings","Check integrations");
  if(!totals)return '<p class="reportnote">'+(loading?"Loading Google Analytics…":ga?"GA4 returned no verified totals for this period.":"Select Fetch GA4 to load this report.")+'</p>';
  const period=safe(ga.range.startDate+" – "+ga.range.endDate);
  return '<div class="metrics">'+[["Active users","activeUsers"],["Sessions","sessions"],["Views","screenPageViews"],["Key events","keyEvents"]].map(([label,key])=>metric(label,fmt(totals[key]),period)).join("")+'</div>';
}
function overview(){return heading("SEO overview","Monitor your website’s organic performance and technical readiness.",rangeSelect()+btn("Refresh data","refresh","secondary")+btn("Run audit","run-audit",""))+
(!connected()?'<div class="banner"><div class="flex"><strong>Connect Google Search Console</strong><small>Private search metrics are not yet available. Technical checks work without Google.</small></div>'+btn("Set up connection","settings","ghost")+'</div>':'<div class="banner good"><div class="flex"><strong>Google property access verified</strong><small>'+safe(gsc?"Data refreshed "+dateTime(gsc.fetchedAt):"Refresh to verify live access and load the selected period.")+'</small></div>'+btn("Refresh data","refresh","ghost")+'</div>')+
kpis()+'<div class="twocol">'+panel("Organic search trend",chart(),gsc?"Finalized daily search data":"Actual Google Search Console data")+panel("Website health",health(),audit?"Last audited "+dateTime(audit.finished):"Public technical checks")+'</div>'+
panel("Commercial keyword opportunities",growthPanel(),"Actual returned Search Console queries; not search-volume estimates.")+panel("Target market performance",marketPanel(),"Selected markets; missing rows are not zero.")+panel("Lead enquiries",leadPanel())+panel("Priority service pages",listPriority(true),"Commercial landing pages",btn("View details","pages"))+
'<div class="twocol equal">'+panel("Top search queries",gsctable("query",5),"Ranked by Google clicks")+panel("Priority actions",findingsList(4),"Rule-based recommendations",btn("Action center","actions"))+'</div>'}
function performance(){return heading("Search performance","Analyze clicks, impressions, CTR and search positions by dimension.",rangeSelect()+btn("Refresh","refresh","")+btn("Export CSV","csv"))+'<div class="provider-link">'+googleReport("performance")+'</div>'+kpis()+panel("Daily trends",chart())+panel("Search breakdown",'<div class="actions" style="justify-content:space-between;margin-bottom:12px"><select id="segment" class="select">'+["query","page","country","device"].map(s=>'<option value="'+s+'"'+(s===segment?" selected":"")+'> '+({query:"Keywords",page:"Pages",country:"Countries",device:"Devices"})[s]+'</option>').join("")+'</select><input class="search" id="search" placeholder="Filter rows" value="'+safe(search)+'" aria-label="Filter results"></div><div id="segment-table">'+gsctable(segment)+'</div>',"Top API rows; segmented results may omit anonymized searches")}
function indexing(){const sampled=inspections.length,good=inspections.filter(r=>r.verdict==="PASS").length;return heading("Indexing & sitemap","Inspect the priority and discovered sitemap URLs.",btn("Run audit","run-audit")+btn("Inspect URLs","inspect",""))+'<div class="metrics">'+metric("Sitemap discovered URLs",fmt(audit?.sitemapCount),"Public XML, not indexed count")+metric("Inspected URLs",sampled?fmt(sampled):"—","URL Inspection API")+metric("Indexed / eligible",sampled?fmt(good):"—","Among inspected URLs only")+metric("Google site-wide indexed pages","—","Aggregate report not exposed via API")+'</div>'+panel("Sitemap & crawling",audit?table(["Endpoint","HTTP","Status","Finding"],audit.checks.filter(c=>/robots|Sitemap/.test(c.name)).map(c=>[ext(c.url),fmt(c.status),pill(c.verdict),safe(c.detail)])):empty("No sitemap snapshot","Run technical audit to retrieve the sitemap and robots file.","run-audit","Run audit"))+panel("Index inspection results",sampled?table(["URL","Verdict","Coverage","Last crawl","Google canonical"],inspections.map(i=>[ext(i.url),pill(i.state),safe(i.coverage||i.error||"Unavailable"),safe(i.lastCrawl?dateTime(i.lastCrawl):"Unavailable"),i.googleCanonical?ext(i.googleCanonical):"—"])):empty("No URL Inspection report","Google property access is required. Inspect up to 40 monitored URLs.","inspect","Inspect URLs"),"Only inspected URLs; not a complete Google index report")+panel("Sitemap URLs",audit?.sitemapUrls.length?table(["URL"],audit.sitemapUrls.map(u=>[ext(u)])):empty("Sitemap unavailable","No verified sitemap URL list."))}
function auditView(){return heading("Technical SEO audit","Read-only live HTTP checks. No site or DNS modification.",btn("Run audit","run-audit","")+btn("Download report","download"))+(audit?'<div class="banner '+(audit.unverifiedCount?"warn":"good")+'"><div class="flex"><strong>Snapshot: '+safe(dateTime(audit.finished))+'</strong><small>'+safe(audit.notes)+'</small></div></div>':'')+panel("Endpoints and canonical redirects",audit?table(["Check","HTTP","Status","Result"],audit.checks.map(c=>['<div class="rowtitle">'+safe(c.name)+'</div>'+ext(c.url),fmt(c.status),pill(c.verdict),safe(c.detail)])):empty("Ready to audit","Read the homepage, robots, sitemap, redirects and priority pages from VTAB Square.","run-audit","Run audit"))+panel("Page metadata and crawl checks",audit?table(["Page","HTTP","Title / description","Canonical","H1","Issues"],audit.pages.map(p=>[ext(p.url,p.url.replace("https://www.vtabsquare.com","")||"/"),fmt(p.status),'<div class="rowtitle">'+safe(p.title||"Unavailable")+'</div><small>'+safe(p.description||"No description found")+'</small>',p.canonical?ext(p.canonical):"—",safe(p.h1.join("; ")||"—"),safe(p.issues.join("; ")||"None detected")])):empty("No page-level results","The audit will sample up to 40 pages."))+panel("Sample internal links",audit?table(["URL","HTTP","Status","Destination / error"],audit.linkChecks.map(c=>[ext(c.url),fmt(c.status),pill(c.verdict),safe(c.error||c.finalUrl||"—")])):empty("No link checks","Run the audit first."),"Up to six extra links; not a complete broken-link crawl")}
function pagesView(){return heading("Priority service pages","Track crawlability, sitemap inclusion and Google inspection.",btn("Run audit","run-audit")+btn("Inspect URLs","inspect",""))+panel("Commercial page readiness",listPriority(),"Exact canonical URLs are checked against retrieved homepage HTML / sitemap.")+panel("Page search performance",gsc?gsctable("page",100):empty("Private rankings unavailable","Google Search Console provides page-level clicks and impressions.","settings"))}
function leadPanel(){if(!ga)return loading?'<p class="muted">Waiting for GA4…</p>':empty("GA4 lead data unavailable","Check your access and try again.",gaReady?"ga":"settings",gaReady?"Fetch GA4":"Check integrations");if(!ga.leads)return empty("Lead report unavailable","GA4 could not return verified, unthresholded generate_lead rows. This is not zero leads.");return '<div class="metrics">'+metric("Confirmed enquiry events",fmt(ga.leads.total),"generate_lead events")+metric("Organic enquiry events",fmt(ga.leads.organic),"Organic Search channel")+metric("Organic sessions",fmt(ga.leads.organicSessions),"Selected reporting period")+metric("Organic lead event rate",percent(ga.leads.eventRate),"Events ÷ organic sessions")+'</div><p class="note">'+safe(ga.range.startDate)+' – '+safe(ga.range.endDate)+' · Event counts, not unique prospects or qualified CRM leads. Consent and reporting thresholds may limit coverage.</p>'+table(["Channel","Enquiry events"],ga.leads.counts.map(r=>[safe(r.channel),fmt(r.count)]))}
function growthPanel(){const rows=gsc?.data?.query;if(!rows)return empty("Keyword opportunities unavailable","Refresh actual Search Console data.","refresh");const opportunities=rows.filter(r=>r.impressions>=5&&(r.position>10||r.clicks===0)&&/databricks|power bi|qlik|tableau|data migration|software development|ai application/i.test(r.keys[0])).sort((a,b)=>b.impressions-a.impressions).slice(0,12);return opportunities.length?table(["Commercial query","Impressions","Clicks","CTR","Position"],opportunities.map(r=>[safe(r.keys[0]),fmt(r.impressions),fmt(r.clicks),percent(r.ctr),fmt(r.position)])):'<p class="note">No matching returned queries with at least 5 impressions and position above 10 or zero clicks.</p>'}
function marketPanel(){const rows=gsc?.data?.country;if(!rows)return empty("Market data unavailable","Refresh Search Console to load returned country rows.","refresh");return table(["Target market","Impressions","Clicks","CTR","Position"],[["Ireland","irl"],["United States","usa"],["United Kingdom","gbr"]].map(([name,code])=>{const r=rows.find(x=>String(x.keys[0]).toLowerCase()===code);return [name,r?fmt(r.impressions):"Not returned",fmt(r?.clicks),percent(r?.ctr),fmt(r?.position)]}))}
function speedPanel(result,device){return result?'<div class="metrics">'+metric("Performance",fmt(result.scores?.performance),"Lab score")+metric("Accessibility",fmt(result.scores?.accessibility),"Lab score")+metric("Best practices",fmt(result.scores?.["best-practices"]),"Lab score")+metric("SEO",fmt(result.scores?.seo),"Lab score")+'</div><div class="kv">Largest Contentful Paint <b>'+safe(result.lcp||"—")+'</b></div><div class="kv">Cumulative Layout Shift <b>'+safe(result.cls||"—")+'</b></div><div class="kv">Total Blocking Time <b>'+safe(result.tbt||"—")+'</b></div><p class="note">'+safe(dateTime(result.fetchedAt))+' · Lab results vary. Real-user field data '+(result.field?"returned by API":"not available")+'. TBT is not INP.</p>':empty("Speed test not run","Run Google PageSpeed Insights for "+device+". API quotas may require a key.","speed-"+device,"Run "+device+" test")}
function analyticsView(){return heading("Google Analytics","GA4 reports and website performance.",rangeSelect()+btn("Run mobile test","speed-mobile")+btn("Run desktop test","speed-desktop")+btn("Fetch GA4","ga",""))+'<div class="provider-link">'+btn("Realtime analytics","realtime")+googleReport("analytics")+'</div>'+analyticsSummary()+panel("Lead enquiries",leadPanel())+panel("GA4 traffic by channel",'<div class="field" style="margin-bottom:15px"><label for="gaId">GA4 property ID</label><input id="gaId" readonly inputmode="numeric" value="'+safe(gaId)+'" placeholder="Numeric property ID"><small>Requires the configured GA4 property, authorized read-only scope and Viewer access.</small></div>'+(ga?table(["Channel","Sessions","Users","Key events"],ga.rows.map(r=>[safe(r.channel),fmt(r.sessions),fmt(r.users),fmt(r.keyEvents)])):'<p class="muted">Private analytics metrics unavailable until configured and verified.</p>'))+panel("Mobile PageSpeed",speedPanel(speed,"mobile"))+panel("Desktop PageSpeed",speedPanel(desktopSpeed,"desktop"))}
function actionsView(){return heading("Action center","Technical recommendations and website repository follow-up.",btn("Run audit","run-audit")+btn("Refresh GitHub","github",""))+panel("SEO recommendations",findingsList(40),"Rules based on observed audit findings; no AI-generated claims.")+panel("Repository backlog",issuesList(),"Current GitHub responses, when accessible. No issues are modified.")+panel("Lead capture verification",'<div class="listitem"><div><h3>Verify production enquiry journey in staging</h3><p>Check form validation, consent, source attribution, database persistence and notifications. This tool never submits production leads.</p><p>'+ext("https://github.com/vtabsquare/finalized-company-website/issues/4","Open the lead-capture issue")+'</p></div>'+pill("High")+'</div>')}
function reportsView(){return heading("Weekly health reports","Save real audit snapshots and export a concise report.",btn("Run audit","run-audit")+btn("Export latest report","download",""))+panel("Latest report",audit?'<div class="healthline"><div class="healthcircle">'+(audit.coverage==null?"—":audit.coverage+"%")+'<small>VERIFIED PASS</small></div><div><h2>'+safe(dateTime(audit.finished))+'</h2><p>'+fmt(audit.checkedCount)+' checked pages · '+fmt(audit.findings.length)+' findings · '+fmt(audit.unverifiedCount)+' unverified checks</p><p>Google metrics: '+(gsc?"Live report loaded; see dates in export.":"Unavailable and not estimated.")+'</p></div></div>'+findingsList(5):empty("No weekly report yet","Run your first public audit and download the result.","run-audit","Run audit"))+panel("Audit history",history.length?table(["Checked date","Verified pass","Pages checked","Findings"],history.map(h=>[safe(dateTime(h.finished)),h.coverage===null?"—":safe(h.coverage+"%"),fmt(h.checkedCount),fmt(h.findings.length)])):empty("No saved snapshots","Audits are saved in this browser after each successful run."),"History is stored on this browser; not an unattended scheduled process.")}
function settingsView(){return heading("Integrations","Read-only Google access using your signed-in account.")+
panel("Google Search Console",'<div class="kv"><div><b>Domain property</b><small class="sub">sc-domain:vtabsquare.com</small></div>'+pill(connected()?"Verified":"Unavailable")+'</div><div class="kv">Google account <b>'+safe(googleEmail||"Private account")+'</b></div><div class="kv">GA4 access '+pill(gaReady?"Ready":"Not connected")+'</div><p style="margin:14px 0">Search Console access is tested at sign-in. If unavailable, check that this account has access to vtabsquare.com and approve the read-only permission when reconnecting.</p>'+btn("Reconnect Google","reconnect","")+'<p class="note">Your Google password, API keys and access token are never requested by the application or stored in the browser. You may need to sign in again when the short-lived session expires.</p>')+
panel("Data sources",table(["Integration","Status","Purpose"],[["Google Search Console",pill(connected()?"Verified":"Unavailable"),"Search performance, URL inspection"],["Public website",pill("Ready"),"Read-only technical checks"],["GitHub",pill("Ready"),"Public issue status"],["Google Analytics",pill(gaReady?"Ready":"Not connected"),"Optional channel analytics"],["PageSpeed Insights",pill(speed?"Live":"Ready"),"Mobile lab performance"]]))+
panel("Access & storage",'<p>Only authenticated authorized Google accounts can view the dashboard. Public HTTP audit snapshots may be retained locally in this browser. Private Google reports are not stored in browser storage. When server snapshots are enabled, aggregate metrics (not keyword strings, tokens or visitor identities) are retained in a protected server directory. Server credentials and tokens are not exposed to the browser. No Google metrics are estimated.</p>')}
function providerRows(title,desc,rows,headers,mapper){return panel(title,rows===null||rows===undefined?empty("Report unavailable",desc):table(headers,rows.map(mapper)))}
function realtimeView(){
  const t=live?.totals;
  return heading("Realtime analytics","GA4 activity in the last 30 minutes. Refresh to retrieve the current report.",btn("Refresh realtime","v2-live",""))+
  '<div class="metrics">'+metric("Active users",fmt(t?.[0]),"Distinct active users")+metric("Views",fmt(t?.[1]),"Screen / page views")+metric("Events",fmt(t?.[2]),"All returned events")+metric("Data window","30 min",safe(live?dateTime(live.fetchedAt):"Not fetched"))+'</div>'+
  '<div class="twocol equal">'+providerRows("Active users by country","Retrieve the realtime report.",live?.countries,["Country","Active users"],r=>[safe(r.name),fmt(r.users)])+
  providerRows("Realtime events","Events are not unique prospects.",live?.events,["Event","Count"],r=>[safe(r.name),fmt(r.count)])+'</div>'+
  providerRows("Views by page title","GA4 Realtime returns page title/screen name, not URL paths. The site currently uses a shared page title.",live?.pages,["Page title / screen","Views"],r=>[safe(r.name),fmt(r.views)]);
}
function organicGrowthView(){
  const data=organicGrowth,week=data?.weeks?.find(w=>w.range.endDate===organicWeek)||data?.weeks?.[0],targets=data?.outreach||outreachCandidates;
  const market=week?.markets?.find(m=>m.code===organicMarket);
  const weekSelect=week?'<select class="select" id="organic-week" aria-label="Saved reporting period">'+data.weeks.map(w=>'<option value="'+safe(w.range.endDate)+'"'+(w.range.endDate===week.range.endDate?' selected':'')+'>'+safe(w.range.startDate+' – '+w.range.endDate)+'</option>').join('')+'</select>':'';
  const countries='<select class="select" id="organic-market" aria-label="Keyword country">'+marketPlans.map(p=>'<option value="'+safe(p.market.code)+'"'+(p.market.code===organicMarket?' selected':'')+'>'+safe(p.market.name)+'</option>').join('')+'</select>';
  const statusSelect='<select id="outreach-status" class="select" aria-label="Outreach status">'+["Research","Ready","Contacted","Accepted","Published (reported)","Declined"].map(s=>'<option>'+safe(s)+'</option>').join('')+'</select>';
  const gap=(x,y)=>x==null||y==null?"—":safe((x-y>0?"+":"")+String(Math.round((x-y)*10)/10));
  return heading("Organic lead growth","Weekly market and keyword monitoring, educational backlink opportunities and conversion actions.",btn("Load saved reports","v4-load")+btn("Capture latest week","v4-capture","")+btn("Export keyword report","v4-export"))+
    panel("Weekly reporting",'<p>'+safe(data?.storage?'Private snapshot storage ready.':'Load saved reports to check private snapshot storage.')+'</p><p>'+safe(data?.automation?'Scheduled collection configured; Google service-account access must also be valid.':'Scheduled private access is not confirmed. Sign in and capture the latest week manually.')+'</p><p>Capture the latest completed Monday–Sunday reporting period with a three-day data lag. Reports are retained for up to 26 weeks; missing query rows are unknown, not zero.</p>'+weekSelect,"No Ads or keyword subscription. Fixed watchlist includes the observed SQL Server to Databricks query.")+
    panel("Country totals — current and prior week",week?table(["Country","Impressions","Prior impressions","Clicks","Prior clicks","Position","Position change"],week.markets.map(m=>[safe(m.name),fmt(m.current?.impressions),fmt(m.previous?.impressions),fmt(m.current?.clicks),fmt(m.previous?.clicks),fmt(m.current?.position),gap(m.current?.position,m.previous?.position)])):empty("No saved weekly snapshot","Capture the latest week with your authorized Search Console account.","v4-capture","Capture week"),week?safe(week.range.startDate+" – "+week.range.endDate+" vs "+week.range.previousStartDate+" – "+week.range.previousEndDate):"All nine target markets; positive position change is worse.")+
    panel("Commercial keyword watchlist",market?table(["Observed term if returned","Impressions","Prior impressions","Clicks","Position","Prior position","Landing page"],market.keywords.map(k=>[safe(k.query),fmt(k.current?.impressions),fmt(k.previous?.impressions),fmt(k.current?.clicks),fmt(k.current?.position),fmt(k.previous?.position),k.page?ext(k.page,"Review page"):"Validate offering"])):empty("No keyword snapshot","Capture a week to see verified keyword details."),"Exact monitored queries, not estimated market search volume.",countries)+
    panel("Weekly backlink opportunity tracker",table(["Market","Community / research opportunity","Educational contribution","Resource","Status","Reported publication"],targets.map(o=>[safe(o.market),ext(o.url,o.name),safe(o.action),ext(o.resource,"Shareable walkthrough"),pill(o.status||"Research"),o.publishedUrl?ext(o.publishedUrl,"Reported link"):"—"])), "These are prospective communities, not acquired backlinks. Check current rules and activity; no automated posting, link purchases or promise of acceptance.",btn("Export outreach plan","v4-outreach-export"))+
    panel("Update outreach status",'<div class="actions"><select id="outreach-item" aria-label="Opportunity" class="select">'+targets.map(o=>'<option value="'+safe(o.id)+'">'+safe(o.market+" · "+o.name)+'</option>').join('')+'</select>'+statusSelect+'<input class="select" id="outreach-url" aria-label="Published external HTTPS URL" placeholder="Publication URL (only if published)">'+btn("Save status","v4-outreach-save","")+'</div><p>Only mark published when you have seen the external page. A reported URL is not independently verified by this dashboard.</p>')+
    panel("Content and conversion actions",'<ul><li>'+ext("https://www.vtabsquare.com/case-studies/sql-server-to-databricks-migration-factory/","Review the Migration Factory case study")+'</li><li>'+ext("https://www.vtabsquare.com/insights/databricks-migration-reconciliation-case-study/","Reconciliation worked example")+'</li><li>'+ext("https://www.vtabsquare.com/insights/legacy-bi-migration-validation-case-study/","Qlik/Tableau migration walkthrough")+'</li><li>'+ext("https://www.vtabsquare.com/insights/power-bi-semantic-model-qa-case-study/","Power BI semantic model QA walkthrough")+'</li><li>'+ext("https://www.vtabsquare.com/resources/migration-assessment-checklist.csv","Download/share the ungated assessment checklist")+'</li><li>Review demo CTA clicks, submit attempts, delivery errors and confirmed generate_lead events in Google Analytics; check actual qualified enquiries and sales in CRM.</li></ul>',"Use real evidence, improve pages with demonstrated buyer demand, and verify enquiry delivery without sending synthetic production leads.");
}

function internationalView(){
  const plan=marketPlans.find(p=>p.market.code===selectedMarket),r=international,market=plan.market,seeds=r?.seeds||plan.seeds;
  const select='<select class="select" aria-label="Target market" id="international-market"'+(loading?' disabled':'')+'>'+marketPlans.map(p=>'<option value="'+safe(p.market.code)+'"'+(p.market.code===selectedMarket?' selected':'')+'>'+safe(p.market.name)+'</option>').join('')+'</select>';
  const span='<select class="select" aria-label="Reporting period" id="international-duration"'+(loading?' disabled':'')+'>'+[7,28,90].map(n=>'<option value="'+n+'"'+(internationalDays===n?' selected':'')+'>Last '+n+' days</option>').join('')+'</select>';
  const vr=r?.range;
  const queries=r?.queries,summary=r?.analytics,searchStats=r?.search,prior=r?.previous;
  return heading("International SEO","Organic search research and B2B lead growth — no Google Ads or paid keyword subscription.",select+span+btn("Refresh market","v3-international","")+btn("Export worklist","v3-export"))+
    '<p class="reportnote">'+safe(market.name)+' · '+safe(market.focus)+(vr?' · Search Console: '+safe(vr.search.startDate+' – '+vr.search.endDate)+' · GA4: '+safe(vr.analytics.startDate+' – '+vr.analytics.endDate):' · Select a country and refresh to retrieve first-party data.')+'</p>'+
    (r?.warnings.length?panel("Data availability",r.warnings.map(w=>'<p>'+safe(w)+'</p>').join('')):'')+
    '<div class="metrics">'+metric("Search impressions",fmt(searchStats?.impressions),searchStats?change(searchStats.impressions,prior?.impressions,"impressions"):"Not retrieved")+metric("Organic clicks",fmt(searchStats?.clicks),searchStats?change(searchStats.clicks,prior?.clicks,"clicks"):"Not retrieved")+metric("Average CTR",percent(searchStats?.ctr),searchStats?change(searchStats.ctr,prior?.ctr,"ctr"):"Search Console")+metric("Average position",fmt(searchStats?.position),searchStats?change(searchStats.position,prior?.position,"position"):"Lower is better")+'</div>'+
    '<div class="metrics">'+metric("Organic sessions",fmt(summary?.sessions),"GA4 · selected market")+metric("Demo CTA events",fmt(summary?.demoEvents),"Clicks, not enquiries")+metric("Enquiry events",fmt(summary?.leadEvents),"Confirmed generate_lead events")+metric("Lead event rate",percent(summary?.leadRate),"Events ÷ organic sessions")+'</div>'+
    panel("Observed queries",queries?table(["Search query","Impressions","Clicks","CTR","Position","Prior position","Action","Recommended page"],queries.map(q=>[safe(q.query),fmt(q.impressions),fmt(q.clicks),percent(q.ctr),fmt(q.position),fmt(q.previousPosition),safe(q.action),q.page?ext(q.page,q.service):safe(q.service||"Review intent")])):empty("No report retrieved","Refresh the selected market to retrieve country-filtered query data.","v3-international","Refresh market"),r?.queryCount!=null?("Showing up to 100 prioritized queries from "+fmt(r.queryCount)+" returned rows (max 1,000 requested). Google can omit anonymized and low-volume queries."):"Only observed queries from your verified property. Not total market search volume.")+
    panel("Priority keyword worklist",table(["Suggested keyword","Search impressions","Clicks","Position","Landing page","Research"],seeds.map(s=>[safe(s.seed),s.observed?fmt(s.observed.impressions):"—",s.observed?fmt(s.observed.clicks):"—",s.observed?fmt(s.observed.position):"—",s.page?ext(s.page,s.service):"Candidate: assess new page",ext(s.trends,"Google Trends")])),"Seed keywords are hypotheses. Dashes mean an exact query was not returned or data has not been retrieved, not zero demand. Trends is relative interest, not search volume.")+
    panel("Ranking landing pages",r?.pages?table(["Page","Impressions","Clicks","CTR","Position"],r.pages.map(p=>[ext(p.url,new URL(p.url).pathname),fmt(p.impressions),fmt(p.clicks),percent(p.ctr),fmt(p.position)])):empty("Ranking pages unavailable","Refresh the selected market."),"Top 50 returned pages from the country-filtered report.")+
    panel("Content & conversion plan",'<div class="list">'+seeds.map(s=>'<div class="listitem"><div><h3>'+safe(s.service)+'</h3><p>'+safe(s.brief)+'</p><p>'+safe(s.seed)+'</p>'+(s.page?ext(s.page,"Review landing page"):"Validate before publishing")+'</div></div>').join('')+'</div>',"Use original evidence and buyer-specific content; do not create near-duplicate country pages or unverified local claims.")+
    panel("Weekly action checklist",'<ol><li>Refresh your priority markets (Ireland and UK first); investigate observed queries and pages.</li><li>Use Google Trends to compare relevant terms in each country. Record findings in the exported worklist.</li><li>Improve existing service pages and publish genuinely useful technical guides with clear demo or contact links.</li><li>Review organic enquiry events and check qualified opportunities in your CRM. Compare equivalent date ranges weekly.</li><li>Expand to additional markets when there is evidence of demand and delivery fit.</li></ol>',"Conversion figures are event counts, not unique leads. Search Console and GA4 capture different activity and can use different dates. No ranking or lead increase is guaranteed.");
}

function growthView(){
  const r=v2;
  const datesText=r?safe(r.range.search.startDate+" – "+r.range.search.endDate):"Refresh to load finalized search data";
  const keywords=r?.keywords;
  const keywordRows=keywords?.map(k=>[safe(k.query),fmt(k.impressions),fmt(k.clicks),percent(k.ctr),fmt(k.position),fmt(k.previousPosition),k.positionChange==null?"—":safe((k.positionChange>0?"+":"")+k.positionChange),pill(k.priority),safe(k.action),k.page?ext(k.page,k.service):"—"]);
  const markets=r?.markets;
  const marketRows=markets?.map(m=>[safe(m.name),fmt(m.search?.impressions),fmt(m.search?.clicks),percent(m.search?.ctr),fmt(m.search?.position),fmt(m.analytics?.sessions),fmt(m.analytics?.users)]);
  const brief=r?.content;
  return heading("Growth intelligence","Prioritize commercial search opportunities and international markets using observed data.",rangeSelect()+btn("Refresh intelligence","v2-growth",""))+
  '<p class="reportnote">Search Console: '+datesText+' · GA4: '+safe(r?r.range.analytics.startDate+" – "+r.range.analytics.endDate:"not fetched")+'. Periods differ; GA4 may still be processing. Search rows may be omitted by Google.</p>'+
  (r?.warnings.length?panel("Data availability",r.warnings.map(w=>'<p>'+safe(w)+'</p>').join("")):"")+
  '<div class="metrics">'+metric("Search clicks",fmt(r?.search?.clicks),r?change(r.search?.clicks,r.previous?.clicks,"clicks"):"Not fetched")+metric("Search impressions",fmt(r?.search?.impressions),r?change(r.search?.impressions,r.previous?.impressions,"impressions"):"Not fetched")+metric("High-priority queries",fmt(keywords?keywords.filter(k=>k.priority==="High").length:null),"Among up to 100 returned/selected rows")+metric("Content opportunities",fmt(brief?.length),"Rule-based suggestions")+'</div>'+
  panel("Keyword intelligence",keywordRows?table(["Query","Impressions","Clicks","CTR","Position","Prior position","Change","Priority","Recommended action","Service"],keywordRows):empty("Keyword data unavailable","Retrieve Growth Intelligence to compare current and previous Search Console periods.","v2-growth","Refresh intelligence"),"Positive position change is worse. Missing prior rows are unknown.")+
  panel("International target markets",marketRows?table(["Country","Impressions","Clicks","CTR","Position","GA4 sessions","GA4 users"],marketRows):empty("Market reports unavailable","Retrieve Growth Intelligence."),"Missing countries are not treated as zero. Country searches and GA4 traffic are independent measures.")+
  providerRows("GA4 countries — all returned","Google may suppress low-volume or thresholded rows.",r?.gaCountries,["Country","Sessions","Users"],m=>[safe(m.country),fmt(m.sessions),fmt(m.users)])+
  panel("Content recommendations",brief?brief.length?'<div class="list">'+brief.map(c=>'<div class="listitem"><div><h3>'+safe(c.service)+'</h3><p>Observed query: '+safe(c.query)+' · '+safe(c.reason)+'</p><p>'+safe(c.brief)+'</p>'+ext(c.page,"Review service page")+'</div>'+pill("High")+'</div>').join("")+'</div>':'<p>No high-priority service-matched keywords in returned data.</p>':empty("Content suggestions unavailable","Refresh Growth Intelligence."),"Deterministic opportunity rules, not an invented keyword volume estimate.")+
  panel("AI recommendations",advice?'<p>'+safe(advice.status)+'</p>'+(advice.text?'<pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit">'+safe(advice.text)+'</pre>':""):empty("Optional local AI","Configure an approved installed Ollama model for aggregate-only draft suggestions.","v2-ai","Generate AI suggestions"),"No external LLM or personal data is required by default.",btn("Generate AI suggestions","v2-ai"))+
  panel("Competitor intelligence",competitors?competitors.configured?table(["Public page","HTTP","Title","H1","Description"],competitors.results.map(c=>[ext(c.url),fmt(c.status),safe(c.title||"Unavailable"),safe(c.h1||"Unavailable"),safe(c.description||"Unavailable")])):'<p>No competitor URLs have been configured.</p>':empty("Competitor pages not checked","An administrator can configure up to five public HTTPS pages.","v2-competitors","Check competitors"),"Public content/metadata comparison. Traffic and rankings require a separately authorized data source.",btn("Check competitors","v2-competitors"));
}
function funnelView(){
  const f=v2?.funnel, d=crm?.data;
  return heading("Lead conversion intelligence","Track the contact journey without equating event counts to unique people.",rangeSelect()+btn("Refresh funnel","v2-growth",""))+
  '<p class="reportnote">GA4 period: '+safe(v2?v2.range.analytics.startDate+" – "+v2.range.analytics.endDate:"Not fetched")+' · Completed enquiry events are not confirmed CRM-qualified prospects.</p>'+
  '<div class="metrics">'+metric("Website sessions",fmt(f?.sessions),"GA4 sessions")+metric("Page views",fmt(f?.views),"GA4 views")+metric("Demo CTA events",fmt(f?.demoEvents),"demo_cta_click")+metric("Successful enquiry events",fmt(f?.enquiryEvents),"generate_lead")+'</div>'+
  panel("Enquiry event rate",'<div class="metrics">'+metric("Events / sessions",f?.sessions>0&&f.enquiryEvents!==null?percent(f.enquiryEvents/f.sessions):"—","Event rate, not a unique-user conversion rate")+metric("Demo clicks / sessions",f?.sessions>0&&f.demoEvents!==null?percent(f.demoEvents/f.sessions):"—","Interest; not confirmed leads")+'</div>')+
  providerRows("Demo and enquiry events by channel","Refresh funnel to load event counts.",v2?.channelEvents,["Channel","Event","Event count"],r=>[safe(r.channel),safe(r.event),fmt(r.count)])+
  providerRows("Landing page sessions","Only fixed path-shaped values are shown (no query strings).",v2?.landing,["Landing page","Sessions"],r=>[safe(r.page),fmt(r.sessions)])+
  panel("CRM pipeline",d?'<p class="reportnote">'+safe(d.attribution+" · "+d.startDate+" – "+d.endDate)+'</p><div class="metrics">'+metric("CRM enquiries",fmt(d.enquiries),"Distinct CRM records supplied by owner")+metric("Qualified",fmt(d.qualified),"CRM aggregate")+metric("Opportunities",fmt(d.opportunities),"CRM aggregate")+metric("Won",fmt(d.won),"CRM aggregate")+'</div>':'<p>'+safe(crm?.status||"CRM aggregate not loaded")+'. Configure the read-only aggregate import; no raw contact data or joins based on identity are shared.</p>',"CRM figures are independent; attribution must be supplied by the CRM.")+
  panel("Conversion tracking validation",'<ol class="steps"><li>Verify the page_view and demo_cta_click events in GA4 Realtime.</li><li>Mark generate_lead as a GA4 key event.</li><li>Validate a successful and failed enquiry in staging; do not send fake production leads.</li><li>Reconcile CRM totals for the same reporting dates and source.</li></ol>');
}
function automationView(){
  const rows=archive?.rows;
  const status=systemInfo;
  return heading("Management reports & alerts","Private server snapshots, historical trends, and actionable changes.",btn("Refresh history","v2-history")+btn("Capture snapshot","v2-snapshot","")+btn("Export Excel","v2-xlsx")+btn("Print / Save PDF","v2-print"))+
  panel("Automation status",table(["Capability","State","Details"],[["Server snapshot storage",pill(status?.storage?"Ready":"Not configured"),"Aggregate reports only; no access tokens, raw queries or contacts"],["Scheduled collection",pill(status?.scheduled?"Ready":"Not configured"),"Daily public checks; weekly 7-day and monthly 28-day management snapshots"],["Scheduled private Google data",pill(status?.serviceAccount?"Configured":"Not configured"),"Requires a read-only service account authorized for both properties"],["CRM integration",pill(status?.crm?"Configured":"Not configured"),"Exact-period aggregate file"],["Optional local AI",pill(status?.ai?"Configured":"Not configured"),"No external provider enabled"],["Competitors",pill(status?.competitors?"Configured":"Not configured"),"Public HTTPS pages only"]].map(x=>[safe(x[0]),x[1],safe(x[2])])),"A configured integration still needs a successful provider response.")+
  panel("Performance alerts",archive?archive.alerts.length?'<div class="list">'+archive.alerts.map(a=>'<div class="listitem"><div><h3>'+safe(a.message)+'</h3><p>'+safe(dateTime(a.date))+'</p></div>'+pill(a.level)+'</div>').join("")+'</div>':'<p>No alert triggered by the available snapshots. Missing data is not evidence that all is healthy.</p>':empty("Alerts not loaded","Refresh history to retrieve server-side comparisons.","v2-history","Refresh history"),"Alerts compare matching Search Console periods and latest sampled audit/PageSpeed. No external email notifications are sent.")+
  panel("Historical snapshots",rows?table(["Capture date","Type","Search period","Impressions","Clicks","GA4 sessions","Enquiry events","Health %","Mobile","Desktop"],rows.map(r=>[safe(dateTime(r.capturedAt)),safe(r.kind),safe(r.searchRange?r.searchRange.startDate+" – "+r.searchRange.endDate:"—"),fmt(r.search?.impressions),fmt(r.search?.clicks),fmt(r.funnel?.sessions),fmt(r.funnel?.enquiryEvents),fmt(r.health?.coverage),fmt(r.mobile),fmt(r.desktop)])):empty("Server history unavailable","Run a server snapshot or enable server storage.","v2-snapshot","Capture snapshot"),"Exports contain dated aggregate values; blank cells mean unavailable or not collected. Daily snapshots use a rolling 28-day report, not daily traffic totals.")+
  panel("Report delivery",'<p>Capture dated snapshots automatically, then download the native Excel workbook or print this management view to PDF. Weekly and monthly trends are available from matching date ranges; email delivery is not enabled until an authorized notification channel is chosen.</p>');
}

function inboxView(){
  let out=heading("Lead inbox","Contact details shared through Free consultation. Sign-in only helps fill the form.",btn("Refresh inbox","inbox-load",""));
  if(!inbox)return out+panel("Consultations",loading?"Loading…":"Refresh to view requests.");
  const rows=inbox.rows.map(row=>{
    const id=safe(row.id);
    const contact="<strong>"+safe(row.name||"Name not shared")+"</strong><br>"+safe(row.email)+"<br>"+safe(row.phone||"")+"<br>"+safe(row.company||"");
    const details='<details><summary>Review contact</summary><div style="max-width:25rem;overflow-wrap:anywhere">'+contact+
      (row.location?'<p>Shared coordinates '+safe(row.location.lat)+', '+safe(row.location.lon)+' · ±'+safe(row.location.accuracy)+' m</p>':'<p>No device location shared</p>')+
      '<small>Contact consent · '+safe(dateTime(row.created))+'<br>Remove by '+safe(dateTime(row.expires))+'</small></div></details>';
    const states=["New","Contacted","Qualified","Closed"].map(x=>'<option'+(x===row.status?' selected':'')+'>'+x+'</option>').join("");
    return [safe(dateTime(row.created)),pill(row.tier)+" "+safe(row.score)+"/100",safe(row.topic)+"<br>"+safe(row.timeline),details,
      '<select class="select" aria-label="Request status" data-lead="'+id+'">'+states+'</select>',btn("Remove","lead-remove-"+id)];
  });
  return out+'<div class="metrics">'+metric("Requests",fmt(inbox.total),"Last 90 days")+
    ["Hot","Warm","Cold"].map((k,i)=>metric(k,fmt(inbox.counts[i]),"Follow-up priority")).join("")+'</div>'+
    panel("Consultation requests",table(["Received","Priority","Project","Contact","Status","Privacy"],rows),
      "Page "+(inbox.page+1)+" · Showing up to 25 requests. Verify contact details before use.",
      (inbox.page?btn("Previous","inbox-prev"):"")+((inbox.page+1)*25<inbox.total?btn("Next","inbox-next"):""))+
    panel("How priority works","<p>Each request starts at 20. A specific project adds 20. A start within 90 days adds 30, or within 30 days adds 60. Hot starts at 80 and Warm at 50. Contact details and location have no effect.</p>")+
    panel("Anonymous activity","<p>Visitor alerts and aggregate GA4 sessions stay separate. We do not match visits to contact records.</p>", "",btn("View traffic","analytics"));
}
function loadInbox(action="list",extra={}){
  const page=inbox?.page||0;
  return work("Loading lead inbox",async()=>{const data=await api("leads",{action,page,...extra});if(tab==="inbox")inbox=data});
}
const views={inbox:inboxView,admin:adminHome,overview,performance,indexing,audit:auditView,pages:pagesView,analytics:analyticsView,realtime:realtimeView,growth:growthView,international:internationalView,organicGrowth:organicGrowthView,funnel:funnelView,automation:automationView,actions:actionsView,reports:reportsView,settings:settingsView};
function render(){$("#crumb").textContent=labels[tab];document.querySelectorAll("#nav button").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));$("#view").innerHTML=views[tab]()}
function loadSelectedReport(){
  if(loading)return;
  if(tab==="inbox"&&!inbox)return loadInbox();
  const days=duration;
  if(tab==="analytics"&&gaReady&&!ga)return fetchAnalytics();
  if(tab==="realtime"&&gaReady&&!live)return work("Retrieving GA4 realtime reports",async()=>{live=await api("v2/realtime")});
  if(["overview","performance","pages","indexing"].includes(tab)&&connected()&&!gsc)
    return work("Loading Google Search Console data",async()=>{gsc=await api("gsc",{days})});
}
function fetchAnalytics(){
  return work("Retrieving Google Analytics",async()=>{ga=await api("ga",{days:duration})});
}
function navigate(t){if(t!=="inbox")inbox=null;tab=t;search="";render();window.scrollTo({top:0,behavior:"instant"});loadSelectedReport()}
function notice(s,err=false){$("#notice").textContent=s;$("#notice").classList.toggle("err",err)}
async function api(path,body={}){const r=await fetch("./api/"+path,{method:"POST",headers:{"content-type":"application/json","x-vtab-request":"1"},body:JSON.stringify(body)});let j;try{j=await r.json()}catch{throw Error("Session expired or API returned an unexpected response. Reload and sign in.")}if(r.status===401){location.replace("./");throw Error("Sign in again.")}if(!r.ok)throw Error(j.error||"Request failed");return j}
async function work(label,fn){if(loading)return;const startedOn=tab;loading=true;notice(label+"…");render();try{await fn();notice("Completed · "+dateTime(new Date().toISOString()))}catch(e){notice(e.message,true)}finally{loading=false;render();if(tab!==startedOn)loadSelectedReport()}}
function download(name,content,type){const a=document.createElement("a"),url=URL.createObjectURL(new Blob([content],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function markdownReport(){if(!audit)return null;let out="# VTAB Square — Weekly SEO health report\nAudit: "+dateTime(audit.finished)+"\n\nVerified pass rate: "+(audit.coverage===null?"Unavailable":audit.coverage+"%")+"\nPages checked: "+audit.checkedCount+"\nUnverified checks: "+audit.unverifiedCount+"\nSitemap discovered URLs: "+(audit.sitemapCount??"Unavailable")+"\n\n## Technical health\n"+audit.checks.map(x=>"- "+x.name+": "+x.verdict+" — "+x.detail).join("\n")+"\n\n## Priority pages\n"+audit.priority.map(p=>"- "+p.name+": HTTP "+(p.http??"Unavailable")+"; sitemap "+(p.listed===null?"Unavailable":p.listed?"Yes":"No")+"; homepage link "+(p.linked===null?"Unavailable":p.linked?"Yes":"No")).join("\n")+"\n\n## Google Search Console\n";
out+=gsc?"Period "+gsc.range.startDate+" to "+gsc.range.endDate+"; previous "+gsc.range.prevStartDate+" to "+gsc.range.prevEndDate+"\nImpressions: "+gsc.total.impressions+" (previous "+(gsc.previous?.impressions??"Unavailable")+")\nClicks: "+gsc.total.clicks+" (previous "+(gsc.previous?.clicks??"Unavailable")+")\nCTR: "+percent(gsc.total.ctr)+"\nAverage position: "+fmt(gsc.total.position):"Private impressions, clicks, CTR and ranking metrics are unavailable. No estimates used.";
out+="\nSite-wide indexed page count unavailable via API. Inspected eligible: "+(inspections.length?inspections.filter(i=>i.verdict==="PASS").length+" of "+inspections.length:"Unavailable")+"\n\n## GitHub\n"+(issues?issues.map(i=>"- #"+i.id+" "+i.title+" — "+i.state).join("\n"):"Current issue status unavailable.")+"\n\n## Next actions\n"+audit.findings.slice().sort((a,b)=>(a.level==="High"?0:1)-(b.level==="High"?0:1)).slice(0,12).map(x=>"- "+x.level+": "+x.title+" — "+x.detail+" ("+x.url+")").join("\n")+"\n\nVerify lead capture in staging; never submit dummy production leads.\n"+audit.notes+"\nNo production or DNS changes made.\n";return out}
function csvCell(v){const s=String(v??"");return '"'+(/^[=+@-]/.test(s)?"'":"")+s.replace(/"/g,'""')+'"'}
document.addEventListener("click",e=>{const n=e.target.closest("[data-tab]");if(n){navigate(n.dataset.tab);return}const b=e.target.closest("[data-action]");if(!b)return;const a=b.dataset.action;
if(a in views){navigate(a);return}
if(a==="inbox-load"||a==="inbox-next"||a==="inbox-prev"){loadInbox("list",{page:(inbox?.page||0)+(a==="inbox-next"?1:a==="inbox-prev"?-1:0)});return}
if(a.startsWith("lead-remove-")){if(confirm("Permanently remove this request and its contact details?"))loadInbox("erase",{id:a.slice(12)});return}
if(a==="v4-load")work("Loading organic growth snapshots",async()=>{organicGrowth=await api("v4/growth")});
if(a==="v4-capture")work("Capturing finalized weekly country and keyword metrics",async()=>{organicGrowth=await api("v4/capture");organicWeek=organicGrowth.weeks[0]?.range.endDate||""});
if(a==="v4-outreach-save"){const id=$("#outreach-item").value,status=$("#outreach-status").value,publishedUrl=$("#outreach-url").value;work("Saving outreach status",async()=>{organicGrowth=await api("v4/outreach",{id,status,publishedUrl})});return}
if(a==="v4-export"){const w=organicGrowth?.weeks?.find(x=>x.range.endDate===organicWeek)||organicGrowth?.weeks?.[0];if(!w){notice("Capture a weekly report first.",true);return}const rows=[["Start","End","Country","Keyword","Impressions","Previous impressions","Clicks","Previous clicks","Position","Previous position","Page"],...w.markets.flatMap(m=>m.keywords.map(k=>[w.range.startDate,w.range.endDate,m.name,k.query,k.current?.impressions,k.previous?.impressions,k.current?.clicks,k.previous?.clicks,k.current?.position,k.previous?.position,k.page]))];download("VTAB-Weekly-Keywords-"+w.range.endDate+".csv",rows.map(r=>r.map(csvCell).join(",")).join("\r\n"),"text/csv;charset=utf-8");return}
if(a==="v4-outreach-export"){const rows=[["Market","Opportunity","Community URL","Contribution","Resource","Status","Reported publication"],...(organicGrowth?.outreach||outreachCandidates).map(o=>[o.market,o.name,o.url,o.action,o.resource,o.status||"Research",o.publishedUrl])];download("VTAB-Outreach-Worklist.csv",rows.map(r=>r.map(csvCell).join(",")).join("\r\n"),"text/csv;charset=utf-8");return}
if(a==="v3-international")work("Retrieving organic market research",async()=>{international=await api("v3/international",{market:selectedMarket,days:internationalDays})});
if(a==="v3-export"){const plan=marketPlans.find(p=>p.market.code===selectedMarket),seeds=international?.seeds||plan.seeds;const rows=[["Market","Suggested keyword","Exact query impressions (if returned)","Clicks","Position","Existing landing page","Content brief","Google Trends","Research notes","Status"],...seeds.map(s=>[plan.market.name,s.seed,s.observed?.impressions,s.observed?.clicks,s.observed?.position,s.page,s.brief,s.trends,"","To research"])];download("VTAB-Organic-SEO-"+selectedMarket+".csv",rows.map(r=>r.map(csvCell).join(",")).join("\r\n"),"text/csv;charset=utf-8");return}
if(a==="v2-live")work("Retrieving GA4 realtime reports",async()=>{live=await api("v2/realtime")});
if(a==="v2-growth")work("Refreshing growth intelligence",async()=>{v2=await api("v2/growth",{days:duration});crm=await api("v2/crm",{days:duration})});
if(a==="v2-history")work("Retrieving server snapshots",async()=>{archive=await api("v2/history")});
if(a==="v2-snapshot")work("Collecting a verified management snapshot",async()=>{archive=await api("v2/snapshot",{days:duration})});
if(a==="v2-competitors")work("Checking configured public competitor pages",async()=>{competitors=await api("v2/competitors")});
if(a==="v2-ai")work("Generating local AI suggestions",async()=>{advice=await api("v2/advice",{days:duration})});
if(a==="v2-print"){window.print();return}
if(a==="v2-xlsx")work("Exporting Excel workbook",async()=>{const r=await fetch("./api/v2/xlsx",{method:"POST",headers:{"content-type":"application/json","x-vtab-request":"1"},body:"{}"});if(!r.ok)throw Error("No workbook available; check server storage.");const a=document.createElement("a"),url=URL.createObjectURL(await r.blob());a.href=url;a.download="VTAB-SEO-Management.xlsx";a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)});
if(a==="run-audit")work("Auditing public website",async()=>{audit=await api("audit");history=[audit,...history].slice(0,12);set("audit",audit);set("history",history)});
if(a==="refresh"){if(!connected()){navigate("settings");notice("Google property access is unavailable. Check Integrations.");return}work("Retrieving Google Search Console data",async()=>{gsc=await api("gsc",{days:duration})})}
if(a==="inspect"){if(!connected()){navigate("settings");notice("Connect Search Console before requesting URL inspections.");return}work("Inspecting monitored URLs",async()=>{inspections=(await api("inspect",{urls:[...new Set([...priorityPaths.map(p=>"https://www.vtabsquare.com"+p),...(audit?.sitemapUrls||[])])].slice(0,40)})).results})}
if(a==="github")work("Retrieving GitHub issue status",async()=>{issues=(await api("github")).results});
if(a==="speed"||a==="speed-mobile")work("Running mobile performance test",async()=>{speed=await api("speed",{strategy:"mobile"})});
if(a==="speed-desktop")work("Running desktop performance test",async()=>{desktopSpeed=await api("speed",{strategy:"desktop"})});
if(a==="ga"){if(!gaReady){navigate("settings");notice("GA4 access has not been configured or authorized.",true);return}fetchAnalytics()}
if(a==="reconnect"){location.assign("./auth/start");return}
if(a==="logout"){work("Signing out",async()=>{await api("logout");location.replace("./")});return}
if(a==="csv"){const rows=gsc?.data?.[segment];if(!rows){notice("No verified data to export.",true);return}const content=[["Dimension","Clicks","Impressions","CTR","Position"],...rows.filter(r=>String(r.keys[0]).toLowerCase().includes(search.toLowerCase())).map(r=>[r.keys[0],r.clicks,r.impressions,r.ctr,r.position])].map(r=>r.map(csvCell).join(",")).join("\n");download("VTAB-SEO-"+segment+"-"+gsc.range.endDate+".csv",content,"text/csv")}
if(a==="download"){const r=markdownReport();if(!r){notice("Run an audit first.",true);return}download("VTAB-SEO-Health-"+audit.finished.slice(0,10)+".md",r,"text/markdown")}
});
document.addEventListener("change",e=>{if(e.target.dataset?.lead){loadInbox("status",{id:e.target.dataset.lead,status:e.target.value});return}if(e.target.id==="organic-week"){organicWeek=e.target.value;render();return}if(e.target.id==="organic-market"){organicMarket=e.target.value;render();return}if(e.target.id==="international-market"){selectedMarket=e.target.value;international=null;render();return}if(e.target.id==="international-duration"){internationalDays=Number(e.target.value);international=null;render();return}if(e.target.id==="duration"){duration=Number(e.target.value);gsc=null;ga=null;v2=null;crm=null;advice=null;render();if(tab==="analytics")loadSelectedReport();else if(connected())work("Refreshing selected date range",async()=>{gsc=await api("gsc",{days:duration})})}if(e.target.id==="segment"){segment=e.target.value;search="";render()}});
document.addEventListener("input",e=>{if(e.target.id==="search"){search=e.target.value;$("#segment-table").innerHTML=gsctable(segment)}});
render();
(async()=>{try{const r=await api("status");$("#identity").textContent=r.email||"Private account";searchReady=r.searchReady;gaReady=r.gaReady;gaId=r.gaId||"";googleEmail=r.email||"";systemInfo=r.v2||null;render();loadSelectedReport()}catch(e){notice(e.message,true)}})();
</script></body></html>`;
export default {async fetch(request,env,ctx){
  const url=new URL(request.url), google=ctx?.google;
  if(!google?.sub)return json({error:"Authorized Google sign-in required."},401);
  if(url.pathname==="/")return new Response(page,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-robots-tag":"noindex, nofollow","x-content-type-options":"nosniff","referrer-policy":"no-referrer"}});
  if(!url.pathname.startsWith("/api/"))return new Response("Not found",{status:404});
  if(request.method!=="POST"||request.headers.get("x-vtab-request")!=="1")return json({error:"Use the dashboard to make requests."},405);
  if(request.headers.get("origin")!==url.origin)return json({error:"Cross-origin request rejected."},403);
  try{
    const raw=await request.text();if(raw.length>22000)throw error(413,"Request too large.");
    let data;try{data=JSON.parse(raw||"{}")}catch{throw error(400,"Invalid JSON request.")}
    const route=url.pathname.slice(5);
    if(route==="status")return json({email:google.email,searchReady:google.searchReady,gaReady:!!env.SEO_GA_PROPERTY_ID&&google.scopes.includes(scopes[1]),gaId:env.SEO_GA_PROPERTY_ID||null,v2:{storage:!!env.SEO_STATE_DIR,scheduled:env.SEO_SCHEDULE==="1",serviceAccount:!!env.SEO_SERVICE_ACCOUNT_FILE,crm:!!env.SEO_CRM_AGGREGATE_FILE,competitors:!!env.SEO_COMPETITOR_URLS,ai:!!env.SEO_OLLAMA_MODEL}});
    if(route==="audit"){const result=await audit();await storeSnapshot(env,{audit:result,kind:"audit"}).catch(()=>{});return json(result)}
    if(route==="github")return json({results:await githubIssues()});
    if(route==="speed"){const result=await speed(env,data.strategy??"mobile");await storeSnapshot(env,{[result.strategy==="desktop"?"desktop":"mobile"]:result,kind:"speed"}).catch(()=>{});return json(result)}
    const reportDays=[7,28,90].includes(data.days)?data.days:28;
    if(route==="v2/realtime")return json(await realtimeReport(google,env.SEO_GA_PROPERTY_ID));
    if(route==="v4/growth")return json(await growthState(env));
    if(route==="v4/capture")return json(await captureOrganicWeek(env,google));
    if(route==="v4/outreach")return json(await setOutreach(env,data));
    if(route==="v3/international")return json(await internationalReport(google,env.SEO_GA_PROPERTY_ID,reportDays,data.market??"irl"));
    if(route==="v2/growth"){const growth=await growthReport(google,env.SEO_GA_PROPERTY_ID,reportDays);return json(growth)}
    if(route==="v2/crm")return json(await crmSummary(env,ranges(reportDays).analytics));
    if(route==="v2/competitors")return json(await competitorReport(env));
    if(route==="v2/advice"){if(!env.SEO_OLLAMA_MODEL)return json({status:"Local AI not configured",text:null});return json(await localAdvice(env,await growthReport(google,env.SEO_GA_PROPERTY_ID,reportDays)))}
    if(route==="v2/history"){const rows=await readHistory(env);return json({rows,alerts:alerts(rows),scheduled:env.SEO_SCHEDULE==="1",privateSchedule:!!env.SEO_SERVICE_ACCOUNT_FILE})}
    if(route==="v2/snapshot"){if(!env.SEO_STATE_DIR)throw error(503,"Server snapshot storage is not configured.");await collectSnapshot(env,google,reportDays,"manual");const rows=await readHistory(env);return json({rows,alerts:alerts(rows),scheduled:env.SEO_SCHEDULE==="1",privateSchedule:!!env.SEO_SERVICE_ACCOUNT_FILE})}
    if(route==="v2/xlsx"){const rows=await readHistory(env);if(rows===null)throw error(503,"Server snapshot storage is not configured.");return new Response(historyWorkbook(rows),{headers:{"content-type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","cache-control":"no-store"}})}
    if(!["gsc","inspect","ga"].includes(route))return json({error:"Unknown route."},404);
    const days=[7,28,90].includes(data.days)?data.days:28;
    if(route==="gsc")return json(await report(google,days));
    if(route==="ga"){if(!env.SEO_GA_PROPERTY_ID)throw error(403,"VTAB's GA4 property ID is not configured.");return json(await analytics(google,env.SEO_GA_PROPERTY_ID,days))}
    if(route==="inspect"){if(!Array.isArray(data.urls))throw error(400,"Select monitored URLs.");return json({results:await inspect(google,[...new Set(data.urls.map(u=>safeUrl(String(u))).filter(Boolean))].slice(0,40))})}
  }catch(e){const out=asError(e);return json({error:out.error},out.code)}
  return json({error:"Unknown route."},404)
}};

export async function collectSnapshot(env,google,days=28,kind="scheduled"){
  const results=await Promise.allSettled([audit(),google?growthReport(google,env.SEO_GA_PROPERTY_ID,days):Promise.resolve(null)]);
  const a=results[0].status==="fulfilled"?results[0].value:null,g=results[1].status==="fulfilled"?results[1].value:null;
  if(!a&&!g)throw Error("No provider report returned");
  return storeSnapshot(env,{audit:a,growth:g,kind,days});
}
let nextOrganicAttempt=0;
export async function runScheduled(env){
  if(env.SEO_SCHEDULE!=="1"||!env.SEO_STATE_DIR)return null;
  const rows=await readHistory(env),now=new Date(),day=now.toISOString().slice(0,10);
  const already=kind=>rows?.some(r=>r.kind===kind&&r.capturedAt.slice(0,10)===day);
  const daily=!already("scheduled"),weekly=now.getUTCDay()===1&&!already("scheduled-weekly"),monthly=now.getUTCDate()===1&&!already("scheduled-monthly");
  const organicDue=Date.now()>=nextOrganicAttempt&&await needsOrganicWeek(env);
  if(!daily&&!weekly&&!monthly&&!organicDue)return null;
  const google=await serviceGoogle(env);
  if(organicDue){nextOrganicAttempt=Date.now()+2*3600000;if(google?.searchReady)await captureOrganicWeek(env,google).catch(()=>{});}
  if(daily)await collectSnapshot(env,google,28,"scheduled");
  if(weekly)await storeSnapshot(env,{growth:google?await growthReport(google,env.SEO_GA_PROPERTY_ID,7):null,days:7,kind:"scheduled-weekly"});
  if(monthly)await storeSnapshot(env,{growth:google?await growthReport(google,env.SEO_GA_PROPERTY_ID,28):null,days:28,kind:"scheduled-monthly"});
  return true;
}
