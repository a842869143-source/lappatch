// Tools for a local workshop. No remote state, executable imports or game-specific file paths.
(function(root){
  'use strict';
  const R=root.Playtest,N=root.LapNotebook;
  function issue(t,code){
    const pair={
      conflict:['另一个标签页更新了草稿。这一页已暂停自动保存。','Another tab updated the draft. Autosave paused here.'],
      changed:['项目的启动设置或测试集有更新。已打开新版本，旧草稿仍可手动恢复。','Project defaults or tests changed. The new version is active. The old draft can still be restored.'],
      quota:['本地空间不足，记录仍在此页。请导出 JSON。','Storage full. Export JSON before leaving this page.'],
      incompatible:['记录与当前版本不匹配。原文件已保留。','This record is incompatible. It has been left intact.'],
      title:['为方案起一个 1 到 48 字的名字。','Give the setup a name of 1 to 48 characters.'],
      full:['已存满 12 份。先导出或移除旧记录。','All 12 slots are full. Export or remove an earlier save.'],
      missing:['这份记录已移除。','This save has already been removed.']
    }[code]||['浏览器不允许本地保存。仍可导出文件。','Local storage is unavailable. You can still export a file.'];
    return t(...pair);
  }
  function library(ctx,focus){
    const {$,t,esc,action,show,tip,download,knobsString,name,book,defaults,snapshot,applyState,baseline,refreshStatus}=ctx;
    const current=snapshot(),heading=ctx.gameTitle(name);
    const asSuite=data=>({...data.suite,trial:data.selected});
    const note=t('保存在当前浏览器。仅含本游戏的操作、参数和进度。','Saved in this browser. Contains inputs, settings and progress for this game.');
    const count=n=>n+t(' 组操作',n===1?' case':' cases');
    const file=data=>download(name+'-suite.json',asSuite(data));
    let message='',draftTitle='';
    function display(){
      let items=[],available=book.available;
      if(available){
        try{items=book.list()}catch{available=false;message=issue(t,'incompatible')}
      }
      const suggested=heading+' · '+(items.length+1);
      show(t('本地记录','Local saves')+' · '+heading,`
        <p>${note}</p>
        <div class="savePreview"><b>${esc(knobsString(current.selected))}</b><span>${count(current.suite.cases.length)}</span></div>
        <div class="get">${action('demoReset','undo',t('恢复初始示例','Reset demo'),'plain')}
          ${action('backup','download',t('导出当前测试集','Export suite'),'plain')}</div>
        ${available?`<form id="nameSetup" class="field">
          <input type="text" maxlength="48" autocomplete="off" id="setupTitle" value="${esc(draftTitle||suggested)}" aria-label="${t('方案名','Setup name')}">
          <button class="primary" id="saveSetup">${ctx.icon('save')}${t('保存方案','Save setup')}</button>
        </form>
        <div class="get autoLine"><label><input type="checkbox" id="autosave" ${book.enabled?'checked':''}>${t('自动续接上次进度','Resume edits automatically')}</label><small>${t('导入的文件除外','Excludes imported files')}</small></div>
        <div id="draftActions"></div>`:''}
        <p id="noteError" role="status">${esc(message||(!available?issue(t,'unavailable'):ctx.warning?issue(t,ctx.warning):''))}</p>
        <div class="stored">${items.map((item,i)=>{
          if(item.invalid)return `<div><span>${issue(t,'incompatible')}</span>${item.id?action('remove'+i,'remove',t('移除','Remove'),'only'):''}</div>`;
          const data=item.data;
          return `<article><div class="savedName"><b>${esc(item.title)}</b><small>${new Date(item.date).toLocaleString(ctx.lang(),{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</small></div>
            <p>${esc(knobsString(data.selected))} · ${count(data.suite.cases.length)}</p>
            <div class="savedActions">
            ${action('restore'+i,'left',t('恢复方案','Restore'),'soft')}
            ${action('asBase'+i,'compare',t('用作基准','As baseline'),'plain')}
            <span class="grow"></span>${action('copy'+i,'download',t('导出测试集','Export suite'),'only')}
            ${action('remove'+i,'remove',t('移除','Remove'),'only')}</div></article>`;
        }).join('')}</div>
        ${available?`<p>${items.length} / 12 · ${t('「用作基准」只替换比较参数，保留当前操作。','As baseline keeps the current inputs and changes only the reference settings.')}</p>`:''}`,'savesPanel');
      const close=()=>$('modal').close();
      const guard=fn=>{
        try{fn()}catch(error){
          if(['conflict','changed','incompatible'].includes(error.message)){
            refreshStatus(error.message);message='';display();
          }else $('noteError').textContent=issue(t,error.message);
        }
      };
      function confirm(text,label,fn){
        const bar=$('draftActions');
        bar.innerHTML=`<p>${esc(text)}</p>${action('allow','check',label,'primary')}${action('cancel','close',t('取消','Cancel'),'plain')}`;
        $('allow').onclick=()=>guard(fn);$('cancel').onclick=display;
        $('cancel').focus();
      }
      $('demoReset').onclick=()=>{
        close();applyState(defaults());tip(t('初始示例已恢复，可撤销。','Demo restored. You can undo this.'));
      };
      $('backup').onclick=()=>file(current);
      if(!available)return;
      $('nameSetup').onsubmit=e=>{
        e.preventDefault();
        guard(()=>{
          book.save(current,$('setupTitle').value);draftTitle='';
          message=t('已存为独立方案。','Saved as a separate setup.');display();
        });
      };
      $('setupTitle').oninput=e=>{draftTitle=e.target.value};
      $('autosave').onchange=e=>{
        const on=e.target.checked;
        e.target.checked=!on;
        if(on)guard(()=>{
          book.toggle(true);book.autosave(current);refreshStatus();message='';display();
        });
        else confirm(t('关闭并清除此游戏的自动草稿？手动保存的方案会保留。','Turn off autosave and clear this game’s draft? Named saves will stay.'),
          t('关闭自动保存','Turn off'),()=>{book.toggle(false);refreshStatus();message='';display()});
      };
      if(ctx.warning==='conflict'){
        $('draftActions').innerHTML=action('resume','redo',t('载入另一页的进度','Load other tab’s draft'),'soft');
        $('resume').onclick=()=>guard(()=>{
          const fresh=book.resume();
          refreshStatus();
          if(fresh){close();applyState(fresh,false)}else{message=t('另一页已清空草稿。','The draft was cleared in another tab.');display()}
        });
      }
      if(ctx.warning==='changed'){
        $('draftActions').innerHTML=action('loadPrevious','undo',t('恢复旧草稿','Load older draft'),'soft')+action('newDraft','save',t('改用当前版本','Keep this version'),'plain');
        $('loadPrevious').onclick=()=>guard(()=>{
          const prior=book.resume(true);
          if(prior){close();refreshStatus();applyState(prior)}
        });
        $('newDraft').onclick=()=>confirm(t('用当前版本替换旧草稿？','Replace the previous draft with this version?'),t('替换','Replace'),()=>{
          book.replaceDraft(current);refreshStatus();display();
        });
      }
      if(ctx.warning==='incompatible'){
        $('draftActions').innerHTML=action('clearDraft','remove',t('清除不兼容的草稿','Clear incompatible draft'),'plain');
        $('clearDraft').onclick=()=>confirm(t('只删除当前游戏的自动草稿。','Delete only the automatic draft of this game.'),t('清除草稿','Clear draft'),()=>{
          book.clearDraft();refreshStatus();display();
        });
      }
      items.forEach((item,i)=>{
        if($('remove'+i))$('remove'+i).onclick=()=>confirm(t('永久移除这份本地方案？','Permanently remove this local setup?')+' '+(item.title||''),t('移除','Remove'),()=>{
          book.remove(item.id);message='';display();
        });
        if(item.invalid)return;
        $('restore'+i).onclick=()=>{close();applyState(item.data);tip(t('方案已恢复，可撤销。','Restored. Undo is available.'))};
        $('asBase'+i).onclick=()=>baseline(item.data.selected);
        $('copy'+i).onclick=()=>file(item.data);
      });
    }
    display();
    if(focus&&$('setupTitle')){$('setupTitle').focus();$('setupTitle').select()}
  }
  function commands(ctx){
    const {$,t,show,icon,gameTag,gameTitle}=ctx;
    const actions=[];
    function add(title,symbol,run,shortcut='',id=''){
      actions.push({title,symbol,run,shortcut,id});
    }
    if(!ctx.starter)add(t('上手练习','Guided tests'),'scope',ctx.lessons);
    for(const id of ctx.allGames())add(gameTitle(id)+' · '+gameTag(id),'pad',()=>{
      if(Object.hasOwn(root.ArcadeGames,id)){if(ctx.name!==id)ctx.load(id)}
      else ctx.guest(id);
    },'',id);
    if(!$('practice').hidden)add(t('挑战 · 第二枪','Second shot challenge'),'scope',ctx.challengeRound);
    if(!ctx.starter)add(t('塔防挑战 · 冰潮协防','Tower defense · Ice timing challenge'),'scope',()=>ctx.guest('beacon',true));
    add(t('我的游戏 · 接入或从零开始','Connect or build a game'),'code',()=>ctx.connect(false));
    add(t('自己玩 · 录制操作','Play and record'),'pad',()=>$('drive').click(),'R');
    if(!$('fork').disabled)add(t('从这里接手','Take over from here'),'branch',()=>$('fork').click());
    if(!$('scan').disabled)add(t('测容错 · 换一手','Test timing or alternate moves'),'scope',()=>ctx.experiment(false));
    add(t('改前改后同屏比较','Compare side by side'),'compare',()=>$('split').click());
    add(t('寻找更好的参数','Find a better setting'),'tune',ctx.search);
    add(t('本地记录 · 保存方案','Local saves and setups'),'library',()=>ctx.library(true),'Ctrl S');
    add(t('打开测试文件','Open test file'),'file',()=>$('input').click());
    add(t('导出项目 · 报告和测试集','Export project, report or suite'),'download',ctx.exportPanel);
    add(t('让 Codex 改游戏','Ask Codex to edit'),'code',()=>ctx.connect(true));
    show(t('游戏与工具','Games & tools'),`
      <div class="field">${icon('grid')}<input id="commandText" autocomplete="off" aria-label="${t('搜索命令','Search commands')}" placeholder="${t('输入游戏或工具名称…','Search games and tools…')}"></div>
      <div class="hits" id="hits"></div>`,'palette');
    let cursor=0,shown=[];
    const box=$('commandText'),results=$('hits');
    function choose(index){
      const entry=shown[index];if(!entry)return;
      $('modal').close();entry.run();
    }
    function mark(){
      results.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('activeHit',i===cursor));
      results.children[cursor]?.scrollIntoView({block:'nearest'});
    }
    function filter(){
      const q=box.value.trim().toLowerCase();
      shown=actions.filter(item=>(item.title+' '+item.id+' '+item.shortcut).toLowerCase().includes(q));
      cursor=0;
      results.innerHTML=shown.map(item=>`<button>${item.id&&root.Cartridges?root.Cartridges.art(item.id,'picker'):icon(item.symbol)}<span>${item.title}</span>${item.shortcut?`<kbd>${item.shortcut}</kbd>`:''}</button>`).join('')||
        `<p>${t('没找到。试试“导出”或游戏名。','No results. Try a game name or “export”.')}</p>`;
      results.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>choose(i));
      mark();
    }
    box.oninput=filter;
    box.onkeydown=e=>{
      if(e.key==='Enter'){e.preventDefault();choose(cursor)}
      if(['ArrowDown','ArrowUp'].includes(e.key)&&shown.length){
        e.preventDefault();cursor=(cursor+(e.key==='ArrowDown'?1:-1)+shown.length)%shown.length;mark();
      }
    };
    filter();box.focus();
  }
  // Compare real outcomes for neighboring inputs, not a proxy such as distance
  // to a target frame. Original traces, rules and held-out roles stay untouched.
  function experiment(ctx,practice){
    const {$,t,esc,show,icon,action,tip,name,g,info,caseLabel,local,appUnit,applyState,snapshot}=ctx;
    const original=snapshot(),timed=!!original.suite.clock.hz;
    const reference={cooldown:8,drain:20};
    const input=practice?{...g.suite,base:reference,trial:reference}:{...original.suite,trial:original.selected};
    const index=practice?input.cases.findIndex(c=>c.id==='burst'):original.caseIndex;
    const row=input.cases[index],offset=n=>(n>0?'+':'')+n;
    if(!row||!row.events.length)return;
    let step=practice?1:row.events.findIndex(e=>e[0]>=original.frame);
    if(step<0)step=row.events.length-1;
    let radius=2,selected=-1;
    const key=e=>local(info.keys[e[1]==='jump'?0:e[1]==='flip'||e[1]==='pulse'?e[2]:['slash','guard','mend'].indexOf(e[1])]||[e[1],e[1]]);
    const label=(e,i)=>'#'+(i+1)+' · '+appUnit()+' '+e[0]+' · '+key(e);
    const slide=practice?t('第二枪能早两帧吗？','Can you fire two frames early?'):
      (timed?t('测按键容错','Test input timing'):t('换一手','Try another move'))+' · '+caseLabel(index);
    const first=practice?R.run(g,input).summary:null;
    show(slide,`
      ${practice?`<div class="lesson"><div><small>${t('原测试','Original checks')}</small><strong id="originalScore">${first.after}/${first.count}</strong></div>
        <p>${t('原来的三连射每隔 8 帧开火。只挪动第二枪，看看早按和晚按会漏掉哪一发。','The original burst fires every eight frames. Move only shot two and see which timings still clear the wave.')}</p></div>
        <div class="controls lessonControls"><b>${t('射击间隔','Shot delay')}</b>
        ${[8,7,6].map(n=>`<button class="soft" data-delay="${n}" aria-pressed="${n===8}">${n}${t(' 帧','f')}</button>`).join('')}</div>`:
      `<p>${timed?t('只调整选中操作的时间。种子、后续输入和验收条件保持不变。','Only the chosen input moves. The seed, later inputs and checks stay fixed.'):
        t('只替换选中的这一步，沿用原来的后续操作和判定条件。','Replace one action. Keep the rest of the sequence and all checks.')}</p>
        <div class="inputs chooseMove"><select id="moveIndex" aria-label="${t('选择操作','Pick action')}">
        ${row.events.map((e,i)=>`<option value="${i}">${esc(label(e,i))}</option>`).join('')}
        ${timed&&row.events.length>1?`<option value="-1">${t('整段平移','Shift whole sequence')}</option>`:''}</select>
        ${timed?`<select id="radius" aria-label="${t('前后范围','Timing range')}">${[2,4,8,12].map(n=>`<option value="${n}">±${n} ${t('帧','frames')}</option>`).join('')}</select>`:''}</div>`}
      <div id="scanResult" aria-live="polite"></div><div id="scanActions"></div>`,'rangePanel');
    if(!practice){
      $('moveIndex').value=step;
      $('moveIndex').onchange=e=>{step=Number(e.target.value);selected=-1;calculate()};
      if(timed)$('radius').onchange=e=>{radius=Number(e.target.value);selected=-1;calculate()};
    }
    for(const button of $('modal').querySelectorAll('[data-delay]'))button.onclick=()=>{
      for(const b of $('modal').querySelectorAll('[data-delay]'))b.setAttribute('aria-pressed',String(button===b));
      calculate(+button.dataset.delay);
    };
    function calculate(delay=8){
      $('scanActions').innerHTML='';
      try{render(delay)}catch(err){
        $('scanResult').innerHTML=`<p class="lost">${esc(err.message)}</p><p>${t('试试更小的范围或更短的操作。原记录未改变。','Try a narrower range or a shorter replay. The original is unchanged.')}</p>`;
      }
    }
    function render(delay){
      const source=practice?{...input,trial:{...reference,cooldown:delay}}:input;
      const offsets=Array.from({length:2*radius+1},(_,i)=>i-radius);
      const options=name==='duel'?[['slash'],['guard'],['mend']]:[0,1,2,3].map(i=>['flip',i]);
      const axis={caseId:row.id,event:step<0?'all':step+1,offsets};
      const batch=timed?R.variants(source,axis):null;
      const sample=timed?batch.suite:N.choices(source,index,step,options);
      const report=R.run(g,sample);
      const collection=timed?R.coverage(batch,report):null;
      const results=report.cases.map((c,i)=>{
        const r=sample.cases[i];
        const checks=report.rows.filter(x=>x.case===r.id);
        const fail=checks.find(x=>x.was&&!x.now)||checks.find(x=>!x.now);
        const point=collection?.points[i];
        const description=timed?offset(point.offset):key(r.events[step]);
        return {r,c,fail,point,description,checks,passed:c.after===c.count};
      });
      const passed=results.filter(d=>d.passed).length,total=results.length;
      if(selected<0||selected>=total)selected=Math.max(0,results.findIndex(d=>!d.passed));
      const fmt=(x,y)=>x+'/'+y;
      const baseline=results.filter(d=>d.c.before===d.c.count).length;
      const hint=practice?
        (passed===total?t('都能命中。现在把这 5 个时机加入复测，再检查电量和下一波。','All hit. Add these timings to check energy and the next wave too.'):
          t('第二枪提前会挤掉第一段间隔，推迟会挤掉下一段。试着再缩短 1 帧。','An early shot shortens the first gap, a late one shortens the second. Try one frame less.')):
        row.role==='verify'?t('这是独立验证场景。新操作也只用于验证。','These inputs stay in verification and never select a setting.'):
          t('每格代表一局。点开看哪条规则没过。','Each tile is one replay. Select it to inspect the checks.');
      const skipped=collection?.skipped||[];
      const duplicates=timed?0:options.length-sample.cases.length;
      const ranges=collection?.windows.filter(w=>w.passed).map(w=>offset(w.from)+(w.to===w.from?'':' … '+offset(w.to))).join(' / ');
      $('scanResult').innerHTML=`<div class="scanHeading"><strong>${timed?t('通过时机','Timings passed'):t('通过走法','Moves passed')}</strong>
        <span class="grow"></span>${fmt(baseline,total)}${icon('arrow')}<b id="scanTotal">${fmt(passed,total)}</b></div>
        <div class="tiles ${timed?'':'moves'}" id="tiles">${results.map((d,i)=>`<button data-tile="${i}" class="${d.passed?'pass':d.c.lost?'missed':'blocked'}">
        <span>${esc(d.description)}</span><strong>${d.passed?icon('check'):d.c.lost?'−':'×'}</strong><small>${fmt(d.c.after,d.c.count)}</small></button>`).join('')}</div>
        ${ranges?`<p class="rangeNote">${t('本次通过的偏移','Passing offsets')}　${ranges} ${t('帧','frames')}</p>`:''}
        ${duplicates?`<p>${t('已跳过与调校完全相同的验证操作','Verification inputs already used for tuning were skipped')} · ${duplicates}</p>`:''}
        ${skipped.length?`<p>${t('跳过越界、乱序或保留的输入','Out of range, out of order or reserved')} · ${skipped.map(s=>offset(s.offset)).join(', ')}</p>`:''}
        <div id="spot"></div><p>${hint}</p>`;
      function merge(one){
        if(timed)return R.extend(source,one?R.variants(source,{...axis,offsets:[results[selected].point.offset]}):batch);
        const add=one?[sample.cases[selected]]:sample.cases;
        return R.validate({...source,cases:source.cases.concat(add.filter(row=>!source.cases.some(c=>R.equivalent(c,row))))});
      }
      let combined;
      try{combined=merge(false)}catch{/* May exceed the 64-case limit. Offer the selected input instead. */}
      const diff=combined?combined.cases.length-source.cases.length:0;
      const totalResult=practice?R.run(g,combined):null;
      $('scanActions').innerHTML=`
        ${practice?`<div class="merged"><b>${t('合并后','Combined checks')} · <span id="combined">${fmt(totalResult.summary.after,totalResult.summary.count)}</span></b>
        <span>${t('独立验证','Verification')} ${fmt(totalResult.verify.after,totalResult.verify.count)} · ${t('新增退步','Lost')} ${totalResult.summary.lost}</span></div>
        <p>${t('应用后将切换到本练习的 7 组操作。可撤销。','Apply to switch to this exercise’s seven replays. Undo restores your session.')}</p>`:
        !combined?`<p>${t('超过 64 组上限。试试只加入选中项，或导出单独复测。','Suite would exceed 64 cases. Add one input or export separately.')}</p>`:''}
        <div class="batchActions">
        ${practice&&passed!==total?action('bestAttempt','tune',t('找出合适的间隔','Find a delay'),'primary'):''}
        ${action('addAll','check',practice?t('应用并复测','Apply & retest'):(diff?t('加入复测','Add to suite')+' +'+diff:t('无新操作','No new inputs')),practice&&passed!==total?'soft':'primary')}
        ${!practice?action('addOne','branch',t('只加选中项','Add selected'),'soft'):''}
        ${action('batchFile','download',t('导出这组操作','Export batch'),'only')}</div>`;
      const use=merged=>{
        const next=merged.cases.findIndex(c=>R.equivalent(c,results[selected].r));
        const cursor=next>=0?next:Math.min(source.cases.length,merged.cases.length-1);
        const at=results[selected].fail?.at??merged.cases[cursor].checks[0].at;
        $('modal').close();
        applyState({...original,suite:merged,selected:{...source.trial},lock:practice?[]:original.lock,caseIndex:cursor,frame:Math.min(merged.cases[cursor].steps,at),viewTrial:true,split:false,temporary:practice?false:original.temporary});
        tip(t('已合并并复测。可撤销。','Merged and retested. Undo is available.'));
      };
      if($('bestAttempt'))$('bestAttempt').onclick=()=>{
        const winner=R.run(g,combined,{search:true,lock:['drain']}).search.best;
        if(winner&&!winner.summary.lost)$('modal').querySelector('[data-delay="'+winner.params.cooldown+'"]')?.click();
      };
      $('addAll').disabled=!diff;
      $('addAll').onclick=()=>use(combined);
      $('batchFile').onclick=()=>ctx.download(name+'-batch.json',sample);
      function choose(i){
        selected=i;
        for(const tile of $('tiles').children)tile.setAttribute('aria-pressed',String(+tile.dataset.tile===i));
        const {r,checks}=results[i];
        const event=r.events[Math.max(0,step)];
        $('spot').innerHTML=`<b>${esc(label(event,Math.max(0,step)))} · ${r.role==='verify'?t('验证','Verify'):t('调校','Tune')}</b>
          ${checks.map(x=>`<div class="observed"><span>${appUnit()} ${x.at} · ${esc(x.metric)} ${esc(({gte:'≥',lte:'≤',eq:'=',near:'≈'})[x.op])} ${esc(x.value)}${x.op==='near'?' ± '+esc(x.tolerance):''}</span><span class="grow"></span>
          ${esc(x.before)} ${icon('arrow')} <strong class="${x.now?'gain':'lost'}">${esc(x.after)} ${x.now?'✓':'×'}</strong></div>`).join('')}`;
        if($('addOne')){
          let single;
          try{single=merge(true)}catch{}
          $('addOne').disabled=!single||single.cases.length===source.cases.length;
          $('addOne').onclick=()=>use(single);
        }
      }
      for(const tile of $('tiles').children)tile.onclick=()=>choose(+tile.dataset.tile);
      choose(selected);
    }
    calculate();
  }
  root.LapBench={issue,commands,library,experiment};
})(globalThis);
