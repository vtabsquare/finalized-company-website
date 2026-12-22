// Exercise the actual event mapping, including back/forward and repeated renders.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const app = fs.readFileSync(__dirname + '/../../src/App.tsx','utf8');
const code = app.slice(app.indexOf('  const previousServicePath'), app.indexOf('  const toggleTheme = '));
const emitted=[];
let prior;
const step = normalizedPath => vm.runInNewContext(code,{
  useEffect: effect=>effect(),
  useRef: path=>prior??={current:path},
  normalizedPath,trackBusinessEvent: key=>emitted.push(key)
});
step('/power-bi-consulting-services');
step('/');
step('/admin');
step('/sql-server-to-databricks-migration');
step('/sql-server-to-databricks-migration');
step('/power-bi-consulting-services');
step('/power-bi-testing-services');
step('/qlik-to-power-bi-migration');
step('/tableau-to-power-bi-migration');
step('/contact?email=private');
assert.deepEqual(emitted,['interest_databricks','interest_powerbi','interest_biqa','interest_qlik','interest_tableau']);
console.log('In-app service navigation checks passed');
