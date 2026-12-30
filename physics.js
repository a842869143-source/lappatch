// One input per simulation tick. The scenery never affects the race.
(function (out) {
  'use strict';
  const fps = 60, total = 480, radius = 0.28;
  const gates = [ {frame:116,x:-.5}, {frame:240,x:.5}, {frame:374,x:-.5} ];
  const stock = {turn:165, coast:475, reverse:220};
  const limits = {turn:[30,350], coast:[30,650], reverse:[30,400]};
  const clamp = (x,l,h) => Math.max(l, Math.min(x,h));
  const fresh = () => ({frame:0,x:0,v:0,hits:[],wall:false});
  const demo = Array.from({length:total},(_,i) =>
    i>=35 && i<62 ? -1 : i>=146 && i<199 ? 1 : i>=278 && i<331 ? -1 : 0);
  function valid(p) {
    return p && Object.entries(limits).every(([k,[a,b]]) => Number.isInteger(p[k]) && p[k]>=a && p[k]<=b);
  }
  function tick(s,input,p) {
    // Each knob sets the time in ms to close ~63% of the velocity gap.
    const tau = !input ? p.coast : input*s.v < -0.01 ? p.reverse : p.turn;
    const alpha = 1-Math.exp(-1000/(fps*tau));
    let v = s.v + (1.26*input-s.v)*alpha;
    const frame=s.frame+1, x=clamp(s.x+v/fps,-.96,.96), wall=Math.abs(x)>=.96;
    if (wall) v=0;
    const g = gates[s.hits.length];
    const hits = g && frame===g.frame ? [...s.hits,Math.abs(x-g.x)<=radius] : s.hits;
    return {frame,x,v,hits,wall};
  }
  function simulate(inputs,p) {
    if (!valid(p) || !Array.isArray(inputs) || inputs.length!==total || !Array.from(inputs).every(v=>v===-1 || v===0 || v===1))
      throw Error('Invalid lap');
    const path=[fresh()];
    for (const key of inputs) path.push(tick(path.at(-1),key,p));
    // For each release, see how far the car travels before the next key or 250ms.
    const slides=[];
    let bumps=0;
    for (let n=1;n<total;n++) {
      if (inputs[n-1] && !inputs[n]) {
        let k=n;
        while (k<total && k<n+15 && !inputs[k]) k++;
        slides.push({frame:n,delta:Math.abs(path[k].x-path[n].x)});
      }
      if (!path[n-1].wall && path[n].wall) bumps++;
    }
    if (path[total].wall && !path[total-1].wall) bumps++;
    const offsets=gates.map(g=>Math.abs(path[g.frame].x-g.x));
    const hits=path[total].hits;
    return {path,hits,offsets,score:hits.filter(Boolean).length,slides,bumps,
      glide:slides.length ? Math.round(1000*slides.reduce((a,b)=>a+b.delta,0)/slides.length)/10 : null};
  }
  function pack(keys) {
    const chunks=[];
    for(let i=0;i<keys.length;){
      let j=i+1;
      while(j<keys.length && keys[j]===keys[i]) j++;
      chunks.push('LNR'[keys[i]+1]+(j-i)); i=j;
    }
    return chunks.join('.');
  }
  function unpack(s) {
    if (typeof s!=='string' || s.length>total*3) throw Error('Invalid recording');
    const keys=[];
    for (const v of s.split('.')) {
      if(!/^[LNR][1-9][0-9]{0,2}$/.test(v) || keys.length+Number(v.slice(1))>total) throw Error('Invalid inputs');
      keys.push(...Array(Number(v.slice(1))).fill('LNR'.indexOf(v[0])-1));
    }
    if (keys.length!==total) throw Error('Incomplete lap');
    return keys;
  }
  Object.assign(out,{fps,total,radius,gates,stock,limits,fresh,valid,tick,demo,simulate,pack,unpack});
})(typeof module==='object' ? module.exports : (globalThis.Lap={}));
