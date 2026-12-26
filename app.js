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
let before,after,trace=[],car=fresh(),held=new Map(),started=0,paused=false,raf=0,notifyId,audio=null,sound=false;
const main=$('view'), c=main.getContext('2d',{alpha:false});
const strip=$('ribbon'), progress=strip.getContext('2d');
const nameOf=i=>[t('原车','Stock'),t('柔和收力','Soft'),t('适中收力','Balanced'),t('快速收力','Firm')][i];
const complaint=()=>t('我都松手了，这车怎么还在飘？帮我修一下，别改车速，也别把转向手感改坏了。','I let go and the car keeps sliding. Keep the speed and steering feel.');
const source=()=>keys===demo?'demo':keys===early?'early':'own';
const chosen=()=>tunes.findIndex(p=>Object.keys(limits).every(k=>p[k]===params[k]));
const carName=()=>chosen()<0?t('我的调校','Custom'):nameOf(chosen());
const fmt=v=>v==null?'—':v.toFixed(1)+'%';
function load(){
  try{
    const data=new URLSearchParams(location.hash.slice(1));
    params={...Garage.params};
    const rec=unpack(data.get('r')||Garage.run);
    const [turn,coast,reverse]=(data.get('p')||'').split('-').map(Number);
    if(data.has('p')){
      if(!valid({turn,coast,reverse}))throw Error('Invalid tune');
      params={turn,coast,reverse};
    }
    if(!valid(params))throw Error('Invalid tune');
    const code=pack(rec);
    if(code===pack(early))keys=early;
    else if(code===pack(demo))keys=demo;
    else own=keys=rec;
  }catch{keys=demo;params={...stock};warn(t('记录不完整，已载入示例。','Invalid replay. Demo loaded.'))}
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

const icon=(id,cls='')=>'<svg aria-hidden="true" class="'+cls+'"><use href="#ico-'+id+'"/></svg>';
const tracks=strip.parentElement;
const small=matchMedia('(max-width: 620px)');
const narrow=matchMedia('(max-width: 949px)');
const gateIndex=()=>gates.findIndex(g=>g.frame===frame);
const gateLabel=i=>t('第 '+(i+1)+' 门','Gate '+(i+1));
const success=ok=>t(ok?'通过':'漏门',ok?'Pass':'Miss');
const seconds=f=>(f/fps).toFixed(2);
let livePath=[],exporting=false,focused=false;
function title(el,msg){el.title=msg;el.setAttribute('aria-label',msg)}
function speak(el,name){el.setAttribute('aria-label',name)}
function updateSample(){
  const s=$('sample');
  const options=[['demo',t('示例操作','Demo inputs')],['early',t('提前松手','Early release')]];
  if(own)options.push(['own',t('我的操作','My inputs')]);
  s.replaceChildren(...options.map(([value,label])=>new Option(label,value)));
  s.value=source();
  fitSample();
}
function fitSample(){
  const s=$('sample');
  if(!s.selectedOptions.length)return;
  const style=getComputedStyle(s);
  progress.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
  const width=Math.ceil(progress.measureText(s.selectedOptions[0].text).width);
  s.style.setProperty('--sample-width',width+parseFloat(style.paddingLeft)+parseFloat(style.paddingRight)+3+'px');
}
small.addEventListener('change',fitSample);

// A stationary chart with a separate DOM playhead. Stock and tune share the
// same scale: x=-1 (left) at the top, x=+1 (right) at the bottom.
function plot(){
  const w=strip.clientWidth,h=strip.clientHeight;
  if(!w||!h||!before)return;
  const ctx=progress,scale=Math.min(3,window.devicePixelRatio||1);
  if(strip.width!==Math.round(w*scale)||strip.height!==Math.round(h*scale)){
    strip.width=Math.round(w*scale);strip.height=Math.round(h*scale);
  }
  ctx.setTransform(strip.width/w,0,0,strip.height/h,0,0);
  ctx.clearRect(0,0,w,h);
  const X=f=>f*w/total,Y=x=>h*.5+x*(h*.5-4);
  function line(x,y,x2,y2,color,size=1){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.lineWidth=size;ctx.strokeStyle=color;ctx.stroke();
  }
  for(let i=0;i<=total;i+=fps/4){
    const major=i%fps===0,x=X(i);
    if(major)line(x,5,x,h-5,'#ffffff0e');
    line(x,h,x,h-(major?6:3),major?'#565a66':'#373942');
  }
  line(0,Y(0),w,Y(0),'#ffffff1e');
  ctx.setLineDash([3,4]);
  for(const g of gates)line(X(g.frame),0,X(g.frame),h,'#ffffff50');
  ctx.setLineDash([]);
  const traceLine=(path,color,stockLine)=>{
    ctx.beginPath();
    for(let i=0;i<path.length;i++)ctx.lineTo(X(i),Y(path[i].x));
    ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=stockLine?1.9:2.35;
    ctx.setLineDash(stockLine?[5,5]:[]);ctx.strokeStyle=color;ctx.stroke();
    if(!stockLine){
      ctx.lineTo(X(path.length-1),h);ctx.lineTo(0,h);ctx.closePath();
      const fade=ctx.createLinearGradient(0,0,0,h);
      fade.addColorStop(0,'#ff865f40');fade.addColorStop(1,'#ff865f04');
      ctx.fillStyle=fade;ctx.fill();
    }
    ctx.setLineDash([]);
    for(const g of gates){
      const mark=path[g.frame];if(!mark)continue;
      ctx.beginPath();ctx.arc(X(g.frame),Y(mark.x),stockLine?3.4:4,0,2*Math.PI);
      ctx.lineWidth=1.5;ctx.strokeStyle='#101115';ctx.fillStyle=color;ctx.fill();ctx.stroke();
    }
  };
  if(!manual&&chosen()!==0)traceLine(before.path,'#84c4fc',true);
  traceLine(manual?livePath:after.path,'#ff885f',false);
}
const pins=gates.map(({frame:at},i)=>{
  const b=document.createElement('button');
  b.style.left=at/total*100+'%';b.innerHTML='<span>0'+(i+1)+'</span>';
  b.onclick=()=>jump(at);
  $('pins').append(b);return b;
});
for(let f=0;f<=total;f+=fps){
  const el=document.createElement('span');
  el.textContent=(f/fps)+'s';el.style.left=f/total*100+'%';$('ticks').append(el);
}
function chartLabels(){
  $('currentLine').textContent=manual?t('试驾','Live'):carName();
  document.querySelector('.legend .stock').hidden=manual||chosen()===0;
  pins.forEach((b,i)=>{
    const ok=manual?car.hits[i]:after.hits[i];
    b.disabled=manual;
    b.classList.toggle('miss',ok===false);b.classList.toggle('hit',ok===true);
    title(b,[gateLabel(i),seconds(gates[i].frame)+' s',ok===undefined?'':success(ok)].join(' · '));
  });
}
function percent(n){
  if(n>0&&n<.00005)return t('不足 0.01%','under 0.01%');
  return (n*100).toFixed(2)+'%';
}
function gateInfo(i){
  const gap=after.offsets[i]-radius;
  const x=after.path[gates[i].frame].x-gates[i].x;
  const side=x<0?t('左','left'):t('右','right');
  const offset=x===0?t('正中','Centered'):t('偏'+side+' '+percent(Math.abs(x)),percent(Math.abs(x))+' '+side);
  const margin=gap===0?t('刚好压线','On the edge'):gap<0?
    t('距'+side+'侧门边还剩 '+percent(-gap),percent(-gap)+' inside the '+side+' edge'):
    t('超出'+side+'侧门边 '+percent(gap),percent(gap)+' past the '+side+' edge');
  return {offset,margin};
}
// The tolerance is expressed in half-road widths. Use the very same
// unrounded positions that the simulation used for its pass/fail decision.
function decision(){
  const el=$('decision'),inspect=!active||paused;
  const i=inspect?gateIndex():gates.findIndex(g=>frame>=g.frame&&frame-g.frame<.65*fps);
  el.hidden=manual||i<0;
  if(el.hidden)return;
  const ok=after.hits[i],g=gates[i];
  const label=icon(ok?'check':'cross')+gateLabel(i)+' · '+success(ok)+
    (inspect?'<span>'+gateInfo(i).offset+'</span>':'');
  if($('verdict').dataset.label!==label){
    $('verdict').innerHTML=label;$('verdict').dataset.label=label;
  }
  el.classList.toggle('inspect',inspect);el.classList.toggle('miss',!ok);
  el.querySelector('.gauge').hidden=!inspect;
  if(!inspect)return;
  const position=x=>(x+1)*50+'%';
  el.style.setProperty('--start',position(g.x-radius));
  el.style.setProperty('--span',radius*100+'%');
  el.style.setProperty('--car',position(after.path[frame].x));
  el.style.setProperty('--stock',position(before.path[frame].x));
  el.querySelector('.stockMark').hidden=chosen()===0||!$('ghost').checked;
}
function checkStatus(){
  const i=gateIndex(),label=$('status');
  let msg,cls='';
  if(manual)msg=paused?t('已暂停','Paused'):t('方向键或触屏转向','Steer with keys or touch');
  else if(i!==-1&&(!active||paused)){
    const ok=after.hits[i];
    cls=ok?'hit':'miss';
    msg=icon(ok?'check':'cross')+t('允许偏差 ±28%','Limit ±28%');
    label.title=t('相对门中心，以路面半宽计算。','Measured from gate center as a share of half the road width.');
  }else{
    msg=icon('pointer')+t('点门号看判定','Select a gate');
    label.removeAttribute('title');
  }
  if(label.dataset.value!==msg){label.innerHTML=msg;label.className=cls;label.dataset.value=msg}
  pins.forEach((b,k)=>{
    const on=k===i;
    if(b.classList.contains('active')!==on){
      b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);
    }
  });
}
function paint(){
  const curr=manual?car:after.path[frame];
  const ghostX=!manual&&$('ghost').checked&&chosen()!==0?before.path[frame].x:null;
  Coast.draw(c,curr,{gates,radius,ghostX});
  const score=curr.hits.filter(Boolean).length;
  $('count').innerHTML=score+'<small> / '+gates.length+'</small>';
  $('clock').innerHTML=seconds(frame)+'<small> / '+seconds(total)+' s</small>';
  $('seek').value=frame;
  $('seek').setAttribute('aria-valuetext',seconds(frame)+' s');
  tracks.style.setProperty('--at',frame/total*100+'%');
  $('track').hidden=frame>0||active;
  $('result').hidden=frame!==total;
  if(frame===total){
    $('result').innerHTML='<strong>'+after.score+' / '+gates.length+'</strong><span>'+carName()+
      (chosen()===0?'':' · '+t('原车 ','Stock ')+before.score+'/'+gates.length)+'</span>';
  }
  const dir=(manual?trace:keys)[frame-1]||0;
  const phase=$('phase');
  phase.hidden=(!frame&&!manual)||frame===total;
  if(!phase.hidden){
    const value=manual&&paused?t('已暂停','Paused'):
      dir===-1?icon('arrow','back')+t('向左','Left'):dir===1?t('向右','Right')+icon('arrow'):t('松手','Coast');
    if(phase.dataset.value!==value){phase.innerHTML=value;phase.dataset.value=value}
  }
  $('left').classList.toggle('on',dir<0);$('right').classList.toggle('on',dir>0);
  decision();checkStatus();
  if(manual)plot();
}
function transport(){
  const label=paused?['play',t('继续','Resume')]:
    active&&manual?['stop',t('结束试驾','Finish')]:
    active?['pause',t('暂停','Pause')]:
    frame===total?['retry',t('重新回放','Replay')]:['play',t('同步回放','Replay')];
  $('play').innerHTML=icon(label[0])+label[1];
  $('play').title=label[1]+' (K)';
  $('drive').disabled=$('seek').disabled=$('share').disabled=$('sample').disabled=manual;
  $('ghost').disabled=manual||chosen()===0;
  $('download').disabled=manual||exporting;
  document.querySelector('.sample').hidden=manual;
  document.querySelector('.steer').hidden=!manual;
  document.querySelector('.recording').hidden=!manual||paused;
  $('stage').classList.toggle('manual',manual);
  $('driving').hidden=!manual;
  document.querySelector('.pad').hidden=manual;
  all('[data-tab]').forEach(b=>b.disabled=manual);
  $('peek').hidden=true;chartLabels();checkStatus();
}
function halt(){
  cancelAnimationFrame(raf);active=manual=paused=false;held.clear();
}
function finish(){
  const recorded=manual;
  if(recorded)own=keys=trace.slice();
  halt();frame=total;sync();
  if(recorded&&after.glide==null)warn(t('没有检测到松手。按住左或右，再松开。','No release recorded. Hold a direction, then let go.'));
}
function animate(now){
  if(!active||paused)return;
  const target=Math.min(total,Math.max(frame,Math.floor((now-started)*fps/1000)));
  if(frame===target){raf=requestAnimationFrame(animate);return}
  while(frame<target){
    if(manual){
      const keysDown=[...held.values()];
      const dir=Number(keysDown.includes(1))-Number(keysDown.includes(-1));
      trace.push(dir);car=tick(car,dir,params);livePath.push(car);
    }
    frame++;
    if(gates.some(g=>g.frame===frame)){
      blip((manual?car:after.path[frame]).hits.at(-1));
      if(manual)chartLabels();
    }
  }
  if(frame===total){finish();return}
  paint();raf=requestAnimationFrame(animate);
}
function begin(driving=false){
  halt();manual=driving;frame=0;active=true;car=fresh();trace=[];livePath=[car];
  if(!manual)report();
  transport();paint();
  started=performance.now();raf=requestAnimationFrame(animate);
}
function suspend(){
  held.clear();
  if(active&&!paused){paused=true;cancelAnimationFrame(raf);if(!manual)report();transport();paint()}
}
function jump(at){
  if(manual)return;
  halt();frame=Math.min(total,Math.max(0,at));paused=frame>0&&frame<total;report();transport();paint();
}
function reveal(){
  if(!focused&&narrow.matches)$('stage').scrollIntoView({block:'start'});
}
$('play').onclick=()=>{
  if(manual&&!paused){
    while(trace.length<total)trace.push(0);
    finish();warn(t('本局已结束，剩余时间按松手计算。','Finished early. Remaining time counts as hands off.'));return;
  }
  if(active&&!paused){suspend();return}
  if(!paused||frame>=total){begin();return}
  paused=false;active=true;started=performance.now()-frame*1000/fps;if(!manual)report();transport();paint();raf=requestAnimationFrame(animate);
};
$('drive').onclick=()=>{begin(true);reveal()};
$('seek').oninput=e=>jump(Number(e.target.value));
$('seek').onpointermove=e=>{
  if(e.pointerType!=='mouse'||manual)return;
  const r=strip.getBoundingClientRect();
  const x=Math.min(r.width,Math.max(0,e.clientX-r.left));
  $('peek').textContent=seconds(Math.round(x/r.width*total))+' s';
  $('peek').style.left=Math.max(30,Math.min(r.width-30,x))+'px';
  $('peek').hidden=false;
};
$('seek').onpointerleave=()=>$('peek').hidden=true;
$('ghost').onchange=paint;
function focusLabel(){
  const b=$('focus');
  b.setAttribute('aria-pressed',focused);
  b.innerHTML=icon(focused?'shrink':'expand');
  title(b,focused?t('退出专注模式 (Esc)','Exit focus (Esc)'):t('专注模式 (F)','Focus mode (F)'));
}
$('focus').onclick=()=>{
  focused=!focused;document.body.classList.toggle('focused',focused);
  all('header,.garage,#lessons,footer').forEach(el=>el.inert=focused);
  focusLabel();fitSample();
};
const dirs={ArrowLeft:-1,ArrowRight:1,a:-1,d:1,A:-1,D:1};
for(const [id,dir] of [['left',-1],['right',1]]){
  const el=$(id);
  el.onpointerdown=e=>{
    if(!manual||paused)return;
    e.preventDefault();el.setPointerCapture(e.pointerId);held.set(e.pointerId,dir);
  };
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>held.delete(e.pointerId);
  el.oncontextmenu=e=>e.preventDefault();
}
addEventListener('keydown',e=>{
  if($('modal').open||e.metaKey||e.ctrlKey||e.altKey)return;
  if(focused&&e.key==='Escape'){$('focus').click();return}
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(manual&&Object.hasOwn(dirs,e.key)){
    e.preventDefault();if(!paused)held.set(e.code||e.key,dirs[e.key]);return;
  }
  if(e.key.toLowerCase()==='f'&&!e.repeat){e.preventDefault();$('focus').click();return}
  if((e.code==='Space'&&!e.target.closest('button,a'))||e.key.toLowerCase()==='k'){
    e.preventDefault();if(!e.repeat)$('play').click();return;
  }
  if(!manual&&(e.key===','||e.key==='.')){e.preventDefault();jump(frame+(e.key===','?-1:1))}
});
addEventListener('keyup',e=>held.delete(e.code||e.key));
addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
function choose(n,keep=false){
  if(manual)return;
  halt();params={...n};frame=keep?frame:0;paused=frame>0&&frame<total;sync();
}
function pick(next){
  if(!next||manual)return;
  halt();keys=next;frame=0;sync();
}
$('sample').onchange=e=>pick({own,demo,early}[e.target.value]);
function watchTune(){begin();reveal()}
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

// Derive all four rows from exactly the same recording. Slider changes only
// need to simulate the new candidate, not all reference runs.
let lastKeys,results;
function rows(){
  if(keys!==lastKeys){
    results=tunes.map(p=>simulate(keys,p));lastKeys=keys;
  }
  before=results[0];after=chosen()<0?simulate(keys,params):results[chosen()];
  for(let i=0;i<tunes.length;i++){
    const row=$('rows').children[i], cfg=tunes[i], r=results[i];
    const badge=i===0?icon('race'):letters[i];
    const icons=r.hits.map(ok=>ok?icon('check'):icon('cross','fail')).join('');
    row.innerHTML='<span class="setup"><i>'+badge+'</i>'+nameOf(i)+'</span>'+
      '<span class="ms">'+cfg.coast+'<small> ms</small></span><span class="checks">'+icons+'</span>';
    const details=r.hits.map((ok,j)=>gateLabel(j)+' '+success(ok)).join(', ');
    title(row,(i?letters[i]+' · ':'')+nameOf(i)+' · '+cfg.coast+' ms · '+details);
    row.setAttribute('aria-pressed',chosen()===i);
    row.classList.toggle('active',chosen()===i);
  }
  $('model').textContent=carName();
  $('early').innerHTML=icon(keys===early?'retry':'timer')+
    (keys===early?t('换回示例操作','Back to demo inputs'):t('提前 0.2 秒松手','Release 0.2 s early'))+icon('arrow');
}
function noteForRun(){
  const i=gateIndex();
  if(i>=0&&(!active||paused)){
    return gateLabel(i)+' · '+gateInfo(i).margin+t('。百分比按半幅路宽计算。',' (as a share of half the road width).');
  }
  if(after.glide===null)return t('这局没有松手记录。按住左或右转弯，再松开试试。','No release recorded. Hold a direction, then let go.');
  if(chosen()===0)return t('这是原车的表现。选 A、B 或 C，用同一串按键对比松手后的滑行。','This is the stock car. Try A, B or C to compare glide with identical inputs.');
  if(after.score<before.score){
    const miss=after.hits.findIndex((ok,k)=>!ok&&before.hits[k]);
    return t('比原车少过 '+(before.score-after.score)+' 道门。','Cleared '+(before.score-after.score)+' fewer than stock. ')+
      '<button class="jump" data-gate="'+miss+'">'+t('看第 '+(miss+1)+' 门漏在哪','Inspect gate '+(miss+1))+'</button>';
  }
  if(keys===demo&&chosen()>0)return t('三个 Codex 方案都拿了满分。<br>提前 0.2 秒松手，哪一版会漏门？','All three Codex setups passed.<br>Which misses a gate if you let go 0.2 s early?');
  if(keys===early&&chosen()>0)return t('提前松手仍然过了三道门。选 C，对比第一道门的车位。','All three gates cleared on early release. Try C and compare the first gate.');
  return t('滑行量取每次松手后最多 0.25 秒内的平均横移，占路面半宽的比例。','Glide averages sideways travel up to 0.25 s after release, as a share of half the road width.');
}
function report(){
  const showGates=n=>'<strong>'+n+'<small>/3</small></strong>';
  const metric=(name,oldValue,newValue,diff)=>'<div><span>'+name+'</span><b>'+oldValue+
    icon('arrow')+'<em class="'+(diff>0?'better':diff<0?'worse':'')+'">'+newValue+'</em></b></div>';
  const meter=$('meter');
  meter.innerHTML='<div class="meters">'+
    metric(t('过门数','Gates'),showGates(before.score),showGates(after.score),after.score-before.score)+
    metric(t('松手后滑行量','Release glide'),fmt(before.glide),fmt(after.glide),before.glide-after.glide)+
    '</div><p>'+noteForRun()+'</p>';
  meter.querySelector('.meters').title=t('原车 → 当前调校。滑行量按路面半宽计算。','Stock → current tune. Glide as a percentage of half the road width.');
}
$('meter').onclick=e=>{
  const b=e.target.closest('.jump');
  if(b){jump(gates[Number(b.dataset.gate)].frame);reveal()}
};
function sync(){
  updateSample();rows();
  for(const [k,[min,max]] of Object.entries(limits)){
    $(k).value=params[k];$(k+'Val').textContent=params[k]+' ms';
    $(k).setAttribute('aria-valuetext',params[k]+' ms');
    $(k).style.setProperty('--fill',(params[k]-min)*100/(max-min)+'%');
  }
  report();setupText();transport();paint();plot();
}
function switchTab(n){
  tab=n;all('[data-tab]').forEach((b,i)=>{b.classList.toggle('active',i===n);b.setAttribute('aria-pressed',i===n)});
  ['compare','edit','handoff'].forEach((id,i)=>$(id).hidden=i!==n);
  setupText();
}
all('[data-tab]').forEach((b,i)=>b.onclick=()=>switchTab(i));
for(const cfg of tunes){
  const b=document.createElement('button');b.className='choice';
  b.onclick=()=>{
    const keep=paused&&frame>0;
    choose(cfg,keep);
    if(!keep)watchTune();
    else if($('stage').getBoundingClientRect().top<0)reveal();
  };$('rows').append(b);
}
for(const [k,[min,max]] of Object.entries(limits)){
  const label=document.createElement('label');label.className='tune';
  label.innerHTML='<span></span><input id="'+k+'" type="range" min="'+min+'" max="'+max+'"><output id="'+k+'Val" for="'+k+'"></output>';
  $('sliders').append(label);
  $(k).oninput=e=>{choose({...params,[k]:Number(e.target.value)},true)};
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
  $('advice').textContent=t('本地规则匹配 · ','Local rule · ')+k+' · '+prev+' → '+n+' ms';
  watchTune();
};
function show(html){
  suspend();$('sheet').innerHTML=html;
  $('sheet').querySelector('h2').id='sheetTitle';
  $('modal').showModal();$('modal').scrollTop=0;
}
$('close').onclick=()=>$('modal').close();
$('modal').onclick=e=>{
  const r=$('modal').getBoundingClientRect();
  if(e.target===$('modal')&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))$('modal').close();
};
$('explain').onclick=()=>show(
  '<h2>'+t('怎么看调校结果？','Reading the results')+'</h2>'+
  '<h3>'+t('松手衰减','Coast')+'</h3><p>'+t('数值越小，松手后横向速度下降得越快。A、B、C 来自三个独立的 Codex 会话，都只改了这个参数。','Lower values slow sideways movement sooner after release. Each of the three Codex sessions changed only this setting.')+'</p>'+
  '<h3>'+t('行驶轨迹与检查门','Steering lines and gates')+'</h3><p>'+t('横轴是时间。线越靠上车越靠左，越靠下越靠右。点门号可停在判定帧，切换调校对比同一瞬间。车的中心点与门中心相差不超过路面半宽的 28% 就算通过。','Time runs left to right. Higher means the car is farther left. Select a gate to pause at the scoring frame, then switch setups. The center of the car must be within 28% of half the road width from the gate center.')+'</p>'+
  '<h3>'+t('松手后滑行量','Release glide')+'</h3><p>'+t('左边是原车，右边是当前调校。每次松手后统计最多 0.25 秒的横移，取平均值，除以半幅路宽。更短的滑行也可能让车转弯不够。','Stock is on the left, the current setup on the right. We measure up to 250 ms of sideways motion after each release and average it as a share of half the road width. Less glide can mean turning too little.')+'</p>'+
  '<div class="shortcuts"><kbd>K</kbd><span>'+t('播放或暂停回放','Play or pause the replay')+'</span>'+
  '<kbd>, / .</kbd><span>'+t('上一帧或下一帧','Previous or next frame')+'</span>'+
  '<kbd>F / Esc</kbd><span>'+t('进入或退出专注模式','Enter or exit focus mode')+'</span></div>');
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
  suspend();exporting=$('download').disabled=true;
  try{
    await Kit.download({params:{...params},keys:[...keys],brief:$('brief').value,lang:zh?'zh':'en'});
    warn(t('项目已打包。解压后打开 index.html。','Project ready. Extract it and open index.html.'));
  }catch{
    show('<h2>'+t('当前环境无法打包','Export unavailable')+'</h2><p>'+t('保留当前页面，可先保存任务。离线导出请使用发布包里的 LapPatch.html，或用本地服务器打开项目。','Save your task before leaving. Use LapPatch.html from the release or serve the project over HTTP.')+'</p><a href="https://github.com/a842869143-source/lappatch/releases/latest" target="_blank" rel="noopener">GitHub Releases '+icon('out')+'</a>');
  }finally{exporting=false;$('download').disabled=manual}
};
function soundLabel(){
  $('sound').setAttribute('aria-pressed',sound);
  title($('sound'),sound?t('关闭过门音效','Mute checkpoint sounds'):t('打开过门音效','Enable checkpoint sounds'));
  $('sound').innerHTML=icon(sound?'audio':'mute');
}
$('sound').onclick=()=>{
  try{audio??=new AudioContext();audio.resume();sound=!sound;soundLabel();blip(true)}catch{warn(t('音频不可用','Audio unavailable'))}
};
function tutorial(){
  const repo='https://github.com/a842869143-source/lappatch';
  const link=(url,name)=>'<a target="_blank" rel="noopener" href="'+url+'">'+name+icon('out')+'</a>';
  const clip=(id,s,name)=>link('https://www.youtube.com/watch?v='+id+'&t='+s+'s',name);
  const step=(n,heading,text,ref)=>'<section class="step"><i>0'+n+'</i><div><h3>'+heading+
    '</h3><p>'+text+'</p>'+ref+'</div></section>';
  show('<h2>'+t('跟 xQc 学做游戏','Playtest like xQc')+'</h2><p>'+
    t('从 xQc 试玩时的反馈出发，我们做了这组八秒钟的练习。','These eight-second exercises are our take on xQc’s live playtests.')+'</p>'+
    step(1,t('先做一个能试的动作','Start with a playable moment'),
      t('“做一段八秒的海滨公路。车自动往前跑，我只管左右。放三道门，让我随时能重来。”','“Build eight seconds of coastal road. Make the car move forward automatically. Let me steer, clear three gates and restart.”'),
      clip('jNshDparTv8',8322,t('看他试车 · 2:18:42','Watch the test drive · 2:18:42')))+
    step(2,t('说清哪里不对，也说清要保留什么','Say what to fix and what to keep'),
      t('“松手了还在飘，按住时的速度别变。”在「自己改」里试一句反馈。网页只匹配本地关键词，完整原文会写入「交给 AI」。','“It still slides when I let go. Keep the speed when I hold the key.” Try this in Tune. Local rules match a few keywords. Handoff keeps your full feedback.'),
      clip('TX7pBc03TPs',503,t('听他反馈 · 08:23','Listen to the feedback · 08:23')))+
    step(3,t('给不同方案同一道考题','Replay the same inputs'),
      t('三个独立的 Codex 会话都改了松手衰减。选 C，点「提前 0.2 秒松手」，再点轨迹上的 01。保持暂停，换成 B 看看。','Three Codex sessions adjusted coast. Pick C, release 0.2 s early, then select 01 on the chart. Switch to B while paused to see what changes.'),
      clip('WExBE9BEEzc',10,t('看五组同时开发 · 00:10','Five studios, one brief · 00:10')))+
    step(4,t('带回自己的项目','Take it home'),
      t('导出 ZIP，解压后打开 index.html。把项目和 GOAL.md 交给编程助手。装好技能后可用 $xqc-playtest 继续。','Export the ZIP, unzip and open index.html. Give the project and GOAL.md to your coding agent. You can also install the optional $xqc-playtest skill.'),
      link(repo+'/tree/main/skills/xqc-playtest','xqc-playtest')+link(repo+'/blob/main/METHOD.md',t('实测与出处','Evidence'))));
}
$('guide').onclick=$('lesson').onclick=tutorial;
function language(){
  document.documentElement.lang=zh?'zh-CN':'en';
  document.title=t('LapPatch · 跟 xQc 学做游戏','LapPatch · Learn by playtesting');
  all('[data-zh]').forEach(el=>el.textContent=t(el.dataset.zh,el.dataset.en));
  $('lang').querySelector('span').textContent=t('EN','中文');
  title($('lang'),t('Switch to English','切换为中文'));
  title($('download'),t('导出项目 ZIP','Export project ZIP'));
  title($('guide'),t('跟 xQc 学开发','The xQc method'));
  title($('share'),t('复制回放链接，仅含按键与参数','Copy replay link with inputs and tuning only'));
  title($('drive'),t('按住方向键或 A / D，松开滑行','Hold ← → or A / D, release to coast'));
  title($('explain'),t('查看松手衰减与判定规则','How coast and gate scoring work'));
  speak($('sample'),t('选择操作记录','Replay inputs'));
  speak($('seek'),t('定位回放','Seek'));
  speak($('view'),t('日落海岸赛道','Sunset Coast'));
  speak($('left'),t('左转','Left'));speak($('right'),t('右转','Right'));
  speak($('close'),t('关闭','Close'));
  $('note').placeholder=t('例如，松手还在飘','Try “still sliding”');
  if(!$('note').value||$('note').value===t('I let go and the car keeps sliding. Keep the speed and steering feel.','我都松手了，这车怎么还在飘？帮我修一下，别改车速，也别把转向手感改坏了。'))$('note').value=complaint();
  $('advice').textContent=t('只用本地关键词，不调用模型。也可试试「反打慢」。','Local keywords only. Try “slow reverse” or “slow turn”. No model is called.');
  all('.tune span').forEach((s,i)=>s.textContent=t(['起转响应','松手衰减','反打响应'],['Turn','Coast','Reverse'])[i]);
  soundLabel();focusLabel();sync();switchTab(tab);
}
$('lang').onclick=()=>{zh=!zh;language()};
// Following a replay link in the current tab can change only the fragment.
// Keep the local note and never replace a drive in progress.
addEventListener('hashchange',()=>{
  const data=new URLSearchParams(location.hash.slice(1));
  if(location.hash&&!data.has('r')&&!data.has('p'))return;
  if(manual){
    warn(t('试驾尚未结束。结束后再打开回放链接。','Finish your drive before opening a replay link.'));
    return;
  }
  halt();frame=0;
  if(focused)$('focus').click();
  if($('modal').open)$('modal').close();
  zh=(new URL(location.href).searchParams.get('lang')||Garage.lang||navigator.language).startsWith('zh');
  load();switchTab(0);language();reveal();
});
new ResizeObserver(plot).observe(strip);
Coast.profile($('coupe').getContext('2d'));
load();language();
})();
