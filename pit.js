// Replays always start from an unmodified 480-tick take. The game, shared
// links and the CLI use the same transformations, including short taps.
((out, L) => {
  'use strict';
  const maxCut = 18;
  const codes = ['S','A','B','C'];
  const presets = [L.stock, ...[100,83,65].map(coast => ({...L.stock,coast}))];
  const preset = p => presets.findIndex(t => Object.keys(L.limits).every(k => p[k] === t[k]));
  const check = ok => { if (!ok) throw Error('Invalid replay settings'); };
  const validCut = n => Number.isInteger(n) && n >= 0 && n <= maxCut;
  function spans(keys) {
    check(Array.isArray(keys) && keys.length === L.total);
    const ends = [];
    for (let i=0; i<keys.length;) {
      const at = i, dir = keys[i++];
      check(dir === -1 || dir === 0 || dir === 1);
      while (i<keys.length && keys[i] === dir) i++;
      // An immediate reversal is not a release. Preserve each key-down tick.
      if (dir && keys[i] === 0 && i-at > 1) ends.push([at,i]);
    }
    return ends;
  }
  function trim(keys, amount, ends) {
    const result = keys.slice();
    for (const [start,end] of ends) result.fill(0, Math.max(start+1,end-amount), end);
    return result;
  }
  function release(keys, amount) {
    check(validCut(amount));
    return trim(keys, amount, spans(keys));
  }
  const early = release(L.demo,12);
  function sweep(keys, reference, candidate) {
    const ends = spans(keys);
    const runs = [];
    for (let cut=0; cut<=maxCut; cut++) {
      const input = trim(keys,cut,ends);
      const a = L.simulate(input,reference), b = L.simulate(input,candidate);
      // Same score can hide a different missed gate.
      const gate = a.hits.findIndex((pass,i) => pass !== b.hits[i]);
      runs.push({cut,gate,left:a.score,right:b.score});
    }
    return {runs, first:runs.find(run => run.gate !== -1) ?? null, adjustable:ends.length};
  }
  // Coast from the live state to the next gate. Predictions use exactly
  // the same wall contact and tolerance checks as the recorded simulation.
  function forecast(state,p) {
    const i=state.hits.length,gate=L.gates[i];
    if(!gate)return null;
    check(L.valid(p)&&Number.isInteger(state.frame)&&state.frame>=0&&state.frame<gate.frame);
    let projected=state;
    while(projected.frame<gate.frame)projected=L.tick(projected,0,p);
    const pass=projected.hits[i];
    return {i,x:projected.x,pass,dir:pass?0:projected.x<gate.x?1:-1};
  }
  function rivalOf(p) {
    const i = preset(p);
    return i < 0 ? 0 : i === 3 ? 2 : 3;
  }
  const [minCoast,maxCoast] = L.limits.coast;
  const fullMask = (1 << L.gates.length) - 1;
  const passes = mask => L.gates.reduce((n,_,i) => n + ((mask >> i) & 1),0);
  // Each row can be drawn or cancelled independently. One bit per gate.
  function* coastGrid(base,p) {
    const ends = spans(base);
    check(L.valid(p));
    for (let cut=0; cut<=maxCut; cut++) {
      const keys = trim(base,cut,ends);
      const row = new Uint8Array(maxCoast-minCoast+1);
      for (let coast=minCoast; coast<=maxCoast; coast++) {
        const {hits} = L.simulate(keys,{...p,coast});
        row[coast-minCoast] = hits.reduce((bits,hit,i) => bits | (Number(hit) << i),0);
      }
      yield row;
    }
  }
  // Every row from 0 to cut must pass. Preserve gaps in the valid set.
  function coastRanges(grid,cut,coast) {
    check(validCut(cut) && grid.length>cut && Number.isInteger(coast) && coast>=minCoast && coast<=maxCoast);
    const ranges = [];
    let nearest = null, count = 0;
    for (let n=minCoast; n<=maxCoast; n++) {
      let i=0;
      while (i<=cut && grid[i][n-minCoast]===fullMask) i++;
      if (i<=cut) continue;
      count++;
      const last=ranges.at(-1);
      if (last && last[1]===n-1) last[1]=n;
      else ranges.push([n,n]);
      if (nearest===null || Math.abs(n-coast)<Math.abs(nearest-coast)) nearest=n;
    }
    return {ranges,count,nearest};
  }
  const formatRanges = ranges => ranges.map(([lo,hi]) => lo===hi ? String(lo) : lo+'–'+hi).join(', ');
  // A custom left-hand tune is a numeric triple. Old single-letter links stay valid.
  const same = (p,q) => Object.keys(L.limits).every(k=>p[k]===q[k]);
  function triple(p) {
    check(L.valid(p));
    return [p.turn,p.coast,p.reverse].join('-');
  }
  function readTriple(value) {
    check(typeof value==='string' && /^[1-9]\d{1,2}-[1-9]\d{1,2}-[1-9]\d{1,2}$/.test(value));
    const [turn,coast,reverse]=value.split('-').map(Number);
    const p={turn,coast,reverse};
    check(L.valid(p));
    return p;
  }
  const refCode = p => codes[preset(p)] ?? triple(p);
  const refTune = value => presets[codes.indexOf(value)] ?? readTriple(value);
  function settings(input, p) {
    const {cut=0, frame=0, vs='', night=false} = input;
    check(L.valid(p) && validCut(cut) && Number.isInteger(frame) && frame >= 0 && frame <= L.total);
    if (vs !== '') check(!same(refTune(vs),p));
    check(typeof night === 'boolean');
    return {cut,frame,vs:vs ? refCode(refTune(vs)) : '',night};
  }
  // Store a redundant base only in exported projects. garage.run stays usable
  // by the original CLI. A hand edit of garage.run starts a fresh take.
  function snapshot(keys,p,take={}) {
    const base = take.base ?? L.pack(keys);
    const view = settings(take,p);
    check(L.pack(release(L.unpack(base),view.cut)) === L.pack(keys));
    return {base,...view};
  }
  function encode(base,p,view) {
    const {cut,frame,vs,night} = settings(view,p);
    spans(base);
    const data = new URLSearchParams({r:L.pack(base),p:[p.turn,p.coast,p.reverse].join('-')});
    // A new, untrimmed take can match one of the legacy examples exactly.
    data.set('cut',cut);
    if (vs) data.set('vs',vs);
    if (frame) data.set('f',frame);
    if (night) data.set('night','1');
    return data.toString();
  }
  function decode(hash,garage) {
    const data = new URLSearchParams(hash.replace(/^#/,''));
    for (const key of ['r','p','cut','vs','night','f']) check(data.getAll(key).length<=1);
    const number = name => {
      if (!data.has(name)) return 0;
      check(/^(0|[1-9]\d{0,2})$/.test(data.get(name)));
      return Number(data.get(name));
    };
    let params = {...garage.params};
    if (data.has('p')) params=readTriple(data.get('p'));
    check(L.valid(params));
    const original = L.unpack(data.get('r') ?? garage.run);
    let base = original, view;
    if (!data.size && garage.take) {
      const take = garage.take;
      if (L.pack(release(L.unpack(take.base),take.cut)) === L.pack(original)) {
        base = L.unpack(take.base);
        view = settings({...take,vs:take.vs && same(refTune(take.vs),params) ? '' : take.vs},params);
      }
    }
    if (!view) {
      check(!data.has('night') || ['0','1'].includes(data.get('night')));
      view = settings({cut:number('cut'),frame:number('f'),vs:data.get('vs') ?? '',night:data.get('night')==='1'},params);
      // Preserve the two original, published B/C example links.
      if (!data.has('cut') && (data.has('r') || !garage.take)) {
        for (const cut of [11,12]) {
          if (L.pack(base) === L.pack(release(L.demo,cut))) {
            view.cut = cut;
            base = L.demo;
            break;
          }
        }
      }
    }
    if (L.pack(base) === L.pack(L.demo)) base = L.demo;
    return {base,params,...view};
  }
  // A pasted link is data only. Never navigate or fetch it. Use a fixed
  // reference garage so the same link works in an edited offline project.
  const home='https://a842869143-source.github.io/lappatch/';
  function paste(text) {
    check(typeof text==='string'&&text.length<=8192);
    const raw=text.trim();
    check(raw&&!/[\s\\]/.test(raw));
    const u=raw.startsWith('#')||raw.startsWith('?')?new URL(raw,home):new URL(raw);
    check([home,home+'index.html',home+'drive.html'].includes(u.origin+u.pathname)&&!u.username&&!u.password);
    for(const key of u.searchParams.keys()){
      check(['lang','lab','setup'].includes(key)&&u.searchParams.getAll(key).length===1);
    }
    if(u.searchParams.has('lang'))check(['zh','en'].includes(u.searchParams.get('lang')));
    if(u.searchParams.get('lab')==='suite'){
      check(!u.hash);
      const params=readTriple(u.searchParams.get('setup')??'165-69-220');
      return {kind:'suite',params};
    }
    check(!u.searchParams.has('lab')&&!u.searchParams.has('setup'));
    const hash=new URLSearchParams(u.hash.slice(1));
    check(hash.has('r'));
    for(const key of hash.keys())check(['r','p','cut','vs','night','f'].includes(key));
    return {kind:'lap',take:decode(u.hash,{params:presets[3],run:L.pack(L.demo)})};
  }
  Object.assign(out,{home,paste,same,triple,readTriple,refCode,refTune,maxCut,codes,presets,preset,release,early,sweep,forecast,rivalOf,snapshot,encode,decode,
    coastGrid,coastRanges,formatRanges,passes,fullMask,adjustable:keys=>spans(keys).length});
})(typeof module === 'object' ? module.exports : (globalThis.Pit={}),
  typeof module === 'object' ? require('./physics.js') : globalThis.Lap);
