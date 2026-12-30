// Local preview only. A suggestion must change the measured behavior of this take.
((out, L) => {
  'use strict';
  const controls = {
    coast: /松手|放手|松开|滑行|飘|漂移|太滑|更滑|多滑|少滑|滑太|滑得|\b(?:slide|release|let go)\b/,
    turn: /起转|转向|转弯|打方向|\b(?:turn|steer)(?:s|ing)?\b/,
    reverse: /反打|反向|换向|掉头|\b(?:reverse|reversing|counter[- ]?steer(?:ing)?|switch(?:ing)? directions?)\b/
  };
  // Smaller / larger time constants. Keep opposing phrases separate so a
  // contradictory request produces no suggestion.
  const glide = [
    [/(?:还|仍|一直|总是?)(?:在|会)?(?:往[左右])?[飘漂滑跑]|太[飘漂滑远长久]|过远|少[滑飘]|减少滑行|缩短滑行/,
     /\b(?:(?:still|keeps|less|reduce|shorten) (?:the )?slide|too far|too long|too much slide|slide (?:too much|less)|stops? (?:sooner|faster))\b/],
    [/再飘|更滑|多[滑飘]|再滑|更远|更长|延长滑行|太短|停得?太快|增加滑行/,
     /\b(?:more slide|slide (?:more|farther|further)|longer|too short|stops? too (?:soon|fast|quickly))\b/]
  ];
  const handling = [
    [/(?:^|[^更减放])慢(?!一?点|些)|迟钝|延迟|快一?点|快些|更快|加快|灵敏点/,
     /\b(?:slow(?! down| the)|sluggish|laggy|faster|more responsive|speed up)\b/],
    [/太快|过快|太灵|过敏|慢一?点|慢些|更慢|减慢|放慢/,
     /\b(?:too (?:fast|quick|sensitive|responsive)|slower|slow down|less sensitive)\b/]
  ];

  function intent(text) {
    if (typeof text !== 'string' || text.length > 450) return null;
    const input = text.normalize('NFKC').toLowerCase().replaceAll('’', "'").replaceAll('转不动', '转向慢')
      .replace(/\b(?:(?:slid|glid)(?:es?|ing)|(?:coast|drift)(?:s|ing)?)\b/g, 'slide')
      .replace(/\bi keep slide\b/g, 'still slide');
    const requested = new Set(), fixed = new Set();
    let change = '';
    for (const part of input.split(/[\n,。.!?;、]|\bbut\b/)) {
      const names = Object.keys(controls).filter(k => controls[k].test(part));
      // A constraint like "keep steering feel" is separate from the requested change.
      if (/别改|别把|别动|不要?改|别变|不变|保持|保留|\b(?:keep|leave|(?:do not|don't) (?:change|alter|touch))\b/.test(part)) {
        if (!names.length && !/速度|车速|\bspeed\b/.test(part)) return null;
        for (const k of names) fixed.add(k);
        continue;
      }
      if (/不|别|没|勿|无需|\d|\b(?:no|not|never|cannot|\w+n't|without|unchanged)\b/.test(part)) return null;
      for (const k of names) requested.add(k);
      change += ' ' + part;
    }
    const [key] = requested;
    if (requested.size !== 1 || fixed.has(key)) return null;
    const [down, up] = key === 'coast' ? glide : handling;
    const matches = re => re.test(change);
    const direction = Number(up.some(matches)) - Number(down.some(matches));
    return direction ? {key,direction} : null;
  }

  function responds(key, direction, keys, before, after) {
    if (key === 'coast') return before.glide !== null && direction * (after.glide - before.glide) > 0;
    // At the first changed tick the two cars had identical initial conditions.
    // A smaller time constant must move the car farther in the held direction.
    for (let i=0; i<keys.length; i++) {
      const delta = after.path[i+1].x - before.path[i+1].x;
      if (delta !== 0) return delta * keys[i] * direction < 0;
    }
    return false;
  }

  function suggest(text, keys, params) {
    const before = L.simulate(keys,params);
    const request = intent(text);
    const key = request?.key ?? null;
    const unchanged = status => ({status,key,params:{...params},before,after:before,lost:[],gained:[]});
    if (!request) return unchanged('unclear');
    const {direction} = request;
    const [lo,hi] = L.limits[key], value = params[key];
    const room = direction < 0 ? value-lo : hi-value;
    if (!room) return unchanged('limit');
    if (key === 'coast' && before.glide === null) return unchanged('no-effect');

    // Start at a quarter-step. Back off by 1 ms to protect previously cleared
    // gates. If every working step loses a gate, retain the least losses.
    let best;
    for (let step=Math.min(room, Math.round(value/4)); step>0; step--) {
      const candidate = {...params,[key]:value + direction*step};
      const after = L.simulate(keys,candidate);
      if (!responds(key,direction,keys,before,after)) continue;
      const lost = [], gained = [];
      before.hits.forEach((hit,i) => {
        if (hit !== after.hits[i]) (hit ? lost : gained).push(i);
      });
      if (!best || lost.length < best.lost.length) {
        best = {status:'ready',key,params:candidate,before,after,lost,gained};
      }
      if (!lost.length) break;
    }
    return best ?? unchanged('no-effect');
  }
  out.suggest = suggest;
})(typeof module === 'object' ? module.exports : (globalThis.Tuning={}),
   typeof module === 'object' ? require('./physics.js') : globalThis.Lap);
