import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const navbar=readFileSync('src/components/Navbar.tsx','utf8');
const app=readFileSync('src/App.tsx','utf8');
const footer=readFileSync('src/components/Footer.tsx','utf8');
const targets=[
  ['home','Home','/'],['products','Accelerators','/'],
  ['bi-dashboards','Dashboard Gallery','/#section-bi-dashboards'],
  ['about','Company','/about'],['careers','Careers','/careers'],['contact','Reach Us','/contact'],
];
test('desktop and mobile use the same flat list with no nested More menu',()=>{
  const links=Array.from(navbar.matchAll(/\{ id: '([^']+)', label: '([^']+)' \}/g),m=>[m[1],m[2]]);
  assert.deepEqual(links,targets.map(([id,label])=>[id,label]));
  const menus=[...navbar.matchAll(/<nav\b[^>]*>[\s\S]*?<\/nav>/g)];
  assert.equal(menus.length,2);
  for(const [menu] of menus){
    assert.match(menu,/primaryNavItems.map/);
    assert.match(menu,/handleNavClick\(item.id\)/);
    assert.match(menu,/aria-current/);
    assert.doesNotMatch(menu,/More|BI Showcase|>Products<|Services|adminLogin|role="menu"/);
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
      scrollWhenReady:ids=>events.section=ids[0],setMobileMenuOpen:v=>events.open=v,trackClick:(name,data)=>events.analytics=data.target_tab};
    vm.runInNewContext('const tabRoutes='+routes+';'+navigate+';const run=(setActiveTab)=>{'+click+';handleNavClick('+JSON.stringify(id)+')};run(handleNavigateTab)',ctx);
    assert.equal(events.active,id);
    assert.equal(events.analytics,id);
    assert.equal(events.open,false);
    assert.equal(events.path,dest);
    if(id==='products')assert.equal(events.section,'ai-portfolio');
    else if(id==='bi-dashboards')assert.equal(events.section,'bi-dashboards-section');
    else assert.equal(events.top,true);
  }
});
