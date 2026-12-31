// One model for the counter, the exported route and every comparison.
(function (game) {
  'use strict';
  const defaults = Object.freeze({grace:1});
  const prices = Object.freeze([9,12,15]);
  const orders = ['012', '021', '102', '201', '120', '210'];
  const last = 4;
  function reset(params={}, seed=0) {
    const {grace} = {...defaults, ...params};
    if (Object.keys(params).some(key => key !== 'grace') || ![0,1,2].includes(grace))
      throw Error('Invalid grace setting');
    if (!Number.isSafeInteger(seed) || seed < 0 || seed > 2147483647) throw Error('Invalid seed');
    // The order lists ticket numbers by pickup time. Invert it once for lookup.
    const order = orders[seed % orders.length];
    const targets = prices.map((_,i) => order.indexOf(String(i)) + 1);
    return {seed, grace, targets, turn:0, paidMask:0, earned:0, closed:false};
  }
  function available(s, seat) {
    return !s.closed && !(s.paidMask & (1 << seat)) && s.turn < s.targets[seat] + s.grace;
  }
  function step(s, events, turn=s.turn+1) {
    if (s.closed) return;
    if (turn !== s.turn+1) throw Error('Out of sequence turn');
    for (const [at,verb,seat] of events) {
      if (at !== turn || !(verb === 'wait' && seat === undefined ||
          verb === 'serve' && Number.isInteger(seat) && seat >= 0 && seat < prices.length))
        throw Error('Invalid kitchen action');
    }
    // First command owns this minute. Empty steps and an explicit wait both advance time.
    const [ ,verb,seat] = events[0] || [];
    if (verb === 'serve' && available(s, seat)) {
      s.paidMask |= 1 << seat;
      s.earned += prices[seat];
    }
    s.turn = turn;
    s.closed = s.paidMask === 7 || turn === last;
  }
  function observe(s) {
    return {earned:s.earned, paidMask:s.paidMask, caught:s.paidMask===7, closed:s.closed};
  }
  // Cross-check every receipt against the set of distinct tickets, including empty minutes.
  function balanced(frames) {
    let paid = 0;
    return frames.every(({paidMask,earned}) => {
      const added = paidMask ^ paid;
      if (!Number.isInteger(paidMask) || paidMask < 0 || paidMask > 7 ||
          (paidMask & paid) !== paid || (added & (added-1)) !== 0) return false;
      paid = paidMask;
      return earned === prices.reduce((total,price,i) => total + ((paid >> i) & 1)*price,0);
    });
  }
  Object.assign(game,{id:'night-noodles', defaults, prices, last, nights:orders.length,
    reset, step, observe, available, balanced});
})(typeof module==='object' ? module.exports : (globalThis.Noodle={}));
