(async function (G,R) {
  'use strict';
  const $=key=>document.getElementById(key);
  const query=new URLSearchParams(location.search);
  const ice=(query.get('challenge')??document.querySelector('meta[name=lp-challenge]')?.content)==='ice';
  const zh=(query.get('lang')||document.querySelector('meta[name=lp-lang]')?.content||navigator.language).toLowerCase().startsWith('zh');
  const t=(a,b)=>zh?a:b;
  const labels={
    reload:t('炮台装填','Reload'),arc:t('连锁半径','Chain radius'),
    headland:t('岬角设防','Headland'),crossfire:t('冰潮协防','Frost signal'),
    'east-watch':t('东岸守军','East watch'),'late-tide':t('迟潮','Late tide'),
    clear:t('首波无损','Clean opening'),sweep:t('前两波全歼','Clear two waves'),finish:t('守住三波','All waves'),
    safe:t('灯火至少 5','Light ≥ 5'),saved:t('灯火至少 3','Light ≥ 3'),gate:t('至多漏一艘','At most one leak'),
    thrift:t('开火少于 100 次','Under 100 shots'),orders:t('部署有效','Valid orders'),threats:t('拦截至少 24 艘','Stop at least 24'),
    cannon:t('赤焰炮','Cannon'),coil:t('弧光塔','Coil'),launch:t('开战','Launch'),flare:t('冰潮','Freeze'),
    light:t('灯火','Light'),breaches:t('漏船','Leaks'),kills:t('拦截','Stopped'),coins:t('金币','Gold'),
    shots:t('开火次数','Shots'),phase:t('状态','Phase'),wave:t('波次','Wave'),ships:t('在途敌船','Incoming'),
    invalid:t('无效指令','Rejected'),survive:t('灯火未熄','Beacon lit'),perfect:t('零漏船','No leaks'),
    upgrade:t('升级','Upgrade'),sell:t('拆除','Sell')
  };
  document.documentElement.lang=t('zh-CN','en');
  document.title=t('灯港守夜','Beacon Watch')+' · LapPatch';
  const name=(id,txt)=>{
    const node=$(id),target=node.querySelector('span')||node;
    if(target.textContent!==txt)target.textContent=txt;
  };
  const heading=t('灯港守夜','Beacon Watch');
  $('title').textContent=heading;
  $('home').href='https://a842869143-source.github.io/lappatch/?lang='+t('zh','en');
  name('source',t('源代码','Source'));name('archive',t('下载游戏','Get ZIP'));
  $('language').textContent=t('EN','中');$('language').href='?lang='+t('en','zh')+(ice?'&challenge=ice':'');$('language').hreflang=t('en','zh');
  name('again',t('再守一局','Try again'));name('restart',t('重来','Restart'));
  $('restart').setAttribute('aria-label',t('重来','Restart'));
  $('speed').title=t('切换航速','Change speed');
  name('sell',t('全额拆除','Refund'));name('upgrade',labels.upgrade+' 3');
  name('recap',t('看回放','Replay'));
  name('record',t('加入复测','Add replay'));name('how',t('玩法说明','How to play'));
  name('return',t('回到游戏','Back'));name('old',t('原值','Base'));name('trial',t('试值','Trial'));
  name('guideTitle',t('守住灯港','Defend the light'));
  name('rules',t('选塔，再点岛上的数字。赤焰炮单发伤害 6，弧光塔可同时击中三艘船，每艘伤害 2。护甲抵消 1 点伤害。休整补给 4 金。开战后可释放一次冰潮，定住船队 1.2 秒。三波过后灯火未熄即胜。','Choose a tower, then a numbered island. Cannons do 6 damage. Coils deal 2 damage to up to three ships. Armor absorbs 1 damage. Each intermission pays four gold. Freeze the fleet once per wave for 1.2 seconds. Keep the beacon lit for three waves.'));
  name('keys',t('Q / W 选炮台或弧光塔，1–5 放置或查看，U 升级，X 拆除。空格开战或暂停，F 释放冰潮，R 重来。','Q / W choose Cannon or Coil. Press 1–5 to build or inspect, U to upgrade, X to sell. Space starts or pauses. F freezes. R restarts.'));
  name('recording',t('每波结束后可回放自己的布阵，比较面板里的原值与试值。原值船影半透明。点击「加入复测」后，面板会先用本局参数复核终点。','After a wave, replay your orders with the base and trial settings. Translucent ships show the base. Add replay checks your live result before testing both versions.'));
  name('close',t('知道了','Got it'));
  name('labname',t('用同一布阵调参','Retest the same defense'));
  name('ice',t('试试冰潮时机练习 ↓','Try the Freeze timing drill ↓'));
  name('goal',t('冰潮协防 · 固定装填 8、半径 120','Frost signal · Fixed reload 8, radius 120'));
  name('lessonText',t('试着把第三波冰潮提前或推迟 0.4 秒。默认设置下 9 局都能守住灯港，提前释放的 4 局只能拦截 23 艘，少了 1 艘。可手动加入 8 条新操作，再寻找方案。','Shift the third Freeze up to 0.4 seconds either way. At default settings all nine timings win. Four early freezes stop just 23 ships, one short. Add the eight new runs and find a setting to test.'));
  name('inspectHint',t('上排为偏移步数，下排为拦截数。点选与第 431 步对看。此图独立于面板。','Pick a timing to compare it with tick 431. The chart shows offset and ships stopped, independent of panel changes.'));
  name('caution',t('装填 7、半径 160 是实验组合。换到岬角种子 95 时，它会比默认设置多打一发，从 99 增至 100，超过射击预算。','Reload 7 and radius 160 are experimental. On Headland seed 95 they fire 100 times instead of 99, exceeding the shot budget.'));
  name('integration',t('接入你自己的游戏 ↗','Connect your own game ↗'));
  for(const [id,label] of [['piers',t('塔位','Tower sites')],['orders',t('部署','Deployment')],['scrub',t('查看时步','Inspect tick')]])
    $(id).setAttribute('aria-label',label);
  const renderer=Harbor.create($('harbor'));
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const pads=G.piers.map(([x,y],i)=>{
    const button=document.createElement('button');
    button.id='pier'+(i+1);
    button.style.left=x/10+'%';button.style.top=y/6+'%';
    const num=document.createElement('span');num.textContent=i+1;button.append(num);
    button.onclick=e=>{place(i);if(e.detail)screen()};
    $('piers').append(button);return button;
  });
  for(const kind of Object.keys(G.towers)){
    const node=$(kind);
    Harbor.icon(node.querySelector('canvas'),kind);
    node.querySelector('b').textContent=labels[kind]+'  '+G.towers[kind].price;
    node.querySelector('small').textContent=kind==='cannon'?t('重击单发 · Q','Heavy · Q'):t('连锁三艘 · W','Chain · W');
    node.onclick=()=>pick(kind);
  }
  let s,params,lab=null,serial=0,steps=0,recorded=0,orderLog,review=null;
  let kind='cannon',selected=null,paused=false,speed=1,last=0,elapsed=0,lastPaint=0;
  const screen=()=>$('harbor').focus({preventScroll:true});
  const ended=()=>s.phase==='lost'||s.phase==='won';
  const active=()=>s.phase==='fight';
  const planning=()=>s.phase==='plan';
  const say=message=>{$('news').textContent=message};
  function restart(settings=G.defaults,focus=true){
    params={...settings};s=G.reset(params,31);kind='cannon';selected=null;
    name('explain',t('每步 0.1 秒。本局炮台装填 '+s.reload+' 步，连锁半径 '+s.arc+'。点「用试值重开」才会将面板设置带入新一局。','Each tick takes 0.1 seconds. This game uses a '+s.reload+'-tick reload and radius '+s.arc+'. Choose Play trial to restart with panel settings.'));
    orderLog=R.recorder('watch-'+(++serial),s.seed);steps=0;recorded=0;
    paused=false;elapsed=0;last=0;review=null;
    $('feedback').textContent='';
    say(t('选塔，再点编号岛屿。守住三波，别让灯火熄灭。','Pick a tower and a numbered island. Keep the light on for three waves.'));
    sync();if(focus)screen();
  }
  function tick(verb,arg){
    if(steps>=4096)return false;
    steps++;
    if(verb)orderLog.push(steps,verb,arg);
    const commands=verb?[[steps,verb,arg]]:[];
    G.step(s,commands);
    return true;
  }
  function hud(play){
    name('hp',labels.light+' '+play.light+'/'+G.LIGHT);
    name('bank',labels.coins+' '+play.coins);
    $('phase').textContent=review?t('回放','Replay'):paused?t('已暂停','Paused'):
      planning()?t('备战','Ready'):play.phase==='won'?t('守住了','Safe'):play.phase==='lost'?t('失守','Lost'):t('交战','Battle');
    const wave=play.phase==='plan'?play.wave+1:play.wave;
    $('phase').textContent+='  '+wave+'/'+G.WAVES;
    $('tally').textContent=play.phase==='plan'?
      t('来袭 '+G.arrivals(play.seed,wave).length+' 艘',G.arrivals(play.seed,wave).length+' incoming'):
      labels.kills+' '+play.kills+'  ·  '+labels.breaches+' '+play.breaches;
    $('track').firstElementChild.style.width=100*(play.phase==='plan'?0:play.age/G.LENGTH)+'%';
    $('harbor').setAttribute('aria-label',[heading,$('phase').textContent,$('tally').textContent,$('hp').textContent].join(' · '));
    $('flare').disabled=!active()||!s.flare||!s.ships.length||paused;
    name('flare',s.freeze?t('冻结中','Frozen'):active()&&!s.flare?t('已用','Spent'):labels.flare);
  }
  function markers(play){
    pads.forEach((b,i)=>{
      const tower=play.towers[i];
      b.disabled=!planning()||!!review;
      b.classList.toggle('built',!!tower);
      if(selected===i&&!review)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
      const site=t('塔位 '+(i+1),'Pier '+(i+1));
      const info=tower?labels[tower.kind]+' '+tower.level:t('建造','Build ')+labels[kind];
      b.title=site+' · '+info;b.setAttribute('aria-label',b.title);
    });
  }
  function sync(){
    if(review)return;
    $('review').hidden=true;
    $('actions').hidden=false;$('orders').hidden=false;$('curtain').hidden=!ended();
    $('start').disabled=planning()&&!s.towers.some(Boolean);
    name('start',ended()?t('再守一局','Try again'):paused?t('继续','Resume'):active()?t('暂停','Pause'):t('迎战第 '+(s.wave+1)+' 波','Start wave '+(s.wave+1)));
    $('start').querySelector('use').setAttribute('href',active()&&!paused?'#hold':'#play');
    if(ended()){
      name('ending',s.phase==='won'?t('灯港迎来黎明','The beacon holds'):t('灯火熄灭','Light extinguished'));
      name('conclusion',labels.kills+' '+s.kills+'  ·  '+labels.breaches+' '+s.breaches);
    }
    $('speed').textContent=speed+'×';
    $('speed').setAttribute('aria-label',$('speed').title+' '+speed+'×');
    for(const k of Object.keys(G.towers)){
      $(k).disabled=!planning();
      $(k).setAttribute('aria-pressed',String(k===kind));
    }
    const current=s.towers[selected];
    $('upgrade').disabled=!planning()||!current||current.level===2||s.coins<3;
    $('sell').disabled=!planning()||!current;
    $('sample').disabled=!planning()||s.wave>0||s.towers.some(Boolean);
    name('sample',t('推荐布阵','Quick build'));
    const able=!!lab&&!active();
    name('compare',s.wave?t('战术回放','Review'):t('示例回放','Demo replay'));
    $('recap').disabled=$('compare').disabled=!able;
    $('record').disabled=!able||!s.wave||steps===recorded;
    for(const b of $('timings').children){b.disabled=!able;b.removeAttribute('aria-current')}
    hud(s);markers(s);render(performance.now());
  }
  function runOrder(verb,index){
    const preview=structuredClone(s);
    const result=G.act(preview,verb,index);
    if(G.rejected.includes(result)){
      say(result==='short'?t('金币不足。可以全额拆除，换个位置。','Not enough gold. Sell a tower for a full refund.'):t('这项操作暂时不可用。','Order unavailable.'));
      return false;
    }
    if(steps>3450&&verb!=='launch'&&verb!=='flare'){
      say(t('本局部署记录已满。仍可开战，或重来。','Order limit reached. Launch or restart.'));return false;
    }
    return tick(verb,index);
  }
  function pick(next){
    if(!planning()||review)return;
    kind=next;selected=null;
    say(t('点空岛放置'+labels[kind]+'，点已有塔查看射程。','Choose an empty pier for a '+labels[kind]+', or select a tower to inspect its range.'));
    sync();
  }
  function place(i){
    if(!planning()||review)return;
    selected=i;
    if(!s.towers[i])runOrder(kind,i+1);
    const tower=s.towers[i];
    if(tower){
      const stats=G.stats(s,tower);
      say(t((i+1)+' 号'+labels[tower.kind]+' · '+tower.level+' 级，伤害 '+stats.damage+'，射程 '+stats.range+'，装填 '+stats.delay+' 步。',
        'Pier '+(i+1)+' · '+labels[tower.kind]+' Lv.'+tower.level+' · '+stats.damage+' damage, '+stats.range+' range, '+stats.delay+' ticks to reload.'));
    }
    sync();
  }
  function chooseSample(){
    if($('sample').disabled||review)return;
    runOrder('coil',2);runOrder('cannon',4);
    selected=null;kind='cannon';
    say(t('2 号弧光塔迎击密集船群，4 号炮台拦截重甲。按空格开战。','Coil on 2 for packs, cannon on 4 for armor. Press Space to start.'));
    sync();screen();
  }
  function begin(){
    if(review||$('start').disabled)return;
    if(ended()){restart(params);return}
    if(active())paused=!paused;
    else{
      selected=null;
      runOrder('launch');
      say(t('敌船靠近弯道时按 F 释放冰潮，每波一次。','Press F near the bend to freeze the fleet. One use per wave.'));
    }
    last=performance.now();elapsed=0;sync();screen();
  }
  function freeze(){
    if($('flare').disabled||review)return;
    runOrder('flare');elapsed=0;last=performance.now();
    say(t('冰潮已启动。敌船停航 1.2 秒，炮台持续开火。','Freeze active. Ships stop for 1.2 seconds while towers keep firing.'));
    sync();screen();
  }
  function settled(){
    elapsed=0;
    if(ended())say(s.phase==='won'?t('可以回放原值与试值下的同一场战斗。','Review this battle under the base and trial rules.'):
      t('试试在内弯升级炮台，或用冰潮拖住重甲船。','Upgrade a cannon on the inner bend or freeze armored ships.'));
    else if(s.wave===1&&s.towers[3]?.kind==='cannon'&&s.towers[3].level===1)
      say(t('补给 +4 金。选中 4 号塔再按 U 升级，准备迎击重甲。','+4 gold. Select tower 4 and press U to upgrade against armor.'));
    else if(s.wave===1)say(t('补给 +4 金。重甲每次抵消 1 点伤害，试着升级一座塔。','+4 gold. Upgrade a tower. Heavy ships absorb 1 damage per hit.'));
    else say(s.coins>=5?t('补给 +4 金。旗舰即将到达，补上一座炮台。','+4 gold. Add a cannon before the flagship arrives.'):
      t('补给 +4 金。旗舰突破会扣 3 点灯火，记得留好冰潮。','+4 gold. Save Freeze for the flagship. A breach costs 3 light.'));
    sync();
  }
  function update(time){
    if(!last)last=time;
    const before=s.age;
    if(active()&&!paused&&!review){
      elapsed+=Math.min(time-last,300)*speed;
      while(elapsed>=1000/G.HZ&&active()){
        elapsed-=1000/G.HZ;tick();
      }
      // Fast-forward only the quiet tail. Keep every scheduled simulation
      // tick in the recording so later orders stay aligned across settings.
      if(active()&&!s.pending.length&&!s.ships.length&&!s.shots.length){
        while(active()&&steps<4096)tick();
      }
      if(!active())settled();
      else if(before!==s.age)hud(s);
    }
    last=time;
    if(!document.hidden&&!review&&!paused&&(before!==s.age||(!reduce.matches&&time-lastPaint>=(active()&&!paused?24:100)))){
      render(time);lastPaint=time;
    }
    requestAnimationFrame(update);
  }
  function render(now){
    if(review)return;
    const blend=active()&&!paused&&!reduce.matches?elapsed*G.HZ/1000:1;
    renderer(s,reduce.matches?0:now/1000,selected,kind,Math.max(0,Math.min(1,blend)));
  }
  function capture(){
    return orderLog.finish(steps,[
      {id:'survive',at:steps,metric:'light',op:'gte',value:1},
      {id:'perfect',at:steps,metric:'breaches',op:'eq',value:0},
      {id:'orders',at:steps,metric:'invalid',op:'eq',value:0}
    ]);
  }
  function record(){
    if($('record').disabled||review)return;
    try{
      const c=capture();c.id+='-'+steps;
      lab.addCase(c,G.observe(s),params);
      recorded=steps;$('record').disabled=true;
      $('feedback').textContent=t('终点与现场一致，已将这局操作加入复测。','Replay matches your game. Orders added to the panel.');
      $('lab').open=true;$('lab').scrollIntoView({block:'nearest'});
    }catch(e){$('feedback').textContent=e.message}
  }
  function replay(timing=null){
    if($('compare').disabled||review)return;
    const suite=lab.suite(),base=[],trial=[];
    const c=timing?.row||(s.wave?capture():suite.cases.find(x=>x.id==='headland'));
    if(timing){
      R.trace(G,G.defaults,timing.reference,base);R.trace(G,G.defaults,c,trial);
    }else{
      R.trace(G,suite.base,c,base);R.trace(G,suite.trial,c,trial);
    }
    const first=base.findIndex((a,i)=>a.breaches!==trial[i].breaches);
    const change=base.findIndex((a,i)=>a.kills!==trial[i].kills);
    review={base,trial,show:'trial',prior:$('news').textContent,size:c.steps};
    $('actions').hidden=$('orders').hidden=$('curtain').hidden=true;
    $('review').hidden=false;$('compare').disabled=$('record').disabled=true;
    $('scrub').max=c.steps;$('scrub').value=first>0?first:change>0?change:c.steps;
    labelView(suite.base,'old');labelView(suite.trial,'trial');
    function labelView(p,id){name(id,(id==='old'?t('原值','Base'):t('试值','Trial'))+' '+p.reload+' / '+p.arc)}
    say((s.wave?t('本局','Your run'):labels.headland)+t(' · 装填步数 / 连锁半径。半透明船影表示原值下仍在航行的船。',' · Reload / chain radius. Ghosts show ships still sailing under the base rules.'));
    if(timing){
      $('scrub').value=timing.at;
      name('old',t('原时机 431','Original 431'));
      name('trial',t('对照 ','Test ')+timing.at);
      say(t('两边均为装填 8、半径 120。只移动第三次冰潮。拖动进度查看哪一艘逃出了射程。','Both use reload 8 and radius 120. Only the third Freeze moves. Scrub to see which ship slips out of range.'));
      timing.button.setAttribute('aria-current','true');
    }
    inspect();$('scrub').focus({preventScroll:true});
    $('board').scrollIntoView({block:'nearest'});
  }
  function inspect(){
    if(!review)return;
    const i=Number($('scrub').value),a=review.base[i],b=review.trial[i],trial=review.show==='trial';
    $('frame').textContent=t('步 ','Tick ')+i+' / '+review.size;
    $('delta').textContent=labels.light+' '+a.light+' → '+b.light+'  ·  '+labels.kills+' '+a.kills+' → '+b.kills;
    $('old').setAttribute('aria-pressed',String(!trial));
    $('trial').setAttribute('aria-pressed',String(trial));
    const state=trial?b:a;
    renderer(state,i/G.HZ,null,kind,1,trial?a:null);markers(state);hud(state);
  }
  function leave(){
    if(!review)return;
    say(review.prior);review=null;sync();screen();
  }
  $('start').onclick=begin;$('sample').onclick=chooseSample;
  $('again').onclick=$('restart').onclick=()=>restart(params);
  $('upgrade').onclick=()=>{if(!review&&runOrder('upgrade',selected+1))place(selected)};
  $('sell').onclick=()=>{
    if(!review&&runOrder('sell',selected+1)){selected=null;say(t('已全额退还金币。','Gold refunded.'));sync()}
  };
  $('speed').onclick=()=>{speed=speed===4?1:speed*2;sync();screen()};
  $('flare').onclick=freeze;
  $('how').onclick=()=>{if(active()&&!paused)begin();$('guide').showModal()};
  $('record').onclick=record;$('compare').onclick=$('recap').onclick=()=>replay();
  $('return').onclick=leave;$('scrub').oninput=inspect;
  $('old').onclick=()=>{review.show='base';inspect()};
  $('trial').onclick=()=>{review.show='trial';inspect()};
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active()&&!paused)begin()});
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.shiftKey||e.metaKey||e.altKey||e.ctrlKey||$('guide').open)return;
    if(review){if(e.key==='Escape')leave();return}
    if(e.target.closest('input,select,textarea,aside,header,a'))return;
    if(e.code==='Space'&&e.target.closest('button'))return;
    const key=e.key.toLowerCase();
    const shortcuts={q:'cannon',w:'coil',u:'upgrade',x:'sell',f:'flare',r:'restart',' ':'start'};
    const id=/^[1-5]$/.test(key)?'pier'+key:shortcuts[key];
    if(typeof id!=='string'||$(id).disabled)return;
    e.preventDefault();$(id).click();screen();
  });
  restart(G.defaults,false);requestAnimationFrame(update);
  try{
    const raw=$('fixtures').textContent.trim();
    const suite=raw?JSON.parse(raw):await fetch('suite.json',{mode:'same-origin'}).then(r=>r.json());
    lab=R.mount($('panel'),{game:G,suite,labels,onTry:p=>{
      restart(p);
      $('board').scrollIntoView({block:'nearest'});
    }});
    function previewIce(){
      if(active()&&!paused)begin();
      $('lesson').hidden=false;$('lab').open=true;
      if(!$('timings').childElementCount){
        // A read-only what-if view. Keep both sides on the shipped settings
        // and move only one order, independent of the panel's current trial.
        const offsets=Array.from({length:9},(_,i)=>i-4);
        const rows=R.variants(suite,{caseId:'crossfire',event:10,offsets}).suite.cases;
        const reference=rows[4];
        const target=reference.checks.find(rule=>rule.id==='threats').value;
        rows.forEach((row,i)=>{
          const at=row.events[9][0],label=(offsets[i]>0?'+':'')+offsets[i];
          const kills=R.trace(G,G.defaults,row).at(-1).kills;
          const button=document.createElement('button'),total=document.createElement('b');
          button.textContent=label;total.textContent=kills;button.append(total);
          button.style.setProperty('--signal',kills<target?'var(--red)':'var(--mint)');
          button.title=t('第 '+at+' 步冰潮，拦截 '+kills+' 艘','Freeze at tick '+at+' · '+kills+' stopped');
          button.setAttribute('aria-label',button.title);button.disabled=active();
          button.onclick=()=>{if(review)leave();replay({row,reference,at,button})};
          $('timings').append(button);
        });
      }
      lab.preview({caseId:'crossfire',event:10,radius:4});
    }
    $('ice').hidden=false;$('ice').onclick=previewIce;
    sync();
    if(ice)previewIce();
  }catch(e){
    $('panel').textContent=t('面板无法载入。离线时请使用 Beacon.zip。','Panel unavailable. For offline play use Beacon.zip. ')+e.message;
  }
})(globalThis.Beacon,globalThis.Playtest);
