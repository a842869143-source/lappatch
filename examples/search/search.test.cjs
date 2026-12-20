const test = require('node:test');
const assert = require('node:assert/strict');
const makeSuggestions = require('./search.js');

function setup() {
  const pending = [];
  const shown = [];
  const input = makeSuggestions(
    text => new Promise(resolve => pending.push({ text, resolve })),
    rows => shown.push(rows)
  );
  return { input, pending, shown };
}

test('逐字请求，旧词最后返回也不能覆盖新词的前五条提示', async () => {
  const { input, pending, shown } = setup();
  const first = input('青');
  const next = input('青海');
  assert.deepEqual(pending.map(p => p.text), ['青', '青海']);
  pending[1].resolve([1, 2, 3, 4, 5, 6]);
  await next;
  assert.deepEqual(shown, [[1, 2, 3, 4, 5]]);
  pending[0].resolve(['青']);
  await first;
  assert.deepEqual(shown, [[1, 2, 3, 4, 5]]);
});

test('清空搜索框立即清空提示，并让在途结果失效', async () => {
  const { input, pending, shown } = setup();
  const first = input('青');
  await input('  ');
  assert.equal(pending.length, 1);
  assert.deepEqual(shown, [[]]);
  pending[0].resolve(['青']);
  await first;
  assert.deepEqual(shown, [[]]);
});

test('删回相同关键词时，等待新请求期间也不闪回旧提示', async () => {
  const { input, pending, shown } = setup();
  const first = input('青');
  const second = input('青海');
  const last = input('青');
  pending[0].resolve(['旧']);
  pending[1].resolve(['青海']);
  await Promise.all([first, second]);
  assert.deepEqual(shown, []);
  pending[2].resolve(['新']);
  await last;
  assert.deepEqual(shown, [['新']]);
});
