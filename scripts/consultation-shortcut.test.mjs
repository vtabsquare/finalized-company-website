import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const app=readFileSync('src/App.tsx','utf8');
const source=readFileSync('src/lib/consultation.mjs','utf8');
const guard=app.match(/const showConsultation = ([^;]+);/)[1];
const visible=(normalizedPath, isDemoModalOpen=false, isSandboxModalOpen=false,contactAdminAppName=null)=>
  vm.runInNewContext(guard,{normalizedPath,isDemoModalOpen,isSandboxModalOpen,contactAdminAppName});
test('public shortcut rendered independently of timers and old dismissal state',()=>{
  for(const p of ['/','/insights/','/products/','/power-bi-consulting-services/','/case-studies/'])assert(visible(p));
  assert.doesNotMatch(app+source,/vtab-consult-dismissed|vtab-consult-ready/);
  assert.match(app,/showConsultation && createPortal/);
  assert.match(app,/onClick=\{\(\) => window.dispatchEvent\(new Event\('vtab:consult'\)\)\}/);
  assert.match(app,/addEventListener\('vtab:consult', open\)/);
});
test('exclude private routes and dialogs',()=>{
  for(const p of ['/seo-intelligence/','/auth/callback','/login','/admin/'])assert(!visible(p));
  assert(!visible('/',true));assert(!visible('/',false,true));assert(!visible('/',false,false,'Test'));
});
test('mobile and desktop rules keep shortcut fixed and clear of dialogs',()=>{
  const css=readFileSync('src/lib/consultation.css','utf8');
  assert.match(css,/#vt-offer\{\s*position:fixed/);
  assert.match(css,/max-width:640px/);assert.match(css,/safe-area-inset-bottom/);
  assert.match(css,/dialog\[open\].*#vt-offer\{display:none/);
  assert.match(css,/\[role="menu"\]\[aria-hidden="false"\]/);
});
