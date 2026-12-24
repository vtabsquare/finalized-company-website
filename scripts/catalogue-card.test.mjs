import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const source = read('src/components/ProductCard.tsx');
const grid = read('src/components/CatalogueGrid.tsx');
const css = read('src/styles/catalogue-card.css');

test('both public catalogues use the shared compact card and responsive grid', () => {
  for (const page of ['PortfolioSection', 'BiDashboardsSection']) {
    assert.match(read('src/components/' + page + '.tsx'), /<CatalogueGrid\b/);
  }
  assert.match(grid, /<ProductCard\b/);
  assert.match(grid, /grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4/);
  assert.match(source, /import '\.\.\/styles\/catalogue-card\.css'/);
  assert.match(source, /className="fx-card vt-catalogue-card" data-light=\{isLightMode\}/);
  assert.match(css, /\.vt-card-cover\s*\{[^}]*height: clamp\(7\.5rem, 12vw, 9rem\)/);
  assert.match(css, /\.vt-catalogue-card h3\s*\{[^}]*font-size: 1\.0625rem;[^}]*line-height: 1\.22/);
});

test('complete titles, descriptions, categories, imagery and actions remain available', () => {
  for (const expression of ['product.title', 'product.shortDescription', 'label', 'product.impactMetric']) {
    assert.ok(source.includes('{' + expression + '}'));
  }
  assert.match(source, /getValidImageUrl\(product.imageUrl/);
  assert.match(source, /onError=\{handleImageError\(/);
  assert.match(source, /loading="lazy"/);
  assert.match(source, /onClick=\{\(\) => onSelect\(product\)\}/);
  assert.match(source, /onClick=\{\(\) => onScheduleDemo\(product.title\)\}/);
  assert.match(source, /id=\{`view-details-\$\{product.id\}`\}/);
  assert.match(source, /id=\{`demo-\$\{product.id\}`\}/);
  assert.doesNotMatch(source + css, /line-clamp|text-overflow:\s*ellipsis|white-space:\s*nowrap/);
  assert.match(css, /\.vt-card-actions\s*\{[^}]*margin-top: auto/);
  assert.match(css, /min-height: 2\.75rem/);
  assert.match(css, /button:focus-visible/);
  assert.match(css, /\[data-light="true"\]/);
});
