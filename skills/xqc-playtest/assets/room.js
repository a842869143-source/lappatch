// One screen for the playable templates and one data-only viewer for other engines.
(()=>{
  'use strict';
  const $=id=>document.getElementById(id), root=$('app');
  const N=globalThis.LapNotebook;
  const R=globalThis.Playtest, games=globalThis.ArcadeGames;
  const query=new URLSearchParams(location.search);
  let zh=(query.get('lang')||navigator.language).toLowerCase().startsWith('zh');
  const t=(a,b)=>zh?a:b;
  const starter=!!root.dataset.starter;
  const offline=root.dataset.offline==='1';
  const repo='https://github.com/a842869143-source/lappatch';
  const home='https://a842869143-source.github.io/lappatch/';
  const skill=repo+'/releases/latest/download/xqc-playtest.zip';
  const art={
    library:'M3 4h5v16H3zM10 4h4v16h-4zM16 5l4-1 3 15-4 1z',
    save:'M4 3h15l2 3v15H3V3h1M7 3v7h10V3M7 21v-7h10v7',
    redo:'M21 10A9 9 0 1 0 18 19M21 4v6h-6',
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    branch:'M6 3v12q0 4 4 4h7M6 12l9-9m-6 0h6v6M15 16l3 3-3 3',
    scope:'M2 12h4l4-8 4 16 4-8h4',
    compare:'M3 5h18v14H3zM12 2v20M7 9v6m10-6v6',
    playhead:'M4 4v16M9 4l12 8-12 8Z',
    accept:'M5 21V4m0 1q4-4 8-1t8 0v10q-4 3-8 0t-8 1',
    report:'M4 2h11l5 5v15H4zM15 2v6h5M8 17v-3m4 3v-7m4 7v-5',
    remove:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
    jump:'M4 18h5m7-9h5M5 14c0-5 4-10 9-9m-4-3 4 3-3 4M3 21h7m5-9h7',
    orbit:'m12 3 9 16-9-4-9 4zM12 19v2M5 7l-2 2m16-2 2 2',
    duel:'M12 3 4 6v6q1 6 8 9 7-3 8-9V6ZM12 8v8m-3-5h6',
    prism:'m3 9 4-5h10l4 5-9 11zM3 9h18m-12 0 3 11 3-11-3-5z',
    race:'M4 20V4m0 1q4-3 8 0t8 0v10q-4 3-8 0t-8 0',
    day:'M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0',
    night:'M20 16A10 10 0 0 1 8 3a10 10 0 1 0 12 13Z',
    play:'m7 4 13 8-13 8Z', pause:'M8 5v14m8-14v14',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',
    download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    copy:'M9 9h11v12H9zM4 15H3V3h12v2', file:'M4 19V4h6l2 3h9v12ZM9 13h6m-3-3v6',
    undo:'M3 10a9 9 0 1 1 1 7M3 4v6h6',check:'m4 12 5 5L20 6',close:'M6 6l12 12m0-12L6 18',
    pad:'M8 7h8q4 0 5 7l1 4q-1 4-6-1H8q-5 5-6 1l1-4q1-7 5-7ZM6 12h4m-2-2v4m7-1h.2m2.8-2h.2',
    tune:'M3 6h4m4 0h10M3 17h10m4 0h4M7 4h4v4H7zm6 11h4v4h-4z',
    test:'M4 6h11M4 12h8m-8 6h7m3-3 3 3 5-7',
    enter:'m7 17 10-10M7 7h10v10',audit:'M9 3a6 6 0 1 0 0 12A6 6 0 1 0 9 3ZM14 14l7 7',
    code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
    lock:'M6 10h12v10H6zm2 0V7a4 4 0 0 1 8 0v3',
    open:'M6 10h12v10H6zm2 0V7a4 4 0 0 1 8 0',
    stop:'M6 6h12v12H6Z', arrow:'M3 12h17m-6-6 6 6-6 6'
  };
  function icon(k){
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${k==='github'?'<path fill="currentColor" stroke="none" d="M12 .6a11.7 11.7 0 0 0-3.7 22.8c.59.1.8-.26.8-.57v-2.17c-3.27.71-3.96-1.38-3.96-1.38-.53-1.36-1.3-1.72-1.3-1.72-1.07-.74.08-.72.08-.72 1.18.09 1.8 1.22 1.8 1.22 1.04 1.8 2.75 1.28 3.42.98.1-.77.42-1.28.75-1.57-2.61-.3-5.35-1.3-5.35-5.79 0-1.28.46-2.33 1.21-3.15-.12-.3-.52-1.5.12-3.12 0 0 .98-.31 3.22 1.2a11.2 11.2 0 0 1 5.87 0c2.24-1.51 3.22-1.2 3.22-1.2.64 1.62.24 2.82.12 3.12.75.82 1.21 1.87 1.21 3.15 0 4.5-2.75 5.49-5.36 5.78.42.36.79 1.08.79 2.18v3.19c0 .31.21.68.81.57A11.7 11.7 0 0 0 12 .6Z"/>':'<path d="'+art[k]+'"/>'}</svg>`;
  }
  const esc=x=>String(x).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const action=(id,k,label,style='')=>`<button type="button" id="${id}" class="${style}" aria-label="${esc(label)}" title="${esc(label)}">${icon(k)}<span>${esc(label)}</span></button>`;
  const link=(href,k,label,style='')=>`<a class="${style}" aria-label="${esc(label)}" title="${esc(label)}" href="${esc(href)}" target="_blank" rel="noopener">${icon(k)}<span>${esc(label)}</span></a>`;
  const tip=(message)=>{
    $('note').textContent=message;
    clearTimeout(tip.timer);tip.timer=setTimeout(()=>{if($('note'))$('note').textContent=''},4100);
  };
  const specs={
    jump:{
      title:['云端邮差','Windpost'],tag:['跳跃','Jump'],at:57,
      hint:['红旗附近起跳，穿过悬石下方。白影是改前的轨迹。','Jump near both flags. The ghost shows the old route.'],
      ask:['晚一点也能跳，但别撞到头顶的岩石。','Let me jump off the edge without hitting the low arch.'],
      keys:[['跳跃','Jump']],rate:30,
      sceneIds:['late','latest','ceiling','control'],scene:['晚跳 5 帧','晚跳 6 帧','低矮石门','连续两跳'],
      en:['5 frames late','6 frames late','Low arch','Twin jumps'],
      knobs:{grace:['离地宽限','Edge grace','f'],lift:['起跳力度','Lift','']},
      primary:['落地','Landings','landings'],explain:['多给几帧离地宽限，保留跳高。','Give late inputs more time without changing height.']
    },
    orbit:{
      title:['月环哨站','Salt Moon'],tag:['射击','Shooter'],at:53,
      hint:['点敌机所在的航道，提前 8 帧开火。','Fire in the target lane. Shots take eight frames.'],
      ask:['连发更快一点，打完还能留够电。','Speed up burst fire. Keep charge in reserve.'],
      keys:[['左路','Left'],['中路','Center'],['右路','Right']],rate:30,
      sceneIds:['burst','reserve','convoy'],scene:['三路连射','备用电量','第二波次'],en:['Quick burst','Reserve','Second wave'],
      knobs:{cooldown:['射击间隔','Shot delay','f'],drain:['每发耗电','Shot cost','']},
      primary:['击中','Hits','hits'],explain:['缩短间隔，别同时提高每发耗电。','Shorten the delay without raising energy cost.']
    },
    duel:{
      title:['荆棘要塞','Briar Keep'],tag:['卡牌','Cards'],at:5,
      hint:['六回合内取胜。格挡回能，出牌前看敌人伤害。','Win in six turns. Guard restores energy. Watch incoming damage.'],
      ask:['斩击快点结束战斗，也得能连出两张。','Make battles shorter. Keep two slashes playable in a row.'],
      keys:[['斩击','Slash'],['格挡','Guard'],['治疗','Mend']],rate:1.25,
      sceneIds:['rush','counter','attrition'],scene:['快攻','二连击','消耗战'],en:['Rush','Two slashes','Attrition'],
      knobs:{damage:['斩击伤害','Damage',''],cost:['能量消耗','Energy cost','']},
      primary:['敌方血量','Foe HP','enemy'],explain:['一次加强攻击，也检查下一回合的能量。','Check next-turn energy as well as damage.']
    },
    prism:{
      title:['潮汐棱镜','Tideglass'],tag:['解谜','Puzzle'],at:4,
      hint:['转动四面镜子，把光送到右侧。峰值别超过 17。','Turn four mirrors. Light the right beacon. Keep the peak at 17 or less.'],
      ask:['让远端灯塔亮起来，中继点不能过载。','Light the far beacon without overloading the relay.'],
      keys:[['镜 1','Lens 1'],['镜 2','Lens 2'],['镜 3','Lens 3'],['镜 4','Lens 4']],rate:1.25,
      sceneIds:['beacon','fuse','reverse'],scene:['点亮出口','中继过载','倒序转镜'],en:['Beacon','Overload','Last mirror first'],
      knobs:{flux:['入射强度','Source',''],loss:['反射损耗','Mirror loss','']},
      primary:['峰值','Peak','peak'],explain:['兼顾末端亮度和中继点强度。','Balance output power with the relay limit.']
    }
  };
  const local=x=>x[zh?0:1];
  const lang=()=>zh?'zh':'en';
  const keys=Object.keys(games);
  const challenge=!starter&&query.get('challenge')==='burst';
  const requested=challenge?'orbit':query.get('game');
  let name=keys.includes(requested)?requested:keys[0];
  let night=true,g,info,suite,caseIndex=0,frame=0,states=[],viewTrial=true,report,selected,lock=[],proposed=null;
  let playing=false,live=null,raf=0,start=0,focusRule=null,fullSpeed=false;
  let split=false,book,journal,temporary=false,modified=false,notice='',resumeWarning='';
  const shelfScope=starter?'kit.'+location.pathname:offline?'offline':'studio';
  const uiKey='lappatch.ui.v1.'+shelfScope;
  try{
    const prefs=JSON.parse(localStorage.getItem(uiKey));
    if(prefs&&typeof prefs.night==='boolean')night=prefs.night;
    if(!query.get('lang')&&typeof prefs?.zh==='boolean')zh=prefs.zh;
  }catch{/* File origins and private windows can deny storage. */}
  function saveUI(){try{localStorage.setItem(uiKey,JSON.stringify({night,zh}))}catch{}}
  const rate=()=>suite.clock.hz?suite.clock.hz*(fullSpeed?1:.5):info.rate;
  const sessions=new Map();
  const title=id=>local(specs[id].title);
  const unit=clock=>({frame:t('帧','Frame'),tick:t('步','Tick'),move:t('步','Move'),turn:t('回合','Turn')})[clock.unit];
  const appUnit=()=>unit(suite.clock);
  const cap=(n,l,h)=>Math.max(l,Math.min(n,h));
  const summary=s=>s.after+'/'+s.count;
  const screenState=()=>states[viewTrial?1:0]?.[frame];
  const raceURL=()=>(starter||offline?home:'')+'drive.html?lang='+lang();
  const farmLink=()=>home+'examples/farm/?lang='+lang();
  const guests={
    farm:{tag:['种田','Farm'],title:['霜前六日','Six Days Before Frost'],url:farmLink},
    beacon:{tag:['塔防','Towers'],title:['灯港守夜','Beacon Watch'],url:()=>home+'examples/beacon/?lang='+lang()},
    noodle:{tag:['餐厅','Diner'],title:['四分钟面馆','Midnight Noodles'],url:()=>home+'examples/noodle/?lang='+lang()},
    race:{tag:['赛车','Racing'],title:['日落海岸','Sunset Coast'],url:raceURL}
  };
  const allGames=()=>starter?keys:[...keys,'farm','beacon','noodle','race'];
  const gameTitle=id=>local((specs[id]||guests[id]).title);
  const gameTag=id=>local((specs[id]||guests[id]).tag);
  function cartridge(id){
    const label=esc(gameTitle(id)),item=starter?icon(id):globalThis.Cartridges.art(id);
    const inside=`${item}<span>${gameTag(id)}</span>`;
    return keys.includes(id)?
      `<button type="button" data-game="${id}" aria-pressed="${id===name}" title="${label}">${inside}</button>`:
      `<a id="${id==='race'?'coast':id+'Game'}" data-guest="${id}" href="${esc(guestURL(id))}" title="${label}">${inside}</a>`;
  }
  function guestURL(id,ice=false){
    const localPage=!starter&&/^https?:$/.test(location.protocol);
    const href=localPage?(id==='race'?'drive.html':'examples/'+id+'/')+'?lang='+lang():guests[id].url();
    return href+(id==='beacon'&&ice?'&challenge=ice':'');
  }
  function guest(id,ice=false){
    if(!Object.hasOwn(guests,id))return;
    const bundle=$('offline-games');
    if(!bundle){location.href=guestURL(id,ice);return}
    const pages=JSON.parse(bundle.textContent);
    const app=pages[id];
    stop();draw();
    if($('modal').open)$('modal').close();
    const box=document.createElement('dialog');box.className='guest';box.setAttribute('aria-label',gameTitle(id));
    box.innerHTML=`<div class="guestBar">${action('backToLab','left',t('回工作台','Workshop'),'plain')}<strong>${gameTitle(id)}</strong>
      <span class="grow"></span>${action('guestZip','download',t('项目 ZIP','Project ZIP'),'outline')}</div><iframe title="${esc(gameTitle(id))}"></iframe>`;
    document.body.append(box);box.showModal();
    const iframe=box.querySelector('iframe');
    const openPage=language=>{iframe.srcdoc=globalThis.Cartridges.page(app,language,id==='race',id==='beacon'&&ice)};
    iframe.onload=()=>{
      const child=iframe.contentDocument;
      const back=child.querySelector('#home,nav .word');
      if(back)back.addEventListener('click',e=>{e.preventDefault();box.close()});
      const archive=child.getElementById('archive');
      if(archive)archive.onclick=e=>{e.preventDefault();$('guestZip').click()};
      for(const a of child.querySelectorAll('a[href^="https://"]')){
        a.target='_blank';a.rel='noopener';
      }
      const translate=child.querySelector('a#language');
      if(translate)translate.addEventListener('click',e=>{e.preventDefault();openPage(translate.hreflang==='en'?'en':'zh')});
      child.addEventListener('keydown',e=>{if(e.key==='Escape'&&!child.querySelector('dialog[open]'))box.close()});
    };
    $('backToLab').onclick=()=>box.close();
    box.onclose=()=>box.remove();
    $('guestZip').onclick=()=>saveBlob(app.name,new Blob([Kit.zip(app.files,Object.keys(app.files))],{type:'application/zip'}));
    openPage(lang());
  }
  function updateURL(panel,preset={}){
    if(starter||location.protocol==='file:')return;
    const url=new URL(location.href);
    for(const k of ['learn','genre','connect','demo','challenge','engine','mode'])url.searchParams.delete(k);
    url.searchParams.set('game',name);url.searchParams.set('lang',lang());
    if(panel==='farm')url.searchParams.set('demo','farm');
    if(panel==='burst')url.searchParams.set('challenge','burst');
    if(panel==='connect'){
      url.searchParams.set('connect','1');
      for(const k of ['genre','engine','mode'])if(preset[k])url.searchParams.set(k,preset[k]);
    }
    if(panel==='learn')url.searchParams.set('learn','1');
    if(url.href!==location.href)history.replaceState(null,'',url);
  }
  function header(){
    const sceneTitle=title(name);
    document.documentElement.lang=zh?'zh-CN':'en';
    document.documentElement.dataset.theme=night?'night':'sun';
    document.title=sceneTitle+' · LapPatch';
    root.innerHTML=`
    <header><div class="wrap head">
      <a class="brand" href="${starter?home:repo}" target="_blank" rel="noopener" aria-label="LapPatch"><svg viewBox="0 0 1128 195" aria-hidden="true" fill="none" stroke="none">
    <path fill="#ff8456" d="M32 22h147L152 59H22Z M17 79h113l-25 37H8Z M4 135h83l-25 38H0Z"/>
    <g transform="translate(210 10) skewX(-12)" fill="currentColor" fill-rule="evenodd"><path transform="translate(0)" d="M0 0H40V110H104L98 144H0Z"/>
<path transform="translate(106)" d="M5 65Q9 34 43 34H78Q111 34 111 65V144H78V133Q71 145 52 145H31Q0 145 0 116V108Q0 81 37 79L75 77V72Q75 61 65 61H51Q41 61 40 69H4ZM75 98L47 100Q36 101 36 110Q36 119 47 119H58Q75 119 75 104Z"/>
<path transform="translate(226)" d="M0 36H35V47Q43 34 61 34H79Q113 34 113 69V110Q113 146 78 146H61Q46 146 37 137V175H0ZM37 80V103Q37 116 50 116H62Q76 116 76 102V78Q76 64 62 64H52Q37 64 37 80Z"/>
<path transform="translate(349)" d="M0 0H84Q126 0 126 42V59Q126 100 82 100H41V144H0ZM41 32V68H69Q85 68 85 55V46Q85 32 69 32Z"/>
<path transform="translate(475)" d="M5 65Q9 34 43 34H78Q111 34 111 65V144H78V133Q71 145 52 145H31Q0 145 0 116V108Q0 81 37 79L75 77V72Q75 61 65 61H51Q41 61 40 69H4ZM75 98L47 100Q36 101 36 110Q36 119 47 119H58Q75 119 75 104Z"/>
<path transform="translate(592)" d="M11 11L48 3V36H80L75 64H48V102Q48 114 61 114H77L72 144H48Q11 144 11 110V64H0V36H11Z"/>
<path transform="translate(673)" d="M109 76H72Q72 63 60 63H49Q36 63 36 79V102Q36 117 50 117H60Q72 117 73 103H109Q109 146 67 146H41Q0 146 0 106V74Q0 34 42 34H67Q109 34 109 76Z"/>
<path transform="translate(791)" d="M0 0H37V45Q45 34 63 34H77Q112 34 112 69V144H75V78Q75 65 63 65H51Q37 65 37 80V144H0Z"/></g>
   </svg></a>
      <button type="button" id="commands" title="${t('搜索游戏和工具','Find games and tools')}" aria-keyshortcuts="Control+k Meta+k">${icon('grid')}<span>${t('游戏与工具','Games & tools')}</span><kbd>Ctrl K</kbd></button>
      ${starter?'':action('learn','scope',t('上手练习','Guided tests'),'plain')}
      <div class="grow"></div>
      <div class="extras">
        ${action('shelf','library',t('本地记录','Saves'),'saves')}
        ${link(repo,'github','GitHub','only gh')}
        ${action('theme',night?'day':'night',night?t('浅色','Light theme'):t('深色','Dark theme'),'only')}
        <button id="language" aria-label="${t('English','切换中文')}">${t('EN','中')}</button>
        ${action('connect','code',t('我的游戏','My game'),'outline')}
        ${link(skill,'download',t('下载 Skill','Get Skill'),'primary grab')}
      </div>
    </div></header>
    <div class="wrap main">
    <nav class="shelf" aria-label="${t('游戏类型','Game genres')}" ${starter?'hidden':''}>
      ${allGames().map(cartridge).join('')}
    </nav>
    <div class="statusLine" id="workspaceStatus" hidden role="status"></div>
    <div class="desk">
      <section class="stage" aria-label="${t('可玩场景','Playable scene')}">
        <div class="scene">
          <div class="viewport">
          <div class="shadowView" hidden><canvas aria-hidden="true" width="1200" height="624" id="reference"></canvas><span>${t('改前','Before')}</span></div>
          <div class="currentView"><canvas tabindex="0" id="world" width="1500" height="780" aria-label="${esc(sceneTitle+' · '+local(info.hint))}"></canvas><span hidden id="afterLabel">${t('改后','After')}</span></div>
          </div>
          <div class="sceneHead"><h1>${sceneTitle}</h1>
          <div class="switch" id="side"><button id="old">${t('改前','Before')}</button><button id="next">${t('改后','After')}</button>${action('split','compare',t('同屏比较','Compare together'),'only')}</div></div>
          <div id="liveState" hidden></div>
          <div id="finish" hidden></div>
        </div>
        <div class="controls">
          ${action('drive','pad',t('自己玩','Play'),'primary')}
          ${action('replay','play',t('回放','Replay'),'soft')}
          ${suite.clock.hz?`<button type="button" id="pace" class="outline" title="${t('切换半速练习与正常速度','Toggle half-speed practice and full speed')}" aria-pressed="${fullSpeed}">${fullSpeed?'1×':'0.5×'}</button>`:''}
          <div id="guide"></div>
          <div id="pad" hidden></div>
        </div>
        <section class="timeline panel">
          <div class="lineHead">
            <select id="pick" aria-label="${t('选择操作','Select replay')}"></select>
            <div class="grow"></div>
            ${action('prev','left',t('上一步','Previous step'),'only')}
            <output id="stamp"></output>
            ${action('forward','right',t('下一步','Next step'),'only')}
          </div>
          <div class="strip"><div id="events"></div><input id="seek" type="range" min="0" aria-label="${t('回放时间轴','Scrub replay')}"></div>
          <div class="lineFoot"><span id="caption"></span><button id="different"></button></div>
          <div class="timelineTools">
            ${action('fork','branch',t('从这里接手','Take over'),'plain')}
            ${action('scan','scope',suite.clock.hz?t('测容错','Test timing'):t('换一手','Try a move'),'plain')}
            <span class="grow"></span>
            ${action('export','download',t('导出与分享','Export & share'),'plain')}
          </div>
        </section>
      </section>
      <aside class="panel bench">
        <div class="brief"><div class="mini">${icon('tune')}${t('调校','Tune')} <span class="grow"></span>
          ${action('undo','undo',t('撤销','Undo'),'only')}
          ${action('redo','redo',t('重做','Redo'),'only')}
          <button id="reset">${icon('undo')}${t('还原','Reset')}</button></div>
        <h2>${local(info.ask)}</h2></div>
        <div id="knobs"></div>
        <div id="score"></div>
        <div id="tests"></div>
        <div id="advice" aria-live="polite"></div>
        <div class="propose">${action('search','audit',t('寻找更好的参数','Find a better setting'),'primary')}${action('pinSetup','save',t('保存当前方案','Save current setup'),'soft only')}</div>
      </aside>
    </div>
    <div class="foot">
      ${action('bring','file',t('打开测试文件','Open test file'),'plain')}
      ${action('baseNow','accept',t('设为下轮基准','Use as baseline'),'plain')}
      ${action('practice','scope',t('挑战 · 第二枪','Second shot challenge'),'plain')}
      <span class="grow"></span>
      ${action('handoff','code',t('让 Codex 改游戏','Ask Codex to edit'),'plain')}
      ${link(repo+'/blob/main/skills/xqc-playtest/SKILL.md','enter',t('读 Skill','Read Skill'),'plain')}
    </div>
    <div class="credits">LapPatch · ${t('独立开源项目，AI 辅助开发，与 xQc 无隶属关系。','Independent, AI-assisted project. Not affiliated with xQc.')}</div>
    </div>
    <input type="file" id="input" accept=".json,application/json" hidden>
    <dialog id="modal" aria-labelledby="dialogTitle"><div class="pophead"><h2 id="dialogTitle"></h2>${action('close','close',t('关闭','Close'),'only')}</div><div id="dialogBody"></div></dialog>
    <div id="note" role="status"></div>`;
    document.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>{if(b.dataset.game!==name)load(b.dataset.game)});
    for(const link of root.querySelectorAll('[data-guest]'))link.onclick=e=>{
      if($('offline-games')){e.preventDefault();guest(link.dataset.guest)}
    };
    $('theme').onclick=()=>{night=!night;saveUI();refresh();$('theme').focus({preventScroll:true})};
    $('language').onclick=()=>{zh=!zh;saveUI();refresh();updateURL();$('language').focus({preventScroll:true})};
    $('old').onclick=()=>setView(false,false);
    $('next').onclick=()=>setView(true,false);
    $('split').onclick=()=>setView(true,!split);
    $('fork').onclick=()=>startLive(true);
    $('scan').onclick=()=>experiment(false);
    $('commands').onclick=commands;
    if($('learn'))$('learn').onclick=lessons;
    $('shelf').onclick=()=>library();
    $('pinSetup').onclick=()=>library(true);
    $('baseNow').onclick=()=>baseline();
    $('practice').hidden=starter;
    $('practice').onclick=()=>challengeRound();
    $('pick').onchange=e=>switchCase(Number(e.target.value));
    $('seek').oninput=e=>{stop();frame=Number(e.target.value);focusRule=null;draw()};
    $('prev').onclick=()=>shift(-1);$('forward').onclick=()=>shift(1);
    $('drive').onclick=()=>live?abort():startLive();
    $('replay').onclick=toggle;
    if($('pace'))$('pace').onclick=()=>{
      stop();fullSpeed=!fullSpeed;
      $('pace').setAttribute('aria-pressed',String(fullSpeed));
      $('pace').textContent=fullSpeed?'1×':'0.5×';
      tip(fullSpeed?t('原速 · 60 帧/秒','Full speed · 60 fps'):t('半速练习 · 30 帧/秒','Half speed · 30 fps'));
    };
    $('reset').onclick=()=>commit({...suite.trial},[]);
    $('undo').onclick=()=>travel('undo');
    $('redo').onclick=()=>travel('redo');
    $('search').onclick=search;
    $('connect').onclick=()=>connect(false);
    $('handoff').onclick=()=>connect(true);
    $('close').onclick=()=>$('modal').close();
    $('modal').onclose=()=>{
      if(!$('modal').open){$('modal').className='';updateURL()}
    };
    $('bring').onclick=()=>$('input').click();
    $('input').onchange=importFile;
    $('export').onclick=exportPanel;
    if(suite.clock.hz)$('world').onpointerdown=onPointer;
    else $('world').onclick=onPointer;
    $('modal').onclick=e=>{if(e.target===$('modal')) {
      const a=e.target.getBoundingClientRect();if(e.clientY<a.y||e.clientY>a.bottom||e.clientX<a.x||e.clientX>a.right)e.target.close()
    }};
  }


  function snapshot(){
    return {suite,caseIndex,selected,lock,frame,viewTrial,split,temporary,modified};
  }
  function defaults(){
    const seed=structuredClone(g.suite);
    return {suite:seed,caseIndex:0,selected:{...seed.trial},lock:[],frame:Math.min(info.at,seed.cases[0].steps),viewTrial:true,split:false};
  }
  function setState(data){
    ({suite,caseIndex,selected,lock,frame,viewTrial,split}=data);
    temporary=!!data.temporary;modified=!!data.modified;
    proposed=null;focusRule=null;
  }
  function mark(){
    journal.mark(snapshot());modified=true;proposed=null;notice='';
  }
  function status(){
    const bar=$('workspaceStatus');
    let message=resumeWarning?LapBench.issue(t,resumeWarning):temporary?
      t('导入的操作只在本页使用。可手动存为方案。','Imported input stays in this tab unless you save a setup.'):notice;
    bar.hidden=!message;
    if(!message)return;
    bar.innerHTML=icon('library')+'<span>'+esc(message)+'</span><span class="grow"></span>'+
      action('reviewSaves','right',t('管理','Manage'),'plain');
    $('reviewSaves').onclick=()=>library();
  }
  function persist(){
    if(!temporary&&modified){
      try{
        if(book.autosave(snapshot()))resumeWarning='';
      }catch(err){resumeWarning=err.message}
    }
    status();
  }
  function applyState(data,save=true){
    stop();mark();setState(data);modified=true;
    retest();if(save)persist();else status();
    $('tests').querySelector('.chosen')?.scrollIntoView({block:'nearest'});
  }
  function storeGame(){
    if(g)sessions.set(name,{...snapshot(),book,journal,notice,resumeWarning});
  }
  function load(k){
    stop();storeGame();
    name=k;g=games[k];info=specs[k];
    const cached=sessions.get(k);
    if(cached){
      ({book,journal,notice,resumeWarning}=cached);
      setState(cached);
    }else{
      book=N.book(g,{scope:shelfScope});journal=N.journal();
      notice='';resumeWarning='';
      let saved;
      try{saved=book.restore()}catch(err){resumeWarning=err.message}
      setState(saved||defaults());
      if(saved){
        modified=true;
        notice=t('已接着上次的操作继续。','Resumed your last session.');
      }
    }
    refresh();updateURL();
  }
  function centerShelf(){
    const nav=root.querySelector('.shelf'),active=nav.querySelector('[aria-pressed=true]');
    if(active&&nav.scrollWidth>nav.clientWidth)nav.scrollLeft=active.offsetLeft-nav.offsetLeft-(nav.clientWidth-active.clientWidth)/2;
  }
  function travel(method){
    const state=journal[method](snapshot());
    if(!state)return;
    stop();setState(state);modified=true;notice='';retest();persist();
    tip(method==='undo'?t('已撤销','Undone'):t('已重做','Redone'));
  }
  function setView(after,together){
    stop();viewTrial=after;split=together;draw();
  }
  function baseline(params=selected){
    const data=snapshot();
    if($('modal').open)$('modal').close();
    applyState({...data,suite:{...suite,base:{...params},trial:{...selected}},lock:lock.filter(k=>params[k]===selected[k]),viewTrial:true});
    tip(t('基准已更新，可撤销。','Baseline set. Undo is available.'));
  }
  function tools(){
    return {$,t,esc,action,show,icon,tip,download,local,knobsString,caseLabel,appUnit,gameTitle,gameTag,
      name,g,info,book,report,defaults,snapshot,applyState,baseline,starter,allGames,load,guest,experiment,
      exportPanel,connect,search,library,challengeRound,lang,saveReport,lessons,
      get warning(){return resumeWarning},
      refreshStatus(message=''){resumeWarning=message;notice='';status()}
    };
  }
  function library(save=false){LapBench.library(tools(),save)}
  function commands(){LapBench.commands(tools())}
  function experiment(practice){LapBench.experiment(tools(),practice)}
  function lessons(){
    const items=[
      ['orbit',t('第二枪早了两帧','Two frames too early'),
        t('原来的检查全过了。只挪动中间一枪，看看为什么五种时机只过一种。','Move only the middle shot and see why a passing test hides four misses.'),challengeRound],
      ['beacon',t('守住灯港还差一艘','One ship got away'),
        t('试九种冰潮时机。找出能拦下更多船的配置，再查它有没有多开一炮。','Try nine Freeze timings. Stop more ships while keeping an eye on shot budgets.'),()=>guest('beacon',true)],
      ['noodle',t('赶上午夜末班车','Catch the last bus'),
        t('按 1、2，等一分钟，再上第三碗。对比客人多等一两分钟，结果有什么不同。','Serve the first two bowls. Wait one minute. Serve the last and compare three patience settings.'),()=>guest('noodle')],
      ['farm',t('早一天买到第二块田','A second field, a day earlier'),
        t('打开五档地价的实测报告。在第七回合检查买田前后还剩多少粮。','Inspect five land prices. Look at the grain left after buying a field on turn seven.'),harvest]
    ];
    show(t('选一个问题，亲手试一次','Pick a playtest'),`<div class="lessons">${items.map(([id,task,note])=>
      `<button type="button" data-lesson="${id}"><span class="banner">${Cartridges.art(id,'learn')}</span><span><b>${task}</b><small>${note}</small></span>${icon('right')}</button>`).join('')}</div>
      <div class="get">${action('ownIdea','code',t('把方法用在我的游戏里','Try this on my game'),'primary')}</div>`,'lessonMenu');
    $('modal').querySelectorAll('[data-lesson]').forEach((b,i)=>b.onclick=items[i][3]);
    $('ownIdea').onclick=()=>connect(false);
    updateURL('learn');
  }
  function challengeRound(){
    if(name!=='orbit')load('orbit');
    experiment(true);updateURL('burst');
  }
  window.addEventListener('storage',e=>{
    if(e.key===book?.draftKey){
      resumeWarning='conflict';status();
    }
  });
  function refresh(){
    stop();header();retest();status();centerShelf();
  }
  window.addEventListener('resize',centerShelf);
  function caseLabel(i){
    const row=suite.cases[i];
    const native=info.sceneIds.indexOf(row.id);
    if(native!==-1&&row.source==='scripted')return (zh?info.scene:info.en)[native]||row.id;
    if(row.source==='generated'){
      const match=row.id.match(/^(.+)-e([0-9]+|all)-([pm])(\d+)-s(\d+)$/);
      if(match&&String(row.seed)===match[5]){
        const idx=info.sceneIds.indexOf(match[1]);
        return ((zh?info.scene:info.en)[idx]||match[1])+' · '+(match[2]==='all'?t('整段 ','All '):'#'+match[2]+' ')+(match[3]==='m'?'−':'+')+match[4]+(zh?' 帧':'f');
      }
      if(/^branch-\d+$/.test(row.id))return t('接手 ','Takeover ')+row.id.slice(7);
      if(/^alt\d+-\d+$/.test(row.id))return t('替换 ','Move ')+row.id.slice(3);
    }
    if(row.source==='recorded')return t('我的操作 ','My play ')+row.id.replace(/^play-/,'');
    return row.id;
  }
  function cfg(){return {...suite,trial:{...selected}}}
  function retest(){
    report=R.run(g,cfg(),{lock});
    $('pick').innerHTML=suite.cases.map((_,i)=>`<option value="${i}">${esc(caseLabel(i))}</option>`).join('');
    $('pick').value=caseIndex;
    $('guide').textContent=local(info.hint);
    const current=suite.cases[caseIndex];
    const before=[],after=[];
    R.trace(g,suite.base,current,before);R.trace(g,selected,current,after);
    states=[before,after];
    frame=cap(frame,0,current.steps);
    $('seek').max=current.steps;
    $('events').innerHTML=current.events.map(e=>`<i title="${e[0]} · ${esc(e[1])}" style="left:${100*e[0]/current.steps}%"></i>`).join('');
    showControls();showScores();advice();draw();
  }
  function showControls(){
    $('knobs').innerHTML=Object.entries(info.knobs).map(([key,label])=>{
      const vals=[...new Set([...(suite.grid[key]||[]),suite.base[key],selected[key]])].sort((a,b)=>a-b);
      const locked=lock.includes(key),value=selected[key];
      const suffix=label[2]?t(' 帧','f'):'';
      return `<div class="setting">
       <button type="button" class="pin" data-lock="${key}" aria-pressed="${locked}" title="${t('锁定原值','Lock baseline')} · ${local(label)}" aria-label="${t('锁定原值','Lock baseline')} · ${local(label)}">${icon(locked?'lock':'open')}</button>
       <span>${local(label)}</span>
       <small>${suite.base[key]} ${icon('arrow')}</small>
       <div class="step">
        <button data-key="${key}" data-by="-1" ${locked||vals[0]===value?'disabled':''} aria-label="${t('减小','Decrease')} ${local(label)}">−</button>
        <strong>${value}${suffix}</strong>
        <button data-key="${key}" data-by="1" ${locked||vals.at(-1)===value?'disabled':''} aria-label="${t('增大','Increase')} ${local(label)}">+</button>
       </div>
      </div>`;
    }).join('');
    for(const btn of $('knobs').querySelectorAll('button'))btn.onclick=()=>{
      const {key,by,lock:locked}=btn.dataset;
      if(locked){
        const on=lock.includes(locked);
        commit({...selected,[locked]:suite.base[locked]},on?lock.filter(k=>k!==locked):[...lock,locked]);
        $('knobs').querySelector('[data-lock="'+locked+'"]').focus();
      }else{
        const vals=[...new Set([...(suite.grid[key]||[]),suite.base[key],selected[key]])].sort((a,b)=>a-b);
        const next=vals[vals.indexOf(selected[key])+Number(by)];
        if(next!==undefined)commit({...selected,[key]:next});
        $('knobs').querySelector('[data-key="'+key+'"][data-by="'+by+'"]').focus();
      }
    };
    $('undo').disabled=!journal.canUndo;$('redo').disabled=!journal.canRedo;
    $('baseNow').disabled=Object.keys(selected).every(k=>suite.base[k]===selected[k]);
  }
  function commit(changed,pins=lock){
    stop();
    if(JSON.stringify(changed)===JSON.stringify(selected)&&pins===lock)return;
    mark();
    selected={...changed};lock=[...pins];proposed=null;viewTrial=true;
    retest();persist();
  }
  const resultClass=r=>r.was?(r.now?'same':'lost'):(r.now?'gain':'miss');
  const resultName=r=>r.was?(r.now?t('通过','Pass'):t('退步','Lost')):(r.now?t('改善','Gain'):t('未过','Miss'));
  const resultIcon=r=>r.was?(r.now?icon('check'):'−'):(r.now?'+':'×');
  const labelFor=(r)=>({
    shore:t('第一段落地','First landing'),headroom:t('避开悬石','Clear arch'),deliver:t('送达','Delivery'),
    hull:t('船体无伤','Hull intact'),wave:t('清掉三架','Clear three'),reserve:t('剩余电量','Battery'),
    fleet:t('命中目标','Targets'),finish:t('取胜','Victory'),chain:t('连续出牌','Combo'),
    safety:t('存活血量','Health'),win:t('击倒敌人','Defeat foe'),light:t('点亮灯塔','Beacon'),
    fuse:t('不过载','Safe peak')})[r.id]||r.id;
  function showScores(){
    const s=report.summary;
    $('score').innerHTML=`<div class="sumLine"><span>${icon('test')}${t('复测','Retest')}</span><span class="grow"></span>
      <span class="tally">${s.before}/${s.count} ${icon('arrow')} <b>${summary(s)}</b></span></div>
      <div class="byline"><span>${t('场景','Scenario')}</span><span class="grow"></span><span class="gain">+${s.gained} ${t('改善',s.gained===1?'gain':'gains')}</span><span class="lost">−${s.lost} ${t('退步','lost')}</span></div>`;
    $('tests').innerHTML=suite.cases.map((c,i)=>{
      const items=report.rows.filter(row=>row.case===c.id);
      return `<div class="row ${i===caseIndex?'chosen':''}">
        <button data-case="${i}" aria-pressed="${i===caseIndex}"><span>${esc(caseLabel(i))}</span>${c.role==='verify'?`<i>${t('验证','Verify')}</i>`:''}</button>
        ${c.source!=='scripted'&&suite.cases.length>1?`<button class="drop only" type="button" data-drop="${i}" title="${t('移出本次复测','Remove from tests')}" aria-label="${esc(t('移出 ','Remove ')+caseLabel(i))}">${icon('close')}</button>`:''}
        ${items.map(r=>`<button type="button" data-check="${report.rows.indexOf(r)}" class="pill ${resultClass(r)}" aria-label="${esc(caseLabel(i)+' · '+labelFor(r)+' · '+resultName(r))}" title="${esc(labelFor(r)+' · '+appUnit()+' '+r.at+' · '+resultName(r))}">${resultIcon(r)}</button>`).join('')}
      </div>`;
    }).join('');
    for(const b of $('tests').querySelectorAll('button'))b.onclick=()=>{
      const drop=b.dataset.drop;
      if(drop!==undefined){
        const index=Number(drop);
        show(t('移出本次复测？','Remove this recording?'),`<p>${esc(caseLabel(index))} · ${t('可撤销，已导出的文件不受影响。','Undo is available. Existing files are unaffected.')}</p>
          <div class="get">${action('saveTake','download',t('单独保存','Save first'),'soft')}${action('removeTake','close',t('移出','Remove'),'primary')}</div>`);
        $('saveTake').onclick=()=>download(name+'-take.json',{...cfg(),cases:[suite.cases[index]]});
        $('removeTake').onclick=()=>{
          $('modal').close();mark();
          suite={...suite,cases:suite.cases.filter((_,i)=>index!==i)};
          switchCase(caseIndex>index?caseIndex-1:Math.min(caseIndex,suite.cases.length-1));
          persist();tip(t('已移出当前测试。','Removed from this session.'));
        };
        return;
      }
      const ix=b.dataset.check;
      if(ix===undefined)switchCase(Number(b.dataset.case));
      else {
        const r=report.rows[Number(ix)];
        switchCase(suite.cases.findIndex(c=>c.id===r.case),r);
      }
    };
  }
  function switchCase(i,rule){
    stop();caseIndex=i;
    const rows=report.rows.filter(r=>r.case===suite.cases[i].id);
    focusRule=rule||rows.find(r=>r.was&&!r.now)||rows.find(r=>!r.was&&r.now)||rows[0];
    frame=focusRule.at;viewTrial=true;retest();
    if(matchMedia('(max-width: 900px)').matches) $('world').scrollIntoView({block:'nearest'});
  }
  function value(x){return typeof x==='boolean'?(x?t('是','yes'):t('否','no')):String(x)}
  function draw(){
    const c=suite.cases[caseIndex];
    const state=live?.state??screenState();
    const sample=live?.tick??frame;
    const dual=split&&!live;
    $('world').closest('.scene').classList.toggle('dual',dual);
    $('reference').parentElement.hidden=!dual;$('afterLabel').hidden=!dual;
    if(dual)Paint.draw($('reference'),g,states[0][frame],zh,null);
    Paint.draw($('world'),g,state,zh,viewTrial&&!live&&!dual?states[0][frame]:null);
    $('old').setAttribute('aria-pressed',String(!viewTrial&&!dual));
    $('next').setAttribute('aria-pressed',String(viewTrial&&!dual));
    $('split').setAttribute('aria-pressed',String(dual));
    if(live){
      $('liveState').textContent=t('录制中','Recording')+(suite.clock.hz&&!fullSpeed?' · 0.5×':'')+' · '+sample+' / '+live.steps;
      return;
    }
    $('fork').disabled=frame>=c.steps||!viewTrial;
    $('fork').title=!viewTrial?t('切到改后再接手','Choose After to take over'):frame>=c.steps?t('拖动到结尾之前','Scrub back before the end'):t('保留前面的操作，从下一步自己玩','Keep earlier actions and play the next step');
    $('scan').disabled=c.events.length===0;
    $('scan').title=c.events.length?$('scan').getAttribute('aria-label'):t('本局没有输入。请先录制一局。','Record an action first.');
    $('stamp').textContent=appUnit()+' '+frame+' / '+c.steps;
    $('seek').value=frame;$('seek').style.setProperty('--fill',100*frame/c.steps+'%');
    $('prev').disabled=frame===0;$('forward').disabled=frame===c.steps;
    const row=focusRule&&focusRule.at===frame?report.rows.find(r=>r.id===focusRule.id&&r.case===c.id):null;
    if(row){
      $('caption').textContent=labelFor(row)+' · '+value(row.before)+' → '+value(row.after)+' · '+resultName(row);
      $('caption').className=resultClass(row);
    }else{
      const n=info.primary[2];
      const x=g.observe(states[0][frame])[n],y=g.observe(states[1][frame])[n];
      $('caption').textContent=local(info.primary)+' '+value(x)+' → '+value(y)+'  ·  '+c.events.length+t(' 次操作',c.events.length===1?' action':' actions');
      $('caption').className='';
    }
    const diff=report.cases[caseIndex].firstChange;
    $('different').textContent=diff?t('首次变化 · '+appUnit()+' '+diff,'First change · '+diff):t('结果相同','No change');
    $('different').disabled=!diff;
    $('different').onclick=()=>{if(diff){stop();frame=diff;focusRule=null;draw()}};
  }
  function knobsString(params){return Object.entries(params).map(([k,v])=>local(info.knobs[k])+' '+v).join(' · ')}
  function advice(){
    const e=$('advice');
    if(!proposed){
      const r=report.firstLoss;
      e.innerHTML=r?`<button id="loss"><strong>${t('退步','Lost')}</strong>${esc(labelFor(r))} · ${appUnit()} ${r.at} ${icon('right')}</button>`:`<p>${report.summary.after===report.summary.count?t('全过。换一组操作，看看还稳不稳。','All pass. Try your own input next.'):t('没有新增退步，仍有未通过的检查。','No new losses. Some checks still fail.')}</p>`;
      if(r)$('loss').onclick=()=>switchCase(suite.cases.findIndex(c=>c.id===r.case),r);
      return;
    }
    const b=proposed.best;
    e.innerHTML=`<p>${t('试了 ','Tried ')}${proposed.tested}${t(' 组，只按调校场景选。',' settings on tuning cases.')}</p>`;
    if(!b){e.innerHTML+=`<p>${t('范围内没有保住原有结果的组合。','None preserved the tuning checks.')}</p>`;return}
    e.innerHTML+=`<strong>${esc(knobsString(b.params))}</strong><p>${t('调校','Tuning')} ${summary(b.tune)} ${b.verify.count?'· '+t('验证','Verify')+' '+summary(b.verify):''}</p>`;
    if(b.summary.lost){e.innerHTML+=`<p class="lost">${t('验证场景有退步，保留当前设置。','Rejected on verification. No change applied.')}</p>`;return}
    if(Object.keys(b.params).every(k=>selected[k]===b.params[k])){
      e.innerHTML+=`<p>${t('当前已经是这组设置。','Already using these settings.')}</p>`;return;
    }
    e.innerHTML+=action('preview','check',t('试用方案','Try setting'),'recommend');
    $('preview').onclick=()=>{
      commit(b.params);tip(t('已试用，可撤销','Applied. Undo is available.'));
      if(matchMedia('(max-width: 960px)').matches)$('world').scrollIntoView({block:'start'});
    };
  }
  function search(){
    stop();
    try{
      proposed=R.run(g,cfg(),{search:true,lock}).search;
      advice();
      if($('preview'))$('preview').focus({preventScroll:true});
      $('advice').scrollIntoView({block:'nearest'});
    }catch(err){
      proposed=null;
      const note=err.message.includes('at least one tuning case')?
        t('这份测试集只含验证场景。请另录一局用来调参，保留当前验证操作。','This suite only contains verification cases. Record a different input for tuning.'):
        err.message.includes('120,000')?t('动作太多，请锁定一个参数缩小范围，或保存后移出几组操作。','Lock a parameter to reduce the grid, or save and remove recordings.'):err.message;
      $('advice').innerHTML=`<p>${esc(note)}</p>`;$('advice').scrollIntoView({block:'nearest'});
    }
  }


  function shift(delta){
    if(live)return;
    stop();focusRule=null;frame=cap(frame+delta,0,suite.cases[caseIndex].steps);draw();
  }
  function stop(){
    cancelAnimationFrame(raf);playing=false;live=null;
    if(!$('replay'))return;
    root.classList.remove('active');
    root.querySelector('.shelf').inert=false;
    $('finish').hidden=true;
    $('liveState').hidden=true;$('pad').hidden=true;$('guide').hidden=false;
    $('drive').innerHTML=icon('pad')+t('自己玩','Play');
    $('drive').setAttribute('aria-label',t('自己玩','Play'));
    $('drive').title=$('drive').getAttribute('aria-label');
    $('replay').innerHTML=icon('play')+t('回放','Replay');
    $('replay').setAttribute('aria-label',t('回放','Replay'));
    $('replay').title=$('replay').getAttribute('aria-label');
    for(const e of document.querySelectorAll('[data-paused]')){e.disabled=false;delete e.dataset.paused}
  }
  function toggle(){
    if(live)return;
    if(playing){stop();draw();return}
    stop();playing=true;focusRule=null;
    if(frame===suite.cases[caseIndex].steps)frame=0;
    start=performance.now()-1000*frame/rate();
    $('replay').innerHTML=icon('pause')+t('暂停','Pause');
    $('replay').setAttribute('aria-label',t('暂停','Pause'));
    $('replay').title=$('replay').getAttribute('aria-label');
    const paint=now=>{
      if(!playing)return;
      const end=suite.cases[caseIndex].steps;
      const step=cap(Math.floor((now-start)*rate()/1000),0,end);
      if(step!==frame){frame=step;draw()}
      if(frame===end)stop();else raf=requestAnimationFrame(paint);
    };
    draw();raf=requestAnimationFrame(paint);
  }
  function abort(){stop();draw();tip(t('已退出，保留上一次完整操作。','Stopped. Last full recording kept.'))}
  function startLive(take=false,resume=null){
    stop();focusRule=null;
    if(suite.cases.length>=64){
      show(t('本组已满','Suite is full'),`<p>${t('先保存记录，再点操作旁的 × 移出一局，即可继续录制。','Save your suite, then remove a recording with × to make room.')}</p>${action('fullSave','download',t('保存全部操作','Save all inputs'),'primary')}`);
      $('fullSave').onclick=()=>download(name+'-suite.json',cfg());return;
    }
    const branch=resume||(take?{row:suite.cases[caseIndex],frame}:null);
    let initial;
    if(branch)initial=N.branch(g,selected,branch.row,branch.frame);
    else{
      const seed=g.suite.cases[0].seed;
      const checks=[g.goal];
      if(name==='prism')checks.push({id:'fuse',metric:'peak',at:4,op:'lte',value:17});
      initial={state:g.reset({...selected},seed),prefix:[],tick:0,steps:g.playSteps,seed,role:'tune',checks};
    }
    const rec=R.recorder(N.freshId(suite,branch?'branch':'play'),initial.seed);
    for(const e of initial.prefix)rec.push(...e);
    live={...initial,rec,queue:[],branch,inputs:initial.prefix.length};
    viewTrial=true;
    root.classList.add('active');
    root.querySelector('.shelf').inert=true;
    $('drive').innerHTML=icon('stop')+t('退出','Stop');
    $('drive').setAttribute('aria-label',t('退出','Stop'));
    $('drive').title=$('drive').getAttribute('aria-label');
    $('guide').hidden=true;$('liveState').hidden=false;$('pad').hidden=false;
    for(const b of document.querySelectorAll('.bench button,.timeline button,.timeline select,.timeline input, #side button, .foot button, #replay, #pace, .shelf button, .head button, .statusLine button')){
      if(!b.disabled){b.dataset.paused='';b.disabled=true}
    }
    $('pad').innerHTML=info.keys.map((k,i)=>`<button type="button" data-act="${i}">${local(k)} <kbd>${name==='jump'?'␣':i+1}</kbd></button>`).join('');
    const inputs=$('pad').querySelectorAll('button');
    for(const b of inputs){
      // Complete a turn on click. Hiding the pad on touch-down lets a synthetic
      // click fall through onto the Replay button underneath the final card.
      if(suite.clock.hz)b.onpointerdown=e=>{if(e.button===0){e.preventDefault();press(+b.dataset.act)}};
      b.onclick=e=>{if(!suite.clock.hz||e.detail===0)press(+b.dataset.act)};
    }
    $('world').focus({preventScroll:true});
    start=performance.now()-1000*live.tick/rate();draw();
    if(suite.clock.hz)raf=requestAnimationFrame(advance);
  }
  function playStep(){
    const batch=live.queue;
    live.queue=[];live.tick++;
    for(const e of batch)live.rec.push(...e);
    const state=g.step(live.state,batch,live.tick);
    if(state!==undefined)live.state=state;
    if(live.tick===live.steps){finishLive();return}
  }
  function advance(now){
    if(!live||!suite.clock.hz)return;
    const goal=cap(Math.floor((now-start)*rate()/1000),0,live.steps);
    const old=live.tick;
    while(live&&live.tick<goal)playStep();
    if(live&&live.tick!==old)draw();
    if(live)raf=requestAnimationFrame(advance);
  }
  function press(i){
    if(!live||i<0||i>=info.keys.length)return;
    if(suite.clock.hz){
      // Resolve elapsed ticks before queueing an input, even if frames were skipped.
      cancelAnimationFrame(raf);advance(performance.now());if(!live)return;
    }
    const tick=live.tick+1;
    const event={jump:[tick,'jump'],orbit:[tick,'pulse',i],duel:[tick,['slash','guard','mend'][i]],prism:[tick,'flip',i]}[name];
    if(live.queue.length>=8)return;
    if(live.inputs>=1200){tip(t('本局已录满 1200 次操作。','Input limit reached for this run.'));return}
    live.inputs++;live.queue.push(event);
    if(!suite.clock.hz){playStep();if(live)draw()}
  }
  function onPointer(e){
    if(!live||e.button!==0)return;
    e.preventDefault();
    const rect=$('world').getBoundingClientRect();
    const x=1000*(e.clientX-rect.left)/rect.width, y=520*(e.clientY-rect.top)/rect.height;
    if(name==='jump')press(0);
    if(name==='orbit')press(cap(Math.floor((x-72)/285),0,2));
    if(name==='duel'&&y>400&&x>=184&&x<835)press(Math.floor((x-184)/217));
    if(name==='prism')press(g.mirrors.findIndex(([a,b])=>Math.hypot(x-220-70*a,y-90-65*b)<=51));
  }
  function finishLive(){
    const {steps,checks,role,branch}=live;
    const row=live.rec.finish(steps,checks,role);
    const recorded=branch?{...row,source:'generated'}:row;
    const captured=N.preserveRole(suite,recorded);
    const expected=g.observe(live.state);
    stop();
    const index=suite.cases.length;
    const update={...suite,cases:[...suite.cases,captured]};
    try{
      if(!captured)throw Error(t('这条路线已用于调校。不能重复计算为独立验证，可单独保存。','Already used in tuning. Save this route separately instead of counting it as verification.'));
      const replay=R.trace(g,selected,captured);
      if(JSON.stringify(replay.at(-1))!==JSON.stringify(expected))throw Error(t('回放与现场不同','Live and replay differ'));
      R.validate(update);
    }catch(err){
      show(t('未合并这局操作','Recording kept separately'),`<p>${esc(err.message)}</p>${action('solo','download',t('单独保存','Save this recording'),'soft')}`);
      $('solo').onclick=()=>download(name+'-recording.json',{...cfg(),cases:[recorded]});return;
    }
    mark();suite=update;caseIndex=index;frame=captured.steps;focusRule=checks[0];retest();persist();
    const statuses=report.rows.filter(r=>r.case===captured.id);
    const won=statuses.every(r=>r.now);
    let hint=won?local(info.explain):local(info.hint);
    if(name==='jump'&&!won)hint=expected.bumped?t('撞到悬石了。试着降低起跳力度。','Hit the arch. Try less lift.'):t('在红旗附近跳起，共两次。','Jump twice, close to the flags.');
    if(name==='prism'&&!won&&expected.peak>17)hint=t('中继过载了。试着降低入射强度。','Relay overload. Try reducing the source.');
    const canTune=!won&&report.firstLoss;
    $('finish').hidden=false;
    $('finish').innerHTML=`<h2>${won?(branch?t('本组检查通过','Checks passed'):t('挑战成功','Cleared')):t('再试一次','Try again')}</h2>
      <p>${esc(hint)}</p><p>${t('本次操作已加入复测','Added to this session')} · ${captured.events.length} ${t('次操作',captured.events.length===1?'action':'actions')}</p>
      <div>${action('retry','undo',t('重来','Retry'),'primary')}${action('inspect','test',t('看复测','Review'),'soft')}${canTune?action('repair','tune',t('调参数','Tune'),'soft'):''}</div>`;
    if(canTune)$('repair').onclick=search;
    $('retry').onclick=()=>startLive(!!branch,branch);$('inspect').onclick=()=>{stop();draw();$('tests').lastElementChild.scrollIntoView({block:'nearest'})};
    $('tests').scrollTop=$('tests').scrollHeight;
    $('retry').focus({preventScroll:true});
  }
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.repeat||document.querySelector('dialog[open]'))return;
    if(e.ctrlKey||e.metaKey){
      if(live||e.target.closest('input,select,textarea,[contenteditable]'))return;
      const shortcut={KeyK:commands,KeyS:()=>library(true),KeyZ:()=>travel(e.shiftKey?'redo':'undo'),KeyY:()=>travel('redo')}[e.code];
      if(shortcut){e.preventDefault();shortcut()}
      return;
    }
    if(live){
      if(e.code==='Escape'){e.preventDefault();abort();return}
      const index=name==='jump'&&(e.code==='Space'||e.code==='ArrowUp')?0:Number(e.key)-1;
      if(Number.isInteger(index)&&index>=0&&index<info.keys.length){
        e.preventDefault();press(index);
      }
      return;
    }
    if(e.target.closest('input,select,textarea,button,a'))return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();shift(e.key==='ArrowLeft'?-1:1)}
    else if(e.code==='Space'){e.preventDefault();toggle()}
    else if(e.code==='KeyR')startLive();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&(playing||live)){if(live)abort();else stop()}
  });


  function show(title,markup,style=''){
    stop();draw();
    updateURL();
    $('modal').className=style;
    $('dialogTitle').textContent=title;
    $('dialogBody').innerHTML=markup;
    if($('offline-games'))for(const a of $('dialogBody').querySelectorAll('a')){
      if(a.href===farmLink())a.onclick=e=>{e.preventDefault();guest('farm')};
    }
    if(!$('modal').open)$('modal').showModal();
    $('modal').scrollTop=0;
  }
  function download(file,data){
    const asText=typeof data==='string';
    // Keep exported evidence within the same byte limit as the CLI and viewer.
    const blob=new Blob([asText?data:JSON.stringify(data)],{type:asText?'text/markdown;charset=utf-8':'application/json'});
    if(!asText&&blob.size>32*1024*1024){
      const pairOnly=data.format==='lappatch-runs/1'&&data.plan.search;
      show(t('文件超过 32 MiB','File exceeds 32 MiB'),
        `<p>${t('请缩小测试范围。也可以单独保存测试集，保留全部操作。','Narrow the test range or export the suite to keep all inputs.')}</p>
        <div class="get">${pairOnly?action('pairOnly','download',t('仅下载改前与改后实测','Save before and after only'),'primary'):''}
        ${action('keepSuite','download',t('测试集 JSON','Suite JSON'),'soft')}</div>`);
      if(pairOnly)$('pairOnly').onclick=()=>download(file,measured(false));
      $('keepSuite').onclick=()=>download(name+'-suite.json',cfg());
      return;
    }
    saveBlob(file,blob);
  }
  function saveBlob(file,blob){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  function measured(search=!!proposed){
    return R.simulate(g,R.plan(cfg(),{lock,search}));
  }
  function runOptions(s,pins,includeSearch=true){
    const flags=pins.map(key=>' --lock '+key).join('');
    if(includeSearch)try{R.plan(s,{lock:pins,search:true});return flags+' --search'}catch{}
    return flags;
  }
  function saveReport(data,frozen=null,index=1){
    try{
      const runs=data||measured();
      const html=PlaytestReport.html(runs,{frozen,lang:lang(),index});
      saveBlob(runs.plan.suite.game+'-report.html',new Blob([html],{type:'text/html;charset=utf-8'}));
    }catch(err){
      show(t('未能生成报告','Report not created'),`<p>${esc(err.message)}</p>`);
    }
  }
  async function project(btn){
    const source=name,saved=structuredClone(cfg()),pins=[...lock],request=local(info.ask);
    const files={'index.html':'assets/starter.html','game.js':'assets/games/'+source+'.js',
      'playtest.cjs':'scripts/playtest.cjs','replay.js':'scripts/replay.js','LICENSE':'LICENSE',
      'package.json':'package.json','PROTOCOL.md':'references/protocol.md',
      'report.js':'scripts/report.js','notebook.js':'assets/notebook.js','bench.js':'assets/bench.js',
      'COVERAGE.md':'references/coverage.md','REPORT.md':'references/report.md',
      'room.js':'assets/room.js','room.css':'assets/room.css','paint.js':'assets/paint.js'};
    const embedded=$('starter-files');
    const copy=embedded&&JSON.parse(embedded.textContent);
    const pack={'suite.json':JSON.stringify(saved,null,2)+'\n',
      'baseline.json':JSON.stringify({...saved,base:{...saved.trial}},null,2)+'\n'};
    btn.disabled=true;
    try{
      if(!copy&&location.protocol==='file:')throw Error('Open Playtest.html for offline export.');
      for(const [to,from] of Object.entries(files)){
        if(copy){if(!copy[from])throw Error('Missing '+from);pack[to]=copy[from];continue}
        const response=await fetch('skills/xqc-playtest/'+from,{mode:'same-origin',cache:'no-store'});
        if(!response.ok)throw Error('Missing '+from);
        pack[to]=await response.text();
      }
      // Literal JSON is parsed as data, never interpolated into executable expressions.
      const literal=JSON.stringify(JSON.stringify(saved)).replaceAll('<','\\u003c');
      pack['game.js']+='\n// Starting configuration exported from LapPatch. Keep baseline.json fixed for the next edit.\n'+
        ';(typeof module==="object"?module.exports:globalThis.ArcadeGames.'+source+').suite=JSON.parse('+literal+');\n';
      for(const doc of ['PROTOCOL.md','COVERAGE.md','REPORT.md']){
        pack[doc]=pack[doc].replace(/\]\((panel|engines|protocol|coverage|report)\.md\)/g,(_,ref)=>{
          const local=ref.toUpperCase()+'.md';
          return ']('+(pack[local]?local:repo+'/blob/main/skills/xqc-playtest/references/'+ref+'.md')+')';
        });
      }
      const compare=runOptions(saved,pins);
      pack['PLAYTEST.md']=[
        '# '+title(source),'',
        t('打开 index.html 试玩。game.js 末尾的 trial 是本项目的启动参数。suite.json 保存从工作台带来的原始对照，baseline.json 把导出时的启动值作为下一轮基准。',
          'Open index.html. The trial at the end of game.js controls startup. suite.json retains the workshop comparison. baseline.json takes the exported startup settings as the next baseline.'),
        '',request,'',
        t('复现工作台结果','Reproduce the workshop comparison'),'',
        '~~~sh','node playtest.cjs run suite.json ./game.js'+compare,'~~~','',
        t('改动前先保存当前版本。保留 baseline.json 和 before.json。改动后检查实际启动值并生成报告。每次使用新文件名。',
          'Capture the current version before editing. Keep baseline.json and before.json fixed. After editing, test startup and review the result. Choose fresh output paths.'),
        '','~~~sh','node playtest.cjs run baseline.json ./game.js --save before.json --check-defaults',
        '# '+t('此时修改 game.js，再执行下面两行。','Edit game.js now. Then run the following two commands.'),
        'node playtest.cjs run baseline.json ./game.js --before before.json --use-defaults --strict --save after.json',
        'node report.js after.json --before before.json --out review.html --lang '+lang(),
        '~~~','',t('出现新增失败时返回 1，仍会写出 after.json 供检查。分享报告前核对其中的操作和观测值。',
          'A new loss exits 1 and still writes after.json for inspection. Review inputs and observations before sharing.'),
        '', 'See PROTOCOL.md, REPORT.md and COVERAGE.md.'].join('\n')+'\n';
      const url=URL.createObjectURL(new Blob([Kit.zip(pack,Object.keys(pack))],{type:'application/zip'}));
      const el=document.createElement('a');el.href=url;el.download='LapPatch-'+source+'.zip';el.click();
      setTimeout(()=>URL.revokeObjectURL(url),15000);
      if($('status'))$('status').textContent=t('已生成，解压后打开 PLAYTEST.md。','Ready. Unzip and open PLAYTEST.md.');
    }catch(err){
      if($('status'))$('status').textContent=t('未生成。请用在线版或 Playtest.html 重试。','Use the online version or Playtest.html to try again.')+' '+err.message;
    }finally{btn.disabled=false}
  }
  function exportPanel(){
    show(t('导出与分享','Export & share'),`<p>${t('测试集包含本次页面中的操作、种子和判定条件，离开前可保存到本地。战报不含操作序列。','Suites include this session’s actions, seeds and checks. Save before leaving. Markdown omits input sequences.')}</p>
      ${starter?'':`<div class="get">${action('project','code',t('导出可玩项目 ZIP','Export playable ZIP'),'primary')}<span>${title(name)} · ${suite.cases.length} ${t('组操作','cases')}</span></div><p id="status" role="status">${t('含游戏源码、当前参数、全部操作和复测工具。','Includes source, current settings, all actions and replay tools.')}</p>`}
      <div class="reportOption">${action('htmlReport','report',t('交互报告 HTML','Interactive HTML'),'soft')}<span>${t('离线打开，包含原始操作和观测值，分享前请检查。','Works offline. Review included actions and observations before sharing.')}</span></div>
      <div class="options">${action('data','download',t('测试集 JSON','Suite JSON'),'soft')}
      ${action('evidence','download',t('双次实测 JSON','Raw runs JSON'),'soft')}
      ${action('table','download',t('成绩表 Markdown','Markdown table'),'soft')}</div>
      <p>${t('用以下命令在相应模板目录复测。','Replay in the matching starter directory.')}</p>
      <pre>node playtest.cjs run ${name}-suite.json ./game.js${esc(runOptions(cfg(),lock,!!proposed))}</pre>
      <p>${t('分享前请检查文件。这里不会上传记录。','Review files before sharing. Records stay on this device.')}</p>`);
    if($('project'))$('project').onclick=e=>project(e.currentTarget);
    $('htmlReport').onclick=()=>saveReport();
    $('data').onclick=()=>download(name+'-suite.json',cfg());
    $('evidence').onclick=()=>download(name+'-runs.json',measured());
    $('table').onclick=()=>download(name+'-report.md',R.markdown({...report,search:proposed}));
  }
  // Prompts are prepared locally. Edits are kept separately for each combination.
  const drafts=new Map();
  const genres=[
    ['种田经营','Farming','做一个播种、浇水、过夜、收获的种田游戏。让人更早买第二块田，同一天不能重复领粮。','Grow and harvest crops over several days. Bring the second field within reach sooner without double harvests.'],
    ['塔防策略','Tower defense','做一个能摆塔、升级、守城的塔防游戏。改善慢塔漏怪，同一份金币比两种布阵，别改敌人血量。','Place, upgrade and defend with towers. Compare two layouts at the same budget. Reduce leaks without changing enemy HP.'],
    ['动作战斗','Action','做一个能闪避和反击的动作游戏。录下攻击落点前后各一帧的闪避，改善晚按的手感，硬直时不能无敌。','Dodge and counter a telegraphed attack. Replay one tick on either side of impact. Improve late dodges without invulnerability during stun.'],
    ['生存闯关','Survival','做一个能走位、清怪和选升级的生存游戏。用相同路线和刷怪种子测第一波，减少开局暴毙，限制连续回血。','Survive a wave, clear enemies and choose a perk. Replay a fixed route and spawn seeds to reduce early deaths. Cap repeated healing.'],
    ['卡牌构筑','Deckbuilding','做个抽牌、出牌、结算的卡组构筑游戏。用相同牌序对比快攻和防守，减少空过的回合，保留能量上限。','Draw and play cards in a deckbuilder. Use the same draw order for aggressive and defensive lines. Reduce skipped turns and keep the energy cap.'],
    ['推箱解谜','Puzzle','做个推箱子解谜游戏。允许撤销和重开。固定关卡复测两条解法和一次死局，检查撤销后箱子、开关、步数。','Build a crate puzzle with undo. Replay two solutions and a dead end. Check boxes, switches and move counts after undo.'],
    ['分支剧情','Narrative','做一段能选择、存档和重访的剧情游戏。复测两条分支和一次读档，检查角色记忆，奖励只发一次。','Build a branching story with saving and revisits. Replay two branches and a reload. Preserve character memory and award an item only once.'],
    ['双人合作','Co-op','做一个双人合作开门游戏。复测同时踩开关和重连，统一行动顺序，门只开一次。将双客户端联机测试单独列出。','Make two players open a gate together. Replay simultaneous switches and reconnects in stable order. Trigger exactly once. Test real clients separately.'],
    ['3D 探索','3D exploration','做个第三人称寻宝游戏。记录移动和视角输入，复测绕柱后目标是否可见，保证相机不穿墙。再到引擎里看实际画面。','Find treasure in third person. Record movement and camera input. Test visibility around a pillar and prevent camera clipping. Check actual rendered views in the engine.'],
    ['面馆排单','Time management','做一间深夜面馆，安排三份订单，在末班车开走前出餐。比较同一批客人多等 0、1、2 分钟的结局，验证不能重复收费，完全逆序仍会失败。','Serve three orders before the last bus. Compare patience of zero, one and two minutes. Prevent double charges and make sure reversing the whole queue still fails.'],
    ['平台跳跃','Platformer','做一段有缺口与低顶的跳跃关卡。试着在离地前后按跳，给晚按的玩家一些宽限，但不能撞到低顶或触发二段跳。','Cross a gap and a low arch. Vary the jump around the edge, allowing late input without a head bump or a second jump.'],
    ['弹幕射击','Arcade shooter','做一个能躲避和反击的弹幕关卡。每次只挪动三连射的第二发，改善容错，确保备用电量和下一波命中数。','Dodge and fire through a wave. Move only the second shot of a burst. Improve timing tolerance while protecting reserve charge and next-wave hits.'],
    ['回合战棋','Tactics','做一场小队解救人质的回合战棋。比较两种走位，改善多人堵路，但不能穿过敌人或重复扣行动点。','Rescue a stranded ally on a turn-based grid. Compare two routes. Reduce friendly blocking without crossing enemies or charging movement twice.'],
    ['自动生产','Factory','做一个能铺传送带和装配零件的小工厂。重复同一组建造操作，改善积压，逐步检查物料总数和停电后重启。','Route parts through a small assembly line. Replay construction and restart after an outage. Reduce queues and verify item conservation at each step.'],
    ['竞速漂移','Racing','做一段短赛道。记录入弯和松手的时间，减少出弯滑动，同时检查过门、圈速和不同入弯速度。','Race a short circuit. Record steering and release times. Reduce drift on exit without missing gates or hurting lap times at different entry speeds.'],
    ['自定玩法','Custom','按我的游戏构想做一个有完整循环的可玩版本。找出一个值得改善的体验和一个不能破坏的规则。','Build a playable round from my idea. Pick one experience to improve and one rule to protect.']
  ];
  const genreIds=['farm','beacon','action','survival','duel','puzzle','story','coop','3d','noodle','jump','orbit','tactics','factory','race','custom'];
  const engineIds=['javascript','godot','python','csharp','other'];
  let lastGenre=Math.max(0,genreIds.indexOf(query.get('genre')));
  let lastEngine=Math.max(0,engineIds.indexOf(query.get('engine')));
  let lastMode=['demo','current'].includes(query.get('mode'))?query.get('mode'):'new';
  function connect(using){
    show(t('用 Skill 做自己的游戏','Build with the skill'),`
      <div class="get">${link(skill,'download',t('下载 xqc-playtest.zip','Get xqc-playtest.zip'),'primary')}
      ${link(repo+(zh?'#安装-skill':'/blob/main/README.en.md#install-the-skill'),'enter',t('安装说明','Setup guide'),'plain')}</div>
      <p>${t('把解压出的 xqc-playtest 文件夹放入项目的 .agents/skills/，在 Codex 中打开这个项目。','Put the extracted xqc-playtest folder in your project’s .agents/skills/ and open the project in Codex.')}</p>
      <div class="inputs"><select id="mode" aria-label="${t('项目类型','Project type')}"><option value="new">${t('从零制作','Build from scratch')}</option><option value="current">${t('接入已有游戏','Use my project')}</option><option value="demo">${t('修改此模板','Edit this starter')}</option></select>
      <select id="genre" aria-label="${t('游戏类型','Genre')}">${genres.map((row,i)=>`<option value="${i}">${local(row)}</option>`).join('')}</select>
      <select id="engine" aria-label="${t('游戏引擎','Game engine')}">${['JavaScript','Godot 4','Python','Unity / C#',t('其他引擎','Other engine')].map(e=>`<option>${e}</option>`).join('')}</select></div>
      <input id="idea" type="text" maxlength="420" autocomplete="off" aria-label="${t('你的想法','Your idea')}" placeholder="${t('补充自己的玩法或碰到的问题…','Add your idea or a specific problem…')}">
      <div class="briefOptions"><label><input type="checkbox" id="probe" checked>${t('测试邻近操作','Try nearby inputs')}</label><label><input type="checkbox" id="reviewFile">${t('生成离线报告','Create offline report')}</label></div>
      <textarea id="brief" rows="6" maxlength="2000" aria-label="${t('给 Codex 的需求','Codex prompt')}"></textarea>
      <div class="lineHead">${action('copy','copy',t('复制需求','Copy prompt'),'soft')}<span id="copyState" role="status"></span><div class="grow"></div><button type="button" id="rewrite" hidden>${t('用选项重新生成','Regenerate')}</button></div>
      ${starter?'':`<div id="saveHere">${action('takeProject','download',t('导出此模板和操作','Export starter & inputs'),'plain')}<p id="status"></p></div>`}
      <details><summary>${t('命令行与游戏模板','CLI & starter projects')}</summary>
        <p>${t('从解压后的技能目录执行。JavaScript 工具包能接入你自己的网页。选「修改此模板」可生成带画面的示例。其他引擎提供测试桥和冲刺样例。','Run from the skill folder. The JavaScript kit attaches to your own page. Choose Edit this starter for a playable example. Native starters include a bridge and dash example.')}</p>
        <pre id="command"></pre>
        ${link(repo+'/blob/main/skills/xqc-playtest/references/panel.md','enter',t('网页接入面板','Browser panel'),'plain')}
        ${link(repo+'/blob/main/skills/xqc-playtest/references/engines.md','enter',t('引擎接入指南','Engine guide'),'plain')}</details>
      <hr><h3>${t('已有游戏的复测结果','Inspect results from your game')}</h3>
      <p>${t('打开命令行保存的 runs.json、report.json，或导入与模板匹配的测试集。只在本地读取数据，不运行导入的代码。','Open runs.json, report.json or a matching starter suite. Files stay local. Imported code is never run.')}</p>
      <div class="get">${action('read','file',t('选择 JSON 文件','Choose JSON file'),'soft')}
      ${starter?'':action('harvest','test',t('种田实测','Farm results'),'plain')}
      ${link(farmLink(),'pad',t('亲手种田','Play the farm'),'plain')}
      ${starter?'':action('ice','scope',t('塔防容错实测','Tower timing challenge'),'plain')}</div>
    `);
    if($('ice'))$('ice').onclick=()=>guest('beacon',true);
    $('mode').value=using?'demo':lastMode;
    $('genre').selectedIndex=lastGenre;
    $('engine').selectedIndex=$('mode').value==='demo'?0:lastEngine;
    if($('takeProject'))$('takeProject').onclick=e=>project(e.currentTarget);
    let key,generated;
    const update=(regenerate=false)=>{
      const mode=$('mode').value,isDemo=mode==='demo',native=isDemo?0:$('engine').selectedIndex;
      if(!using){
        lastMode=mode;
        if(!isDemo)lastEngine=native;
        lastGenre=$('genre').selectedIndex;
        // The address describes a preset only. Keep ideas and manual drafts private.
        updateURL('connect',{mode:mode==='new'?null:mode,genre:mode==='new'?genreIds[lastGenre]:null,
          engine:native?engineIds[native]:null});
      }
      $('engine').disabled=isDemo;
      $('genre').hidden=mode!=='new';
      if($('saveHere'))$('saveHere').hidden=!isDemo;
      const stack=$('engine').value,pattern=genres[Number($('genre').value)];
      const next=[mode,lang(),native,mode==='new'?$('genre').value:'',isDemo?name:''].join(':');
      if(key!==next)$('idea').value=drafts.get(next)?.idea??$('idea').value;
      key=next;
      const newGame=t('用 '+stack+' '+pattern[2],'Use '+stack+'. '+pattern[3]);
      const current=t('接入我现有的 '+stack+' 游戏，用项目里真实的输入和规则。先复现玩家反馈，再改一处。','Connect my existing '+stack+' game to its real input and rules. Reproduce my complaint before changing one thing.');
      const demo=t('用 '+name+' 模板做一个能玩的版本。'+local(info.ask)+' 当前试值为 ','Make a playable version from the '+name+' starter. '+local(info.ask)+' Trial ')+JSON.stringify(selected)+'.';
      const idea=$('idea').value.trim();
      const goal=mode==='new'&&$('genre').value===String(genres.length-1)&&idea?
        t('用 '+stack+' 制作我的游戏。','Build my game in '+stack+'.'):({new:newGame,current,demo})[mode];
      const hook=native===0&&!isDemo?t('给开发版接入可收起的复测面板。','Add an optional replay panel to the dev build.'):
        native>0?t('在原引擎执行相同计划，导出两次运行记录。','Run the plan twice in the actual engine and save observations.'):'';
      generated='$xqc-playtest '+goal+(idea?' '+idea+' ':' ')+hook+' '+t('保留重来入口。改动前保存基准，录下操作，用原操作复测。留一组场景最后验证，逐项报告退步并核对默认值。','Keep restart playable. Save a baseline before editing. Record actions, retest them and reserve a verification case. Report losses and check defaults.');
      if(!regenerate&&drafts.has(key)){
        $('probe').checked=drafts.get(key).probe;
        $('reviewFile').checked=drafts.get(key).review;
      }
      if($('probe').checked)generated+=' '+t('再试几种相邻时机、合法走法或不同开局，原判定不变。','Try nearby timings, legal alternatives or different seeds without changing the goals.');
      if($('reviewFile').checked)generated+=' '+t('给我一个含输入和观测值的本地 HTML 对比报告，不上传。','Create a local HTML comparison with inputs and observations. Keep it offline.');
      const prior=drafts.get(key);
      const manual=!regenerate&&prior?.manual;
      $('brief').value=manual?prior.text:generated;
      $('rewrite').hidden=!manual;
      drafts.set(key,{idea:$('idea').value,manual,text:$('brief').value,probe:$('probe').checked,review:$('reviewFile').checked});
      const base='node scripts/playtest.cjs ';
      const target=['javascript','godot','python','csharp'][native];
      $('command').textContent=isDemo?base+'init MyGame --game '+name+'\ncd MyGame\nnode playtest.cjs run suite.json ./game.js --check-defaults':
        !target?base+'plan suite.json --search --out plan.json':
        base+'init Testing --engine '+target+'\n'+(native?'cd Testing\nnode playtest.cjs plan suite.json --search --out plan.json':t('打开 Testing/PANEL.md','Read Testing/PANEL.md'));
      $('copyState').textContent='';
    };
    $('brief').oninput=()=>{
      const manual=$('brief').value!==generated;
      drafts.set(key,{text:$('brief').value,idea:$('idea').value,manual,probe:$('probe').checked,review:$('reviewFile').checked});
      $('rewrite').hidden=!manual;$('copyState').textContent='';
    };
    $('rewrite').onclick=()=>update(true);
    $('probe').onchange=$('reviewFile').onchange=()=>{
      const draft=drafts.get(key);
      draft.probe=$('probe').checked;draft.review=$('reviewFile').checked;
      update();
    };
    $('mode').onchange=()=>{
      if($('mode').value==='demo')$('engine').selectedIndex=0;
      else if($('engine').disabled)$('engine').selectedIndex=lastEngine;
      update();
    };
    $('engine').onchange=$('genre').onchange=$('idea').oninput=()=>update();
    update();
    $('read').onclick=()=>$('input').click();
    if($('harvest'))$('harvest').onclick=harvest;
    $('copy').onclick=async()=>{
      try{
        await navigator.clipboard.writeText($('brief').value);
        if($('copyState'))$('copyState').textContent=t('已复制','Copied');
      }catch{
        $('brief').select();$('copyState').textContent=t('按 Ctrl+C 复制','Press Ctrl+C');
      }
    };
  }

  // Imported JSON is never treated as code, HTML, a URL, or a module specifier.
  // Only measured settings may be selected. A report alone has no raw inputs.
  function explore(data,baseline=null,index=1,example=false){
    const session=R.review(data.plan,data,baseline);
    const p=data.plan,s=p.suite;
    const names=Object.keys(s.base);
    const settings=r=>names.map(k=>k+' '+r[k]).join(' · ')||t('默认设置','Default settings');
    const render=()=>{
      const r=session.at(index),b=r.search?.best;
      const rows=[...r.rows].sort((a,b)=>(b.was&&!b.now)-(a.was&&!a.now)||(b.now&&!b.was)-(a.now&&!a.was));
      const status=r.summary;
      const picks=p.params.map((item,i)=>`<option value="${i}">${i===0?t('原版','Base'):i===1?t('试用','Trial'):'#'+(i-1)} · ${esc(settings(item))}</option>`).join('');
      const sample=example;
      show(t('游戏复测','Replay checks')+' · '+(sample?t('霜前六日','Six days before frost'):s.game),`
        <div class="sumLine"><div class="large">${status.before}/${status.count} → ${summary(status)}</div><span class="grow"></span>
        <b class="gain">+${status.gained}</b>　<b class="lost">−${status.lost}</b></div>
        <div class="get"><p>${baseline?t('已载入旧版基准','Using frozen runs'):t('原版','Base')} · ${esc(settings(s.base))}</p>${sample?link(farmLink(),'pad',t('亲手种田','Play the farm'),'plain'):''}</div>
        <div class="inputs"><select id="point" aria-label="${t('已测参数','Tested settings')}">${picks}</select>
        ${action('md','download',t('战报','Table'),'soft')}
        ${action('settings','download',t('另存测试集','Save suite'),'soft')}</div>
        <div class="reportOption">${action('htmlReport','report',t('交互报告 HTML','Interactive HTML'),'soft')}<span>${t('含原始操作和观测值，分享前请检查。','Includes actions and observations. Review before sharing.')}</span></div>
        <p>${t('两次观测一致。','Both passes agree. ')}${r.search?t('已试 '+r.search.tested+' 组参数。','Tested '+r.search.tested+' settings. '):t('加 --search 可比较更多组合。','Use --search to measure more settings.')}</p>
        ${b?`<div class="selection"><p><b>${t('调校场景选中','Selected on tuning cases')}</b><br>${esc(settings(b.params))} · ${t('调校','Tuning')} ${summary(b.tune)} ${b.verify.count?' · '+t('验证','Verify')+' '+summary(b.verify):''}</p>
        ${b.summary.lost?`<span class="lost">${t('验证退步','Rejected')}</span>`:action('winner','test',t('查看','Inspect'),'soft')}</div>`:r.search?`<p>${t('没有组合能保住原有结果。','No eligible setting.')}</p>`:''}
        <div class="get">${action('freeze','file',t('对比改动前的实测文件','Compare an earlier run'),'plain')}
        ${baseline?action('clearBase','undo',t('移除基准','Clear baseline'),'plain'):''}</div>
        <input id="earlier" type="file" accept=".json,application/json" hidden><p id="freezeError" role="alert"></p>
        <div id="detail"></div>
        <table class="records"><thead><tr><th>${t('场景','Case')}</th><th>${unit(r.clock)}</th><th>${t('指标','Metric')}</th><th>${t('结果','Result')}</th></tr></thead>
        <tbody>${rows.map((v,i)=>`<tr data-row="${i}"><td><button class="jumpRow" data-go="${i}">${esc(v.case)}</button><small>${esc(v.id)}${v.role==='verify'?t(' · 验证',' · Verify'):''}</small></td><td>${v.at}</td><td>${esc(v.metric)}<small>${esc(value(v.before))} → ${esc(value(v.after))}</small></td><td class="${resultClass(v)}">${resultName(v)}</td></tr>`).join('')}</tbody></table>`);
      if(sample)updateURL('farm');
      $('freeze').onclick=()=>$('earlier').click();
      if($('clearBase'))$('clearBase').onclick=()=>explore(data,null,index,example);
      $('earlier').onchange=async e=>{
        const f=e.target.files[0];if(!f)return;
        try{
          if(f.size>32*1024*1024)throw Error(t('文件过大','File too large'));
          const previous=JSON.parse((await f.text()).replace(/^\uFEFF/,''));
          if(previous?.format!=='lappatch-runs/1')throw Error(t('请选择实测文件。','Select a raw runs file.'));
          if(e.target.isConnected)explore(data,previous,index,example);
        }catch(err){if(e.target.isConnected&&$('freezeError'))$('freezeError').textContent=t('未更换基准。','Baseline unchanged. ')+err.message}
      };
      $('point').value=index;
      const select=i=>{index=i;render()};
      $('point').onchange=e=>select(+e.target.value);
      if($('winner'))$('winner').onclick=()=>select(session.selected);
      $('htmlReport').onclick=()=>saveReport(data,baseline,index);
      $('md').onclick=()=>download('playtest-report.md',R.markdown(r));
      $('settings').onclick=()=>download('playtest-suite.json',{...s,trial:r.params});
      function inspectRow(i,scroll){
        const row=rows[i],ci=s.cases.findIndex(c=>c.id===row.case),meta=r.cases[ci],c=s.cases[ci];
        const info=$('detail');
        info.innerHTML=`<div class="sumLine"><strong>${esc(row.case)} · ${esc(row.metric)}</strong><span class="grow"></span><small>${unit(r.clock)} <b id="position"></b> / ${c.steps}</small></div>
          <div class="lineHead">${action('priorStep','left',t('上一步','Previous step'),'only')}<input type="range" id="scrollStep" min="1" max="${c.steps}" value="${row.at}" aria-label="${t('回看操作','Replay steps')}">${action('nextStep','right',t('下一步','Next step'),'only')}</div>
          <div id="metrics"></div>
          <p id="event"></p>
          <div class="lineHead"><button id="atCheck" class="plain">${t('检查点','Check')} ${row.at}</button>
          ${meta.firstChange?`<button id="atChange" class="plain">${t('首次变化','First change')} ${meta.firstChange}</button>`:''}</div>`;
        const seek=at=>{
          const q=session.frame(index,ci,at);
          $('position').textContent=at;$('scrollStep').value=at;
          $('priorStep').disabled=at<=1;$('nextStep').disabled=at>=c.steps;
          const active=[...new Set([row.metric,...Object.keys(q.before),...Object.keys(q.after)])];
          const changes=active.filter(k=>k===row.metric||q.before[k]!==q.after[k]);
          $('metrics').innerHTML=changes.map(k=>`<div>${esc(k)} <b>${esc(value(q.before[k]??'—'))} → ${esc(value(q.after[k]??'—'))}</b></div>`).join('');
          $('event').textContent=q.actions.length?t('本步操作 ','Actions ')+q.actions.map(e=>JSON.stringify(e.slice(1))).join(' · '):
            q.lastAction?t('最近操作 ','Last action ')+JSON.stringify(q.lastAction):t('尚无操作','No actions yet');
        };
        $('scrollStep').oninput=e=>seek(+e.target.value);
        $('priorStep').onclick=()=>seek(Number($('scrollStep').value)-1);
        $('nextStep').onclick=()=>seek(Number($('scrollStep').value)+1);
        $('atCheck').onclick=()=>seek(row.at);
        if($('atChange'))$('atChange').onclick=()=>seek(meta.firstChange);
        for(const tr of document.querySelectorAll('tr[data-row]'))tr.classList.toggle('target',Number(tr.dataset.row)===i);
        seek(row.at);
        if(scroll)info.scrollIntoView({block:'center'});
      }
      for(const tr of document.querySelectorAll('tr[data-row]'))tr.onclick=()=>inspectRow(Number(tr.dataset.row),true);
      inspectRow(0,false);
    };
    render();
  }
  async function harvest(){
    try{
      const included=$('farm-recording');
      const raw=included?JSON.parse(included.textContent):await (await fetch('docs/showcase/harvest.json',{mode:'same-origin'})).json();
      explore(raw,null,1,true);
    }catch{show(t('示例未载入','Could not open example'),`<p>${t('请使用在线版或 Playtest.html。','Open the live page or Playtest.html.')}</p>`)}
  }
  function inspect(data) {
    if(!data||data.format!=='lappatch-report/1'||!Array.isArray(data.rows)||!data.rows.length||data.rows.length>1024||
      !data.rows.every(r=>r&&typeof r.was==='boolean'&&typeof r.now==='boolean'&&Number.isInteger(r.at)))
      throw Error(t('需要测试集、双次实测数据或报告。','Expected a suite, runs or report.'));
    const rows=data.rows;
    const before=rows.filter(r=>r.was).length,after=rows.filter(r=>r.now).length;
    const lost=rows.filter(r=>r.was&&!r.now),gained=rows.filter(r=>!r.was&&r.now);
    const selection=data.search?.best;
    const listing=[...lost,...gained,...rows.filter(r=>r.was===r.now)];
    const description=t('摘要文件，仅展示报告中的结果。','Summary only. Displaying reported outcomes.');
    const info=selection?`<p>${t('搜索选中','Grid selection')} <code>${esc(JSON.stringify(selection.params))}</code> · ${t('验证','Verification')} ${esc(selection.verify?.after)}/${esc(selection.verify?.count)} ${selection.summary?.lost?t('有退步，不建议采用','Rejected on verification'):''}</p>`:'';
    const html=listing.map(r=>`<tr><td>${esc(r.case)}<small>${esc(r.id)}${r.role==='verify'?t(' · 验证',' · Verify'):''}</small></td><td>${r.at}</td><td>${esc(r.metric)}<small>${esc(value(r.before))} → ${esc(value(r.after))}</small></td><td class="${resultClass(r)}">${resultName(r)}</td></tr>`).join('');
    show(t('本地复测','Local results')+' · '+String(data.game).slice(0,64),`
      <div class="large">${before}/${rows.length} → ${after}/${rows.length}</div>
      <p>${description} <span class="gain">+${gained.length}</span> <span class="lost">−${lost.length}</span></p>
      <p>${t('改前','Before')} <code>${esc(JSON.stringify(data.base))}</code><br>${t('改后','After')} <code>${esc(JSON.stringify(data.params))}</code></p>${info}
      <table><thead><tr><th>${t('场景','Case')}</th><th>${esc(unit(data.clock)||t('步','Step'))}</th><th>${t('指标','Metric')}</th><th>${t('结果','Result')}</th></tr></thead><tbody>${html}</tbody></table>
      `);
  }
  async function importFile(){
    const file=$('input').files[0];$('input').value='';
    if(!file)return;
    try{
      if(file.size>32*1024*1024)throw Error(t('文件超过 32 MiB','File exceeds 32 MiB'));
      const x=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
      if(x.format==='lappatch-runs/1'){explore(x);return}
      if(x.format==='lappatch-report/1'){inspect(x);return}
      R.validate(x);
      if(!keys.includes(x.game))throw Error(t('这是自定义游戏，请用对应的引擎执行并打开 runs.json。','For a custom game, open runs.json from its engine.'));
      const game=games[x.game];
      // A single case extracted from an offline report carries no search grid.
      // Only the matching local template supplies ranges, never the import.
      if(!Object.keys(x.grid).length&&x.cases.length===1)x.grid=structuredClone(game.suite.grid);
      try{N.compatible(game,x)}catch{throw Error(t('与模板的时钟、参数或关卡长度不一致，请导入实测文件。','Starter clock, options or level length differ. Open runs instead.'))}
      const preview=R.run(game,x);
      show(t('确认载入','Load suite'),`<p>${title(x.game)} · ${x.cases.length} ${t('组操作','cases')} · ${summary(preview.summary)}</p>
      <p>${t('本次会话中该模板的操作将被替换，请先导出需要保留的记录。','Replaces this starter’s session inputs. Export any you need before loading.')}</p>${action('apply','check',t('载入测试集','Load suite'),'primary')}`);
      $('apply').onclick=()=>{
        $('modal').close();if(name!==x.game)load(x.game);
        applyState({...defaults(),suite:x,selected:{...x.trial},temporary:true,frame:x.cases[0].checks[0].at});tip(t('已载入测试集','Suite loaded'));
      };
    }catch(err){show(t('文件未载入','Could not load'),`<p>${esc(String(err.message).slice(0,230))}</p><p>${t('原记录已保留。请使用有效的 LapPatch JSON 文件。','Session kept. Use a valid LapPatch JSON file.')}</p>`)}
  }
  load(name);
  if(challenge)challengeRound();
  else if(!starter&&query.get('challenge')==='ice')guest('beacon',true);
  else if(!starter&&query.get('learn')==='1')lessons();
  else if(query.get('connect')==='1')connect(false);
  else if(!starter&&query.get('demo')==='farm')harvest();
})();
