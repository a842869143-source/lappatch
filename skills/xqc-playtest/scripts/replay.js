// Portable test protocol. One-based actions, then one observation per simulation step.
// No I/O, game-specific goals, wall clock, or code evaluation in this module.
(function (exports) {
  'use strict';
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const isObject = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const finite = x => Number.isFinite(x) && Math.abs(x) <= Number.MAX_SAFE_INTEGER;
  const id = x => typeof x === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(x)
    && !['constructor', 'prototype'].includes(x);
  const plain = x => typeof x === 'string' && x.length <= 100 && !/[\x00-\x1f\x7f]/.test(x);
  const scalar = x => typeof x === 'boolean' || finite(x) || plain(x);
  const integer = (x, lo, hi) => Number.isSafeInteger(x) && lo <= x && x <= hi;
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const deepCopy = x => JSON.parse(JSON.stringify(x));
  const list = (x, min, max) => Array.isArray(x) && x.length >= min && x.length <= max;
  const keys = x => Object.keys(x).sort();
  const sameKeys = (x, y) => isObject(x) && isObject(y) && keys(x).join('\0') === keys(y).join('\0');
  function same(a, b) {
    if (a === b) return true;
    if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v,i) => same(v,b[i]));
    return isObject(a) && sameKeys(a,b) && keys(a).every(k => own(b,k) && same(a[k],b[k]));
  }
  function shape(x, fields, where) {
    check(isObject(x) && Object.keys(x).every(k => fields.includes(k)), 'Unknown or invalid field in '+where);
  }
  function unique(items, where) {
    const used = new Set();
    for (const item of items) {
      check(id(item?.id) && !used.has(item.id), 'Invalid or duplicate ID in '+where);
      used.add(item.id);
    }
  }
  function values(map, min = 0) {
    return isObject(map) && integer(Object.keys(map).length,min,24) &&
      Object.entries(map).every(([name,v]) => id(name) && finite(v));
  }
  function payload(v) {
    return scalar(v) || (list(v,1,16) && v.every(scalar)) ||
      (isObject(v) && Object.keys(v).length <= 16 && Object.entries(v).every(([k,t]) => id(k) && scalar(t)));
  }
  function event(e, last, limit, where) {
    check(list(e,2,3) && integer(e[0],last,limit) && id(e[1]) && (e.length === 2 || payload(e[2])),
      'Invalid or out-of-order action in '+where);
  }
  function validateCase(c) {
    shape(c,['id','seed','steps','source','role','events','checks'],'case');
    check(id(c.id) && integer(c.seed,0,2147483647) && integer(c.steps,1,12000), 'Invalid case, seed or step count');
    check(['scripted','recorded','generated'].includes(c.source), 'Identify input source in '+c.id);
    check(c.role === undefined || ['tune','verify'].includes(c.role), 'Unknown role in '+c.id);
    check(list(c.events,0,4096) && list(c.checks,1,128), 'Invalid action or check count in '+c.id);
    let last = 1;
    for (const e of c.events) { event(e,last,c.steps,c.id); last=e[0]; }
    unique(c.checks,c.id);
    for (const rule of c.checks) {
      shape(rule,['id','at','metric','op','value','tolerance'],c.id);
      const ok = integer(rule.at,1,c.steps) && id(rule.metric) && ['eq','gte','lte','near'].includes(rule.op)
        && (rule.op === 'eq' ? scalar(rule.value) : finite(rule.value))
        && (rule.op === 'near' ? finite(rule.tolerance) && rule.tolerance >= 0 : rule.tolerance === undefined);
      check(ok, 'Invalid check '+c.id+'/'+rule.id);
    }
    return c;
  }
  function validate(s) {
    shape(s,['format','game','clock','base','trial','grid','cases'],'suite');
    check(s.format === 'lappatch-suite/1' && id(s.game), 'Expected lappatch-suite/1 with a game ID');
    shape(s.clock,['unit','hz'],'clock');
    const {unit,hz} = s.clock;
    check(['frame','tick','turn','move'].includes(unit) &&
      (['frame','tick'].includes(unit) ? integer(hz,1,1000) : hz === undefined), 'Invalid clock or rate');
    check(values(s.base) && values(s.trial) && sameKeys(s.base,s.trial), 'Base and trial need the same numeric parameters');
    check(isObject(s.grid) && Object.keys(s.grid).length <= 10, 'Invalid grid');
    for (const [k,domain] of Object.entries(s.grid)) {
      check(own(s.base,k) && list(domain,1,512) && domain.every(finite) && new Set(domain).size === domain.length,
        'Invalid grid values for '+k);
    }
    check(list(s.cases,1,64), 'Use 1–64 cases');
    unique(s.cases,'suite');
    let steps=0, checks=0;
    for (const c of s.cases) { validateCase(c); steps+=c.steps; checks+=c.checks.length; }
    check(steps <= 24000 && checks <= 1024, 'Suite exceeds 24,000 steps or 1,024 checks');
    return s;
  }

  // Call this from the game's action dispatch. No keylogger, DOM hooks or game-specific bindings.
  function recorder(name, seed) {
    const actions=[];
    return {
      push(at,verb,value) {
        const e=value === undefined ? [at,verb] : [at,verb,value];
        event(e,actions.at(-1)?.[0] ?? 1,12000,name);
        check(actions.length < 4096,'Too many actions');
        actions.push(deepCopy(e));
      },
      finish(steps,checks,role='tune') {
        const c={id:name,seed,steps,source:'recorded',role,events:actions,checks};
        return deepCopy(validateCase(c));
      }
    };
  }
  function plan(input, options={}) {
    validate(input);
    shape(options,['set','lock','search'],'options');
    const {set={},lock=[],search=false}=options;
    check(typeof search === 'boolean' && values(set) && list(lock,0,24) && new Set(lock).size===lock.length,
      'Invalid overrides, search flag or duplicate lock');
    check([...Object.keys(set),...lock].every(k => id(k) && own(input.base,k)), 'Unknown parameter');
    check(lock.every(k => !own(set,k)), 'Cannot set and lock the same parameter');
    const suite=deepCopy(input);
    Object.assign(suite.trial,set);
    for (const name of lock) suite.trial[name]=suite.base[name];
    // The first two entries are deliberately separate even for an A/A check.
    const params=[suite.base,suite.trial];
    if (search) {
      check(suite.cases.some(c => c.role!=='verify'), 'Search needs at least one tuning case');
      const axes=keys(suite.grid).filter(k => !lock.includes(k));
      const size=axes.reduce((n,k) => n*suite.grid[k].length,1);
      check(size<=512,'Search exceeds 512 combinations. Narrow the grid or lock a parameter.');
      const point={...suite.trial};
      function enumerate(i) {
        if(i===axes.length){ params.push({...point}); return; }
        for(const v of suite.grid[axes[i]]) { point[axes[i]]=v; enumerate(i+1); }
      }
      enumerate(0);
    }
    check(params.length*suite.cases.reduce((n,c)=>n+c.steps,0)<=120000, 'Plan exceeds 120,000 steps per pass');
    return {format:'lappatch-plan/1',suite,lock:[...lock],search,params};
  }
  function validatePlan(p) {
    check(p?.format==='lappatch-plan/1','Expected lappatch-plan/1');
    const rebuilt=plan(p.suite,{lock:p.lock,search:p.search});
    check(same(p,rebuilt),'Plan settings or order changed');
    return p;
  }
  function metricMap(m,where) {
    check(isObject(m) && integer(Object.keys(m).length,1,48) &&
      Object.entries(m).every(([k,v])=>id(k)&&scalar(v)), 'Expected flat finite observations at '+where);
  }
  // Parameters, action payloads and observations are copied so mutation cannot leak across passes.
  function trace(game, params, c, states) {
    const frames=[];
    const events=deepCopy(c.events);
    let state=game.reset({...params},c.seed), next=0;
    if(states)states.push(deepCopy(state));
    for(let at=1;at<=c.steps;at++){
      const actions=[];
      while(next<events.length && events[next][0]===at) actions.push(events[next++]);
      const replacement=game.step(state,actions,at);
      if(replacement!==undefined)state=replacement;
      const obs=game.observe(state);
      metricMap(obs,c.id+' @ '+at);
      frames.push({...obs});
      if(states)states.push(deepCopy(state));
    }
    return frames;
  }
  function simulate(game,p) {
    validatePlan(p);
    check(game.id===p.suite.game,'Game ID does not match suite');
    check(['reset','step','observe'].every(k=>typeof game[k]==='function'),'Adapter needs reset, step and observe');
    const runs=p.params.map(params=>({
      params:{...params},
      traces:p.suite.cases.map(c=>({id:c.id,frames:trace(game,params,c),repeat:trace(game,params,c)}))
    }));
    return {format:'lappatch-runs/1',plan:p,runs};
  }
  function verifyRuns(p,data) {
    validatePlan(p);
    check(data?.format==='lappatch-runs/1' && same(data.plan,p) && list(data.runs,p.params.length,p.params.length),
      'Results must contain the exact plan and all its runs');
    const seen=new Map();
    data.runs.forEach((run,n)=>{
      const cases=p.suite.cases;
      check(same(run?.params,p.params[n]) && list(run.traces,cases.length,cases.length),'Run settings or trace count changed');
      const key=JSON.stringify(keys(run.params).map(k=>run.params[k]));
      const prior=seen.get(key);
      run.traces.forEach((row,i)=>{
        const c=cases[i];
        check(row?.id===c.id && list(row.frames,c.steps,c.steps) && list(row.repeat,c.steps,c.steps),
          'Missing, reordered or truncated run for '+c.id);
        row.frames.forEach((obs,j)=>{
          const where=c.id+' @ '+(j+1);
          metricMap(obs,where);
          check(same(obs,row.repeat[j]) && (!prior || same(obs,prior.traces[i].frames[j])),
            'Non-repeatable observation in run '+n+' at '+where);
        });
        for(const r of c.checks) pass(row.frames[r.at-1],r,c.id);
      });
      seen.set(key,run);
    });
    return data;
  }
  // Some games apply defaults only on boot. Exercise that path without injected settings.
  function checkDefaults(game,data) {
    const {suite}=data.plan;
    check(game.id===suite.game,'Game ID does not match suite');
    suite.cases.forEach((c,i)=>{
      const explicit=data.runs[1].traces[i].frames;
      for(let pass=0;pass<2;pass++){
        trace(game,{},c).forEach((frame,j)=>{
          check(same(frame,explicit[j]),'Game defaults differ from trial at '+c.id+' @ '+(j+1));
        });
      }
    });
    return true;
  }
  function pass(frame,rule,caseId) {
    const actual=frame[rule.metric];
    check(own(frame,rule.metric) && typeof actual===typeof rule.value,
      'Missing metric or type mismatch for '+caseId+'/'+rule.id+' at '+rule.at+' ('+rule.metric+')');
    if(rule.op==='eq')return actual===rule.value;
    if(rule.op==='gte')return actual>=rule.value;
    if(rule.op==='lte')return actual<=rule.value;
    return Math.abs(actual-rule.value)<=rule.tolerance;
  }
  function totals(rows) {
    const sum=fn=>rows.reduce((v,r)=>v+Number(fn(r)),0);
    return {count:rows.length, before:sum(r=>r.was), after:sum(r=>r.now),
      gained:sum(r=>!r.was&&r.now),lost:sum(r=>r.was&&!r.now)};
  }
  function diff(s,before,after) {
    const rows=[],cases=[];
    for(const [i,c] of s.cases.entries()) {
      const a=before.traces[i].frames,b=after.traces[i].frames;
      const changed=a.findIndex((o,k)=>!same(o,b[k]));
      const start=rows.length;
      for(const r of [...c.checks].sort((u,v)=>u.at-v.at)) {
        const left=a[r.at-1],right=b[r.at-1];
        rows.push({...r,case:c.id,role:c.role??'tune',before:left[r.metric],after:right[r.metric],
          was:pass(left,r,c.id),now:pass(right,r,c.id)});
      }
      cases.push({id:c.id,source:c.source,role:c.role??'tune',steps:c.steps,
        firstChange:changed===-1 ? null : changed+1, ...totals(rows.slice(start))});
    }
    return {params:{...after.params},summary:totals(rows),tune:totals(rows.filter(r=>r.role==='tune')),
      verify:totals(rows.filter(r=>r.role==='verify')),firstLoss:rows.find(r=>r.was&&!r.now)??null,cases,rows};
  }
  // Rank only on tuning cases. Inspect the held-out cases after committing to one candidate.
  function search(p,data,before) {
    const s=p.suite;
    const names=keys(s.base);
    const span=names.map(k=>{
      const vals=[s.base[k],s.trial[k],...(s.grid[k]??[])];
      return Math.max(...vals)-Math.min(...vals)||1;
    });
    const picks=[];
    for(let i=2;i<data.runs.length;i++){
      const d=diff(s,before,data.runs[i]);
      if(d.tune.lost)continue;
      const delta=names.map((k,j)=>Math.abs(d.params[k]-s.base[k])/span[j]);
      picks.push({i,pass:d.tune.after,edits:delta.filter(v=>v>0).length,cost:delta.reduce((a,b)=>a+b,0)});
    }
    picks.sort((a,b)=>b.pass-a.pass||a.edits-b.edits||a.cost-b.cost||a.i-b.i);
    const best=picks.length ? diff(s,before,data.runs[picks[0].i]) : null;
    return {tested:data.runs.length-2,eligible:picks.length,best};
  }
  // Validate the original data once, then inspect already measured settings without
  // running game code. A frozen base must describe the very same test inputs.
  function review(p,data,frozen) {
    verifyRuns(p,data);
    if(frozen) {
      verifyRuns(frozen.plan,frozen);
      for(const k of ['game','clock','base','cases']) {
        check(same(p.suite[k],frozen.plan.suite[k]),'Frozen baseline differs in '+k);
      }
    }
    const s=p.suite,before=(frozen??data).runs[0];
    const ranked=p.search ? search(p,data,before) : null;
    const at=index=>{
      check(integer(index,0,data.runs.length-1),'Unknown measured setting');
      return {format:'lappatch-report/1',game:s.game,clock:s.clock,base:s.base,lock:p.lock,
        baseline:frozen?'frozen':'current',...diff(s,before,data.runs[index]),search:ranked};
    };
    const frame=(index,caseIndex,step)=>{
      check(integer(index,0,data.runs.length-1) && integer(caseIndex,0,s.cases.length-1),'Invalid case or setting');
      const c=s.cases[caseIndex];
      check(integer(step,1,c.steps),'Step out of range');
      return {before:before.traces[caseIndex].frames[step-1],after:data.runs[index].traces[caseIndex].frames[step-1],
        actions:c.events.filter(e=>e[0]===step),lastAction:c.events.filter(e=>e[0]<=step).at(-1)??null};
    };
    return {at,frame,selected:ranked?.best?data.runs.findIndex((r,i)=>i>=2 && same(r.params,ranked.best.params)):-1};
  }
  function score(p,data,frozen) {
    return review(p,data,frozen).at(1);
  }
  function run(game,suite,options={},frozen) {
    const p=plan(suite,options);
    return score(p,simulate(game,p),frozen);
  }
  // Reduce a current-code regression. Keep timestamps and the exact failed rule.
  // An adapter can reject incomplete moves. An invalid replay is never evidence.
  function reduce(game,suite,options={}) {
    const p=plan(suite,{...options,search:false}), s=p.suite;
    const loss=score(p,simulate(game,p)).firstLoss;
    check(loss,'No newly failing check to reduce');
    const c=s.cases.find(row=>row.id===loss.case);
    const original=c.events.length;
    c.steps=loss.at;
    c.checks=c.checks.filter(rule=>rule.id===loss.id);
    c.events=c.events.filter(e=>e[0]<=loss.at);
    c.source='generated';
    s.cases=[c];
    let attempts=0;
    function keepsLoss(events) {
      attempts++;
      try {
        const d=run(game,{...s,cases:[{...c,events}]});
        return d.firstLoss!==null;
      } catch {return false}
    }
    check(keepsLoss(c.events),'The isolated case did not reproduce the loss');
    let width=Math.ceil(c.events.length/2);
    while(width && attempts<72) {
      for(let i=0;i<c.events.length && attempts<72;) {
        const shorter=c.events.slice(0,i).concat(c.events.slice(i+width));
        if(keepsLoss(shorter))c.events=shorter;
        else i+=width;
      }
      width=Math.floor(width/2);
    }
    check(keepsLoss(c.events),'Reduced case was not repeatable');
    return {suite:s,original,remaining:c.events.length,attempts,loss};
  }
  function markdown(r) {
    const cell=x=>String(x).replace(/[\\`*_[\]<>|&~!]/g,ch=>'&#'+ch.charCodeAt(0)+';');
    const fmt=p=>keys(p).map(k=>cell(k)+'='+p[k]).join(', ')||'—';
    const s=r.summary;
    const lines=['## '+cell(r.game)+' · '+s.before+'/'+s.count+' → '+s.after+'/'+s.count,
      '', 'Base ('+r.baseline+') '+fmt(r.base),'','Trial '+fmt(r.params),'',
      '| Case | Check | '+r.clock.unit+' | Metric | Before | After | Outcome |',
      '| --- | --- | ---: | --- | ---: | ---: | --- |'];
    for(const row of r.rows)lines.push('| '+[row.case+(row.role==='verify'?' (verify)':''),row.id,row.at,
      row.metric,row.before,row.after,row.was?(row.now?'pass':'lost'):(row.now?'gained':'miss')].map(cell).join(' | ')+' |');
    if(r.search){
      lines.push('','Grid '+r.search.eligible+' eligible / '+r.search.tested+' tested');
      const b=r.search.best;
      if(b)lines.push('', 'Selected on tuning cases '+fmt(b.params)+' · '+b.tune.after+'/'+b.tune.count+
        (b.verify.count?' · verification '+b.verify.after+'/'+b.verify.count+' ('+b.verify.lost+' lost)':''));
    }
    return lines.join('\n');
  }
  Object.assign(exports,{validate,validateCase,plan,validatePlan,recorder,trace,simulate,verifyRuns,checkDefaults,review,score,run,reduce,markdown});
})(typeof module==='object'?module.exports:(globalThis.Playtest={}));
