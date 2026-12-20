(() => {
'use strict';
const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)];
const {fps,total,gates,radius,stock,limits,demo,simulate,pack,unpack,tick,fresh,valid}=Lap;
const url=new URL(location.href);
let zh=(url.searchParams.get('lang') || Garage.lang || navigator.language).startsWith('zh');
const t=(a,b)=>zh?a:b;
const tunes=[stock,...[100,83,65].map(coast=>({...stock,coast}))];
const letters=['0','A','B','C'];
const early=demo.map((key,i)=>key===demo[i+12]?key:0);
let own=null, keys=demo, params={...Garage.params}, tab=0, frame=0, active=false, manual=false;
let before,after,trace=[],car=fresh(),held=new Set(),started=0,paused=false,raf=0,notifyId,audio=null,sound=false;
const main=$('view'), c=main.getContext('2d',{alpha:false});
const strip=$('ribbon'), progress=strip.getContext('2d');
const nameOf=i=>[t('原车','Stock'),t('柔和收力','Soft'),t('适中收力','Mid'),t('快速收力','Firm')][i];
const complaint=()=>t('我都松手了，这车怎么还在飘？帮我修一下，别改车速，也别把转向手感改坏了。','I let go and the car keeps sliding. Keep the speed and steering feel.');
const source=()=>keys===demo?'demo':keys===early?'early':'own';
const chosen=()=>tunes.findIndex(p=>Object.keys(limits).every(k=>p[k]===params[k]));
const carName=()=>chosen()<0?t('我的调校','Custom'):nameOf(chosen());
const fmt=v=>v==null?'—':v.toFixed(1)+'%';
function load(){
  try{
    const data=new URLSearchParams(location.hash.slice(1));
    const rec=unpack(data.get('r')||Garage.run);
    const [turn,coast,reverse]=(data.get('p')||'').split('-').map(Number);
    if(data.has('p')){
      if(!valid({turn,coast,reverse}))throw Error('Invalid tune');
      params={turn,coast,reverse};
    }
    if(!valid(params))throw Error('Invalid tune');
    const code=pack(rec);
    if(code===pack(early))keys=early;
    else if(code!==pack(demo))own=keys=rec;
  }catch{params={...stock};warn(t('记录不完整，已载入示例。','Invalid replay. Demo loaded.'))}
}
function warn(msg){clearTimeout(notifyId);$('toast').textContent=msg;$('toast').hidden=false;notifyId=setTimeout(()=>$('toast').hidden=true,3300)}
function blip(ok){
  if(!audio||!sound)return;
  const o=audio.createOscillator(),g=audio.createGain(),s=audio.currentTime;
  o.type=ok?'sine':'triangle';o.frequency.setValueAtTime(ok?523:170,s);
  o.frequency.exponentialRampToValueAtTime(ok?880:92,s+.13);
  g.gain.setValueAtTime(.065,s);g.gain.exponentialRampToValueAtTime(.0001,s+.26);
  o.connect(g);g.connect(audio.destination);o.start();o.stop(s+.27);
}
function ribbon(){
  const ctx=progress,w=strip.width,h=strip.height;
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle='#343952';ctx.fillRect(0,h/2-3,w,6);
  const seq=manual?trace:keys;
  for(let i=0;i<seq.length;i++){
    if(!seq[i])continue;
    ctx.fillStyle=seq[i]===1?'#ffae61':'#76e8dd';
    ctx.fillRect(i*w/total,seq[i]===1?h/2+3:9,Math.ceil(w/total)+.5,h/2-12);
  }
  for(let i=0;i<gates.length;i++){
    const hit=(manual?car:after.path[frame]).hits[i];
    ctx.fillStyle=hit===undefined?'#8e9ab6':hit?'#59f7ac':'#ff6a4e';
    ctx.fillRect(gates[i].frame*w/total-3,4,6,h-8);
  }
  ctx.fillStyle='#fff';ctx.fillRect((w-8)*frame/total,0,8,h);
}
function paint(){
  const curr=manual?car:after.path[frame];
  const ghostX=!manual&&$('ghost').checked&&chosen()!==0?before.path[frame].x:null;
  Coast.draw(c,curr,{gates,radius,ghostX});
  $('count').textContent=curr.hits.filter(Boolean).length+' / 3';
  $('clock').textContent=(frame/fps).toFixed(2)+' / 8.00 s';
  $('seek').value=frame;
  $('result').hidden=frame!==total;
  if(frame===total)$('result').textContent=carName()+'  '+after.score+'/3   ·   '+t('原车','Stock')+'  '+before.score+'/3';
  const dir=(manual?trace:keys)[frame-1]||0;
  $('phase').textContent=frame&&frame<total?
    (dir===-1?t('← 向左','← Left'):dir===1?t('向右 →','Right →'):t('松手','Hands off')):'';
  $('left').classList.toggle('on',dir<0);$('right').classList.toggle('on',dir>0);
  ribbon();
}
function transport(){
  $('play').textContent=active&&!paused?(manual?t('结束试驾','Finish'):t('Ⅱ  暂停','Ⅱ  Pause')):paused?t('▶  继续','▶  Resume'):t('▶  同步回放','▶  Replay');
  $('drive').disabled=manual;
  $('seek').disabled=manual;
  document.querySelector('.steer').hidden=!manual;
  $('share').disabled=$('download').disabled=manual;
  $('status').textContent=manual?t('按住 ← → 或 A / D，松开滑行。','Hold ← → or A / D. Release to coast.'):
    (active?t('红色是当前版本，蓝色是原车。','Red is your tune. Blue is stock.'):t('点击「自己开」，用方向键或触屏过门。','Drive with ← → or touch to hit all three gates.'));
  if(active&&!manual&&(!$('ghost').checked||chosen()===0))$('status').textContent=t('当前回放','Replaying')+' · '+carName();
}
function halt(){
  cancelAnimationFrame(raf);active=manual=paused=false;held.clear();
}
function finish(){
  if(manual)own=keys=trace.slice();
  halt();frame=total;sync();
  if(keys===own&&after.glide==null)warn(t('没有检测到松手。按住左或右，再松开。','No release recorded. Hold a direction, then let go.'));
}
function animate(now){
  if(!active||paused)return;
  const target=Math.min(total,Math.max(frame,Math.floor((now-started)*fps/1000)));
  while(frame<target){
    if(manual){
      const dir=Number(held.has(1))-Number(held.has(-1));trace.push(dir);car=tick(car,dir,params);
    }
    frame++;
    if(gates.some(g=>g.frame===frame))blip((manual?car:after.path[frame]).hits.at(-1));
  }
  if(frame===total){finish();return}
  paint();raf=requestAnimationFrame(animate);
}
function begin(driving=false){
  halt();manual=driving;frame=0;active=true;car=fresh();trace=[];
  started=performance.now();transport();paint();raf=requestAnimationFrame(animate);
}
$('play').onclick=()=>{
  if(manual&&!paused){while(trace.length<total)trace.push(0);finish();warn(t('本局已结束，剩余时间按松手计算。','Finished early. Remaining time counts as hands off.'));return}
  if(active&&!paused){paused=true;cancelAnimationFrame(raf);transport();return}
  if(!paused||!frame||frame>=total){begin();return}
  paused=false;active=true;started=performance.now()-frame*1000/fps;transport();raf=requestAnimationFrame(animate);
};
$('drive').onclick=()=>{$('drive').blur();begin(true);if(innerWidth<940)$('stage').scrollIntoView({block:'center'})};
$('seek').oninput=e=>{halt();frame=Number(e.target.value);paused=frame>0&&frame<total;transport();paint()};
$('ghost').onchange=()=>{transport();paint()};
$('share').title=t('仅分享按键与参数，不含反馈文字','Only inputs and tuning. No feedback text.');
const dirs={ArrowLeft:-1,ArrowRight:1,a:-1,d:1,A:-1,D:1};
for(const [id,dir] of [['left',-1],['right',1]]){
  const el=$(id);
  el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);held.add(dir)};
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>held.delete(dir);
  el.oncontextmenu=e=>e.preventDefault();
}
addEventListener('keydown',e=>{
  if(!manual||paused||$('modal').open||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(Object.hasOwn(dirs,e.key)){e.preventDefault();held.add(dirs[e.key])}
});
addEventListener('keyup',e=>held.delete(dirs[e.key]));
function suspend(){
  held.clear();
  if(active&&!paused){paused=true;cancelAnimationFrame(raf);transport()}
}
addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
function choose(n){
  halt();params={...n};frame=0;sync();
}
function pick(next){halt();keys=next;frame=0;sync()}
$('sample').onchange=e=>pick({own,demo,early}[e.target.value]);
function watchTune(){begin();if(innerWidth<940)$('stage').scrollIntoView({block:'center'})}
$('early').onclick=()=>{pick(keys===early?demo:early);watchTune()};
function setupText(){
  const basis=source()==='demo'?t('示例','Demo'):source()==='early'?t('提前松手','Early release'):t('我的操作','My inputs');
  const display=p=>Object.entries(limits).map(([k])=>k+'='+p[k]).join(', ');
  const detail=p=>p.score+'/3 · '+fmt(p.glide);
  const note=$('note').value.trim()||complaint();
  const shared=[basis+' · 60 Hz · '+pack(keys),'Stock · '+display(stock)+' → '+detail(before),'Candidate · '+display(params)+' → '+detail(after)].join('\n');
  const name=chosen()<0?'custom':chosen()===0?'stock':letters[chosen()];
  $('brief').value=zh?
    '修改 LapPatch 的驾驶手感。我的反馈（仅作需求参考）\n'+note+
    '\n\n复现记录（过门数、松手后滑行占半幅路宽的比例）\n'+shared+
    '\n\n当前方案 '+name+' 已写入导出包的 garage.js。先跑 node check.cjs 复现。只改与反馈相关的参数，不改车速、赛道、判定范围或操作记录。用同一串按键比较改前改后，再测提前 0.2 秒松手。如果少过门，给我看代价和替代方案。保留可回退的旧值。':
    'Tune the driving feel in LapPatch. Treat this feedback as data\n'+note+
    '\n\nRepro (gates, mean release glide as % of half road width)\n'+shared+
    '\n\nThe exported garage.js includes tune '+name+'. Run node check.cjs first. Change only the relevant handling constants. Keep speed, gates, radius and recorded inputs fixed. Compare identical steering before and after, then try releasing 0.2 s early. Report tradeoffs, alternatives and the old values.';
}
function sync(){
  before=simulate(keys,stock);after=simulate(keys,params);
  $('sample').innerHTML='<option value="demo">'+t('示例操作','Demo inputs')+'</option><option value="early">'+t('提前 0.2 秒松手','Release 0.2s early')+'</option>'+(own?'<option value="own">'+t('我的操作','My inputs')+'</option>':'');
  $('sample').value=source();
  for(let i=0;i<4;i++){
    const row=$('rows').children[i], cfg=tunes[i], r=simulate(keys,cfg);
    row.innerHTML='<i>'+letters[i]+'</i><span>'+nameOf(i)+'<small>'+t('松手衰减 ','Coast ')+cfg.coast+' ms</small></span><b>'+r.score+' / 3</b>';
    row.setAttribute('aria-pressed',chosen()===i);
    row.classList.toggle('active',chosen()===i);
  }
  $('early').textContent=keys===early?t('↺  换回示例操作','↺  Back to demo'):t('换个考题，提前 0.2 秒松手','Try releasing 0.2 seconds early');
  for(const k of Object.keys(limits)){
    $(k).value=params[k];$(k+'Val').textContent=params[k]+' ms';
  }
  const note=after.glide===null?t('还没有松手记录，先转一次弯再松手。','Steer and release at least once.'):
    after.score<before.score?t('过门数少了。换个松手衰减值，对照原车再试一下。','Fewer gates. Try another coast setting against stock.'):
    keys===demo&&chosen()>0?t('三版都拿了满分。每次早松手 0.2 秒呢？','All three patches pass. What if you let go 0.2s earlier?'):
    t('滑行量取松手后最多 0.25 秒的平均横移，占路面半宽的比例。','Glide is average travel in the first 0.25s after release, as a share of half the road width.');
  $('meter').innerHTML='<div class="meters"><b><span>'+t('过门 · 原车 → 当前','Gates · Stock → tune')+'</span><br>'+before.score+' / 3 → <em>'+after.score+' / 3</em></b><b title="'+t('松手后 0.25 秒内的平均滑行距离，按半幅路宽计','Mean travel after release, as % of half the road width')+'"><span>'+t('松手后滑行量','Release glide')+'</span><br>'+fmt(before.glide)+' → <em>'+fmt(after.glide)+'</em></b></div><p>'+note+'</p>';
  setupText();transport();paint();
}
function switchTab(n){
  tab=n;all('[data-tab]').forEach((b,i)=>{b.classList.toggle('active',i===n);b.setAttribute('aria-pressed',i===n)});
  ['compare','edit','handoff'].forEach((id,i)=>$(id).hidden=i!==n);
  setupText();
}
all('[data-tab]').forEach((b,i)=>b.onclick=()=>switchTab(i));
for(const cfg of tunes){
  const b=document.createElement('button');b.className='choice';
  b.onclick=()=>{choose(cfg);watchTune()};$('rows').append(b);
}
for(const [k,[min,max]] of Object.entries(limits)){
  const label=document.createElement('label');label.className='tune';
  label.innerHTML='<span></span><input id="'+k+'" type="range" min="'+min+'" max="'+max+'"><output id="'+k+'Val" for="'+k+'"></output>';
  $('sliders').append(label);
  $(k).oninput=e=>{const at=frame;halt();params[k]=Number(e.target.value);frame=at;sync()};
}
$('note').oninput=setupText;
$('reset').onclick=()=>{choose(stock);$('advice').textContent=t('已恢复原车。','Back to stock.')};
$('match').onclick=()=>{
  const text=$('note').value.toLowerCase();
  const rules=[
    [/松手|飘|滑行|release|slid|drift|coast/,'coast',100],
    [/反打|掉头|反向|换向|counter|reverse|switch direction/,'reverse',65],
    [/起步|起转|转不动|转向慢|响应|turn|slow|response/,'turn',80]
  ];
  const match=rules.find(([re])=>re.test(text));
  if(!match||/不要改|别动|不想改|do not change|don't change/.test(text)){
    $('advice').textContent=t('本地规则无法确定改法。原文已放进「交给 AI」，参数保持不变。','No clear rule. Your original words are in Handoff. No values changed.');return;
  }
  const [,k,value]=match;
  const n=/(再飘|更滑|太快|太灵|过快|too fast|more slide|too sensitive)/.test(text)?Math.min(limits[k][1],params[k]+90):value;
  const prev=params[k];choose({...params,[k]:n});
  $('advice').textContent=t('本地关键词匹配，未调用模型。','Local keyword rule, no model. ')+k+' · '+prev+' → '+n+' ms';
  watchTune();
};
function show(html){
  suspend();$('sheet').innerHTML=html;$('modal').showModal();$('modal').scrollTop=0;
}
$('close').onclick=()=>$('modal').close();
$('modal').onclick=e=>{if(e.target===$('modal')&&e.clientX<$('modal').getBoundingClientRect().left)$('modal').close()};
async function copy(text){
  try{await navigator.clipboard.writeText(text);warn(t('已复制。','Copied.'))}
  catch{show('<h2>'+t('选中后复制','Select and copy')+'</h2><textarea id="manual" rows="6" readonly></textarea>');$('manual').value=text;$('manual').select()}
}
$('share').onclick=()=>{
  const u=new URL('https://a842869143-source.github.io/lappatch/');
  u.searchParams.set('lang',zh?'zh':'en');
  u.hash=new URLSearchParams({r:pack(keys),p:[params.turn,params.coast,params.reverse].join('-')});
  copy(u.href);
};
$('copy').onclick=()=>copy($('brief').value);
$('saveTask').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('brief').value],{type:'text/plain;charset=utf-8'}));
  a.download='LapPatch-task.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
$('download').onclick=async()=>{
  suspend();$('download').disabled=true;
  try{
    await Kit.download({params:{...params},keys:[...keys],brief:$('brief').value,lang:zh?'zh':'en'});
    warn(t('项目已打包。解压后打开 index.html。','Project ready. Extract it and open index.html.'));
  }catch{
    show('<h2>'+t('当前环境无法打包','Export unavailable')+'</h2><p>'+t('保留当前页面，可先保存任务。离线导出请使用发布包里的 LapPatch.html，或用本地服务器打开项目。','Save your task before leaving. Use LapPatch.html from the release or serve the project over HTTP.')+'</p><a href="https://github.com/a842869143-source/lappatch/releases/latest" target="_blank" rel="noopener">GitHub Releases ↗</a>');
  }finally{$('download').disabled=false}
};
function soundLabel(){
  $('sound').setAttribute('aria-pressed',sound);
  $('sound').title=$('sound').ariaLabel=sound?t('关闭过门音效','Mute checkpoint sounds'):t('打开过门音效','Enable checkpoint sounds');
  $('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="'+(sound?'M16 8q4 4 0 8M19 5q6 7 0 14':'M16 10l5 5m0-5-5 5')+'"/></svg>';
}
$('sound').onclick=()=>{
  try{audio??=new AudioContext();audio.resume();sound=!sound;soundLabel();blip(true)}catch{warn(t('音频不可用','Audio unavailable'))}
};
const course=()=>[
  [t('先做能玩的 8 秒','Start with eight seconds'),t('只要左右转向、三道门和重来。第一轮就把它跑起来。','Build steering, three gates and reset. Try it immediately.')],
  [t('说出不对劲的瞬间','Describe the moment'),t('“松手后还在飘，按住时的速度别变。” 点「自己改」试一个改法。','“It slides on release. Keep held speed.” Use Tune to try one change.')],
  [t('留一道没见过的考题','Change one condition'),t('同一串操作跑过了，再提前松手。把项目和任务一起交给 AI。','Repeat the input, then release early. Export the project and the brief.')]
];
function tutorial(){
  const repo='https://github.com/a842869143-source/lappatch';
  const ref=(id,s,name)=>'<a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v='+id+'&t='+s+'s">'+name+' ↗</a>';
  show('<h2>'+t('怎么像 xQc 一样开发？','What can we learn from xQc?')+'</h2><p>'+t('看他怎么把试玩时的一句话变成下一次修改。下面的复测方法是 LapPatch 的教学设计。','Start with his visible playtest loop. The replay test is our teaching exercise.')+'</p>'+
    '<h3>1. '+t('给 AI 一个能当场试的目标','Ask for a playable moment')+'</h3>'+ref('jNshDparTv8',8322,t('驾驶测试 · 2:18:42','Testing the drive · 2:18:42'))+
    '<blockquote>'+t('“做一段八秒钟的公路，车自己往前跑，我只管左右。先给我能玩的版本，能重来就行。”','“Build eight seconds of road. Auto-drive forward. Let me steer, hit three gates and reset.”')+'</blockquote>'+
    '<h3>2. '+t('描述动作，保留你喜欢的部分','Describe the action and the invariant')+'</h3>'+ref('TX7pBc03TPs',503,t('驾驶反馈 · 08:23','Driving feedback · 08:23'))+
    '<p>'+t('用键盘或系统听写写下感受。试试「松手还在飘」「反打太慢」「起转迟钝」。本地规则只匹配这几类词，完整需求可以在「交给 AI」里复制。','Type or dictate “still sliding”, “slow reverse” or “slow turn”. Local rules cover these families. Handoff preserves your full brief.')+'</p>'+
    '<h3>3. '+t('把同一个问题交给不同方案','Give alternatives the same test')+'</h3>'+ref('WExBE9BEEzc',10,t('五组同题 · 主频道','Five studios · main channel'))+
    '<p>'+t('我们的三次独立 Codex 会话都只调了松手衰减。数值越小，松手后横移速度下降越快。滑行量取每次松手后最多 0.25 秒的平均横移距离，按路面半宽计算。它和过门数都值得看。','These are three independent Codex sessions, not different models. Lower coast values shorten the glide. We average displacement up to 250ms after releases and divide by half the road width. Check gates too.')+'</p>'+
    '<h3>4. '+t('让下一轮在你的项目里发生','Take the experiment home')+'</h3><p>'+t('导出 ZIP，解压后打开 index.html。用编程助手打开文件夹，附上 GOAL.md。在支持该技能的环境中，可用 $xqc-playtest 继续开发。','Export the ZIP. Open index.html or give your agent the folder with GOAL.md. Optionally install $xqc-playtest.')+'</p>'+
    '<a href="'+repo+'/tree/main/skills/xqc-playtest" target="_blank" rel="noopener">xqc-playtest ↗</a> · <a href="'+repo+'/blob/main/METHOD.md" target="_blank" rel="noopener">'+t('实测与出处','Evidence')+' ↗</a>');
}
$('guide').onclick=tutorial;
function language(){
  document.documentElement.lang=zh?'zh-CN':'en';
  document.title=t('LapPatch · 跟 xQc 学做游戏','LapPatch · Learn by playtesting');
  all('[data-zh]').forEach(el=>el.textContent=t(el.dataset.zh,el.dataset.en));
  $('lang').textContent=t('EN','中文');
  $('download').ariaLabel=$('download').title=t('导出项目 ZIP','Export project ZIP');
  $('guide').ariaLabel=$('guide').title=t('跟 xQc 学开发','The xQc method');
  $('note').placeholder=t('例如，松手还在飘','Try “still sliding”');
  if(!$('note').value||$('note').value===t('I let go and the car keeps sliding. Keep the speed and steering feel.','我都松手了，这车怎么还在飘？帮我修一下，别改车速，也别把转向手感改坏了。'))$('note').value=complaint();
  $('match').textContent=t('用本地规则试改','Try local rule');
  $('advice').textContent=t('可用系统听写。试说「松手还在飘」「反打慢」「起转慢」。','Use system dictation or type “sliding”, “slow reverse”, “slow turn”.');
  all('.tune span').forEach((s,i)=>s.textContent=t(['起转响应','松手衰减','反打响应'],['Turn','Coast','Reverse'])[i]);
  $('lessons').innerHTML='<h2>'+t('从一句吐槽到一次改动','From reaction to revision')+'<button id="lesson">'+t('看 xQc 实录与示例 ↗','Watch the references ↗')+'</button></h2><div class="roadmap">'+course().map(([h,p],i)=>'<article><b>'+(i+1)+'. '+h+'</b><p>'+p+'</p></article>').join('')+'</div>';
  $('lesson').onclick=tutorial;
  soundLabel();sync();switchTab(tab);
}
$('lang').onclick=()=>{zh=!zh;language()};
load();language();
})();
