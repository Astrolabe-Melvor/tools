// Run with node --test tests/wiki-search.test.js (no game installation needed).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('public/wiki.html', 'utf8');
function app(href) {
  const location = { href };
  const context = vm.createContext({ URL, location, history: { replaceState: (_, __, url) => { location.href = String(url); } } });
  const matching = html.slice(html.indexOf('function near('), html.indexOf('// What part of an item matched'));
  const queryLink = html.slice(html.indexOf('function openQueryLink('), html.indexOf('function search(q)'));
  vm.runInContext(`const stem = x => x; const INDEX = [
    {name:'bronze sword',alt:'weapon',stat:'',href:'#/r/Item:BronzeSword',t:'Item'},
    {name:'bronze axe',alt:'weapon',stat:'',href:'#/r/Item:BronzeAxe',t:'Item'},
    {name:'星 étoile',alt:'',stat:'',href:'#/r/Item:Star',t:'Item'},
    {name:'combat calculator',alt:'tool',stat:'',href:'#/calc',t:'Page'}
  ]; ${matching}\n${queryLink}`, context);
  return { location, run: () => vm.runInContext('openQueryLink()', context) };
}
for (const [q, hash] of [
  ['bronze sword', '#/r/Item:BronzeSword'], ['bronze', '#/search/bronze'],
  ['zzzzzzzz', '#/search/zzzzzzzz'], ['', '#/search/'], ['   ', '#/search/'],
  ['星 étoile', '#/r/Item:Star'], ['combat calculator', '#/calc'],
  ['a/b +% &?#', '#/search/' + encodeURIComponent('a/b +% &?#')],
]) test(`explicit query: ${JSON.stringify(q)}`, () => {
  const a = app('https://example.test/?q=' + encodeURIComponent(q));
  a.run();
  assert.equal(new URL(a.location.href).hash, hash);
  assert.equal(new URL(a.location.href).search, '');
  const resolved = a.location.href;
  a.run(); // reload does not resolve the old query again
  assert.equal(a.location.href, resolved);
});
test('existing canonical hash wins over stale query', () => {
  const a = app('https://example.test/?q=bronze%20sword&other=1#/calc');
  a.run();
  assert.equal(a.location.href, 'https://example.test/?other=1#/calc');
});
test('typing uses existing suggestions without query navigation', () => {
  assert.match(html, /\$\('q'\)\.oninput = e => search\(e.target.value\)/);
  const a = app('https://example.test/#/search/bronze');
  a.run();
  assert.equal(a.location.href, 'https://example.test/#/search/bronze');
});
test('static entry forwards query and canonical fragments to root', () => {
  const shim = fs.readFileSync('public/search.html', 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
  let target;
  vm.runInNewContext(shim, { URL, location: { href: 'https://example.test/search/?q=%E6%98%9F%20%C3%A9toile', hash: '', replace: url => { target = new URL(url); } } });
  assert.equal(target.pathname, '/');
  assert.equal(target.searchParams.get('q'), '星 étoile');
});
