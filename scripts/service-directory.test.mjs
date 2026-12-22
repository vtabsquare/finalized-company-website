import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { serviceLinks } from '../src/data/seoServices.mjs';
import { guideLinks } from '../src/data/seoGuides.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const component = read('src/components/ServiceDirectory.tsx');
const css = read('src/styles/service-directory.css');

test('compact directory preserves the two live collections and their destinations', () => {
  const section = read('src/components/ServicesSection.tsx');
  assert.match(section, /<ServiceDirectory \/>/);
  assert.doesNotMatch(section, /serviceLinks\.map|guideLinks\.map/);
  const named = [...component.matchAll(/^  '([^']+)': \['([^']+)'/gm)].map(m => m[1]);
  assert.deepEqual(named.sort(), [...serviceLinks, ...guideLinks].map(item => item.slug).sort());
  assert.match(component, /insights \? guideLinks : serviceLinks/);
  assert.match(component, /href=\{link.href\}/);
  assert.match(component, /href="\/insights\/"/);
  assert.match(component, /expanded && <span className="vt-dir-description">\{link.description\}/);
  assert.match(component, /aria-expanded=\{expanded\}/);
});
test('both collections render and the small-screen controls select one at a time', () => {
  for (const tab of ['services', 'insights']) {
    assert.ok(component.includes('<DirectoryPanel collection="' + tab + '"'));
    assert.ok(component.includes('aria-controls="directory-' + tab + '"'));
    assert.ok(component.includes("onClick={() => setSelected('" + tab + "')}"));
  }
  const [wide, narrow] = css.split('@media (max-width: 56rem)');
  assert.match(wide, /repeat\(2, minmax\(0, 1fr\)\)/);
  assert.doesNotMatch(wide, /data-selected/);
  assert.ok(narrow.includes('[data-selected="services"] #directory-insights'));
  assert.ok(narrow.includes('[data-selected="insights"] #directory-services'));
  assert.match(css,/prefers-reduced-motion: no-preference/);
});
