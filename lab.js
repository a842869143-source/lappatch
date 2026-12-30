// Lap storage and bounded setup search. The UI and the exported CLI use
// the same integer grid and the same tie breakers, even when offline.
((out,L,P,S) => {
  'use strict';
  const key='lappatch.laps.v1';
  const sameTake=(a,b)=>a.base===b.base&&a.cut===b.cut&&P.same(a.params,b.params);
  function library(getStorage=()=>globalThis.localStorage) {
    let storage, raw=null, laps=[], state='local';
    try {
      storage=getStorage();
      raw=storage.getItem(key);
      if(raw!==null) laps=S.decode(raw);
    } catch {
      // Never replace unreadable records. A user can still export this session.
      state=raw===null?'memory':'unreadable';
    }
    function save(items) {
      const next=S.encode(items);
      if(state==='local') {
        try {
          if(storage.getItem(key)!==raw) state='changed';
          else {
            if(!items.length) storage.removeItem(key);
            else storage.setItem(key,next);
            raw=items.length?next:null;
          }
        } catch { state='memory' }
      }
      laps=items;
    }
    function merge(records) {
      const next=laps.slice();
      for(const item of records) {
        const lap=S.normalize(item);
        if(!next.some(x=>sameTake(x,lap))) next.push(lap);
      }
      return {next,added:next.length-laps.length,full:next.length>S.max};
    }
    function add(records) {
      const {next,added,full}=merge(records);
      if(full||!added)return full?'full':'duplicate';
      save(next);
      return 'added';
    }
    function remove(index) {
      if(!Number.isInteger(index)||!laps[index])return;
      const copy=laps.slice();
      const [removed]=copy.splice(index,1);
      save(copy);
      return removed;
    }
    return {get items(){return laps.slice()},get state(){return state},add,merge,remove};
  }

  // Keep reverse fixed. A row is a cancellation point for the UI.
  const reach=20;
  function* search(items,p) {
    if(!items.length||!L.valid(p))throw Error('Choose at least one lap and a valid tune');
    const min=Math.max(L.limits.turn[0],p.turn-reach);
    const max=Math.min(L.limits.turn[1],p.turn+reach);
    for(let turn=min;turn<=max;turn++) {
      const {ranges}=S.coasts(items,{...p,turn});
      yield {turn,ranges};
    }
  }
  function choices(rows,p) {
    const options=[];
    for(const {turn,ranges} of rows) {
      for(const [lo,hi] of ranges) options.push({turn,lo,hi,width:hi-lo+1});
    }
    if(!options.length)return {near:null,wide:null};
    const closest=({lo,hi})=>Math.min(hi,Math.max(lo,p.coast));
    // Prefer not changing Turn. Ties use the nearest Coast, then lower values.
    const distance=(a,b)=>Math.abs(a.turn-p.turn)-Math.abs(b.turn-p.turn)||
      Math.abs(closest(a)-p.coast)-Math.abs(closest(b)-p.coast)||a.turn-b.turn||a.lo-b.lo;
    const near=options.slice().sort(distance)[0];
    const wide=options.sort((a,b)=>b.width-a.width||distance(a,b))[0];
    return {near:{...near,coast:closest(near)},wide:{...wide,coast:Math.floor((wide.lo+wide.hi)/2)}};
  }
  // Use raw distances, not rounded per-lap percentages. Laps with no key
  // releases contribute no glide samples, but still count at every gate.
  function effects(items,p) {
    const {rows}=S.evaluate(items,p);
    let worst=0, distance=0, releases=0,bumps=0;
    for(const {after} of rows){
      worst=Math.max(worst,...after.offsets);
      for(const {delta} of after.slides){distance+=delta;releases++}
      bumps+=after.bumps;
    }
    return {maxOffset:rows.length?worst:null,glidePct:releases?Math.round(1000*distance/releases)/10:null,releases,bumps};
  }
  // Show extra precision when a rounded value would visually cross the limit.
  const percent=n=>(100*n).toFixed(Math.abs(n-L.radius)<.00005?4:2)+'%';
  function lapLabel(i,personal,zh) {
    if(personal)return (zh?'存档 ':'Lap ')+String(i+1).padStart(2,'0');
    return (zh?['示例','早松 12 帧','晚打长按']:['Demo','12 early','Late hold'])[i];
  }

  // A public scorecard is a separate projection. Never hand the canvas or
  // Markdown formatter a saved take, a path, an input string or a note.
  function report(items,p,zh) {
    if(!items.length)return null;
    const personal=items!==S.examples;
    const t=(a,b)=>zh?a:b;
    const {rows:runs,before,after,gained,lost,total}=S.evaluate(items,p);
    const rows=runs.map((run,i)=>({
      name:lapLabel(i,personal,zh),baseline:P.triple(items[i].params),
      before:run.before.score,after:run.after.score,
      cells:run.after.hits.map((hit,j)=>run.gained.includes(j)?'gain':
        run.lost.includes(j)?'loss':hit?'pass':'miss')
    }));
    // Make a lost gate impossible to obscure with an improved total.
    const flag=lost?'loss':gained?'gain':after<total?'miss':'pass';
    const lap=rows.findIndex(r=>r.cells.includes(flag));
    const gate=rows[lap].cells.indexOf(flag);
    const {frame}=L.gates[gate];
    const point=r=>percent(r.offsets[gate]);
    const offset=point(runs[lap].before)+' → '+point(runs[lap].after);
    const detail=rows[lap].name+' · '+t('第 '+(gate+1)+' 门','Gate '+(gate+1))+' · '+t('第 '+frame+' 帧','Frame '+frame);
    const heading=t(personal?'个人复测':'示例复测',personal?'Saved laps':'Three fixtures');
    const counts=before+'/'+total+' → '+after+'/'+total;
    const up=t('救回 '+gained+' 门',gained+' gained'), down=t('丢掉 '+lost+' 门',lost+' lost');
    const setup=P.triple(p);
    const line=[counts,up,down].join(' · ');
    const note=t('门心偏差','Gate offset')+' '+offset+' · '+t('上限 28%','28% limit');
    const url=personal?'':P.home+'?lang='+(zh?'zh':'en')+'&lab=suite&setup='+setup;
    const status=zh?{pass:'通过',miss:'未过',gain:'救回',loss:'丢门'}:
      {pass:'Pass',miss:'Miss',gain:'Gained',loss:'Lost'};
    const label=t('起转 / 松手 / 反打','Turn / Coast / Reverse');
    const title=t('回放 | 原调校 | 原 → 现','Lap | Baseline | Score');
    const md=[
      '**LapPatch · '+heading+' · '+line+'**','',label+' · '+setup+' ms','',
      '| '+title+' | 01 | 02 | 03 |','| --- | --- | --- | --- | --- | --- |',
      ...rows.map(r=>'| '+[r.name,r.baseline,r.before+' → '+r.after,...r.cells.map(k=>status[k])].join(' | ')+' |'),
      '',status[flag]+' · '+detail+' · '+note
    ];
    if(url)md.push('',t('[复现三局]','[Replay these fixtures]')+'('+url+')');
    return {heading,personal,zh,label,setup,counts,up,down,line,rows,flag,lap,gate,detail,note,url,markdown:md.join('\n')+'\n'};
  }
  Object.assign(out,{key,library,sameTake,reach,search,choices,effects,percent,lapLabel,report});
})(typeof module==='object'?module.exports:(globalThis.Lab={}),
  typeof module==='object'?require('./physics.js'):globalThis.Lap,
  typeof module==='object'?require('./pit.js'):globalThis.Pit,
  typeof module==='object'?require('./lapset.js'):globalThis.LapSet);
