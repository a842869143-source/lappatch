// The map is computed on demand from the selected take, entirely offline.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const [lo,hi]=Lap.limits.coast, columns=hi-lo+1, rows=Pit.maxCut+1;
  const palette=['#483c66','#c95c69','#e3a961','#34bda9'];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  let cache;

  async function open({show,base,params,cut,zh,apply}) {
    const t=(a,b)=>zh?a:b;
    const {turn,coast,reverse}=params;
    const head=t('调校地图','Coast map');
    const xLabel=t('松手衰减','Coast');
    const yLabel=t('最多提前','Release up to');
    const f=n=>n+t(' 帧',' f');
    const ramp=palette.map((color,n)=>`<span><i style="background:${color}"></i>${n}/3</span>`).join('');
    const yAxis=[0,6,12,18].map(n=>`<span style="top:${(n+.5)*100/rows}%">${f(n)}</span>`).join('');
    const xAxis=[lo,200,400,hi].map(n=>`<span style="left:${(n-lo)*100/(hi-lo)}%">${n} ms</span>`).join('');
    const control=(label,id,field,min,max,unit)=>`<div class="mapControl">
      <label for="${id}">${label}</label>
      <span><input id="${field}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" aria-label="${label} (${unit})" disabled> ${unit}</span>
      <input id="${id}" type="range" min="${min}" max="${max}" step="1" disabled>
    </div>`;
    const context=t('起转 '+turn+' ms · 反打 '+reverse+' ms · 原值 '+coast+' ms',
      'Turn '+turn+' ms · Reverse '+reverse+' ms · Original '+coast+' ms');
    show(`<h2>${head}</h2>
      <section id="atlas" aria-busy="true">
        <div class="atlasMeta"><span>${context}</span><div>${ramp}</div></div>
        <div class="mapArea">
          <canvas id="field" width="${columns}" height="${rows*14}" aria-hidden="true"></canvas>
          <div class="mapY">${yAxis}</div><div class="mapX">${xAxis}</div>
          <div class="mapAim" hidden><i></i><b></b><em></em></div>
        </div>
        <div class="mapKnobs">
          ${control(yLabel,'mapCut','cutOut',0,Pit.maxCut,t('帧','f'))}
          ${control(xLabel,'mapValue','msOut',lo,hi,'ms')}
        </div>
        <div class="mapReport" role="status"><span id="mapLabel"></span>
          <strong id="mapRange">${t('正在逐门实测…','Testing each gate…')}</strong>
          <div id="mapVerdict"></div><div id="mapCost"></div>
        </div>
        <div class="mapFoot"><button id="nearest" class="raised" disabled></button>
          <button id="applyMap" class="hot" disabled></button></div>
        <p id="mapHelp"></p>
      </section>`);
    const panel=$('atlas'),canvas=$('field'),aim=panel.querySelector('.mapAim');
    const ctx=canvas.getContext('2d',{alpha:false});
    const limit=$('mapCut'),value=$('mapValue'),nearest=$('nearest'),go=$('applyMap');
    limit.value=cut||12;value.value=coast;
    const setKnobs=()=>{
      $('cutOut').value=limit.value;
      $('msOut').value=value.value;
      go.disabled=false;
      limit.setAttribute('aria-valuetext',f(limit.value));
      value.setAttribute('aria-valuetext',value.value+' ms');
      for(const knob of [limit,value]){
        knob.style.setProperty('--fill',(knob.value-knob.min)*100/(knob.max-knob.min)+'%');
      }
    };
    setKnobs();
    ctx.fillStyle='#101626';ctx.fillRect(0,0,canvas.width,canvas.height);
    const drawRow=(row,i)=>{
      let start=0;
      for(let n=1;n<=columns;n++){
        if(row[n]===row[start])continue;
        ctx.fillStyle=palette[Pit.passes(row[start])];
        ctx.fillRect(start,i*14,n-start,14);
        start=n;
      }
    };
    const key=Lap.pack(base)+'/'+turn+'/'+reverse;
    let grid;
    if(cache?.key===key){
      grid=cache.grid;
      grid.forEach(drawRow);
    }else{
      grid=[];
      await nextFrame();
      let t0=performance.now();
      for(const row of Pit.coastGrid(base,params)){
        if(!panel.isConnected||!$('modal').open)return;
        drawRow(row,grid.length);
        grid.push(row);
        if(performance.now()-t0>14){
          $('mapLabel').textContent=grid.length*columns+' / '+rows*columns;
          await nextFrame();
          t0=performance.now();
        }
      }
      cache={key,grid};
    }
    if(!panel.isConnected||!$('modal').open)return;
    const describe=()=>{
      const d=Number(limit.value),ms=Number(value.value);
      const {ranges,count,nearest:target}=Pit.coastRanges(grid,d,coast);
      const failed=grid.findIndex((row,i)=>i<=d&&row[ms-lo]!==Pit.fullMask);
      const n=Pit.passes(grid[d][ms-lo]);
      const keys=Pit.release(base,d);
      const before=Lap.simulate(keys,params);
      const preview=Lap.simulate(keys,{...params,coast:ms});
      const glide=run=>run.glide==null?'—':run.glide.toFixed(1)+'%';
      setKnobs();
      aim.style.setProperty('--x',(ms-lo+.5)*100/columns+'%');
      aim.style.setProperty('--y',(d+.5)*100/rows+'%');
      $('mapLabel').textContent=t('提前 0–'+d+' 帧，每次都过三门的松手值 · '+count+' 个',
        'Perfect on every cut from 0 to '+d+' frames · '+count+' settings');
      $('mapRange').textContent=count?Pit.formatRanges(ranges)+' ms':t('没有符合条件的值','No qualifying value');
      const detail=failed<0?t('全部通过','All cuts pass'):
        t('提前 '+failed+' 帧首次漏门','First miss at '+failed+' frames early');
      $('mapVerdict').textContent=ms+' ms · '+detail;
      $('mapVerdict').classList.toggle('perfect',failed<0);
      $('mapCost').textContent=t('提前 '+d+' 帧对比','At '+d+' frames early')+' · '+
        before.score+'/3 → '+n+'/3 · '+t('滑行 ','Glide ')+glide(before)+' → '+glide(preview);
      $('mapCost').title=t('松手后的平均横移占半幅路宽的比例','Mean travel after release as a share of half the road width');
      nearest.textContent=target===null?t('没有可选值','No match'):
        target===coast?t('原值 '+coast+' ms','Original '+coast+' ms'):t('最近可用 '+target+' ms','Nearest '+target+' ms');
      nearest.disabled=target===null||target===ms;
      nearest.onclick=()=>{value.value=target;describe()};
      go.textContent=t('回放 '+ms+' ms','Replay '+ms+' ms');
    };
    const adjustable=Pit.adjustable(base);
    $('mapHelp').textContent=adjustable?t(
      '点击地图选一格。横轴是松手衰减，向下每行多提前一帧。白框内的结果用于回放。11,799 次模拟只覆盖这局按键。',
      'Tap a cell. Coast increases to the right. Each row releases one frame earlier. Replay uses the outlined row. All 11,799 simulations use this take only.'):
      t('这局没有可提前的松手动作，各行使用相同的按键。','There are no adjustable releases. Every row uses the same inputs.');
    // Range inputs can be much narrower than the 621 plotted columns.
    // Allow exact, reversible edits without snapping to a CSS pixel.
    for(const [field,knob] of [[$('msOut'),value],[$('cutOut'),limit]]){
      const edit=()=>{
        const n=field.valueAsNumber;
        if(!Number.isInteger(n)||n<Number(knob.min)||n>Number(knob.max)){
          go.disabled=true;
          field.setAttribute('aria-invalid','true');
          return;
        }
        field.removeAttribute('aria-invalid');
        knob.value=String(n);describe();
      };
      field.disabled=false;
      field.oninput=edit;
      field.onblur=()=>{
        field.removeAttribute('aria-invalid');
        field.value=knob.value;
        go.disabled=false;
      };
      field.onkeydown=e=>{if(e.key==='Enter')field.blur()};
    }
    value.oninput=limit.oninput=describe;
    const pick=e=>{
      const r=canvas.getBoundingClientRect();
      value.value=lo+clamp(Math.floor(columns*(e.clientX-r.left)/r.width),0,columns-1);
      limit.value=clamp(Math.floor(rows*(e.clientY-r.top)/r.height),0,rows-1);
      describe();
    };
    canvas.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      canvas.setPointerCapture(e.pointerId);
      pick(e);
    };
    canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))pick(e)};
    go.onclick=()=>{
      const d=Number(limit.value),ms=Number(value.value);
      $('modal').close();
      apply(ms,d,Pit.coastRanges(grid,d,coast));
    };
    value.disabled=limit.disabled=go.disabled=aim.hidden=false;
    describe();
    panel.setAttribute('aria-busy','false');
  }
  globalThis.CoastMap={open};
})();
