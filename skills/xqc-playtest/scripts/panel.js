// Optional, dependency-free developer tools. Load replay.js first.
// No global input listeners, network access, storage or game-specific code.
(function(R) {
  'use strict';
  if(!R) throw Error('Load replay.js before panel.js');
  R.mount = function mount(host, {game, suite, lang=document.documentElement.lang,
      labels={}, onTry, frozen}={}) {
    if(!host || !game || !suite)throw Error('Provide a host, game and suite');
    const t=(zh,en)=>/^zh/i.test(lang||navigator.language)?zh:en;
    const label=k=>Object.hasOwn(labels,k)?String(labels[k]):k;
    const copy=v=>structuredClone(v);
    const src=copy(R.validate(suite));
    if(game.id!==src.game)throw Error('Incorrect game for suite');
    const frozenData=frozen?copy(frozen):undefined;
    let cases=src.cases, trial=src.trial, locked=[], focus=null, step=1, view, active;
    let current=null, destroyed=false;
    const ensure=()=>{if(destroyed)throw Error('Panel is closed')};
    const config=()=>({...src,cases,trial});
    const unit={frame:t('帧','Frame'),tick:t('步','Tick'),turn:t('回合','Turn'),move:t('步','Move')}[src.clock.unit];
    const show=v=>typeof v==='boolean'?(v?t('是','yes'):t('否','no')):String(v);
    const settings=p=>Object.entries(p).map(([k,v])=>label(k)+' '+v).join(' · ');
    const rate=s=>s.after+'/'+s.count;
    const dom=(kind,text,style)=>{
      const node=document.createElement(kind);
      if(text!==undefined)node.textContent=text;
      if(style)node.className=style;
      return node;
    };
    const place=dom('div');
    place.lang=t('zh-CN','en');
    const shadow=place.attachShadow({mode:'open'});
    const style=dom('style',`
      :host{display:block;min-width:0;color-scheme:var(--lp-scheme,light);--bg:var(--lp-bg,#fffdf6);--ink:var(--lp-text,#273c35);--action:var(--lp-action,#236551);--color:var(--lp-on-action,#fffef5)}
      *{box-sizing:border-box}section{background:var(--bg);color:var(--ink);border-radius:16px;border:1px solid color-mix(in srgb,var(--ink) 16%,transparent);padding:clamp(13px,2.4vw,22px);font:14px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;container-type:inline-size}
      .bar,.knob,.tools,.step,.pair,.rule,label,.buttons{display:flex;align-items:center;gap:8px}
      .bar,.pair,.rule{justify-content:space-between}.bar{font-size:17px;font-weight:750;line-height:1.2;margin-bottom:6px}
      .bar small{font-size:12px;font-weight:550;opacity:.67}
      .score{font-size:27px;letter-spacing:-.04em;font-weight:720}
      span{min-width:0}.muted,.instruction,small,.status{font-size:12px;opacity:.8}.issue{color:var(--lp-loss,#af3a27)}.good{color:var(--action)}
      .summary,.step,.knob,.tools{margin:10px 0}.knob>label:first-child,.step input,.tools>button{flex:1}
      button,select,input{font:inherit;color:inherit;min-width:0;max-width:100%;cursor:pointer;accent-color:var(--action)}
      button,select,.box{border:1px solid color-mix(in srgb,var(--ink) 15%,transparent);background:color-mix(in srgb,var(--ink) 4%,var(--bg));border-radius:9px;min-height:38px;padding:7px 10px}
      button{font-weight:620;line-height:1.3}button:hover:not(:disabled),.chosen{border-color:var(--action);color:var(--action)}
      button.main,button.main:hover:not(:disabled){color:var(--color);background:var(--action)}
      button:disabled,select:disabled{cursor:default;opacity:.48}
      :focus-visible{outline:2px solid var(--action);outline-offset:2px}
      select{flex:1}.case{width:100%;font-weight:630}.box{margin-bottom:12px}
      .box button{margin-top:8px;width:100%}.status{min-height:1.5em;margin-top:6px}
      .tools,.buttons{flex-wrap:wrap}.buttons{margin-top:12px}.buttons button{flex:auto;font-size:12px;min-height:34px}
      details{margin-top:12px}summary{cursor:pointer;font-size:13px;font-weight:650;color:var(--action);padding-block:5px}
      details select,details input[type=text]{width:100%}
      details input[type=text]{flex:1;border-radius:8px;background:var(--bg);border:1px solid color-mix(in srgb,var(--ink) 16%,transparent);padding:8px}
      details select option{background:var(--bg);color:var(--ink)}
      .batchResult:not(:empty){padding-top:10px}
      .details{border-top:1px solid color-mix(in srgb,var(--ink) 12%,transparent);padding-top:12px;margin-top:14px}
      .step{gap:6px;flex-wrap:wrap}.step button{min-width:34px;padding:5px}.step input{flex:1;min-width:44px}
      .rules,.metrics{max-height:148px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--ink) 34%,transparent) transparent;scrollbar-gutter:stable;padding-right:4px}
      .rule{width:100%;text-align:start;margin-bottom:4px;font-size:13px;font-weight:520;min-height:33px;padding:6px 9px}
      .rule>span:last-child,.pair>span:last-child{text-align:end;flex-shrink:0;max-width:59%}
      .metrics{margin-top:4px;max-height:141px}.metrics .pair{padding:2px 0;font-size:13px}.metrics .pair:not(.changed){opacity:.72}
      .rule.chosen{box-shadow:inset 0 0 0 1px var(--action)}.knob label+label{font-size:12px;gap:3px}
      .instruction{margin:4px 0 8px}.step span{font-size:12px}.tally{font-size:12px;white-space:nowrap}
      .status:empty{display:none}[hidden]{display:none!important}
      @container (max-width:280px){.bar{font-size:15px}.score{font-size:21px}.knob{flex-wrap:wrap}.knob label{flex-basis:100%}.tools button{font-size:12px}}
    `);
    const panel=dom('section');
    panel.setAttribute('aria-label',t('同局复测','Replay tests'));
    shadow.append(style,panel);
    const bar=dom('div',undefined,'bar'), score=dom('span',undefined,'score');
    bar.append(dom('span',t('同局复测','Same-input tests')),dom('small','LapPatch'));
    const result=dom('div',undefined,'pair'),delta=dom('span',undefined,'tally');
    result.append(score,delta);
    const summary=dom('div',undefined,'muted');
    const knobs=dom('div'),tools=dom('div',undefined,'tools'),proposal=dom('div',undefined,'box');
    const details=dom('div',undefined,'details'),casesMenu=dom('select',undefined,'case');
    const stepper=dom('div',undefined,'step'),rules=dom('div',undefined,'rules');
    const actions=dom('div',undefined,'instruction actions'),metrics=dom('div',undefined,'metrics');
    const buttons=dom('div',undefined,'buttons'),status=dom('div',undefined,'status');
    casesMenu.setAttribute('aria-label',t('场景','Case'));
    status.setAttribute('role','status');
    proposal.setAttribute('aria-live','polite');
    function safely(fn){
      try{ensure();status.textContent='';fn()}
      catch(e){status.textContent=e.message}
    }
    function button(id,text,fn,kind){
      const el=dom('button',text,kind);
      el.type='button';el.dataset.action=id;el.onclick=()=>safely(fn);
      return el;
    }
    const search=button('search',t('寻找方案','Find setting'),find);
    const apply=button('apply',t('用试值重开','Play trial'),()=>{
      if(onTry(copy(trial))!==false)status.textContent=t('已用试值重开。未修改游戏默认值。','Restarted. Game defaults unchanged.');
    },'main');
    const restore=button('restore',t('还原试值','Restore'),()=>update(src.trial,[],cases,focus));
    const unitText=dom('span');
    const prev=button('prior','‹',()=>frame(step-1)),next=button('next','›',()=>frame(step+1));
    prev.setAttribute('aria-label',t('上一步','Previous step'));next.setAttribute('aria-label',t('下一步','Next step'));
    const scrub=dom('input');scrub.type='range';scrub.min='1';scrub.setAttribute('aria-label',t('逐步查看','Inspect step'));
    scrub.oninput=()=>frame(Number(scrub.value));
    stepper.append(unitText,prev,scrub,next);
    casesMenu.onchange=()=>select(casesMenu.value);
    tools.append(search);
    if(onTry)tools.append(apply);
    const discard=button('discard',t('移出此记录','Remove case'),()=>{
      const i=cases.findIndex(c=>c.id===focus);
      if(i>=src.cases.length)update(trial,locked,cases.filter((_,j)=>j!==i));
    });
    const send=(blob,filename)=>{
      const a=dom('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),15000);
    };
    const save=(value,suffix)=>{
      const blob=new Blob([JSON.stringify(value)],{type:'application/json'});
      if(blob.size>32*1024*1024)throw Error(t('记录太大，请缩短测试集。','Use a smaller test suite.'));
      send(blob,src.game+'-'+suffix+'.json');
    };
    const html=globalThis.PlaytestReport?.html;
    const exportReport=(data,baseline,suffix)=>{
      const output=html(data,{frozen:baseline,lang:t('zh','en')});
      send(new Blob([output],{type:'text/html;charset=utf-8'}),src.game+'-'+suffix+'.html');
    };
    buttons.append(restore,discard,button('suite',t('测试集','Suite'),()=>save(config(),'suite')),
      button('runs',t('实测文件','Runs'),()=>save(active,'runs')));
    if(html)buttons.append(button('report',t('交互报告','HTML report'),()=>exportReport(active,frozenData,'report')));
    details.append(casesMenu,dom('div',t('点检查项，查看那一步的输入和数值。','Select a check to inspect its input and values.'),'instruction'),rules,stepper,actions,metrics);

    // A comparison to a frozen run cannot manufacture older observations for
    // new cases. The host can open a separate unfrozen panel for exploration.
    const sweep=dom('details'),eventsMenu=dom('select'),width=dom('select'),seeds=dom('input');
    const batchResult=dom('div',undefined,'batchResult'),choices=dom('div',undefined,'tools');
    seeds.type='text';seeds.inputMode='text';seeds.autocomplete='off';seeds.maxLength=720;
    seeds.placeholder=t('按逗号分隔','Comma separated');
    width.setAttribute('aria-label',t('偏移范围','Offset range'));
    eventsMenu.setAttribute('aria-label',t('要移动的操作','Action to shift'));
    seeds.setAttribute('aria-label',t('随机种子','Seeds'));
    for(const n of [0,1,2,4])width.add(new Option(n?'±'+n+' '+unit:t('只换种子','Seeds only'),n));
    for(const control of [width,eventsMenu,seeds])control.oninput=()=>batchResult.replaceChildren();
    choices.append(width,seeds);
    batchResult.setAttribute('aria-live','polite');
    sweep.append(dom('summary',t('试不同的操作时机和种子','Test timing and seeds')),
      dom('div',t('种子决定开局。只用这个游戏支持的数字，所有检查保持不变。','Use seeds supported by this game. All checks stay fixed.'),'instruction'),
      eventsMenu,choices,button('sweep',t('预览结果','Preview inputs'),preview),batchResult);
    if(!frozenData)details.append(sweep);
    panel.append(bar,result,summary,knobs,tools,proposal,details,buttons);
    if(html)panel.append(dom('div',t('报告包含原始操作和观测值，分享前请检查。','Reports include inputs and observations. Review before sharing.'),'instruction privacy'));
    panel.append(status);
    function rangeMenu(row){
      batchResult.replaceChildren();eventsMenu.replaceChildren();
      eventsMenu.add(new Option(t('整段操作','Entire sequence'),'all'));
      row.events.forEach(([at,verb],i)=>eventsMenu.add(new Option('#'+(i+1)+' · '+unit+' '+at+' · '+label(verb),i+1)));
      eventsMenu.disabled=!row.events.length;
      width.value=row.events.length?'1':'0';width.disabled=!row.events.length;
      seeds.value=String(row.seed);
    }
    function scan(options){
      ensure();
      if(frozenData)throw Error(t('旧版实测没有新操作的数据。','Frozen data cannot be extended.'));
      const batch=R.variants(config(),options);
      const plan=R.plan(batch.suite,{lock:locked});
      const runs=R.simulate(game,plan);
      const report=R.score(plan,runs);
      return {batch,runs,report,coverage:R.coverage(batch,report)};
    }
    function preview(){
      batchResult.replaceChildren();
      const radius=Number(width.value);
      const seedList=seeds.value.trim().split(/[,，\s]+/);
      if(!seedList.every(n=>/^[0-9]+$/.test(n)))throw Error(t('请输入用逗号分开的非负整数。','Enter nonnegative seeds separated by commas.'));
      const event=eventsMenu.value==='all'?'all':Number(eventsMenu.value);
      const result=scan({caseId:focus,event,seeds:seedList.map(Number),
        offsets:Array.from({length:radius*2+1},(_,i)=>i-radius)});
      const {batch,coverage,runs}=result,s=coverage.summary;
      const points=dom('div',undefined,'metrics');
      batchResult.append(dom('strong',t('全部检查通过的局数 ','Replays passed ')+s.passed+'/'+s.count+
        (s.skipped?t(' · 跳过 ',' · skipped ')+s.skipped:'')),points);
      for(const p of coverage.points){
        const entry=dom('div',undefined,'pair'),miss=p.firstLoss||p.firstMiss;
        entry.append(dom('span',p.seed+' / '+(p.offset>0?'+':'')+p.offset),
          dom('span',p.after+'/'+p.count+(miss?' · '+label(miss.id)+' @'+miss.at:' ✓'),miss?'issue':'good'));
        points.append(entry);
      }
      const files=dom('div',undefined,'buttons');
      let combined;
      try{combined=R.extend(config(),batch)}catch{/* Preview and export can work even when the parent suite is full. */}
      const count=combined?combined.cases.length-cases.length:0;
      const merge=button('extend',t('加入复测','Add to suite')+' +'+count,()=>{
        const next=combined.cases[cases.length];
        update(trial,locked,combined.cases,next.id);
        status.textContent=t('已加入，可在场景菜单逐条移出。','Added. Remove individual inputs from the case menu.');
      },'main');
      merge.disabled=!count;
      files.append(merge,button('batch',t('操作集','Batch JSON'),()=>save(batch.suite,'batch')));
      if(html)files.append(button('batch-report',t('本组报告','Batch HTML'),()=>exportReport(runs,null,'batch')));
      if(!combined)batchResult.append(dom('div',t('合并超出上限，可单独导出。','Too many inputs to merge. Export separately.'),'instruction'));
      batchResult.append(files);
      return result.coverage;
    }

    function refreshControls(){
      knobs.replaceChildren();
      for(const [name,value] of Object.entries(trial)){
        const row=dom('div',undefined,'knob');
        const ctl=dom('label'),values=dom('select'),pin=dom('label'),lock=dom('input');
        values.dataset.knob=name;
        ctl.append(dom('span',label(name)+' · '+src.base[name]+' →'),values);
        const range=[...new Set([src.base[name],src.trial[name],...(Object.hasOwn(src.grid,name)?src.grid[name]:[]),value])].sort((x,y)=>x-y);
        for(const n of range)values.add(new Option(n,n,false,n===value));
        lock.type='checkbox';lock.checked=locked.includes(name);
        values.disabled=lock.checked||range.length<2;
        values.onchange=()=>safely(()=>{
          try{update({...trial,[name]:Number(values.value)},locked,cases,focus)}
          catch(e){values.value=String(value);throw e}
        });
        lock.onchange=()=>safely(()=>{
          try{update({...trial,[name]:src.base[name]},lock.checked?[...locked,name]:locked.filter(k=>k!==name),cases,focus)}
          catch(e){lock.checked=locked.includes(name);throw e}
        });
        pin.append(lock,dom('span',t('锁原值','Pin base')));
        row.append(ctl,pin);knobs.append(row);
      }
      search.hidden=!Object.keys(src.grid).length;
      search.disabled=!cases.some(c=>c.role!=='verify');
    }
    function measure(settings,pins,items,search=false){
      const p=R.plan({...src,cases:items,trial:settings},{lock:pins,search});
      const data=R.simulate(game,p);
      return {data,reader:R.review(p,data,frozenData)};
    }
    function update(settings,pins,items,target){
      // Only replace a working session after validating the entire new run.
      const {data,reader}=measure(settings,pins,items);
      trial={...settings};locked=[...pins];cases=items;active=data;view=reader;current=view.at(1);
      const s=current.summary;
      score.textContent=s.before+'/'+s.count+' → '+rate(s);
      delta.textContent='+'+s.gained+t(' 改善',s.gained===1?' gain':' gains')+'  −'+s.lost+t(' 退步',' lost');
      delta.className='tally '+(s.lost?'issue':'good');
      summary.textContent=t('调校 ','Tuning ')+rate(current.tune)+(current.verify.count?' · '+t('验证 ','Verify ')+rate(current.verify):'')+
        (frozenData?t(' · 旧版基准',' · Frozen'):'');
      refreshControls();
      proposal.hidden=true;proposal.replaceChildren();
      casesMenu.replaceChildren();
      for(const c of current.cases)casesMenu.add(new Option(label(c.id)+'  ·  '+rate(c)+(c.role==='verify'?t('  验证','  Verify'):'')+(c.lost?'  −'+c.lost:''),c.id));
      select(target||current.firstLoss?.case||cases[0].id);
    }
    function select(id){
      focus=id;casesMenu.value=id;
      if(!frozenData)rangeMenu(cases.find(row=>row.id===id));
      const rows=current.rows.filter(r=>r.case===id);
      discard.hidden=cases.findIndex(c=>c.id===id)<src.cases.length;
      rules.replaceChildren();
      for(const r of rows){
        const el=button('check',undefined,()=>frame(r.at),'rule');
        el.dataset.at=String(r.at);
        const marker=r.was?(r.now?'✓':'−'):(r.now?'+':'×');
        el.append(dom('span',marker+'  '+label(r.id)+' · '+r.at),dom('span',show(r.before)+' → '+show(r.after)));
        el.classList.add(r.now?'good':'issue');
        el.title=label(r.metric)+' '+r.op+' '+r.value+(r.tolerance!==undefined?' ± '+r.tolerance:'');
        rules.append(el);
      }
      const primary=rows.find(r=>r.was&&!r.now)||rows.find(r=>r.was!==r.now)||rows[0];
      frame(primary.at);
      const chosen=rules.querySelector('.chosen');
      if(chosen)rules.scrollTop=chosen.getBoundingClientRect().top-rules.getBoundingClientRect().top+rules.scrollTop;
    }
    function frame(at){
      const i=cases.findIndex(c=>c.id===focus),end=cases[i].steps;
      step=Math.max(1,Math.min(end,at));
      scrub.max=end;scrub.value=step;prev.disabled=step===1;next.disabled=step===end;
      unitText.textContent=unit+' '+step+' / '+end;
      for(const el of rules.children)el.classList.toggle('chosen',Number(el.dataset.at)===step);
      const observed=view.frame(1,i,step);
      actions.textContent=observed.actions.map(e=>label(e[1])+(e.length>2?' '+JSON.stringify(e[2]):'')).join(' · ')||t('这一步没有输入','No input on this step');
      metrics.replaceChildren();
      const a=observed.before,b=observed.after;
      const names=[...new Set([...Object.keys(a),...Object.keys(b)])];
      const changed=k=>a[k]!==b[k]||Object.hasOwn(a,k)!==Object.hasOwn(b,k);
      names.sort((x,y)=>Number(changed(y))-Number(changed(x)));
      for(const k of names){
        const row=dom('div',undefined,'pair'+(changed(k)?' changed':''));
        const printable=o=>Object.hasOwn(o,k)?show(o[k]):'—';
        row.append(dom('span',label(k)),dom('span',changed(k)?printable(a)+' → '+printable(b):printable(a)));
        metrics.append(row);
      }
      metrics.scrollTop=0;
    }
    function find(){
      const {data,reader}=measure(trial,locked,cases,true);
      const {best,tested}=reader.at(1).search;
      active=data;proposal.replaceChildren();proposal.hidden=false;
      if(!best){proposal.textContent=t('没有保住原有调校结果的组合。','No setting preserved the tuning checks.');return}
      proposal.append(dom('strong',settings(best.params)),
        dom('div',tested+t(' 组 · 调校 ',' settings · tune ')+rate(best.tune)+(best.verify.count?' · '+t('验证 ','verify ')+rate(best.verify):''),'muted'));
      if(best.summary.lost)proposal.append(dom('div',t('验证出现退步，保留当前试值。','Rejected on verification. Trial kept.'),'issue'));
      else if(Object.keys(trial).every(k=>trial[k]===best.params[k]))proposal.append(dom('div',t('和当前试值相同。','Already selected.')));
      else proposal.append(button('use',t('填入建议值','Use suggestion'),()=>update(best.params,locked,cases,focus)));
    }
    update(trial,locked,cases);
    host.append(place);
    select(focus); // The check list can scroll to its first change after layout.
    return {
      suite(){ensure();return copy(config())},
      runs(){ensure();return copy(active)},
      scan,
      preview({caseId=focus,event='all',radius=1,seeds:sample}={}){
        ensure();
        if(frozenData)throw Error(t('旧版实测没有新操作的数据。','Frozen data cannot be extended.'));
        const row=cases.find(c=>c.id===caseId);
        if(!row||![0,1,2,4].includes(radius)||(!row.events.length&&radius!==0)||
          !(event==='all'||Number.isInteger(event)&&event>=1&&event<=row.events.length)||
          (sample!==undefined&&(!Array.isArray(sample)||!sample.length||sample.some(n=>!Number.isSafeInteger(n)))))
          throw Error('Invalid case, event, radius or seeds');
        select(row.id);width.value=String(radius);eventsMenu.value=String(event);
        if(sample)seeds.value=sample.join(',');
        sweep.open=true;const result=preview();
        sweep.scrollIntoView({block:'nearest'});
        return result;
      },
      addCase(recording,observed,liveParams=trial){
        ensure();
        if(frozenData)throw Error(t('旧版基准要求原有操作完全一致。','Frozen comparisons require unchanged cases.'));
        const c=R.preserveRole(config(),copy(R.validateCase(recording)));
        if(!c)throw Error(t('这条路线已用于调校，请换一条独立操作验证。','This input already tunes the game. Reserve a different input for verification.'));
        R.validate({...config(),cases:[...cases,c]});
        if(observed!==undefined){
          const livePlan=R.plan({...src,trial:liveParams,cases:[c]});
          const end=R.trace(game,livePlan.suite.trial,c).at(-1);
          if(!observed||Object.keys(observed).length!==Object.keys(end).length||
              !Object.keys(end).every(k=>Object.hasOwn(observed,k)&&observed[k]===end[k]))
            throw Error(t('现场和回放结果不同，请核对启动设置。','Live result differs from replay. Check startup settings.'));
        }
        update(trial,locked,[...cases,c],c.id);
        status.textContent=c.role==='verify'?t('已加入独立验证，未用于调参。','Added to verification only.'):t('已加入这局操作。','Recording added.');
      },
      destroy(){destroyed=true;place.remove()}
    };
  };
})(globalThis.Playtest);
