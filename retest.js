// A saved lap is an explicit baseline. Inspecting or tuning never changes it.
(() => {
  'use strict';
  const S=LapSet, P=Pit, L=Lap;
  const $=id=>document.getElementById(id);
  function create({t,icon,current,show,inspect,openTab,openLink,tune,warn,reveal}) {
    const store=Lab.library();
    let personal=store.items.length>0, undo=null, selected=null, priorGroup;
    const group=()=>personal?store.items:S.examples;
    const num=i=>String(i+1).padStart(2,'0');
    const gateName=i=>t('第 '+(i+1)+' 门','Gate '+(i+1));
    const lapName=i=>Lab.lapLabel(i,personal,t(true,false));
    const report=()=>Lab.report(group(),current().item.params,t(true,false));
    function signals(item) {
      // A compact view of actual holds makes otherwise anonymous saves
      // recognizable. Left is above the center line, right below it.
      const input=P.release(L.unpack(item.base),item.cut);
      const spans=[];
      for(let start=0;start<input.length;){
        let end=start+1;
        while(end<input.length&&input[end]===input[start])end++;
        if(input[start])spans.push(`<rect x="${start}" y="${input[start]<0?0:27}" width="${end-start}" height="20" rx="3"/>`);
        start=end;
      }
      return `<svg class="signature" viewBox="0 0 480 47" aria-hidden="true"><path d="M0 23H480"/>${spans.join('')}</svg>`;
    }
    const stateText=()=>({
      local:t('保存在此浏览器。','Saved in this browser.'),
      memory:t('浏览器未能写入。仅本页可用，请导出 JSON。','Storage unavailable. Export JSON before leaving.'),
      unreadable:t('原存档无法读取，未覆盖。新记录请导出 JSON。','Stored data unreadable. Left intact. Export this session as JSON.'),
      changed:t('另一页面改过存档。本页未覆盖它，请先导出 JSON。','Another tab changed storage. Export this session as JSON before reloading.')
    })[store.state];
    const remember=(item,i)=>{selected={item,i}};
    function displaySaved(value) {
      const n=store.items.length;
      $('setNotice').textContent=value;
      $('setNotice').classList.toggle('caution',personal&&store.state!=='local');
      $('mine').textContent=t('我的 ','Mine ')+n;
    }
    function pin() {
      const {item,manual}=current();
      if(manual)return;
      const result=store.add([item]);
      if(result==='full'){library(t('已存满 8 局，请先移除一局。','All 8 slots are full. Remove a lap first.'));return}
      personal=true;undo=null;
      openTab();
      const i=store.items.findIndex(x=>Lab.sameTake(x,item));
      const text=(result==='duplicate'?t('已在回放库 ','Already saved '):t('已保存 ','Saved '))+num(i)+' · '+stateText();
      displaySaved(text);
      warn(text);
    }
    $('pinLap').onclick=pin;
    function updatePin() {
      const {manual,item}=current();
      $('pinLap').hidden=manual;
      if(manual)return;
      const saved=store.items.some(x=>Lab.sameTake(x,item));
      const btn=$('pinLap');
      btn.classList.toggle('pinned',saved);
      btn.querySelector('span').textContent=saved?t('已保存','Saved'):t('保存本局','Save lap');
      btn.title=saved?t('在复测中查看这局','View in Retest'):t('保存本局按键与调校到浏览器','Save these inputs and setup in this browser');
      btn.setAttribute('aria-label',btn.title);
    }

    // The two editable numbers are shared with Tune. Never quantize the
    // underlying millisecond values to the physical size of the range input.
    for(const k of ['turn','coast']){
      const [min,max]=L.limits[k];
      const box=document.createElement('div');
      box.innerHTML=`<label for="test-${k}"></label><div class="dial">
        <button>${icon('less')}</button><input id="test-${k}" type="number" min="${min}" max="${max}" inputmode="numeric"><button>${icon('more')}</button></div>`;
      $('caseDial').append(box);
      const input=$('test-'+k);
      const set=n=>{
        const p=current().item.params;
        if(!Number.isInteger(n)||n<min||n>max){
          warn(t('请输入 ','Enter ')+min+'–'+max+' ms');
          input.value=p[k];return;
        }
        if(n!==p[k]){undo=null;tune({...p,[k]:n})}
      };
      input.onchange=()=>set(input.valueAsNumber);
      input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
      box.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>set(current().item.params[k]+(i?1:-1)));
    }
    function updateDials(params){
      for(const k of ['turn','coast']){
        const input=$('test-'+k),box=input.parentElement.parentElement;
        const label=k==='turn'?t('起转','Turn'):t('松手','Coast');
        box.querySelector('label').textContent=label+' (ms)';
        input.value=params[k];
        box.querySelectorAll('button').forEach((b,i)=>{
          const msg=label+(i?' +1':' −1')+' ms';
          b.title=msg;b.setAttribute('aria-label',msg);
          b.disabled=params[k]===L.limits[k][i];
        });
      }
    }
    function diffButton(kind,count){
      const positive=kind==='gain';
      const label=positive?t('救回 '+count+' 门',count+' gained'):t('丢掉 '+count+' 门',count+' lost');
      const text=icon(positive?'check':'cross')+label;
      if(!count)return '<span>'+text+'</span>';
      const action=positive?t('定位救回的门','Show next gain'):t('定位丢掉的门','Show next loss');
      return `<button data-diff="${kind}" class="${kind}" aria-label="${label} · ${action}" title="${action}">${text}${icon('arrow')}</button>`;
    }
    function render(){
      updatePin();
      if($('checks').hidden)return;
      const {item:now,playing}=current(),p=now.params;
      const list=group();
      const {rows,before,after,gained,lost,total}=S.evaluate(list,p);
      const score=$('caseScore'),grid=$('caseGrid');
      $('examples').textContent=t('示例 3','Examples 3');
      $('examples').setAttribute('aria-pressed',!personal);
      $('mine').setAttribute('aria-pressed',personal);
      displaySaved(personal?stateText():t('三组构造按键，以 C 为基准。','Three fixtures against setup C.'));
      updateDials(p);
      $('findTune').disabled=!total;
      $('tally').hidden=!total;
      const back=undo&&P.same(p,undo.to);
      $('undoSearch').hidden=!back;
      if(back)$('undoSearch').textContent=t('撤销','Undo');
      $('caseDial').hidden=$('findTune').hidden=$('caseInfo').hidden=!total;
      if(!total){
        score.hidden=true;
        grid.innerHTML=`<div class="emptySet">${icon('pin')}<h3>${t('保存第一局回放','Save your first lap')}</h3>
          <p>${t('留下按键和当时的调校。下一次改车，这局会自动复测。','Keep your inputs and original setup. Every edit will retest this lap.')}</p>
          <button id="saveFirst" class="paper">${t('保存本局','Save this lap')}</button></div>`;
        $('saveFirst').onclick=pin;
        return;
      }
      score.hidden=false;
      const activeDiff=score.contains(document.activeElement)?document.activeElement.dataset.diff:null;
      score.innerHTML=`<div class="caseNumbers"><span>${t('过门总数','Gates cleared')}</span><div><b>${before}<small>/${total}</small></b>${icon('arrow')}<strong>${after}<small>/${total}</small></strong></div></div>
        <div class="diffs">${diffButton('gain',gained)}${diffButton('loss',lost)}</div>`;
      if(activeDiff)score.querySelector('[data-diff="'+activeDiff+'"]')?.focus({preventScroll:true});
      const scroll=grid.scrollTop, focused=grid.contains(document.activeElement)?document.activeElement:null;
      const focus=focused?.dataset.cell, nameFocus=focused?.dataset.lap;
      grid.classList.toggle('shortSet',list.length<=3);
      let activeText='';
      const content=rows.map(({before,after,gained,lost},i)=>{
        const item=list[i],name=lapName(i);
        const cells=L.gates.map(({frame},j)=>{
          const up=gained.includes(j), down=lost.includes(j), hit=after.hits[j];
          const result=up?t('救回','Gained'):down?t('丢门','Lost'):hit?t('都通过','Both pass'):t('都漏门','Both miss');
          const detail=gateName(j)+' · '+result+' · '+Lab.percent(before.offsets[j])+' → '+Lab.percent(after.offsets[j]);
          const isActive=!playing&&selected&&Lab.sameTake(selected.item,item)&&selected.i===j&&
            now.base===item.base&&now.cut===item.cut&&now.frame===frame;
          if(isActive){
            const label=t('第 '+frame+' 帧','Frame '+frame);
            activeText=`<b>${name} · ${gateName(j)} · ${label}</b><span class="${up?'gain':down?'loss':''}">${result}</span>
              <span>${t('门心偏差','Gate offset')} ${Lab.percent(before.offsets[j])} → ${Lab.percent(after.offsets[j])} · ${t('上限','limit')} 28%</span>`;
          }
          return `<button data-cell="${i}-${j}" aria-label="${name} · ${detail}" title="${detail}" aria-pressed="${!!isActive}" class="${up?'gain':down?'loss':hit?'pass':'miss'}">${icon(up?'more':down?'less':hit?'check':'cross')}</button>`;
        }).join('');
        return `<div class="caseRow"><button class="caseName" data-lap="${i}" title="${t('基准调校','Baseline')} ${P.triple(item.params)} ms">${name}${signals(item)}</button>
          <span>${before.score} ${icon('arrow')} ${after.score}</span>${cells}</div>`;
      }).join('');
      grid.innerHTML=`<div class="caseRow head"><span>${t('回放','Lap')}</span><span>${t('原 → 现','Score')}</span><span>01</span><span>02</span><span>03</span></div>`+content;
      if(priorGroup===personal)grid.scrollTop=scroll;
      priorGroup=personal;
      if(focus)grid.querySelector('[data-cell="'+focus+'"]')?.focus({preventScroll:true});
      if(nameFocus)grid.querySelector('[data-lap="'+nameFocus+'"]')?.focus({preventScroll:true});
      const example=p.turn===165&&p.reverse===220&&!personal;
      $('caseInfo').classList.toggle('hasGate',!!activeText);
      $('caseInfo').innerHTML=activeText||(example&&p.coast===65?
        t('把松手改到 69 ms，再看第三局的最后一道门。','Set Coast to 69 ms. Watch the last gate on lap 3.'):
        t('点任意一门看回放。加号表示救回，减号表示丢门。','Pick a gate to replay it. Plus means gained, minus means lost.'));
    }
    function look(i,j) {
      const item=group()[i];
      if(!item)return;
      if(j===undefined) {
        const row=S.evaluate([item],current().item.params).rows[0];
        j=row.lost[0]??row.gained[0]??row.after.hits.indexOf(false);
        if(j<0)j=0;
      }
      remember(item,j);
      inspect(item,j);
      // Scroll the matrix to a previously hidden result without shifting
      // the rest of the page or hiding the cell behind its sticky header.
      const grid=$('caseGrid');
      const cell=grid.querySelector('[data-cell="'+i+'-'+j+'"]');
      if(cell){
        const top=grid.getBoundingClientRect().top;
        const {bottom,top:y}=cell.getBoundingClientRect();
        const header=grid.querySelector('.head').offsetHeight;
        if(y<top+header+2)grid.scrollTop+=y-top-header-2;
        else if(bottom>top+grid.clientHeight-2)grid.scrollTop+=bottom-top-grid.clientHeight+2;
      }
      reveal();
    }
    $('caseScore').onclick=e=>{
      const button=e.target.closest('[data-diff]');
      if(!button)return;
      const matches=Array.from($('caseGrid').querySelectorAll('[data-cell].'+button.dataset.diff));
      if(!matches.length)return;
      const i=matches.findIndex(el=>el.getAttribute('aria-pressed')==='true');
      look(...matches[(i+1)%matches.length].dataset.cell.split('-').map(Number));
    };
    $('caseGrid').onclick=e=>{
      const b=e.target.closest('button');
      if(b?.dataset.cell)look(...b.dataset.cell.split('-').map(Number));
      else if(b?.dataset.lap)look(Number(b.dataset.lap));
    };
    function pick(value) {
      selected=null;personal=value;undo=null;render();
    }
    $('examples').onclick=()=>pick(false);
    $('mine').onclick=()=>pick(true);
    $('undoSearch').onclick=()=>{
      if(!undo)return;
      const from=undo.from;undo=null;tune(from);
    };
    // JSON is opt-in, kept separate from single-lap links, briefs and ZIPs.
    function library(message='') {
      const laps=store.items;
      const saved=laps.map((item,i)=>{
        const run=L.simulate(P.release(L.unpack(item.base),item.cut),item.params);
        return `<div class="shelfRow">
          <button data-restore="${i}" title="${t('恢复原按键和调校','Restore the saved inputs and setup')}"><b>${num(i)}</b>
           <span>${P.triple(item.params)} ms<small>${t('第 '+item.frame+' 帧','Frame '+item.frame)} · ${t('早松 ','Cut ')}${item.cut} f</small></span>
           <strong>${run.score}/3</strong>${icon('arrow')}</button>
          <button data-remove="${i}" aria-label="${t('移除存档 ','Remove lap ')+num(i)}">${t('移除','Remove')}</button>
        </div>`;
      }).join('');
      show(`<h2>${t('回放库','Lap library')} <small>${laps.length} / ${S.max}</small></h2>
        <div id="shelf">
          <p>${t('点编号恢复当时的按键、调校和画面。这里不保存反馈文字。','Select a lap to restore its inputs, setup and scene. Feedback stays out of the library.')}</p>
          <details id="pasteLink">
            <summary>${icon('link')}${t('粘贴回放链接','Paste a replay link')}</summary>
            <label for="readLink">${t('在本机解析，不访问链接，也不会自动保存。','Read locally. No navigation or automatic save.')}</label>
            <input type="text" id="readLink" autocomplete="off" spellcheck="false" placeholder="https://…/lappatch/?lang=…#r=…">
            <div><span id="linkCheck" role="status"></span><button class="raised" id="openLink" disabled>${t('打开','Open')}${icon('arrow')}</button></div>
          </details>
          <div id="slotList">${saved||t('保存本局后，可以用它检验下一次改动。','Save this lap to check your next edit.')}</div>
          <div id="slotMessage" role="status"></div>
          <div class="libraryActions">
           <button class="raised" id="importSet">${icon('import')}${t('导入 JSON','Import JSON')}</button>
           <button class="paper" id="exportSet">${icon('save')}${t('导出 JSON','Export JSON')}</button>
           <input id="readSet" hidden type="file" accept=".json,application/json">
          </div>
          <p class="localOnly">${stateText()} ${t('导入会合并，不覆盖。只有手动导出的 JSON 会包含全部存档。','Imports are merged. Only this JSON export includes all saved laps.')}</p>
        </div>`);
      const output=$('slotMessage'),root=$('shelf');
      output.textContent=message;
      const field=$('readLink'),preview=$('linkCheck'),go=$('openLink');
      let pending=null;
      field.oninput=()=>{
        pending=null;go.disabled=true;
        if(!field.value.trim()){preview.textContent='';return}
        try{
          const entry=P.paste(field.value);
          if(entry.kind==='suite'){
            const report=Lab.report(S.examples,entry.params,t(true,false));
            preview.textContent=report.heading+' · '+report.line;
          }else{
            const {base,cut,params,frame}=entry.take;
            const run=L.simulate(P.release(base,cut),params);
            preview.textContent=P.triple(params)+' ms · '+t('第 '+frame+' 帧','Frame '+frame)+' · '+run.score+'/3';
          }
          pending=entry;go.disabled=false;
        }catch{preview.textContent=t('请粘贴完整的 LapPatch 回放或示例复测链接。','Paste a full LapPatch replay or fixture link.')}
      };
      field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)go.click()};
      go.onclick=()=>{
        if(!pending)return;
        $('modal').close();
        selected=undo=null;
        openLink(pending);
      };
      $('exportSet').disabled=!laps.length;
      $('exportSet').onclick=()=>{
        const a=document.createElement('a');
        const href=URL.createObjectURL(new Blob([S.encode(laps)],{type:'application/json'}));
        a.href=href;a.download='LapPatch-laps.json';a.click();
        setTimeout(()=>URL.revokeObjectURL(href),10000);
      };
      $('importSet').onclick=()=>$('readSet').click();
      $('readSet').onchange=async e=>{
        const input=e.currentTarget,file=input.files[0];
        input.value='';
        if(!file)return;
        try{
          if(file.size>S.maxBytes)throw Error();
          const records=S.decode(await file.text());
          if(!root.isConnected||!$('modal').open)return;
          const {added,full}=store.merge(records);
          if(full){output.textContent=t('合并后会超过 8 局，未导入。','More than 8 laps after merging. Nothing imported.');return}
          if(!added){output.textContent=t('没有新记录。','No new laps.');return}
          output.innerHTML=`<span>${t('合并 '+added+' 条新记录？','Add '+added+' new laps?')}</span><button class="raised" id="mergeSet">${t('确认导入','Import')}</button>`;
          $('mergeSet').onclick=()=>{
            store.add(records);pick(true);
            library(t('已导入 '+added+' 局。',added+' laps imported.'));
          };
          $('mergeSet').focus();
        }catch{output.textContent=t('无法读取。请选择 32 KiB 内的 LapPatch 回放库 JSON。','Choose a valid LapPatch library JSON up to 32 KiB.')}
      };
      $('slotList').onclick=e=>{
        const b=e.target.closest('button');
        if(!b)return;
        if(b.dataset.restore){
          const i=Number(b.dataset.restore);
          $('modal').close();
          selected=null;undo=null;personal=true;
          inspect(laps[i],null);
          reveal();
        }else if(b.dataset.remove){
          const i=Number(b.dataset.remove);
          output.innerHTML=`<span>${t('移除存档 ','Remove lap ')+num(i)+'?'}</span><button class="raised" id="deleteOne">${t('确认移除','Remove')}</button><button id="keepOne">${t('取消','Cancel')}</button>`;
          $('keepOne').onclick=()=>{output.textContent='';b.focus()};
          $('deleteOne').onclick=()=>{
            store.remove(i);pick(true);
            library(t('已移除本页记录。','Lap removed from this list.'));
          };
          $('keepOne').focus();
        }
      };
    }
    $('manage').onclick=()=>library();
    function graph(rows,choices){
      // Render contiguous intervals as horizontal runs. Clip the axis labels
      // to the searched subset, without widening single-value solutions.
      const valid=rows.flatMap(row=>row.ranges.flat());
      if(!valid.length)return '';
      const lo=Math.max(L.limits.coast[0],Math.min(...valid)-3);
      const hi=Math.min(L.limits.coast[1],Math.max(...valid)+3);
      const step=438/(hi-lo+1),x=n=>54+(n-lo)*step;
      const y=i=>23+i*171/rows.length,h=171/rows.length;
      const bars=rows.map(({turn,ranges},i)=>{
        const color=turn===choices.near.turn?'#ff945f':turn===choices.wide.turn?'#9ed7ff':'#66dcbf';
        return ranges.map(([a,b])=>`<rect x="${x(a)}" y="${y(i)}" width="${(b-a+1)*step}" height="${h+.08}" fill="${color}"/>`).join('');
      }).join('');
      const ticks=[0,Math.floor(rows.length/2),rows.length-1].map(i=>
        `<text x="42" y="${y(i)+5}" text-anchor="end">${rows[i].turn}</text><path d="M54 ${y(i)}h438"/>`).join('');
      const dots=['near','wide'].map((k,i)=>{
        const m=choices[k],cy=y(m.turn-rows[0].turn)+h/2;
        return `<circle cx="${x(m.coast)+step/2}" cy="${cy}" r="5.5" stroke="#0d1627" stroke-width="2" fill="${i?'#9ed7ff':'#ff945f'}"/>`;
      }).join('');
      return `<svg id="rangePlot" viewBox="0 0 530 234" aria-hidden="true">
        <rect x="54" y="23" width="438" height="171" fill="#ffffff05"/>${ticks}${bars}${dots}
        <text x="54" y="218">${lo}</text><text x="493" y="218" text-anchor="end">${hi}</text>
        <text x="272" y="218" text-anchor="middle">${t('松手','Coast')} (ms)</text>
      </svg>`;
    }
    async function search() {
      const list=group();
      if(!list.length)return;
      const {item}=current(),p=item.params;
      const [a,b]=L.limits.turn;
      const min=Math.max(p.turn-Lab.reach,a),max=Math.min(p.turn+Lab.reach,b);
      const count=(max-min+1)*(L.limits.coast[1]-L.limits.coast[0]+1);
      show(`<h2>${t('全过调校','Clean setups')}</h2>
       <div id="rangeSearch" aria-busy="true">
        <p>${t('测试 '+list.length+' 局。起转 '+min+'–'+max+'，松手 30–650，反打固定 '+p.reverse+' ms。',list.length+' laps. Turn '+min+'–'+max+', Coast 30–650, Reverse fixed at '+p.reverse+' ms.')}</p>
        <div id="answers"><progress max="${max-min+1}" value="0"></progress></div>
        <p id="explainRange" role="status"></p>
       </div>`);
      const panel=$('rangeSearch'),result=$('answers'),summary=$('explainRange');
      const step=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const visible=()=>panel.isConnected&&$('modal').open;
      const rows=[];
      await step();
      let time=performance.now();
      for(const row of Lab.search(list,p)){
        if(!visible())return;
        rows.push(row);
        if(performance.now()-time>12){
          result.querySelector('progress').value=rows.length;
          await step();time=performance.now();
        }
      }
      if(!visible())return;
      const options=Lab.choices(rows,p);
      const here=rows.find(row=>row.turn===p.turn);
      const fixed=here.ranges.length?P.formatRanges(here.ranges)+' ms':t('无解','no match');
      const find=here.ranges.length?t('起转 '+p.turn+' ms 时，全过的松手范围是 ','Coast values at Turn '+p.turn+' ms · ')+fixed:
        t('只调松手无法全过，试试同时改变起转。','Coast alone cannot clear this set. Try changing Turn too.');
      summary.textContent=t('测了 '+count.toLocaleString('en-US')+' 组参数，仅针对选中的回放。','Tested '+count.toLocaleString('en-US')+' setups on these laps only.');
      if(options.near){
        const measure=params=>{
          const {maxOffset,glidePct,bumps}=Lab.effects(list,params);
          const glide=glidePct===null?'—':glidePct.toFixed(1)+'%';
          return t('最大偏差 ','Max offset ')+Lab.percent(maxOffset)+t(' · 滑行 ',' · Glide ')+glide+
            (bumps?t(' · 碰墙 '+bumps,' · Walls '+bumps):'');
        };
        const cards=['near','wide'].map((k,i)=>{
          const v=options[k];
          const same=v.turn===p.turn&&v.coast===p.coast;
          const label=i?t('松手范围最宽','Widest Coast range'):t('起转改动最小','Least Turn change');
          const detail=t('起转 '+v.turn+' · 松手 '+v.coast+' ms','Turn '+v.turn+' · Coast '+v.coast+' ms');
          const range=t('可用松手值 ','Coast range ')+P.formatRanges([[v.lo,v.hi]])+' ms';
          return `<button data-try="${k}" ${same?'disabled':''}><span>${label}</span><b>${detail}</b><small>${range}</small><small>${measure({...p,turn:v.turn,coast:v.coast})}</small><strong>${same?t('当前调校','Current'):t('试用','Try setup')}${icon(same?'check':'arrow')}</strong></button>`;
        }).join('');
        result.innerHTML=`<div class="rangeText">${find}</div><div class="rangeCaption">${t('纵轴为起转时间，色块内每一组都能全过。','Turn (ms) runs downwards. Every colored point passes.')}</div>${graph(rows,options)}<div class="baseEffects">${t('当前调校 · ','Current · ')+measure(p)}</div><div class="candidates">${cards}</div>`;
        const points=rows.filter(r=>r.ranges.length);
        const table=points.map(r=>{
          const best=Lab.choices([r],p).near;
          const label=t('试用起转 ','Try Turn ')+r.turn+t(' 毫秒，松手 ',' ms and Coast ')+best.coast+' ms';
          return `<button data-turn="${r.turn}" data-coast="${best.coast}" aria-label="${label}">
            <b>${r.turn} ms</b><span>${P.formatRanges(r.ranges)} ms</span><span>${t('试用 ','Try ')}${best.coast} ${icon('arrow')}</span></button>`;
        }).join('');
        const detail=document.createElement('details');
        detail.className='intervals';
        detail.innerHTML=`<summary>${t('展开全部可行范围（'+points.length+' 个起转值）','All passing ranges ('+points.length+' Turn values)')}</summary>
          <div><span>${t('起转','Turn')}</span><span>${t('松手范围','Coast range')}</span><span>${t('最近值','Nearest')}</span></div>${table}`;
        result.append(detail);
        const apply=(turn,coast)=>{
          const to={...p,turn,coast};
          undo=P.same(to,p)?null:{from:p,to};
          $('modal').close();tune(to);
        };
        detail.querySelectorAll('button').forEach(b=>b.onclick=()=>apply(Number(b.dataset.turn),Number(b.dataset.coast)));
        result.querySelectorAll('[data-try]').forEach(b=>b.onclick=()=>{
          const {turn,coast}=options[b.dataset.try];
          apply(turn,coast);
        });
      }else{
        result.innerHTML=`<p class="rangeText">${t('这次搜索没有找到能全过的调校。原值已保留。','No setup clears every gate in this search. Your tune is unchanged.')}</p><p>${t('点漏掉的门，从门前重新开。也可以在调校页改变反打，再复测。','Inspect a miss and retry before the gate, or adjust Reverse in Tune and retest.')}</p>`;
      }
      panel.setAttribute('aria-busy','false');
    }
    $('findTune').onclick=search;
    // A retest cell compares against its saved tune even if the candidate
    // passes through that exact value while a dial is being turned.
    function baseline(item) {
      if(!selected||$('checks').hidden)return null;
      const held=selected.item;
      return item.base===held.base&&item.cut===held.cut&&L.gates[selected.i].frame===item.frame?held.params:null;
    }
    return {render,updatePin,pick,library,look,baseline,report};
  }
  globalThis.Retest={create};
})();
