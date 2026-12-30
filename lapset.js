// A lap set keeps each take's original keys, release timing and baseline.
// No feedback, user names or executable project files travel with this JSON.
((out, L, P) => {
  'use strict';
  const max = 8, maxBytes = 32 * 1024;
  const format = 'lappatch', version = 1;
  const check = ok => { if (!ok) throw Error('Invalid lap set'); };

  function fields(value, names) {
    check(value && typeof value === 'object' && !Array.isArray(value) &&
      Reflect.ownKeys(value).length === names.length &&
      names.every(name => Object.hasOwn(value, name)));
  }
  function tune(value) {
    fields(value, ['turn','coast','reverse']);
    const {turn,coast,reverse} = value;
    const params = {turn,coast,reverse};
    check(L.valid(params));
    return params;
  }
  function normalize(item) {
    fields(item, ['base','cut','params','frame','night']);
    const {base,cut,params,frame,night} = item;
    check(Number.isInteger(cut) && cut >= 0 && cut <= P.maxCut);
    check(Number.isInteger(frame) && frame >= 0 && frame <= L.total);
    check(typeof night === 'boolean');
    return {base:L.pack(L.unpack(base)), cut, params:tune(params), frame, night};
  }
  function records(items) {
    check(Array.isArray(items) && items.length <= max &&
      Reflect.ownKeys(items).length === items.length + 1); // indices plus length
    // Array.map would silently preserve holes, which stringify as null.
    return Array.from({length:items.length}, (_,i) => {
      check(Object.hasOwn(items,i));
      return normalize(items[i]);
    });
  }
  function encode(items) {
    return JSON.stringify({format,version,laps:records(items)}, null, 2) + '\n';
  }
  function decode(text) {
    check(typeof text === 'string' && text.length <= maxBytes &&
      new TextEncoder().encode(text).byteLength <= maxBytes);
    const data = JSON.parse(text);
    fields(data, ['format','version','laps']);
    check(data.format === format && data.version === version);
    return records(data.laps);
  }
  const examples = Object.freeze([
    [L.pack(L.demo),0,L.gates[0].frame,false],
    [L.pack(L.demo),12,L.gates[0].frame,false],
    // Synthetic case: steer left 17 ticks later and hold 16 ticks longer.
    ['N35.L27.N84.R53.N96.L69.N116',0,L.gates[2].frame,true]
  ].map(([base,cut,frame,night]) => Object.freeze({
    base,cut,params:Object.freeze({...P.presets[3]}),frame,night
  })));
  const inputs = item => P.release(L.unpack(item.base), item.cut);

  function evaluate(items, params) {
    const candidate = tune(params);
    const result = {rows:[],before:0,after:0,gained:0,lost:0,total:0};
    for (const item of records(items)) {
      const keys = inputs(item);
      const before = L.simulate(keys, item.params), after = L.simulate(keys, candidate);
      const gained = [], lost = [];
      before.hits.forEach((hit,i) => {
        if (hit !== after.hits[i]) (hit ? lost : gained).push(i);
      });
      result.rows.push({before,after,gained,lost});
      result.before += before.score;
      result.after += after.score;
      result.gained += gained.length;
      result.lost += lost.length;
      result.total += L.gates.length;
    }
    return result;
  }

  // A range scan needs only pass/fail. Stop at the first missed gate and
  // avoid allocating a full replay path for every lap at each millisecond.
  function clears(keys, params) {
    let state = L.fresh();
    for (const gate of L.gates) {
      while (state.frame < gate.frame) state = L.tick(state, keys[state.frame], params);
      if (!state.hits.at(-1)) return false;
    }
    return true;
  }
  function coasts(items, params) {
    const candidate = tune(params), runs = records(items).map(inputs);
    if (!runs.length) return {ranges:[],count:0,nearest:null};
    const [lo,hi] = L.limits.coast, target = candidate.coast;
    const common = new Uint8Array(hi-lo+1);
    for (let coast=lo; coast<=hi; coast++) {
      candidate.coast = coast;
      if (runs.every(keys => clears(keys,candidate))) common[coast-lo] = P.fullMask;
    }
    return P.coastRanges([common],0,target);
  }
  Object.assign(out,{max,maxBytes,examples,normalize,encode,decode,evaluate,coasts});
})(typeof module === 'object' ? module.exports : (globalThis.LapSet={}),
  typeof module === 'object' ? require('./physics.js') : globalThis.Lap,
  typeof module === 'object' ? require('./pit.js') : globalThis.Pit);
