import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const app=readFileSync('src/App.tsx','utf8');
const source=readFileSync('src/lib/consultation.mjs','utf8');
const start=app.indexOf('    let gone = false;',app.indexOf('// prompts only'));
const end=app.indexOf('  }, [activeTab, normalizedPath, currentServiceSlug, isDemoModalOpen',start);
assert(start>0 && end>start);
const effect=app.slice(start,end).replaceAll("import('./lib/consultation.mjs')","Promise.resolve({offer,openConsultation})").replace('(e: Event)','(e)').replace(': number | undefined','');

function fixture(){
  let now=0, cleanup;
  const storage=new Map(),timers=new Map(),elements=new Map(),listeners=new Map();
  const box=()=>{const controls={};return {
    setAttribute(){},querySelector(key){return controls[key]??={}},
    remove(){elements.delete(this.id)}
  }};
  const ctx=vm.createContext({
    sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    performance:{now:()=>now},
    document:{createElement:box,getElementById:id=>elements.get(id),body:{append(el){assert(!elements.has(el.id));elements.set(el.id,el)}}},
    window:{setTimeout(fn,ms){timers.set(fn,now+ms);return fn},clearTimeout(fn){timers.delete(fn)},
      addEventListener:(key,fn)=>listeners.set(key,fn),removeEventListener:key=>listeners.delete(key)}
  });
  const mount=vm.runInContext(source.replaceAll('export function ','function ')+
    '\n;((normalizedPath,topic,isDemoModalOpen=false,isSandboxModalOpen=false,success=()=>{})=>{'+effect+'})',ctx);
  const opened=[];
  ctx.openConsultation=opts=>opened.push(opts);
  return {opened,listeners,button:()=>elements.get('vt-offer'),
    route(...args){cleanup?.();cleanup=mount(...args)},
    async advance(ms){now+=ms;for(const [fn,due] of timers)if(due<=now){timers.delete(fn);fn()}await Promise.resolve()}
  };
}
test('three second deadline survives navigation, no automatic form, correct latest topic',async()=>{
  const f=fixture();f.route('/');await f.advance(1600);f.route('/insights/');
  await f.advance(1399);assert(!f.button());await f.advance(1);assert(f.button());
  for(const path of ['/products/','/case-studies/','/power-bi-consulting-services/']){
    f.route(path,'Power BI consulting');await f.advance(0);assert(f.button());
  }
  assert.equal(f.opened.length,0);
  f.button().querySelector('.vt-launch').onclick();
  assert.equal(f.opened[0].topic,'Power BI consulting');
});
test('dialogs and private paths excluded, dismissal leaves manual form available',async()=>{
  const f=fixture();
  for(const path of ['/seo-intelligence/','/auth/callback','/login','/admin/']){
    f.route(path);await f.advance(4000);assert(!f.button());
  }
  f.route('/','',true);await f.advance(3100);assert(!f.button());
  f.route('/','',false,true);await f.advance(3100);assert(!f.button());
  f.route('/');await f.advance(0);f.button().querySelector('.vt-hide').onclick();
  f.route('/insights/');await f.advance(5000);assert(!f.button());
  f.listeners.get('vtab:consult')({type:'vtab:consult'});await Promise.resolve();assert.equal(f.opened.length,1);
});
test('mobile and desktop rules keep shortcut fixed and clear of dialogs',()=>{
  const css=readFileSync('src/lib/consultation.css','utf8');
  assert.match(css,/#vt-offer\{\s*position:fixed/);
  assert.match(css,/max-width:640px/);assert.match(css,/safe-area-inset-bottom/);
  assert.match(css,/dialog\[open\].*#vt-offer\{display:none/);
  assert.match(css,/\[role="menu"\]\[aria-hidden="false"\]/);
});
