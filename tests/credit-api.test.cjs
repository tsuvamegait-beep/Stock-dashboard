const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require('node:path').join(__dirname, '..', 'apps_script.gs.txt'), 'utf8');
const code = source.slice(source.indexOf('const KOFIA_API_URL'), source.indexOf('function updateCredit_'));
assert.ok(code.startsWith('const KOFIA_API_URL') && code.includes('function fetchKofiaCredit_'));

let requestedUrl;
const context = {
  PropertiesService: {getScriptProperties: () => ({getProperty: () => 'test+key'})},
  Utilities: {formatDate: d => d.toISOString().slice(0, 10).replace(/-/g, '')},
  UrlFetchApp: {fetch: url => {
    requestedUrl = new URL(url);
    return {
      getResponseCode: () => 200,
      getContentText: () => JSON.stringify({response: {
        header: {resultCode: '00'},
        body: {items: {item: [
          {basDt: '20261223', crdTrFingScrs: '20020100000000', crdTrFingWhl: '33000000000000'},
          {basDt: '20261224', crdTrFingScrs: '20100000000000'},
          {basDt: '20261224', crdTrFingScrs: ''}
        ]}, totalCount: 3}
      }})
    };
  }}
};
vm.createContext(context);
vm.runInContext(code, context);
const rows = context.fetchKofiaCredit_('20261223', '20261224');
assert.deepEqual(JSON.parse(JSON.stringify(rows)), [
  ['2026-12-23', 20.0201],
  ['2026-12-24', 20.1]
]);
assert.equal(requestedUrl.searchParams.get('serviceKey'), 'test+key');
assert.equal(requestedUrl.searchParams.get('beginBasDt'), '20261223');
assert.equal(requestedUrl.searchParams.get('endBasDt'), '20261225');
console.log('credit API mapping OK');
