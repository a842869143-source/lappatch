// Workshop state is data only. User-supplied observations and prompts are not drafts.
(function(root,factory){
  if(typeof module==='object')module.exports=factory(require(require('node:fs').existsSync(require('node:path').join(__dirname,'replay.js'))?'./replay.js':'../scripts/replay.js'));
  else root.LapNotebook=factory(root.Playtest);
})(globalThis,function(R){
  'use strict';
  const clone=value=>structuredClone(value);
  const bytes=value=>new TextEncoder().encode(value).length;
  const unique=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12);
  const insist=(ok,reason)=>{if(!ok)throw Error(reason)};
  const short=x=>typeof x==='string'&&x.length<=48&&!/[\x00-\x1f\x7f]/.test(x);
  const axesSame=(a,b)=>Object.keys(a).length===Object.keys(b).length&&
    Object.keys(b).every(k=>Object.hasOwn(a,k)&&JSON.stringify(a[k])===JSON.stringify(b[k]));
  // Require the advertised starter and its exact domain. Imported files must never
  // choose scripts or control parameter bounds, even after a reload.
  function compatible(game,suite){
    R.validate(suite);
    const original=game.suite;
    insist(suite.game===game.id&&axesSame(suite.clock,original.clock)&&axesSame(suite.grid,original.grid)&&
      Object.keys(suite.base).length===Object.keys(original.base).length&&
      Object.keys(original.grid).every(k=>original.grid[k].includes(suite.base[k])&&original.grid[k].includes(suite.trial[k]))&&
      suite.cases.every(c=>c.steps<=game.playSteps&&c.checks.length<=6&&c.events.length<=1200),'incompatible');
    return suite;
  }
  function restored(game,data){
    const {suite,caseIndex,selected,lock,frame,viewTrial,split}=data;
    compatible(game,suite);
    compatible(game,{...suite,trial:selected});
    const current=suite.cases[caseIndex];
    insist(Number.isInteger(caseIndex)&&current&&Number.isInteger(frame)&&frame>=0&&frame<=current.steps&&
      typeof viewTrial==='boolean'&&typeof split==='boolean'&&Array.isArray(lock)&&
      lock.every(k=>suite.base[k]===selected[k]),'incompatible');
    R.run(game,{...suite,trial:selected},{lock});
    return clone({suite,caseIndex,selected,lock,frame,viewTrial,split});
  }
  function journal(){
    // Bounded, per-game undo. Never include frames, renderer state or input listeners.
    const back=[],forward=[];
    return {
      mark(snapshot){back.push(snapshot);if(back.length>24)back.shift();forward.length=0},
      undo(snapshot){if(!back.length)return null;forward.push(snapshot);return back.pop()},
      redo(snapshot){if(!forward.length)return null;back.push(snapshot);return forward.pop()},
      get canUndo(){return back.length!==0},get canRedo(){return forward.length!==0}
    };
  }
  function book(game,options={}){
    const key='lappatch.notes.v1.'+(options.scope||'workshop')+'.'+game.id+'.';
    const draft=key+'draft',listKey=key+'saved',off=key+'off';
    let storage=options.storage,etag,broken=false;
    try{
      if(storage===undefined)storage=globalThis.localStorage;
      etag=storage?.getItem(draft)??null;
    }catch{storage=null}
    function read(k){
      try{return storage.getItem(k)}catch{throw Error('unavailable')}
    }
    function write(k,data){
      if(!storage)throw Error('unavailable');
      const raw=JSON.stringify(data);
      insist(bytes(raw)<=1024*1024,'quota');
      try{storage.setItem(k,raw)}catch{throw Error('quota')}
      return raw;
    }
    function erase(k){
      try{storage.removeItem(k)}catch{throw Error('unavailable')}
    }
    function record(data,title=''){
      insist(short(title),'title');
      return {format:1,date:Date.now(),id:unique(),title:title.trim(),data};
    }
    function decode(item){
      insist(item?.format===1&&short(item.id)&&short(item.title)&&Number.isSafeInteger(item.date),'incompatible');
      return {...item,data:restored(game,item.data)};
    }
    function rows(){
      const raw=read(listKey);
      if(!raw)return [];
      const result=JSON.parse(raw);
      insist(Array.isArray(result)&&result.length<=12,'incompatible');
      return result;
    }
    function isOn(){return !!storage&&read(off)===null}
    return {
      get available(){return !!storage},
      get enabled(){try{return isOn()}catch{return false}},
      get draftKey(){return draft},
      restore(allowPrevious=false){
        if(!isOn()||!etag)return null;
        let item,saved;
        try{item=JSON.parse(etag);saved=decode(item).data}
        catch{broken='incompatible';throw Error(broken)}
        if(!allowPrevious&&JSON.stringify(item.launch)!==JSON.stringify(game.suite)){
          broken='changed';throw Error(broken);
        }
        return saved;
      },
      autosave(data){
        if(data.temporary||!isOn())return false;
        insist(!broken,broken);
        // A second tab may already own a newer draft. Never overwrite it silently.
        insist(read(draft)===etag,'conflict');
        etag=write(draft,{...record(data),launch:game.suite});
        return true;
      },
      replaceDraft(data){
        insist(!data.temporary&&isOn(),'unavailable');
        insist(read(draft)===etag,'conflict');
        etag=write(draft,{...record(data),launch:game.suite});broken=false;
      },
      toggle(value){
        insist(read(draft)===etag,'conflict');
        if(value){insist(!broken,broken);erase(off)}
        else {write(off,true);erase(draft);etag=null;broken=false}
      },
      clearDraft(){insist(read(draft)===etag,'conflict');erase(draft);etag=null;broken=false},
      resume(allowPrevious=false){etag=read(draft);broken=false;return this.restore(allowPrevious)},
      save(data,title){
        const items=rows();
        insist(items.length<12,'full');
        const item=record(restored(game,data),title);
        insist(item.title.length>0,'title');
        write(listKey,[item,...items]);
        return item.id;
      },
      list(){
        return rows().map(row=>{
          try{return decode(row)}
          catch{return {invalid:true,id:short(row?.id)?row.id:null}}
        });
      },
      remove(id){
        const items=rows();
        insist(short(id)&&items.some(x=>x?.id===id),'missing');
        const rest=items.filter(x=>x?.id!==id);
        if(rest.length)write(listKey,rest);else erase(listKey);
      }
    };
  }
  function freshId(suite,prefix){
    let n=1;
    while(suite.cases.some(c=>c.id===prefix+'-'+n))n++;
    return prefix+'-'+n;
  }
  // A takeover keeps real input through the cursor, including simultaneous
  // events. It uses the original seed, goals and end tick, not a default level.
  function branch(game,params,row,frame){
    R.validateCase(row);
    insist(Number.isInteger(frame)&&frame>=0&&frame<row.steps,'end');
    const prefix=clone(row.events.filter(e=>e[0]<=frame));
    let state=game.reset({...params},row.seed),cursor=0;
    const commands=clone(prefix);
    for(let tick=1;tick<=frame;tick++){
      const events=[];
      while(commands[cursor]?.[0]===tick)events.push(commands[cursor++]);
      const update=game.step(state,events,tick);
      if(update!==undefined)state=update;
    }
    return {state,prefix,tick:frame,steps:row.steps,checks:clone(row.checks),seed:row.seed,role:row.role??'tune'};
  }
  const {sameRoute,preserveRole}=R;
  // Discrete puzzles and card turns must have one legal action per step. Keep
  // the rest of the tape and all thresholds unchanged while trying each option.
  function choices(suite,index,action,options){
    const row=suite.cases[index];
    R.validate(suite);
    insist(row&&Number.isInteger(action)&&row.events[action]&&Array.isArray(options)&&options.length>0&&options.length<=32,'event');
    const at=row.events[action][0];
    const cases=options.map((option,i)=>{
      const derived=clone(row);
      derived.events[action]=[at,...clone(option)];
      if(sameRoute(derived,row))return derived;
      derived.id=freshId(suite,'alt'+(i+1));
      derived.source='generated';
      return preserveRole(suite,derived);
    });
    return R.validate({...suite,cases:cases.filter(Boolean)});
  }
  return {book,journal,restored,compatible,freshId,branch,choices,preserveRole};
});
