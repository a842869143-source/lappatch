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
  // Vary inputs, never checks or deadlines. A separate suite avoids counting
  // unrelated tests as successful trials of a particular action.
  function axis(values,lo,hi,name) {
    check(list(values,1,64) && [...values].every(v=>integer(v,lo,hi)) &&
      new Set(values).size===values.length,'Use 1–64 distinct integer '+name+' in '+lo+'…'+hi);
    return [...values].sort((a,b)=>a-b);
  }
  // A bare JS runtime may have neither Buffer nor TextEncoder.
  function jsonBytes(value) {
    const text=JSON.stringify(value);
    let bytes=text.length;
    for(let i=0;i<text.length;i++){
      const code=text.charCodeAt(i);
      if(code<128)continue;
      // JSON escapes lone surrogates. A surrogate pair counts as four bytes.
      bytes+=code<2048||(code>=0xd800&&code<=0xdfff)?1:2;
    }
    return bytes;
  }
  function variants(input,options={}) {
    validate(input);
    shape(options,['caseId','event','offsets','seeds'],'variant options');
    const {caseId,event='all'}=options;
    const c=input.cases.find(x=>x.id===caseId);
    check(c,'Select an existing case ID');
    check(event==='all'||integer(event,1,c.events.length),'Select an event by its one-based index or all');
    const offsets=axis(options.offsets===undefined?[0]:options.offsets,-11999,11999,'offsets');
    const seeds=axis(options.seeds===undefined?[c.seed]:options.seeds,0,2147483647,'seeds');
    check(offsets.length*seeds.length<=64,'Use at most 64 offset × seed combinations');
    check(c.events.length||offsets.every(n=>!n),'Timing shifts require an event. Try seeds only.');
    const first=event==='all'?0:event-1,last=event==='all'?c.events.length-1:first;
    const points=[], skipped=[];
    const verify=c.role==='verify';
    const other=input.cases.filter(row=>(row.role==='verify')!==verify);
    const training=new Set(input.cases.filter(row=>row.role!=='verify').map(row=>row.seed));
    function blocked(seed,offset){
      if(offset){
        const lo=c.events[first][0]+offset, hi=c.events[last][0]+offset;
        if(lo<1||hi>c.steps)return 'range';
        if((first&&lo<c.events[first-1][0])||(last+1<c.events.length&&hi>c.events[last+1][0]))return 'order';
      }
      if(!offset&&seed===c.seed)return;
      // Never make a verification-only seed, or a reserved input on a shared
      // seed, eligible for tuning. Payload and same-step action order matter.
      for(const v of other){
        if(v.seed!==seed)continue;
        if(!verify&&!training.has(seed))return 'holdout';
        if(v.events.length===c.events.length&&v.events.every((e,i)=>{
          const original=c.events[i];
          return e[0]===original[0]+(i>=first&&i<=last?offset:0)&&e[1]===original[1]&&same(e[2],original[2]);
        }))return 'holdout';
      }
    }
    for(const seed of seeds)for(const offset of offsets){
      const reason=blocked(seed,offset);
      if(reason){skipped.push({seed,offset,reason});continue}
      points.push({id:c.id,seed,offset});
    }
    check(points.length,'No usable variants. Check timing, action order and reserved seeds.');
    check(points.length*c.steps<=24000&&points.length*c.checks.length<=1024,
      'Variants exceed 24,000 steps or 1,024 checks. Narrow the range.');
    // Bound expansion before making independent copies of large event payloads.
    const header={...input,cases:[]};
    const perCase=jsonBytes(c)+96+c.events.length*4;
    check(jsonBytes(header)+perCase*points.length<=32*1024*1024,'Variants could exceed 32 MiB. Narrow the range.');
    const suite=deepCopy(header);
    const ids=new Map(input.cases.map(row=>[row.id,row]));
    for(const point of points){
      const copy=deepCopy(c);
      const {seed,offset}=point;
      if(offset||seed!==c.seed){
        copy.source='generated';copy.seed=seed;
        for(let i=first;i<=last;i++)copy.events[i][0]+=offset;
        // Replaying after --extend must still match a frozen sweep. Reuse
        // the generated ID only if it identifies exactly the same test.
        const tag='-e'+event+'-'+(offset<0?'m':'p')+Math.abs(offset)+'-s'+seed;
        for(let n=0;;n++){
          const tail=tag+(n?'-'+n:'');
          copy.id=c.id.slice(0,64-tail.length)+tail;
          const old=ids.get(copy.id);
          if(!old||old.source==='generated'&&equivalent(old,copy))break;
        }
        ids.set(copy.id,copy);
        point.id=copy.id;
      }
      suite.cases.push(copy);
    }
    return {suite:validate(suite),caseId,event,seeds,offsets,points,skipped};
  }
  // Compare validated inputs independently of names, goals and role. Ordering
  // matters for simultaneous actions and arrays, but not for named fields.
  function sameRoute(a,b) {
    return a.seed===b.seed&&same(a.events,b.events);
  }
  // A recorder has no context about the rest of a suite. Apply this at the
  // join point. A held-out recording never becomes tuning data and a replay
  // already used to tune cannot count again as independent verification.
  function preserveRole(suite,row) {
    const reserved=suite.cases.filter(c=>c.role==='verify'&&c.seed===row.seed);
    const training=suite.cases.filter(c=>c.role!=='verify'&&c.seed===row.seed);
    const held=row.role==='verify'||reserved.some(c=>sameRoute(c,row))||(reserved.length&&!training.length);
    if(held&&training.some(c=>sameRoute(c,row)))return null;
    return held?{...row,role:'verify'}:row;
  }
  function equivalent(a,b) {
    return a.steps===b.steps&&(a.role??'tune')===(b.role??'tune')&&
      same(a.checks,b.checks)&&sameRoute(a,b);
  }
  // Regenerate from the original source to avoid importing altered actions or
  // promoting a verification case. Keep original names and recorded provenance.
  function extend(input,batch) {
    const {caseId,event,offsets,seeds,suite}=batch;
    validate(suite);
    const expected=variants(input,{caseId,event,offsets,seeds}).suite;
    check(suite.game===expected.game&&same(suite.clock,expected.clock)&&same(suite.base,expected.base)&&
      same(suite.grid,expected.grid)&&suite.cases.length===expected.cases.length&&
      suite.cases.every((c,i)=>c.source===expected.cases[i].source&&equivalent(c,expected.cases[i])),
      'Variant source or cases changed. Generate a fresh batch.');
    const cases=[...input.cases];
    for(const row of expected.cases)if(!cases.some(c=>equivalent(c,row)))cases.push(row);
    const merged=validate({...input,cases});
    check(jsonBytes(merged)<32*1024*1024,'Combined suite exceeds 32 MiB. Narrow the range.');
    return deepCopy(merged);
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
      for(const row of suite.cases)if(row.role==='verify'){
        check(preserveRole(suite,row),'Verification input already used for tuning in '+row.id+'. Reserve a separate input.');
      }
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
  // Compare the decimal values a JSON replay actually displays. Binary
  // subtraction can reject 0.8 at the inclusive edge of 0.7 ± 0.1.
  function near(actual,target,tolerance) {
    if(actual===target||tolerance===0)return actual===target;
    const parts=[actual,target,tolerance].map(value=>{
      const [mantissa,power='0']=String(value).split('e');
      const fraction=mantissa.split('.')[1]||'';
      return [BigInt(mantissa.replace('.','')),Number(power)-fraction.length];
    });
    const scale=Math.min(...parts.map(p=>p[1]));
    const [a,b,t]=parts.map(([m,e])=>m*10n**BigInt(e-scale));
    return (a>b?a-b:b-a)<=t;
  }
  function pass(frame,rule,caseId) {
    const actual=frame[rule.metric];
    check(own(frame,rule.metric) && typeof actual===typeof rule.value,
      'Missing metric or type mismatch for '+caseId+'/'+rule.id+' at '+rule.at+' ('+rule.metric+')');
    if(rule.op==='eq')return actual===rule.value;
    if(rule.op==='gte')return actual>=rule.value;
    if(rule.op==='lte')return actual<=rule.value;
    return near(actual,rule.value,rule.tolerance);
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
      const vals=[s.base[k],s.trial[k],...(own(s.grid,k)?s.grid[k]:[])];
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
    if(frozen!=null) {
      check(frozen?.format==='lappatch-runs/1','Expected matching frozen runs');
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
  // Group only consecutive measured offsets. A gap or a seed change always
  // starts a new window. A point passes only when every check at it passes.
  function coverage(batch,report) {
    const {suite,caseId,event,offsets,seeds,skipped}=batch;
    validate(suite);
    check(report?.format==='lappatch-report/1'&&report.game===suite.game&&
      same(report.clock,suite.clock)&&same(report.base,suite.base)&&id(caseId)&&
      list(batch.points,suite.cases.length,suite.cases.length)&&list(skipped,0,64)&&
      list(report.cases,suite.cases.length,suite.cases.length)&&list(report.rows,1,1024),
      'Expected a report for the requested variants');
    check(same(offsets,axis(offsets,-11999,11999,'offsets'))&&same(seeds,axis(seeds,0,2147483647,'seeds'))&&
      offsets.length*seeds.length===batch.points.length+skipped.length&&offsets.length*seeds.length<=64,
      'Variant axes or counts changed');
    const points=[], windows=[];
    let next=0,excluded=0;
    for(const seed of seeds)for(const offset of offsets){
      const skip=skipped[excluded];
      if(skip?.seed===seed&&skip.offset===offset){
        check(['range','order','holdout'].includes(skip.reason),'Unknown skip reason');
        excluded++;continue;
      }
      const i=points.length,point=batch.points[i],c=suite.cases[i],result=report.cases[i];
      check(point?.seed===seed&&point.offset===offset&&point.id===c.id&&c.seed===seed&&
        result?.id===c.id&&result.steps===c.steps&&result.source===c.source&&result.role===(c.role??'tune'),
        'Variant plan and report differ');
      const rows=report.rows.slice(next,next+c.checks.length);
      next+=c.checks.length;
      for(const [j,rule] of [...c.checks].sort((a,b)=>a.at-b.at).entries()){
        const r=rows[j];
        check(r?.case===c.id&&r.role===(c.role??'tune')&&
          Object.keys(rule).every(k=>r[k]===rule[k])&&
          r.was===pass({[rule.metric]:r.before},rule,c.id)&&r.now===pass({[rule.metric]:r.after},rule,c.id),
          'Variant check and report differ');
      }
      const summary=totals(rows),passed=summary.after===summary.count;
      points.push({...point,...summary,passed,firstMiss:rows.find(r=>!r.now)??null,
        firstLoss:rows.find(r=>r.was&&!r.now)??null});
      const last=windows.at(-1);
      if(last&&last.seed===seed&&last.to+1===offset&&last.passed===passed)last.to=offset;
      else windows.push({seed,from:offset,to:offset,passed});
    }
    check(next===report.rows.length&&points.length===batch.points.length&&excluded===skipped.length,
      'Unexpected variant result count');
    const count=points.length,passed=points.filter(p=>p.passed).length;
    return {caseId,event,seeds:[...seeds],offsets:[...offsets],points,windows,skipped:deepCopy(skipped),
      summary:{count,passed,failed:count-passed,lost:points.filter(p=>p.lost).length,skipped:skipped.length},
      firstMiss:points.find(p=>p.firstMiss)?.firstMiss??null,firstLoss:points.find(p=>p.firstLoss)?.firstLoss??null};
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
  function coverageLines(c) {
    const s=c.summary;
    const signed=n=>(n>0?'+':'')+n;
    const lines=['Sweep '+c.caseId+' · event '+c.event+' · '+s.passed+'/'+s.count+' variants passed · '+
      s.lost+' with new losses · '+s.skipped+' skipped'];
    for(const w of c.windows){
      lines.push('Seed '+w.seed+' · '+(w.passed?'pass':'miss')+' '+signed(w.from)+(w.to===w.from?'':'…'+signed(w.to)));
    }
    for(const [title,r] of [['First miss',c.firstMiss],['First regression',c.firstLoss]]){
      if(!r)continue;
      const p=c.points.find(item=>item.id===r.case);
      lines.push(title+' · seed '+p.seed+' · offset '+signed(p.offset)+' · '+r.case+'/'+r.id+' @ '+r.at);
    }
    for(const p of c.skipped)lines.push('Skipped seed '+p.seed+' · offset '+signed(p.offset)+' · '+p.reason);
    lines.push('Only the selected case was swept. Retest the complete suite before adopting a change.');
    return lines;
  }
  function markdown(r) {
    const cell=x=>String(x).replace(/[\\`*_[\]<>|&~!]/g,ch=>'&#'+ch.charCodeAt(0)+';');
    const fmt=p=>keys(p).map(k=>cell(k)+'='+p[k]).join(', ')||'—';
    const s=r.summary;
    const lines=['## '+cell(r.game)+' · '+s.before+'/'+s.count+' → '+s.after+'/'+s.count,
      '', 'Base ('+r.baseline+') '+fmt(r.base),'','Trial '+fmt(r.params),'',
      ...(r.coverage?[...coverageLines(r.coverage).map(line=>'- '+cell(line)),'']:[]),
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
  Object.assign(exports,{validate,validateCase,plan,validatePlan,recorder,sameRoute,equivalent,preserveRole,variants,extend,coverage,coverageLines,trace,simulate,verifyRuns,checkDefaults,review,score,run,reduce,markdown});
})(typeof module==='object'?module.exports:(globalThis.Playtest={}));
