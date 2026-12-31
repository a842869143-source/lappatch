(function(G,R,art) {
  'use strict';
  const $=id=>document.getElementById(id);
  const lang=(new URLSearchParams(location.search).get('lang') ||
    document.querySelector('meta[name=lp-lang]')?.content || navigator.language).toLowerCase().startsWith('zh')?'zh':'en';
  const t=(zh,en)=>lang==='zh'?zh:en;
  const menu=t(['葱油拌面','番茄汤面','笋干叉烧面'],['Scallion oil','Tomato egg','Bamboo pork']);
  const clock=n=>n===4?'00:00':'23:'+(56+n);
  const text=(id,label)=>{const node=$(id);(node.querySelector('span')||node).textContent=label};
  const warn=msg=>{$('feedback').textContent=msg};
  document.documentElement.lang=t('zh-CN','en');
  document.title=t('四分钟面馆','Midnight Noodles')+' · LapPatch';
  $('home').href=(location.protocol==='file:'?'https://a842869143-source.github.io/lappatch/':'../../')+'?lang='+lang;
  const other=t('en','zh');
  $('language').href='?lang='+other;
  $('language').hreflang=other;
  text('language',t('EN','中'));
  text('title',t('四分钟面馆','Midnight Noodles'));
  text('source',t('源码','Source'));
  text('archive',t('下载游戏','Get ZIP'));
  text('stationLabel',t('末班车','Last train'));
  text('rules',t('点面出餐，每碗 1 分钟。客人多等 1 分钟，零点收齐 ¥36 即胜。',
    'Tap a bowl to serve it in one minute. Guests wait one extra minute. Collect ¥36 by midnight.'));
  text('wait',t('擦桌 1 分钟','Wait 1 min'));
  text('retry',t('重来','Retry'));
  text('another',t('换一夜','Next night'));
  text('extra',t('多等','Extra wait'));
  text('income',t('收入','Sales'));
  text('result',t('末班车','Train'));
  text('duplicate',t('重复收费','Billed twice'));
  text('record',t('导出这局','Save route'));
  text('privacy',t('文件含本局操作和开局编号，分享前请检查。','Includes your actions and seed. Review before sharing.'));
  text('reportTitle',t('六夜复测 · 42 局','Six nights · 42 routes'));
  text('showReport',t('打开报告','Open report'));
  text('saveReport',t('下载 HTML','Save HTML'));
  text('scope',t('报告含固定的操作、种子与逐步结果，不含你的本局记录。仅在本机生成。',
    'Created locally with test inputs, seeds and observations. Your own route stays separate.'));
  $('lab').open=matchMedia('(min-width:801px)').matches;
  $('orders').setAttribute('aria-label',t('选择出餐顺序','Choose a serving order'));
  let state,tape,captured,report,prepared;
  const plates=menu.map((name,i)=>{
    const btn=document.createElement('button');
    btn.id='serve'+(i+1);btn.className='meal';btn.setAttribute('aria-keyshortcuts',String(i+1));
    btn.innerHTML='<canvas class="dish" width="800" height="576" aria-hidden="true"></canvas>'+
      '<span class="slip"><span class="item"><strong></strong><b></b></span>'+
      '<span class="timeRow"><span class="due"><span></span><time></time></span>'+
      '<span class="serve"><span></span><kbd></kbd></span></span></span>';
    btn.querySelector('strong').textContent=name;
    btn.querySelector('b').textContent='¥'+G.prices[i];
    btn.querySelector('.due span').textContent=t('约','Due');
    btn.querySelector('kbd').textContent=String(i+1);
    btn.onclick=()=>act(i);
    $('orders').append(btn);
    art.bowl(btn.querySelector('canvas'),i);
    return btn;
  });
  function paint(){art.street($('windowArt'),state.turn,state.paidMask===7)}
  function draw(message) {
    const {turn,paidMask,seed,earned,closed}=state;
    paint();
    text('night',t('第 '+(seed+1)+' 夜','Night '+(seed+1)));
    text('clock',clock(turn));text('cash','¥'+earned);
    $('cash').setAttribute('aria-label',t('收入 ','Sales ')+'¥'+earned);
    document.querySelectorAll('.minutes i').forEach((el,i)=>el.classList.toggle('past',i<turn));
    $('wait').disabled=closed;
    $('message').dataset.end=closed?(paidMask===7?'win':'loss'):'';
    text('message',message);
    plates.forEach((btn,i)=>{
      const done=!!(paidMask & (1<<i)),gone=!done&&!G.available(state,i);
      const due=clock(state.targets[i]);
      // A late bowl still costs a minute. Record it to see whether more
      // patient guests would have paid, but never prepare a ticket twice.
      btn.disabled=closed||!!(prepared & (1<<i));
      const label=done?t('已结账','Paid'):!gone?t('出餐','Serve'):
        btn.disabled?t('已离开','Gone'):t('试做','Late');
      btn.classList.toggle('done',done);
      btn.classList.toggle('gone',gone);
      btn.querySelector('time').textContent=due;
      btn.querySelector('.serve span').textContent=label;
      btn.querySelector('kbd').hidden=btn.disabled;
      btn.setAttribute('aria-label',menu[i]+' ¥'+G.prices[i]+' · '+t('约 ','Due ')+due+' · '+label+' ('+(i+1)+')');
    });
  }
  function start(seed) {
    state=G.reset({},seed);
    prepared=0;
    tape=R.recorder('night-'+(seed+1),seed);
    captured=null;
    $('bill').hidden=true;$('route').replaceChildren();$('comparisons').replaceChildren();
    $('record').disabled=true;
    warn('');
    draw(t('看看票上的时间，谁最赶？','Check the pickup times. Who needs their bowl first?'));
  }
  function act(i) {
    if (state.closed || i!=null&&(prepared & (1<<i))) return;
    const turn=state.turn+1;
    const event=i==null?[turn,'wait']:[turn,'serve',i];
    G.step(state,[event],turn);
    tape.push(...event);
    if (i!=null) prepared|=1<<i;
    let message=i==null?t('擦净了柜台，过去 1 分钟。','Counter wiped. One minute passed.'):
      t(menu[i]+'已出餐，收入 ¥'+G.prices[i]+'。',menu[i]+' served. +¥'+G.prices[i]);
    if (state.closed) {
      message=state.paidMask===7?t('三碗结清，赶上了末班车！','All paid. You caught the train!'):
        t('末班车开走了。重试时先照顾最早的客人。','Train missed. Try the earliest pickup first.');
    } else if (i!=null && !(state.paidMask & (1<<i))) {
      message=prepared===7?t('客人已离开，试做不收钱。擦桌到午夜查看另一种结局。',
        'Too late to charge. Wait until midnight to compare receipts.'):
        t('客人已离开，试做不收钱。还有 1 分钟。','Too late to charge. One minute left.');
    } else if (plates.some((_,j)=>!(prepared & (1<<j))&&!G.available(state,j))) {
      message=t('有人错过了取餐。仍可试做，复盘时看多等 1 分钟会怎样。',
        'Someone left. Make a late bowl to see what another minute would change.');
    }
    draw(message);
    if (state.closed) settle();
  }
  function settle() {
    // All three scenarios have the same four-minute horizon. Early wins stay frozen.
    const checks=[['earned',36],['caught',true],['closed',true]].map(([metric,value])=>
      ({id:metric,at:G.last,metric,op:'eq',value}));
    const route=tape.finish(G.last,checks);
    const runs=[0,1,2].map(grace=>R.trace(G,{grace},route));
    if (JSON.stringify(runs[state.grace].at(-1))!==JSON.stringify(G.observe(state))) {
      warn(t('复盘与本局结账不一致，已暂停导出。','Replay did not match the till. Export paused.'));return;
    }
    captured=R.validate({format:'lappatch-suite/1',game:G.id,clock:{unit:'turn'},
      base:{grace:0},trial:{grace:state.grace},grid:{grace:[0,1,2]},cases:[route]});
    text('billTitle',t('同一晚，三种结账结果','One shift, three receipts'));
    for (const [turn,verb,i] of route.events) {
      const li=document.createElement('li'),time=document.createElement('time');
      time.textContent=clock(turn);
      li.append(time,verb==='wait'?t('擦桌','Wait'):menu[i]);$('route').append(li);
    }
    for (const [grace,frames] of runs.entries()) {
      const end=frames.at(-1),row=$('comparisons').insertRow();
      if (grace===state.grace) row.className='current';
      const values=[grace+t(' 分钟',' min')+(grace===state.grace?t(' · 本局',' · live'):''),
        '¥'+end.earned,end.caught?t('赶上','Caught'):t('错过','Missed'),G.balanced(frames)?t('无','No'):t('核查','Check')];
      values.forEach(v=>{row.insertCell().textContent=v});
    }
    const [strict,live,loose]=runs.map(frames=>frames.at(-1));
    text('takeaway',live.caught&&!strict.caught?
      t('多等 1 分钟，保住了 ¥'+(live.earned-strict.earned)+' 的订单。','One extra minute saved ¥'+(live.earned-strict.earned)+' in sales.'):
      live.caught?t('这局没有用到宽限。下次试试出最后一碗前擦桌。','No extra time needed. Try waiting before the last bowl.'):
      loose.caught?t('等 2 分钟才能赶上。试试把最早的订单往前排。','Two extra minutes would work. Move the earliest pickup forward.'):
      t('即使多等 2 分钟也来不及。先看看少了哪碗面。','Even two extra minutes fell short. Check which ticket you missed.'));
    $('record').disabled=false;$('bill').hidden=false;
    $('bill').scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function sendFile(content,type,filename) {
    const url=URL.createObjectURL(new Blob([content],{type}));
    const link=document.createElement('a');
    link.href=url;
    if (filename) link.download=filename;
    else {link.target='_blank';link.rel='noopener'}
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function showReport(save) {
    if (!report) return;
    const html=PlaytestReport.html(report,{lang});
    sendFile(html,'text/html;charset=utf-8',save?'midnight-noodles.html':null);
    warn(save?t('已生成本地报告。','Offline report generated.'):
      t('若浏览器拦截了新窗口，请用「下载 HTML」。','If the new tab was blocked, use Save HTML.'));
  }
  async function loadSuite() {
    const packed=$('fixtures').textContent.trim();
    const suite=packed?JSON.parse(packed):await (await fetch('suite.json')).json();
    const plan=R.plan(suite,{search:true});
    const data=R.simulate(G,plan);
    const score=R.score(plan,data),loss=R.run(G,suite,{set:{grace:2}}).summary.lost;
    R.checkDefaults(G,data);
    const {before,after,count}=score.summary;
    text('score',before+'/'+count+' → '+after+'/'+count);
    const verify=score.verify.after+'/'+score.verify.count;
    text('finding',t('宽限 1 分钟，四个预留开局通过 '+verify+' 项。放宽到 2 分钟，逆序出餐也能赢，退步 '+loss+' 项。',
      'One extra minute passes '+verify+' checks on four held-out nights. Two minutes let reverse orders win, losing '+loss+' checks.'));
    report=data;
    $('showReport').disabled=$('saveReport').disabled=false;
  }
  $('record').onclick=()=>{
    if (captured) sendFile(JSON.stringify(captured,null,2)+'\n','application/json','noodle-night-'+(state.seed+1)+'.json');
  };
  $('showReport').onclick=()=>showReport(false);
  $('saveReport').onclick=()=>showReport(true);
  $('wait').onclick=()=>act(null);
  function reset(seed) {
    start(seed);
    $('shop').scrollIntoView({block:'nearest',behavior:'instant'});
  }
  $('retry').onclick=()=>reset(state.seed);
  $('another').onclick=()=>reset((state.seed+1)%G.nights);
  const shortcuts={w:'wait',r:'retry',n:'another','1':'serve1','2':'serve2','3':'serve3'};
  document.addEventListener('keydown',e=>{
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.isComposing ||
        e.target.closest('input,select,textarea,[contenteditable]')) return;
    const key=e.key.toLowerCase();
    if (Object.hasOwn(shortcuts,key)) {e.preventDefault();$(shortcuts[key]).click()}
  });
  start(0);
  new ResizeObserver(paint).observe($('windowArt'));
  loadSuite().catch(()=>{
    text('finding',t('未能读取测试。请通过本地 HTTP 服务运行源码，或打开发行包内的 index.html。',
      'Suite unavailable. Serve the source over HTTP or open index.html in the release ZIP.'));
    $('lab').open=true;
  });
})(globalThis.Noodle,globalThis.Playtest,globalThis.NoodleArt);
