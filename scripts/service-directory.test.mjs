import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { serviceLinks } from '../src/data/seoServices.mjs';
import { guideLinks } from '../src/data/seoGuides.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const component = read('src/components/ServiceDirectory.tsx');
const css = read('src/styles/service-directory.css');

test('each collection has a single featured destination and artwork for each direct link', () => {
  const section = read('src/components/ServicesSection.tsx');
  assert.match(section, /<ServiceDirectory \/>/);
  assert.doesNotMatch(section, /serviceLinks\.map|guideLinks\.map/);
  const names = new Map([...component.matchAll(/^  '([^']+)': \['[^']+', '([^']+)'/gm)].map(m => [m[1],m[2]]));
  assert.equal(names.size,serviceLinks.length+guideLinks.length);
  for (const group of [serviceLinks,guideLinks]) {
    const illustrations=group.map(link=>names.get(link.slug));
    assert.equal(illustrations[0],'migration');
    assert.equal(new Set(illustrations).size,group.length);
    for(const key of illustrations){
      assert.ok(css.includes('/showcase/'+key+'.svg'));
      const src=read('src/assets/showcase/'+key+'.svg');
      assert.match(src,/^<svg /);
      assert.doesNotMatch(src,/<script|<foreignObject|href="https?:/i);
    }
  }
  assert.match(component, /insights \? guideLinks : serviceLinks/);
  assert.match(component, /href=\{link.href\}/);
  assert.match(component, /href="\/insights\/"/);
});

test('showcase exposes collection selection and optional summaries at all breakpoints', () => {
  for (const tab of ['services', 'insights']) {
    assert.ok(component.includes("onClick={() => setSelected('" + tab + "')}"));
  }
  assert.match(component,/role="switch" aria-checked=\{details\}/);
  assert.match(component,/details && <span className="vt-summary">\{link.description\}/);
  assert.equal(component.match(/aria-controls="vt-showcase-links"/g)?.length,3);
  assert.match(component,/<ul id="vt-showcase-links"/);
  assert.match(css,/grid-row: span 2/);
  assert.match(css,/repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/prefers-reduced-motion: no-preference/);
  assert.match(css,/\.light-mode \.vt-showcase/);
});
