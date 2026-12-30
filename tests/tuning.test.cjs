'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const L = require('../physics.js');
const P = require('../pit.js');
const {suggest} = require('../tuning.js');
const firm = Object.freeze({...P.presets[3]});
const demo = Object.freeze([...L.demo]);
const counter = L.unpack('L15.R24.N441');

function unchanged(status, key, text, keys=demo, params=firm) {
  const r = suggest(text,keys,params);
  assert.equal(r.status,status,text);
  assert.equal(r.key,key);
  assert.notEqual(r.params,params);
  assert.deepEqual(r.params,params);
  assert.deepEqual(r.before,r.after);
  assert.deepEqual([r.lost,r.gained],[[],[]]);
}

test('the default bilingual complaint reduces actual glide without changing steering or inputs', () => {
  for (const text of [
    '我都松手了，这车怎么还在飘？帮我修一下，别改车速，也别把转向手感改坏了。',
    'I let go and the car keeps sliding. Keep the speed and steering feel.',
    '松手了还在飘，按住时的速度别变。', 'It still slides when I let go. Keep the speed when I hold the key.',
    '放手后总是滑太远，不要改转向', '松手后滑太远', 'The car slides too far.', 'Still sliding', 'Reduce glide'
  ]) {
    const r = suggest(text,demo,firm);
    assert.equal(r.status,'ready',text);
    assert.equal(r.key,'coast');
    assert.deepEqual(r.params,{...firm,coast:49});
    assert.deepEqual([r.before.glide,r.after.glide],[6.9,5]);
    assert.deepEqual([r.before.score,r.after.score],[3,3]);
  }
  const stock = suggest('松手还在飘',demo,L.stock);
  assert.deepEqual(stock.gained,[0,2]);
  assert.deepEqual(stock.after,L.simulate(demo,stock.params));
});

test('the same inputs can request a longer coast or sharper and softer handling', () => {
  for (const text of ['再飘一点','松手后停得太快','More slide','Let it coast longer']) {
    const r = suggest(text,P.early,firm);
    assert.deepEqual(r.params,{...firm,coast:81},text);
    assert.ok(r.after.glide > r.before.glide);
    assert.deepEqual(r.gained,[0,2]);
  }
  for (const [key,frame,phrases] of [
    ['turn',1,['起转慢','slow turn','转向太灵','slower steering']],
    ['reverse',16,['反打慢','slow reverse','反打慢一点','reverse too fast']]
  ]) {
    for (const [i,text] of phrases.entries()) {
      const r = suggest(text,counter,firm);
      assert.equal(r.status,'ready',text);
      assert.equal(r.key,key);
      assert.deepEqual({...r.params,[key]:firm[key]},firm);
      assert.equal(r.params[key]<firm[key],i<2);
      const delta = r.after.path[frame].x - r.before.path[frame].x;
      assert.equal(Math.sign(delta*counter[frame-1]),i<2?1:-1);
    }
  }
});

test('moves a smaller step to protect a gate and reports unavoidable losses even at equal scores', () => {
  const safe = suggest('less slide',P.early,{...firm,coast:70});
  assert.equal(safe.params.coast,69);
  assert.deepEqual(safe.lost,[]);
  const boundary = suggest('less slide',P.early,safe.params);
  assert.equal(boundary.status,'ready');
  assert.deepEqual(boundary.lost,[0,2]);
  const input = L.unpack('N35.L15.N96.R41.N106.L68.N119');
  const trade = suggest('more slide',input,firm);
  assert.deepEqual([trade.before.score,trade.after.score],[2,2]);
  assert.deepEqual(trade.gained,[0]);
  assert.deepEqual(trade.lost,[2]);
});

test('ambiguous or protected instructions cannot trigger an edit', () => {
  for (const text of [
    '', '松手', '太慢', '更好玩', '反打慢，松手还在飘', '松手太滑，别改松手衰减',
    '反打又慢又太灵', '不要再飘', '起转不要太快', '反打设成 200 ms',
    'slow', 'More slide or less slide?', 'Slow turn and slow reverse', 'Turning isn’t too fast',
    'Do not change glide. It still slides.', 'Don’t add more slide', 'not too slow turning',
    'slow turn'.padEnd(451), null
  ]) unchanged('unclear',null,text);
});

test('no measurable movement or room means no change', () => {
  unchanged('no-effect','turn','slow turn',L.unpack('N480'));
  unchanged('no-effect','reverse','反打慢');
  unchanged('no-effect','coast','still sliding',L.unpack('L480'));
  unchanged('no-effect','coast','more slide',L.unpack('L140.N340'));
  unchanged('limit','coast','less slide',demo,{...firm,coast:30});
  unchanged('limit','coast','more slide',demo,{...firm,coast:650});
  unchanged('limit','turn','转向慢',demo,{...firm,turn:30});
  unchanged('limit','reverse','reverse too fast',counter,{...firm,reverse:400});
  assert.throws(() => suggest('still sliding',[0],firm));
  assert.throws(() => suggest('slow turn',demo,{...firm,turn:0}));
});
