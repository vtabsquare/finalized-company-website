import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const navbar=readFileSync('src/components/Navbar.tsx','utf8');
const app=readFileSync('src/App.tsx','utf8');
const footer=readFileSync('src/components/Footer.tsx','utf8');
const targets=[
  ['home','Home','/'],['products','Accelerators','/'],
  ['bi-dashboards','Reporting & Analytics','/#section-bi-dashboards'],
  ['about','Company','/about'],['careers','Opportunity','/careers'],['contact','Reach Us','/contact'],
];
test('desktop and mobile share three primary links and a More disclosure',()=>{
  const links=src=>Array.from(src.matchAll(/\{ id: '([^']+)', label: '([^']+)'/g),m=>[m[1],m[2]]);
  const [primary,other]=navbar.split('const moreNavItems =');
  const labels=targets.map(([id,label])=>[id,label]);
  assert.deepEqual(links(primary),labels.slice(0,3));
  assert.deepEqual(links(other),labels.slice(3));
  assert.match(navbar,/moreNavItems.map/);
  assert.match(navbar,/aria-expanded=\{expanded\}/);
  assert.match(navbar,/moreButton.current\?\.focus/);
  assert.match(navbar,/handleNavClick\(id\)/);
  assert.match(navbar,/>\s*More\s*<ChevronDown/);
  assert.match(readFileSync('src/lib/consultation.css','utf8'),/body:has\(#mobile-navigation,.*#vt-offer\{display:none/);
  assert.match(footer,/Opportunity <span/);
  const menus=[...navbar.matchAll(/<nav\b[^>]*>[\s\S]*?<\/nav>/g)];
  assert.equal(menus.length,2);
  assert.match(menus[0][0],/renderMore\(false\)/);
  assert.match(menus[1][0],/renderMore\(true\)/);
  for(const [menu] of menus){
    assert.match(menu,/primaryNavItems.map/);
    assert.match(menu,/handleNavClick\(item.id\)/);
    assert.match(menu,/aria-current/);
    assert.doesNotMatch(menu,/Dashboard Gallery|BI Showcase|>Products<|Services|adminLogin|role="menu"/);
  }
  assert.match(navbar,/aria-expanded=\{mobileMenuOpen\}/);
  assert.match(navbar,/menuButton.current\?\.focus/);
  assert.match(footer,/>Accelerators<\/h4>/);
  assert.match(footer,/serviceLinks.map/);
  assert.match(footer,/setActiveTab\('solutions'\)/);
  assert.match(footer,/vtab:consult/);
});
test('each navigation item closes the menu, preserves routing, section targets and tracking',()=>{
  const routes=app.match(/const tabRoutes:[^=]+=(\s*\{[\s\S]*?\});/)[1];
  const navigate=app.slice(app.indexOf('const handleNavigateTab ='),app.indexOf('// Keep crawlable links')).replace('tab: NavTab','tab');
  const click=navbar.slice(navbar.indexOf('const handleNavClick ='),navbar.indexOf('const handleReportingClick =')).replace('tabId: NavTab','tabId');
  for(const [id,,dest] of targets){
    const events={};
    const ctx={sectionScrollVersion:{current:0},selectedProduct:null,window:{location:{pathname:'/test',hash:''},scrollTo(){events.top=true}},
      pushSitePath:path=>events.path=path,setSelectedProduct(){},setActiveTab:t=>events.active=t,
      scrollWhenReady:ids=>events.section=ids[0],setMoreOpen:v=>events.more=v,setMobileMenuOpen:v=>events.open=v,trackClick:(name,data)=>events.analytics=data.target_tab};
    vm.runInNewContext('const tabRoutes='+routes+';'+navigate+';const run=(setActiveTab)=>{'+click+';handleNavClick('+JSON.stringify(id)+')};run(handleNavigateTab)',ctx);
    assert.equal(events.active,id);
    assert.equal(events.analytics,id);
    assert.equal(events.open,false);
    assert.equal(events.more,false);
    assert.equal(events.path,dest);
    if(id==='products')assert.equal(events.section,'ai-portfolio');
    else if(id==='bi-dashboards')assert.equal(events.section,'bi-dashboards-section');
    else assert.equal(events.top,true);
  }
});

test('section titles, accelerator search and business examples match the navigation',()=>{
  const portfolio=readFileSync('src/components/PortfolioSection.tsx','utf8');
  const reports=readFileSync('src/components/BiDashboardsSection.tsx','utf8');
  const hub=readFileSync('src/components/Vtab365HomeSection.tsx','utf8');
  assert.match(portfolio,/<h2[^>]*>\s*<span[^>]*>Accelerators<\/span>/);
  assert.match(portfolio,/noun="accelerators"/);
  const benefits=readFileSync('src/components/HeroBenefits.tsx','utf8');
  for(const label of ['Process automation','Quality checks','Time savings','OpEx savings','CapEx savings']){
    assert.ok(benefits.includes(label));
    assert.ok(!portfolio.includes(label));
  }
  assert.match(reports,/Reporting <span[^>]*>&amp; Analytics/);
  assert.match(hub,/\['One', 'Platform\.'\]/);
  assert.match(hub,/\['Infinite', 'Enterprise', 'Power\.'\]/);
});

test('five illustrated benefits follow the hero actions before the mobile video and service links',()=>{
  const hero=readFileSync('src/components/HeroSection.tsx','utf8');
  const benefits=readFileSync('src/components/HeroBenefits.tsx','utf8');
  const style=readFileSync('src/styles/hero-benefits.css','utf8');
  assert.equal(hero.split('<HeroBenefits />').length,2);
  let previous=-1;
  for(const part of ['hero-explore-services-btn','hero-schedule-demo-btn','<HeroBenefits />','Play company video','Popular VTAB Square services']){
    const position=hero.indexOf(part);
    assert.ok(position>previous,part);
    previous=position;
  }
  for(const slug of ['sql-server-to-databricks-migration','power-bi-consulting-services','ai-application-development']){
    assert.ok(hero.includes('href="/'+slug+'/"'));
  }
  assert.match(benefits,/<dl [^>]*aria-label="Business benefits"/);
  const marks=Array.from(benefits.matchAll(/art: '([^']+)'/g),match=>match[1]);
  assert.equal(marks.length,5);
  assert.equal(new Set(marks).size,5);
  for(const mark of marks){
    assert.ok(style.includes('assets/benefits/'+mark+'.svg'));
    const svg=readFileSync('src/assets/benefits/'+mark+'.svg','utf8');
    assert.match(svg,/<svg [^>]*viewBox="0 0 64 64"/);
    assert.doesNotMatch(svg,/<script|<foreignObject|href\s*=\s*["'](?!#)/i);
  }
  assert.match(style,/\.vt-benefits\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\)/);
});

test('desktop hero places the benefits left of the headline and returns to one column on small screens',()=>{
  const hero=readFileSync('src/components/HeroSection.tsx','utf8');
  const style=readFileSync('src/styles/hero-benefits.css','utf8');
  assert.match(hero,/<div className="vt-hero-stage">\s*<div className="vt-intro text-left">[\s\S]*?<HeroBenefits \/>\s*<\/div>/);
  assert.match(style,/\.vt-hero-stage\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\)/);
  const desktop=style.split('@media (min-width: 56rem) {')[1].split('@media')[0];
  assert.match(desktop,/\.vt-hero-stage\s*\{[^}]*grid-template-columns: clamp\([^)]+\) minmax\(0, 1fr\)/);
  assert.match(desktop,/\.vt-benefits\s*\{\s*grid-column: 1; grid-row: 1;/);
  assert.match(desktop,/\.vt-intro\s*\{\s*grid-column: 2;\s*grid-row: 1;/);
  assert.doesNotMatch(style,/position:\s*(fixed|sticky)/);
});
