(() => {
'use strict';
const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)];
const {fps,total,gates,radius,stock,limits,demo,simulate,pack,unpack,tick,fresh,valid}=Lap;
const url=new URL(location.href);
if(url.pathname.endsWith('/drive.html')){
  document.querySelector('nav .word').href='index.html?lang='+(url.searchParams.get('lang')==='en'?'en':'zh');
}
let zh=(url.searchParams.get('lang') || document.querySelector('meta[name=lp-lang]')?.content || Garage.lang || navigator.language).startsWith('zh');
const t=(a,b)=>zh?a:b;
const tunes=Pit.presets;
const letters=['0','A','B','C'];
const early=Pit.early,lateHold=unpack(LapSet.examples[2].base);
const rescue=unpack('N35.L27.N84.R53.N281');
let base=demo, previous=null, cut=0, rival=2, split=false, night=false;
let shared=null, saved=null, custom=null, customRef=null, lastTune=null, hint=null;
const tuneOf=i=>i===4?customRef:tunes[i];
const rememberRef=p=>{
  const i=Pit.preset(p);
  if(i>=0)return i;
  customRef={...p};return 4;
};
const refValue=i=>Pit.refCode(tuneOf(i));
let guideOn=true,rate=1, waiting=false, sweepCache, recovery=false, challenge=false;
let returnFrame=0, forkFrame=0, lastFork=0;
let own=null, keys=demo, params={...Garage.params}, tab=0, frame=0, active=false, manual=false;
let before,after,trace=[],car=fresh(),held=new Map(),started=0,paused=false,raf=0,notifyId,audio=null,sound=false;
const main=$('view'), c=main.getContext('2d',{alpha:false});
const strip=$('ribbon'), progress=strip.getContext('2d');
const nameOf=i=>[t('原车','Stock'),t('柔和收力','Soft'),t('适中收力','Balanced'),t('快速收力','Firm'),t('改前调校','Saved')][i];
const complaint=()=>t('我都松手了，这车怎么还在飘？帮我修一下，别改车速，也别把转向手感改坏了。','I let go and the car keeps sliding. Keep the speed and steering feel.');
const source=()=>base===demo?(cut===12?'early':cut?'adjusted':'demo'):base===previous?'previous':base===rescue?'rescue':base===lateHold?'lateHold':base===saved?'saved':base===shared?'shared':'own';
const chosen=()=>Pit.preset(params);
const carName=()=>chosen()<0?t('我的调校','Custom'):nameOf(chosen());
const fmt=v=>v==null?'—':v.toFixed(1)+'%';
function applyCut(n){
  cut=n;
  keys=n===0?base:base===demo&&n===12?early:Pit.release(base,n);
}
function selectReplay(take){
  params=take.params; base=take.base;
  if(base!==demo)shared=base;
  applyCut(take.cut);
  split=!!take.vs;
  rival=split?rememberRef(Pit.refTune(take.vs)):Pit.rivalOf(params);
  night=take.night;
  frame=take.frame;
  paused=frame>0&&frame<total;
}
function load(){
  try{
    selectReplay(Pit.decode(location.hash,Garage));
  }catch{
    base=demo;applyCut(0);params={...tunes[3]};frame=0;paused=split=night=false;rival=2;
    warn(t('记录不完整，已载入示例。','Invalid replay. Demo loaded.'));
  }
  challenge=false;recovery=false;lastTune=hint=mapTrial=null;
}
const code=i=>i===4?'P':Pit.codes[i]||'M';
const shortName=i=>i===0?nameOf(0):i<0?t('自调','Mine'):code(i);
const reference=()=>split?rival:0;
const pair=()=>shortName(rival)+' / '+shortName(chosen());
const posterRef=()=>split?rival:chosen()===0?3:0;
const isDual=()=>split&&!manual;
function side(i,run){
  return {code:code(i),name:i<0?carName():nameOf(i),p:i<0?params:tuneOf(i),run};
}
function model(at=frame,left=rival){
  return {frame:at,night,cut,zh,left:side(left,results[left]),right:side(chosen(),after)};
}
function view(at=frame){
  return {cut,frame:at,vs:split?refValue(rival):'',night};
}
function shareURL(at=frame,duel=split,left=rival){
  const u=new URL(Pit.home);
  u.searchParams.set('lang',zh?'zh':'en');
  u.hash=Pit.encode(base,params,{...view(at),vs:duel?refValue(left):''});
  return u.href;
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
let livePath=[],exporting=false,focused=false,anchorFrame=0;
function title(el,msg){el.title=msg;el.setAttribute('aria-label',msg)}
function speak(el,name){el.setAttribute('aria-label',name)}
function updateSample(){
  const s=$('sample');
  const options=[['demo',t('示例操作','Demo inputs')],['early',t('提前松手','Early release')]];
  if(source()==='adjusted')options.push(['adjusted',t('示例 −'+cut+' 帧','Demo −'+cut+' f')]);
  options.push(['lateHold',t('晚打长按','Late hold')]);
  if(shared)options.push(['shared',t('外部回放','Shared lap')]);
  if(saved)options.push(['saved',t('已存回放','Saved lap')]);
  if(own)options.push(['own',t('我的操作','My inputs')]);
  if(previous)options.push(['previous',t('上一局','Last take')]);
  if(base===rescue)options.push(['rescue',t('救场练习','Rescue')]);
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
  // Gate apertures use the same coordinate system as the steering lines.
  for(const g of gates){
    const x=X(g.frame);
    const top=Y(g.x-radius),bottom=Y(g.x+radius);
    ctx.fillStyle='#6fddcd33';
    ctx.fillRect(x-6,top,12,bottom-top);
    line(x-6,top,x+6,top,'#8deada8c');
    line(x-6,bottom,x+6,bottom,'#8deada8c');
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
  if(!manual&&(split||chosen()!==0))traceLine(before.path,'#84c4fc',true);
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
  const label=document.querySelector('.legend .stock');
  label.textContent=shortName(reference());
  label.hidden=manual||(!split&&chosen()===0);
  if(split&&!manual)$('currentLine').textContent=shortName(chosen());
  pins.forEach((b,i)=>{
    const ok=manual?car.hits[i]:after.hits[i];
    b.disabled=manual;
    b.classList.toggle('miss',ok===false);b.classList.toggle('hit',ok===true);
    title(b,[gateLabel(i),seconds(gates[i].frame)+' s',ok===undefined?'':success(ok)].join(' · '));
  });
}
function percent(n){
  if(n>0&&n<.00005)return t('不足 0.01%','under 0.01%');
  return Lab.percent(n);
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
  if(manual)msg=waiting?t('转向后开始录制','Steer to record'):paused?t('已暂停','Paused'):t('方向键或触屏转向','Steer with keys or touch');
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
function forecast(){
  const box=$('ahead'),tip=manual?Pit.forecast(car,params):null;
  box.hidden=!tip||(paused&&!waiting);
  for(const [id,dir] of [['left',-1],['right',1]]){
    $(id).classList.toggle('suggested',!!tip&&guideOn&&tip.dir===dir);
  }
  if(box.hidden)return;
  const g=gates[tip.i];
  const eta=Math.ceil((g.frame-frame)*10/fps)/10;
  const message=!guideOn?gateLabel(tip.i):tip.dir<0?t('向左转','Steer left'):
    tip.dir>0?t('向右转','Steer right'):t('松手可过','Coast now');
  const timing=eta.toFixed(1)+' s';
  if($('eta').textContent!==timing)$('eta').textContent=timing;
  if($('prompt').textContent!==message)$('prompt').textContent=message;
  box.classList.toggle('safe',tip.pass&&guideOn);
  box.classList.toggle('guided',guideOn);
  if(!guideOn)return;
  const percent=x=>(1+x)*50+'%';
  box.style.setProperty('--gateLeft',percent(g.x-radius));
  box.style.setProperty('--gateWidth',radius*100+'%');
  box.style.setProperty('--landing',percent(tip.x));
}
function coachLabel(){
  $('coach').setAttribute('aria-pressed',guideOn);
  title($('coach'),t('松手预判 (H) · 白点是现在松手到下一门时的车位','Coast guide (H) · White marker predicts your position at the next gate'));
}
$('coach').onclick=()=>{
  guideOn=!guideOn;
  coachLabel();forecast();liveGates();
};
function paint(){
  const curr=manual?car:after.path[frame];
  const ghostX=!manual&&$('ghost').checked&&chosen()!==0?before.path[frame].x:null;
  if(isDual()){
    Broadcast.dual(c,{...model(),small:main.clientWidth<560,playing:active&&!paused});
    const i=gateIndex();
    if(paused||frame===total||frame===0){
      const info=v=>i<0?v.path[frame].hits.filter(Boolean).length+'/3':success(v.hits[i])+' '+percent(v.offsets[i]);
      const msg=shortName(rival)+' '+info(before)+' / '+shortName(chosen())+' '+info(after);
      if($('duelReadout').textContent!==msg)$('duelReadout').textContent=msg;
    }
  }else Coast.draw(c,curr,{gates,radius,ghostX,night});
  const score=curr.hits.filter(Boolean).length;
  $('count').innerHTML=score+'<small> / '+gates.length+'</small>';
  $('clock').innerHTML=seconds(frame)+'<small> / '+seconds(total)+' s</small>';
  $('seek').value=frame;
  $('seek').setAttribute('aria-valuetext',seconds(frame)+' s');
  tracks.style.setProperty('--at',frame/total*100+'%');
  $('track').hidden=frame>0||active||isDual();
  $('mission').hidden=$('track').hidden;
  document.querySelector('.hud').hidden=!$('track').hidden;
  forecast();
  $('result').hidden=frame!==total||isDual();
  if(frame===total){
    const sub=canRetry()?t('接管前 ','Before ')+simulate(previous,params).score+'/3':
      chosen()===0?'':t('原车 ','Stock ')+before.score+'/3';
    const miss=after.hits.indexOf(false);
    $('finishLabel').innerHTML='<strong>'+after.score+' / '+gates.length+'</strong><span>'+
      (miss<0?t('三门全过','Clean lap'):carName())+(sub?' · '+sub:'')+'</span>';
    $('retryMiss').hidden=miss<0;
    $('retryMiss').querySelector('span').textContent=t('重试第 '+(miss+1)+' 门','Retry gate '+(miss+1));
  }
  const dir=(manual?trace:keys)[frame-1]||0;
  const phase=$('phase');
  phase.hidden=isDual()||(!frame&&!manual)||frame===total;
  if(!phase.hidden){
    const value=waiting?t('按住箭头出发','Hold to steer'):manual&&paused?t('已暂停','Paused'):
      dir===-1?icon('arrow','back')+t('向左','Left'):dir===1?t('向右','Right')+icon('arrow'):t('松手','Coast');
    if(phase.dataset.value!==value){phase.innerHTML=value;phase.dataset.value=value}
  }
  $('left').classList.toggle('on',dir<0);$('right').classList.toggle('on',dir>0);
  decision();checkStatus();
  if(manual)plot();
}
const canRetry=()=>!manual&&frame===total&&base===own&&lastFork>0&&cut===0;
function liveGates(){
  const live=$('liveGates');
  const header='<div><span>'+t('检查门','Gate')+'</span><span>'+t('时间','Time')+'</span>'+
    '<span>'+t('原回放','Original')+'</span><span>'+t('本次','Live')+'</span></div>';
  const badge=hit=>hit===undefined?'—':'<b class="'+(hit?'pass':'miss')+'">'+
    icon(hit?'check':'cross')+success(hit)+'</b>';
  live.innerHTML=header+gates.map((g,i)=>'<div class="'+(car.hits.length===i?'next':'')+
    '"><strong>0'+(i+1)+'</strong><span>'+seconds(g.frame)+' s</span><span>'+badge(after.hits[i])+
    '</span><span>'+badge(car.hits[i])+'</span></div>').join('');
  $('driveMode').textContent=recovery?t('从 '+seconds(forkFrame)+' 秒接管','Takeover at '+seconds(forkFrame)+' s'):
    t('自由试驾','Free drive');
  $('driveTune').textContent=carName()+' · '+params.coast+' ms';
  $('driveHelpTitle').textContent=waiting?t('准备好再出发','Ready when you are'):
    paused?t('试驾已暂停','Drive paused'):t('对准门中心','Aim for the center');
  $('driveHint').textContent=guideOn&&!waiting?
    t('白点是现在松手后抵达下一道门的车位。落在绿区内，保持松手就能过。','The white marker predicts where you reach the next gate if you release now. Stay off the controls when it turns green.'):
    waiting&&!recovery?
    t('首次转向才开始计时。想先直行，点「滑行起步」。','Time starts when you steer. Choose Coast to roll straight first.'):waiting?
    t('已保留前 '+forkFrame+' 帧。按方向键开始，也可以松手滑行。','Kept the first '+forkFrame+' frames. Steer to begin, or start by coasting.'):
    t('结束后可用你刚才的操作对比四种调校。取消会回到原回放。','Compare all four setups with your recording at the finish. Cancel to return to the original.');
}
function transport(){
  const label=waiting?['play',t('滑行起步','Coast')]:paused?['play',t('继续','Resume')]:
    active&&manual?['stop',t('结束试驾','Finish')]:
    active?['pause',t('暂停','Pause')]:
    frame===total?['retry',t('重新回放','Replay')]:['play',t('看回放','Replay')];
  $('play').innerHTML=icon(label[0])+label[1];
  $('play').title=label[1]+' (K)';
  $('more').setAttribute('aria-expanded',false);
  $('pinLap').hidden=manual;
  $('coach').hidden=!manual;
  $('handoffZip').disabled=manual||exporting;
  $('drive').disabled=$('seek').disabled=$('share').disabled=$('sample').disabled=manual;
  $('cancelDrive').hidden=!manual;
  $('pauseDrive').hidden=!manual||paused;
  $('drive').hidden=$('speed').hidden=$('split').hidden=$('share').hidden=manual;
  $('ghost').disabled=manual||chosen()===0;
  $('poster').disabled=$('speed').disabled=$('split').disabled=manual;
  $('speed').textContent=(manual?'1':String(rate))+'×';
  title($('speed'),t('回放速度','Replay speed')+' '+$('speed').textContent);
  $('split').setAttribute('aria-pressed',split&&!manual);
  document.querySelector('.ghost').hidden=isDual()||manual;
  document.querySelector('.rival').hidden=!isDual();
  const retry=canRetry();
  $('takeover').hidden=manual||(!retry&&(!paused||frame<=0||frame>=total));
  $('takeover').querySelector('span').textContent=retry?t('从 '+seconds(lastFork)+' 秒再试','Retry at '+seconds(lastFork)+' s'):t('从这里开','Take over');
  title($('takeover'),retry?$('takeover').textContent:t('保留这之前的按键，从这里接管','Keep previous inputs and drive from here'));
  $('stage').classList.toggle('duel',isDual());
  $('stage').classList.toggle('waiting',waiting);
  document.querySelector('.timingLab').hidden=manual;
  fitSample();
  $('duelReadout').hidden=!isDual();
  $('takeover').disabled=manual;
  $('openMap').disabled=manual;
  all('[data-drill]').forEach(b=>b.disabled=manual);
  updateLight();
  document.querySelector('.recording span').textContent=waiting?t('等待接管','Ready'):t('试驾录制中','Recording');
  $('download').disabled=manual||exporting;
  document.querySelector('.sample').hidden=manual;
  document.querySelector('.steer').hidden=!manual;
  document.querySelector('.recording').hidden=!manual||paused;
  $('stage').classList.toggle('manual',manual);
  $('driving').hidden=!manual;
  if(manual)liveGates();
  document.querySelector('.pad').hidden=manual;
  all('[data-tab]').forEach(b=>b.disabled=manual);
  $('peek').hidden=true;chartLabels();checkStatus();
}
function halt(){
  cancelAnimationFrame(raf);active=manual=paused=waiting=paintPending=false;held.clear();
}
function finish(){
  const recorded=manual;
  if(recorded){
    if(recovery||own)previous=recovery?keys.slice():own;
    lastFork=recovery?forkFrame:0;
    own=base=trace.slice();
    applyCut(0);
    challenge=false;
    split=false;
    recovery=false;
    switchTab(0);
  }
  halt();frame=total;sync();
  if(recorded&&after.glide==null)warn(t('没有检测到松手。按住左或右，再松开。','No release recorded. Hold a direction, then let go.'));
}
function restartClock(){
  // Keep whole ticks separate from elapsed wall time. Backdating the clock
  // from a frame like 116 made exact quarter-speed seeks lose a tick.
  anchorFrame=frame;
  started=performance.now();
}
// Consume the completed simulation ticks *before* changing the held
// direction. A key press and release can both arrive between two paints.
let paintPending=false;
function advance(now){
  if(!active||paused)return false;
  const elapsed=Math.floor((now-started)*fps*(manual?1:rate)/1000+1e-8);
  const target=Math.min(total,Math.max(frame,anchorFrame+elapsed));
  if(frame===target)return false;
  const keysDown=[...held.values()];
  const dir=Number(keysDown.includes(1))-Number(keysDown.includes(-1));
  while(frame<target){
    if(manual){
      trace.push(dir);car=tick(car,dir,params);livePath.push(car);
    }
    frame++;
    if(gates.some(g=>g.frame===frame)){
      blip((manual?car:after.path[frame]).hits.at(-1));
      if(manual){chartLabels();liveGates()}
    }
  }
  if(frame===total){finish();return false}
  return true;
}
function steer(input,dir){
  if(!manual||held.get(input)===dir)return;
  if(waiting&&dir){
    held.set(input,dir);
    $('play').click();
    return;
  }
  if(paused)return;
  if(advance(performance.now()))paintPending=true;
  if(!manual)return;
  if(dir)held.set(input,dir);else held.delete(input);
}
function animate(now){
  const moved=advance(now);
  if(!active||paused)return;
  if(moved||paintPending){paintPending=false;paint()}
  raf=requestAnimationFrame(animate);
}
function begin(driving=false){
  if(driving)returnFrame=frame;
  halt();recovery=false;manual=driving;frame=0;active=true;car=fresh();trace=[];livePath=[car];
  if(!manual){report();if(tab===3)retest.render()}
  else{paused=waiting=true;forkFrame=0}
  transport();paint();
  if(!waiting){restartClock();raf=requestAnimationFrame(animate)}
}
function suspend(){
  if(manual)advance(performance.now());
  held.clear();
  if(active&&!paused){paused=true;cancelAnimationFrame(raf);if(!manual){report();setupText();if(tab===3)retest.render()}transport();paint()}
}
function jump(at){
  if(manual)return;
  halt();frame=Math.min(total,Math.max(0,at));paused=frame>0&&frame<total;report();transport();paint();
  if(tab===2)setupText();
  if(tab===3)retest.render();
}
function reveal(){
  if(!focused&&narrow.matches)$('stage').scrollIntoView({block:'start'});
}
$('play').onclick=()=>{
  if(manual&&!paused){
    advance(performance.now());
    if(!manual)return;
    while(trace.length<total)trace.push(0);
    finish();warn(t('本局已结束，剩余时间按松手计算。','Finished early. Remaining time counts as hands off.'));return;
  }
  if(active&&!paused){suspend();return}
  if(!paused||frame>=total){begin();return}
  paused=waiting=false;active=true;restartClock();if(!manual){report();if(tab===3)retest.render()}transport();paint();raf=requestAnimationFrame(animate);
};
$('drive').onclick=()=>{begin(true);reveal()};
$('pauseDrive').onclick=suspend;
$('cancelDrive').onclick=()=>{
  if(!manual)return;
  halt();recovery=false;
  jump(returnFrame);
  plot();
  $('play').focus({preventScroll:true});
};
$('retryMiss').onclick=()=>{
  const miss=after.hits.indexOf(false);
  if(miss<0||manual)return;
  const at=frame;
  jump(Math.max(1,gates[miss].frame-102));
  $('takeover').click();
  returnFrame=at;
};
$('seek').oninput=e=>jump(Number(e.target.value));
$('seek').onpointermove=e=>{
  if(e.pointerType!=='mouse'||manual)return;
  const r=strip.getBoundingClientRect();
  const x=Math.min(r.width,Math.max(0,e.clientX-r.left));
  const f=Math.round(x/r.width*total),dir=keys[f-1]||0;
  $('peek').textContent=seconds(f)+' s · '+f+' f · '+(dir<0?'←':dir>0?'→':t('松','Free'));
  $('peek').style.left=Math.max(68,Math.min(r.width-68,x))+'px';
  $('peek').hidden=false;
};
$('seek').onpointerleave=()=>$('peek').hidden=true;
$('ghost').onchange=paint;
function focusLabel(){
  const b=$('focus');
  b.setAttribute('aria-pressed',focused);
  b.innerHTML=icon(focused?'shrink':'expand')+'<span>'+(focused?t('退出专注','Exit focus'):t('专注模式','Focus mode'))+'</span>';
  title(b,focused?t('退出专注模式 (Esc)','Exit focus (Esc)'):t('专注模式 (F)','Focus mode (F)'));
}
function closeTools(){
  $('more').setAttribute('aria-expanded',false);
}
$('more').onclick=()=>$('more').setAttribute('aria-expanded',$('more').getAttribute('aria-expanded')!=='true');
document.addEventListener('click',e=>{if(!e.target.closest('#more'))closeTools()});
document.addEventListener('focusin',e=>{if(!e.target.closest('#more,#playerTools'))closeTools()});
$('focus').onclick=()=>{
  focused=!focused;document.body.classList.toggle('focused',focused);
  all('header,.garage,#rounds,#lessons,footer').forEach(el=>el.inert=focused);
  focusLabel();fitSample();
  if(focused)$('play').focus({preventScroll:true});
  else $('stage').scrollIntoView({block:'nearest'});
};
const dirs={ArrowLeft:-1,ArrowRight:1,a:-1,d:1,A:-1,D:1};
for(const [id,dir] of [['left',-1],['right',1]]){
  const el=$(id);
  el.onpointerdown=e=>{
    if(!manual||(paused&&!waiting))return;
    e.preventDefault();el.setPointerCapture(e.pointerId);steer(e.pointerId,dir);
  };
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>steer(e.pointerId);
  el.oncontextmenu=e=>e.preventDefault();
  el.onkeydown=e=>{
    if(!manual||!['Enter','Space'].includes(e.code))return;
    e.preventDefault();steer(e.code,dir);
  };
  el.onblur=()=>{steer('Space');steer('Enter')};
}
addEventListener('keydown',e=>{
  if($('modal').open||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='Escape'&&$('more').getAttribute('aria-expanded')==='true'){closeTools();$('more').focus();return}
  if(focused&&e.key==='Escape'){$('focus').click();return}
  if(manual&&e.key==='Escape'){$('cancelDrive').click();return}
  if(e.isComposing||e.target.matches('textarea,input:not([type=range]):not([type=checkbox]),select,[contenteditable]'))return;
  if(!manual&&!e.repeat){
    if(e.key==='?'&&!focused){e.preventDefault();shortcuts();return}
    if(e.key.toLowerCase()==='r'){e.preventDefault();$('drive').click();return}
    if(/^[123]$/.test(e.key)){e.preventDefault();jump(gates[Number(e.key)-1].frame);reveal();return}
  }
  if(manual&&e.key.toLowerCase()==='h'&&!e.repeat){e.preventDefault();$('coach').click();return}
  if(manual&&Object.hasOwn(dirs,e.key)){
    e.preventDefault();steer(e.code||e.key,dirs[e.key]);return;
  }
  if(e.key.toLowerCase()==='f'&&!e.repeat){e.preventDefault();$('focus').click();return}
  if((e.code==='Space'&&!e.target.closest('button,a,input'))||e.key.toLowerCase()==='k'){
    e.preventDefault();if(!e.repeat)$(manual&&!paused?'pauseDrive':'play').click();return;
  }
  if(!manual&&(e.key===','||e.key==='.')){e.preventDefault();jump(frame+(e.key===','?-1:1))}
});
addEventListener('keyup',e=>steer(e.code||e.key));
addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
function choose(n,keep=false){
  if(manual)return;
  const old=params;
  halt();params={...n};
  if(!split)rival=Pit.rivalOf(params);
  else if(Pit.same(tuneOf(rival),params))rival=Pit.same(old,params)?Pit.rivalOf(params):rememberRef(old);
  frame=keep?frame:0;paused=frame>0&&frame<total;sync();
}
function changeTune(next) {
  if(manual||!valid(next)||Pit.same(params,next))return;
  lastTune={params:{...params},rival,customRef,split};
  const baseline=retest.baseline({base:pack(base),frame,cut});
  if(baseline){
    split=!Pit.same(next,baseline);
    if(split)rival=rememberRef(baseline);
  }
  choose(next,true);
}
$('revert').onclick=()=>{
  if(!lastTune||manual)return;
  const last=lastTune;lastTune=null;
  rival=last.rival;customRef=last.customRef;split=last.split;
  choose(last.params,true);
};
function pick(next){
  if(!next||manual)return;
  halt();base=next===early?demo:next;applyCut(next===early?12:0);frame=0;challenge=false;sync();
}
$('sample').onchange=e=>pick({own,demo,early,previous,rescue,shared,saved,lateHold}[e.target.value]);
function watchTune(){begin();reveal()}

// The sweep is keyed by the raw take, never by a previously trimmed result.
const cells=Array.from({length:Pit.maxCut+1},()=>{
  const cell=document.createElement('i');
  $('bars').append(cell);
  return cell;
});
function timings(){
  const id=refValue(rival)+'/'+Pit.triple(params);
  if(sweepCache?.base!==base||sweepCache.id!==id){
    sweepCache={id,base,...Pit.sweep(base,tuneOf(rival),params)};
  }
  return sweepCache;
}
function describe(run){
  return t('最多早 '+run.cut+' 帧','Up to '+run.cut+' frames early')+' · '+
    shortName(rival)+' '+run.left+'/3 · '+shortName(chosen())+' '+run.right+'/3'+
    (run.gate<0?'':' · '+gateLabel(run.gate));
}
function updateLab(){
  const {runs,adjustable,first}=timings();
  const left=$('rival');
  left.replaceChildren(...tunes.map((_,i)=>{
    const item=new Option(shortName(i),String(i));
    item.disabled=chosen()===i;
    return item;
  }));
  if(customRef&&!Pit.same(params,customRef))left.add(new Option(t('改前','Saved'),'4'));
  left.value=String(rival);
  $('cut').value=cut;
  $('cut').setAttribute('aria-valuetext',describe(runs[cut]));
  $('cut').disabled=!adjustable;
  $('minus').disabled=$('restore').disabled=!cut;
  $('plus').disabled=cut===Pit.maxCut||!adjustable;
  $('cutLabel').textContent=cut+t(' 帧',' f')+' / '+Math.round(cut*1000/fps)+' ms';
  cells.forEach((cell,i)=>{
    const run=runs[i];
    cell.style.setProperty('--score',Math.max(8,run.right/3*100)+'%');
    cell.classList.toggle('difference',run.gate!==-1);
    cell.classList.toggle('selected',cut===i);
  });
  const info=t('柱高是当前方案通过的门数，菱形标出'+pair()+'判定不同的时机。',
    'Height shows the current score. Diamonds mark different gate results for '+pair()+'.');
  title($('cut'),t('提前松手。','Release early. ')+info);
  title($('early'),pair()+' · '+t('逐帧试到提前 18 帧，定位第一道判定不同的门',
    'Compare 0–18 frames early and pause at the first different gate'));
  const note=$('scanNote');
  note.textContent=first?
    t('早 '+first.cut+' 帧，第 '+(first.gate+1)+' 门判定不同','At '+first.cut+' frames early, gate '+(first.gate+1)+' differs'):
    adjustable?t('提前 0–18 帧，逐门判定相同','Same results from 0 to 18 frames early'):
    t('没有可提前的松手动作','No adjustable releases');
  const score=$('duoScore');
  score.hidden=!challenge;
  if(challenge){
    const a=runs[0].right,b=runs[12].right;
    const valid=params.turn===stock.turn&&params.reverse===stock.reverse;
    const clear=valid&&a+b===6;
    score.classList.toggle('clear',clear);
    score.textContent=valid?(clear?t('已通关！','Cleared! '):'')+t('示例 ','Demo ')+a+'/3 · '+t('早 12 帧 ','12 early ')+b+'/3':
      t('本关仅改松手衰减。将起转和反打恢复为 165 和 220 ms。','Coast only. Restore Turn to 165 and Reverse to 220 ms.');
  }
}
function updateLight(){
  const key=night?'moon':'sun';
  const titleText=night?t('月升湾','MOONRISE'):t('日落海岸','COASTAL SPRINT');
  document.body.classList.toggle('night',night);
  $('track').querySelector('span').textContent=titleText;
  $('track').querySelector('h1').textContent=night?'Moonrise Bay':'Sunset Coast';
  $('track').querySelector('use').setAttribute('href','#ico-'+key);
  $('light').querySelector('use').setAttribute('href','#ico-'+(night?'sun':'moon'));
  $('light').querySelector('span').textContent=night?t('切到日落','Sunset'):t('切到夜景','Night');
  $('light').setAttribute('aria-pressed',night);
  const sky=$('pitScenery');
  if(sky.dataset.sky!==key){sky.dataset.sky=key;Coast.pit(sky.getContext('2d'),night)}
  title($('light'),night?t('切换至日落海岸','Switch to Sunset Coast'):t('切换至月升湾夜景','Switch to Moonrise Bay'));
  speak($('view'),isDual()?t('同一串按键双车分屏','Same-input split screen'):titleText);
}
function localizeLab(){
  title($('minus'),t('少提前一帧','Release one frame later'));
  title($('plus'),t('多提前一帧','Release one frame earlier'));
  title($('restore'),t('恢复这局原始按键','Restore this take’s original inputs'));
  title($('split'),t('双车同步分屏','Synchronized split screen'));
  title($('poster'),t('生成过门战报或复测成绩表','Save a race card or retest table'));
  title($('rival'),t('选择分屏左侧的对照车','Select left-hand reference car'));
  updateLight();
}
function rescore(n,at=frame){
  halt();
  applyCut(n);
  frame=at;
  paused=frame>0&&frame<total;
  sync();
}
function changeTiming(n){
  if(manual||n<0||n>Pit.maxCut||cut===n)return;
  rescore(n,frame>0&&frame<total?frame:gates[timings().first?.gate??0].frame);
}
$('cut').oninput=e=>changeTiming(Number(e.target.value));
$('minus').onclick=()=>changeTiming(cut-1);
$('plus').onclick=()=>changeTiming(cut+1);
$('restore').onclick=()=>changeTiming(0);
function probe(e){
  if(manual||$('cut').disabled)return;
  const box=$('cut').getBoundingClientRect();
  const n=Math.max(0,Math.min(Pit.maxCut,Math.floor((e.clientX-box.left)*cells.length/box.width)));
  const tip=$('probe');
  tip.textContent=describe(timings().runs[n]);
  tip.hidden=false;
  const pad=tip.offsetWidth/2+7;
  tip.style.left=Math.max(pad,Math.min(document.documentElement.clientWidth-pad,e.clientX))-box.left+'px';
}
$('cut').onpointerdown=$('cut').onpointermove=probe;
$('cut').onpointerup=$('cut').onpointercancel=e=>{if(e.pointerType!=='mouse')$('probe').hidden=true};
$('cut').onpointerleave=()=>$('probe').hidden=true;
$('early').onclick=()=>{
  const {first}=timings();
  split=true;
  if(first){
    rescore(first.cut,gates[first.gate].frame);
  }else{
    rescore(cut,gates[0].frame);
    warn($('scanNote').textContent);
  }
  reveal();
};
$('split').onclick=()=>{
  split=!split;
  if(!split)rival=Pit.rivalOf(params);
  sync();
};
$('rival').onchange=e=>{
  rival=Number(e.target.value);
  sync();
};
$('light').onclick=()=>{
  night=!night;
  updateLight();
  paint();setupText();
};
$('speed').onclick=()=>{
  rate=rate===1?.5:rate===.5?.25:1;
  if(active&&!paused)restartClock();
  transport();
};
$('takeover').onclick=()=>{
  const origin=frame;
  if(canRetry())jump(lastFork);
  if(manual||!paused||frame<=0||frame>=total)return;
  // Cut precisely at the playhead. No wall-clock time is recorded while
  // waiting for the first input, including on touch screens.
  returnFrame=origin;forkFrame=frame;
  halt();manual=active=paused=waiting=recovery=true;
  trace=keys.slice(0,frame);
  livePath=after.path.slice(0,frame+1);
  car=livePath[frame];
  transport();paint();reveal();
};
function drill(kind,setup){
  if(manual)return;
  halt();lastTune=mapTrial=hint=null;challenge=false;
  if(kind==='suite'){
    params={...stock,coast:69};
    if(setup!==undefined){
      try{params=Pit.readTriple(setup)}
      catch{warn(t('参数无效，已恢复示例。','Invalid setup. Showing the original example.'))}
    }
    retest.pick(false);
    const {lap,gate}=retest.report();
    switchTab(3);retest.look(lap,gate);
    $('stage').scrollIntoView({block:'start'});
    return;
  }
  base=kind==='rescue'?rescue:demo;
  params={...tunes[3]};rival=2;
  challenge=kind==='tune';split=kind==='split';
  night=kind==='rescue';
  applyCut(split||challenge?12:0);
  frame=kind==='rescue'?300:gates[0].frame;paused=true;
  switchTab(challenge?1:0);
  updateLight();sync();
  if(kind==='rescue')$('takeover').click();
  else if(challenge)$('advice').textContent=t('只改松手衰减，试着让两次回放都过三道门。','Change only Coast. Aim for 3/3 on both recordings.');
  $('stage').scrollIntoView({block:'start'});
}
all('[data-drill]').forEach(b=>b.onclick=()=>drill(b.dataset.drill));
function thumbnails(){
  const left=side(2,simulate(early,tunes[2])),right=side(3,simulate(early,tunes[3]));
  const [multi,a,b,d]=all('.drills canvas').map(el=>el.getContext('2d'));
  const late=LapSet.examples[2];
  Coast.draw(multi,simulate(unpack(late.base),{...stock,coast:69}).path[late.frame-12],{night:true});
  Broadcast.dual(a,{frame:116,left,right,night:false,zh,small:true});
  Coast.draw(b,simulate(rescue,tunes[3]).path[300],{night:true});
  Coast.draw(d,simulate(demo,tunes[3]).path[0],{});
}

function cardDialog(){
  const report=tab===3?retest.report():null;
  const left=posterRef();
  let gate=gateIndex();
  if(gate<0)gate=after.hits.findIndex((hit,i)=>hit!==results[left].hits[i]);
  if(gate<0)gate=0;
  const buttons=gates.map((_,i)=>'<button data-card="'+i+'">'+gateLabel(i)+'</button>');
  if(report)buttons.unshift('<button data-card="-1">'+t('汇总','All')+'</button>');
  show('<h2>'+t('过门战报','Race card')+'</h2>'+
    '<div class="gateTabs">'+buttons.join('')+'</div>'+
    '<canvas id="print" width="1600" height="1440"></canvas>'+
    '<p id="printText" role="status"></p>'+
    '<div class="shareActions"><button id="posterSave" class="hot">'+icon('save')+
    t('保存 PNG','Save PNG')+'</button><button id="posterLink" class="raised">'+icon('link')+
    t('复制分屏回放','Copy replay')+'</button></div>'+
    '<textarea id="posterURL" readonly hidden rows="3" aria-label="'+t('复制内容','Copy text')+'"></textarea>'+
    '<p class="privacy">'+t('图片在本机生成。链接只包含按键、参数、画面和帧号。','Rendered locally. Only the recording, settings, scene and frame are shared.')+'</p>');
  const canvas=$('print'), url=$('posterURL');
  const privacy=document.querySelector('#sheet .privacy'),single=privacy.textContent;
  const draw=i=>{
    gate=i;
    const batch=i===-1;
    all('[data-card]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.card)===i));
    $('sheetTitle').textContent=batch?t('复测战报','Retest card'):t('过门战报','Race card');
    url.hidden=true;
    privacy.textContent=batch?t('汇总仅含成绩与参数，不含按键和反馈。','Summary includes scores and settings only. No raw inputs or feedback.'):single;
    if(batch){
      Broadcast.tally(canvas,report,{pit:$('pitScenery'),coupe:$('coupe')});
      $('printText').textContent=report.line;
      speak(canvas,report.markdown);
      url.value=report.markdown;
      $('posterLink').innerHTML=icon('copy')+t('复制成绩表','Copy table');
      return;
    }
    const f=gates[i].frame;
    Broadcast.card(canvas,model(f,left));
    url.value=shareURL(f,true,left);url.hidden=true;
    const label=s=>s.name+' '+success(s.run.hits[i])+' '+percent(s.run.offsets[i]);
    $('printText').textContent=label(side(left,results[left]))+'  /  '+label(side(chosen(),after));
    speak(canvas,$('printText').textContent);
    $('posterLink').innerHTML=icon('link')+t('复制分屏回放','Copy replay');
  };
  all('[data-card]').forEach(b=>b.onclick=()=>draw(Number(b.dataset.card)));
  draw(report?-1:gate);
  $('posterSave').onclick=()=>{
    const a=document.createElement('a');
    a.download=gate===-1?'LapPatch-retest-'+report.setup+'.png':'LapPatch-'+code(left)+'-'+code(chosen())+'-gate-'+(gate+1)+'.png';
    a.href=canvas.toDataURL('image/png');
    a.click();
  };
  $('posterLink').onclick=async e=>{
    const btn=e.currentTarget,href=url.value;
    try{
      await navigator.clipboard.writeText(href);
      if(btn.isConnected&&url.value===href)btn.innerHTML=icon('check')+t('已复制','Copied');
    }catch{url.hidden=false;url.select()}
  };
}
$('poster').onclick=$('tally').onclick=cardDialog;

let mapTrial=null;
function sameTrial(){
  return mapTrial&&base===mapTrial.base&&params.turn===mapTrial.params.turn&&
    params.reverse===mapTrial.params.reverse&&params.coast===mapTrial.ms;
}
function openMap(){
  if(manual)return;
  CoastMap.open({show,base,params,cut,zh,apply(ms,d,info){
    const original={...params};
    mapTrial={base,params:original,cut,frame,rival,customRef,split,ms,d,info};
    lastTune=null;
    params={...params,coast:ms};
    if(!Pit.same(original,params)){
      rival=rememberRef(original);
      split=true;
    }
    const input=Pit.release(base,d);
    const a=simulate(input,tuneOf(rival)),b=simulate(input,params);
    const first=b.hits.findIndex((ok,i)=>ok!==a.hits[i]);
    const i=first<0?Math.max(0,b.hits.indexOf(false)):first;
    rescore(d,gates[i].frame);
    switchTab(1);
    if(!focused)$('stage').scrollIntoView({block:'nearest'});
  }}).catch(()=>{
    if($('modal').open)$('modal').close();
    warn(t('调校地图未能生成，已保留原参数。','Could not draw the coast map. Settings kept.'));
  });
}
$('mapTune').onclick=$('quickMap').onclick=$('openMap').onclick=openMap;
$('undoMap').onclick=()=>{
  if(!sameTrial()||manual)return;
  const old=mapTrial;
  mapTrial=null;
  params=old.params;split=old.split;rival=old.rival;customRef=old.customRef;lastTune=null;
  rescore(old.cut,old.frame);
};

let draft=null;
function setupText(){
  const basis=$('sample').selectedOptions[0]?.text||t('回放','Replay');
  const display=p=>Object.entries(limits).map(([k])=>k+'='+p[k]).join(', ');
  const detail=p=>p.score+'/3 · '+fmt(p.glide);
  const note=$('note').value.trim()||complaint();
  const {first}=timings();
  let shared=[basis+' · 60 Hz · '+pack(keys),
    'Reference '+refValue(reference())+' · '+display(tuneOf(reference()))+' → '+detail(before),
    'Candidate · '+display(params)+' → '+detail(after),
    'Release sweep '+refValue(rival)+' / '+Pit.refCode(params)+' · '+(first?describe(first):t('逐门相同','Same gate results'))+
      ' · '+t('当前提前上限 ','Current cut ')+cut+' f',
    'Base · '+pack(base),
    t('查看帧 ','Inspection frame ')+frame+' / '+total,
    'Replay · '+shareURL()].join('\n');
  const inspection=gateIndex();
  if(inspection>=0){
    const point=run=>success(run.hits[inspection])+' '+percent(run.offsets[inspection]);
    shared+='\n'+gateLabel(inspection)+' · '+t('第 '+frame+' 帧','Frame '+frame)+' · '+
      code(reference())+' '+point(before)+' → '+code(chosen())+' '+point(after)+
      t(' · 门心偏差上限 28%',' · Max offset 28%');
  }
  if(sameTrial()){
    const {d,info,params:orig}=mapTrial;
    shared+='\nCoast map · '+orig.coast+' → '+params.coast+' ms · 0–'+d+' f · '+
      t('全过范围 ','All-pass settings ')+(info.count?Pit.formatRanges(info.ranges)+' ms':t('无','none'))+
      ' · node check.cjs --map';
  }
  shared=shared.split('\n').map(line=>'- '+line).join('\n');
  const name=chosen()<0?'custom':chosen()===0?'stock':letters[chosen()];
  const report=zh?
    '## 复现记录\n\n过门数、松手后的平均滑行量（占半幅路宽）\n\n'+shared+
    '\n\n## 验收\n\n1. 运行 `node check.cjs` 复现 `garage.js` 中的方案 '+name+'。只调与反馈相关的参数，保留车速、赛道、门宽和按键。'+
    '\n2. 用同一串按键复测，再提前 0.2 秒松手。运行 `node check.cjs --suite` 检查三组内置样例。'+
    '\n3. 如果另附了回放库，运行 `node check.cjs --suite LapPatch-laps.json --strict`。ZIP 只带当前一局。'+
    '\n4. 列出原值和新值、救回和丢掉的门、松手滑行量的变化。':
    '## Replay\n\nGates cleared and mean release glide as a percentage of half the road width.\n\n'+shared+
    '\n\n## Checks\n\n1. Run `node check.cjs` to reproduce tune '+name+' in `garage.js`. Change only the requested handling. Keep speed, gates, radius and inputs fixed.'+
    '\n2. Replay the same keys, then release 0.2 s early. Run `node check.cjs --suite` on the three built-in cases.'+
    '\n3. If a library is supplied separately, run `node check.cjs --suite LapPatch-laps.json --strict`. The ZIP carries only this lap.'+
    '\n4. Report old and new values, gained and lost gates, and the change in glide.';
  draft={brief:note,lang:zh?'zh':'en',report};
  $('brief').value=Kit.task(note,draft.lang,report);
}

// Derive all four rows from exactly the same recording. Slider changes only
// need to simulate the new candidate, not all reference runs.
let lastKeys,results;
function rows(){
  if(keys!==lastKeys){
    results=tunes.map(p=>simulate(keys,p));lastKeys=keys;
  }
  if(customRef)results[4]=simulate(keys,customRef);
  if(chosen()<0)custom={...params};
  before=results[reference()];after=chosen()<0?simulate(keys,params):results[chosen()];
  function option(row,i,cfg,r,active){
    const badge=i===0?icon('race'):code(i);
    const icons=r.hits.map(ok=>ok?icon('check'):icon('cross','fail')).join('');
    const label=i<0?t('我的调校','Custom'):nameOf(i);
    row.innerHTML='<span class="setup"><i>'+badge+'</i>'+label+'</span>'+
      '<span class="ms">'+cfg.coast+'<small> ms</small></span><span class="checks">'+icons+'</span>';
    const details=r.hits.map((ok,j)=>gateLabel(j)+' '+success(ok)).join(', ');
    title(row,label+' · '+Pit.triple(cfg)+' ms · '+details);
    row.setAttribute('aria-pressed',active);
    row.classList.toggle('active',active);
    row.classList.toggle('baseline',split&&Pit.same(tuneOf(rival),cfg));
  }
  tunes.forEach((cfg,i)=>option($('rows').children[i],i,cfg,results[i],chosen()===i));
  $('customRow').hidden=!custom;
  if(custom)option($('customRow'),-1,custom,chosen()<0?after:simulate(keys,custom),chosen()<0);
  $('model').textContent=carName();
  $('modelTag').textContent=code(chosen())+'  /  '+params.coast+' ms';
  $('early').innerHTML=icon('scan')+'<span>'+t('定位首次分歧','Find first split')+'</span><b>'+pair()+'</b>'+icon('arrow');
}
function noteForRun(){
  const i=gateIndex();
  if(split&&i>=0&&(!active||paused)){
    const measure=(index,run)=>shortName(index)+' '+percent(run.offsets[i]);
    return t('距门心偏差 ','Offsets · ')+measure(rival,before)+' · '+measure(chosen(),after)+
      t('。白线为 28% 的过门上限。',' · White tick at the 28% limit.');
  }
  if(i>=0&&(!active||paused)){
    return gateLabel(i)+' · '+gateInfo(i).margin+t('。百分比按半幅路宽计算。',' (as a share of half the road width).');
  }
  if(after.glide===null)return t('这局没有松手记录。按住左或右转弯，再松开试试。','No release recorded. Hold a direction, then let go.');
  if(canRetry()&&!split){
    const prev=simulate(previous,params);
    return t('相同调校下，原回放 '+prev.score+'/3，本次 '+after.score+'/3。前 '+lastFork+' 帧按键相同。',
      'Same tune. Original '+prev.score+'/3, new take '+after.score+'/3. First '+lastFork+' frames unchanged.');
  }
  if(split){
    const diff=before.hits.findIndex((ok,index)=>ok!==after.hits[index]);
    if(diff<0)return t('两辆车的过门结果相同。拖动下方刻度，试试不同的松手时机。','Both cars clear the same gates. Change the release timing to test another case.');
    return t('两车首次判定不同。','The first different result is at ')+
      '<button class="jump" data-gate="'+diff+'">'+t('查看第 '+(diff+1)+' 门','gate '+(diff+1))+'</button>';
  }
  if(chosen()===0)return t('这是原车的表现。选 A、B 或 C，用同一串按键对比松手后的滑行。','This is the stock car. Try A, B or C to compare glide with identical inputs.');
  if(after.score<before.score){
    const miss=after.hits.findIndex((ok,k)=>!ok&&before.hits[k]);
    return t('比原车少过 '+(before.score-after.score)+' 道门。','Cleared '+(before.score-after.score)+' fewer than stock. ')+
      '<button class="jump" data-gate="'+miss+'">'+t('看第 '+(miss+1)+' 门漏在哪','Inspect gate '+(miss+1))+'</button>';
  }
  if(keys===demo&&chosen()>0)return t('三版都过了三道门。点「定位首次分歧」，看看早松一帧会发生什么。','All three setups pass. Find the first split to see what changes one frame earlier.');
  if(keys===early&&chosen()>0)return t('提前松手仍然过了三道门。选 C，对比第一道门的车位。','All three gates cleared on early release. Try C and compare the first gate.');
  return t('滑行量取每次松手后最多 0.25 秒内的平均横移，占路面半宽的比例。','Glide averages sideways travel up to 0.25 s after release, as a share of half the road width.');
}
function report(){
  const showGates=n=>'<strong>'+n+'<small>/3</small></strong>';
  const metric=(name,oldValue,newValue,diff)=>'<div><span>'+name+'</span><b>'+oldValue+
    icon('arrow')+'<em class="'+(diff>0?'better':diff<0?'worse':'')+'">'+newValue+'</em></b></div>';
  const meter=$('meter');
  meter.innerHTML='<div class="meterKey"><span>'+shortName(reference())+'</span>'+icon('arrow')+'<span>'+shortName(chosen())+'</span></div><div class="meters">'+
    metric(t('全程过门','All gates'),showGates(before.score),showGates(after.score),after.score-before.score)+
    metric(t('松手滑行','Glide'),fmt(before.glide),fmt(after.glide),0)+
    '</div><p>'+noteForRun()+'</p>';
  meter.querySelector('.meters').title=split?pair():t('原车 → 当前调校。滑行量按路面半宽计算。','Stock → current tune. Glide as a percentage of half the road width.');
}
$('meter').onclick=e=>{
  const b=e.target.closest('.jump');
  if(b){jump(gates[Number(b.dataset.gate)].frame);reveal()}
};
// Retesting a saved case is read-only. Restore is a separate explicit action.
const retest=Retest.create({
  t,icon,show,warn,reveal,
  current:()=>({item:{base:pack(base),cut,params:{...params},frame,night},manual,playing:active&&!paused}),
  tune:changeTune,
  openTab(){suspend();switchTab(3);if(narrow.matches)$('checks').scrollIntoView({block:'nearest'})},
  openLink(entry){
    if(manual)return;
    if(entry.kind==='suite')return drill('suite',Pit.triple(entry.params));
    halt();
    lastTune=mapTrial=hint=null;challenge=recovery=false;
    selectReplay(entry.take);switchTab(0);sync();reveal();
  },
  inspect(item,gate){
    if(manual)return;
    halt();challenge=false;mapTrial=null;
    const decoded=unpack(item.base);
    if(item.base===pack(demo))base=demo;
    else if(item===LapSet.examples[2])base=lateHold;
    else {saved=decoded;base=saved}
    applyCut(item.cut);
    night=item.night;
    if(gate===null){
      params={...item.params};
      split=false;frame=item.frame;lastTune=null;
    }else{
      frame=gates[gate].frame;
      split=!Pit.same(item.params,params);
    }
    rival=split?rememberRef(item.params):Pit.rivalOf(params);
    paused=frame>0&&frame<total;
    sync();
  }
});

const knobs=['turn','coast','reverse'];
const knobName=k=>t(['起转响应','松手衰减','反打响应'],['Turn','Coast','Reverse'])[knobs.indexOf(k)];
function resetAdvice(){
  hint=null;
  $('useHint').hidden=true;
  $('advice').textContent=challenge?
    t('只改松手衰减，试着让两次回放都过三道门。','Change only Coast. Aim for 3/3 on both replays.'):
    t('本地试算，不调用模型。也可以试试「起转慢」。','Local rules, no model. Try “slow turn”.');
  $('advice').classList.remove('loss');
}
function sync(){
  updateSample();rows();updateLab();resetAdvice();
  $('revert').hidden=!lastTune||!!sameTrial();
  $('undoMap').hidden=!sameTrial();
  if(sameTrial())$('undoMap').innerHTML=icon('retry')+t('恢复 ','Restore ')+mapTrial.params.coast+' ms';
  for(const [k,[min,max]] of Object.entries(limits)){
    $(k).value=$(k+'Val').value=params[k];
    $(k).setAttribute('aria-valuetext',params[k]+' ms');
    $(k).style.setProperty('--fill',(params[k]-min)*100/(max-min)+'%');
  }
  report();transport();setupText();paint();plot();retest.render();
}
function switchTab(n){
  tab=n;
  const buttons=all('[data-tab]');
  for(const b of buttons){
    const selected=Number(b.dataset.tab)===n;
    b.id='tab-'+b.dataset.tab;
    b.classList.toggle('active',selected);
    b.setAttribute('aria-selected',selected);
    b.tabIndex=selected?0:-1;
    const panel=$(b.getAttribute('aria-controls'));
    panel.setAttribute('role','tabpanel');
    panel.setAttribute('aria-labelledby',b.id);
    panel.hidden=!selected;
  }
  $('meter').hidden=n===3||n===2;
  if(n===3)retest.render();
  setupText();
}
all('[data-tab]').forEach((b,i,group)=>{
  b.onclick=()=>switchTab(Number(b.dataset.tab));
  b.onkeydown=e=>{
    const dest={ArrowRight:(i+1)%group.length,ArrowLeft:(i+group.length-1)%group.length,Home:0,End:group.length-1};
    if(!Object.hasOwn(dest,e.key))return;
    e.preventDefault();group[dest[e.key]].click();group[dest[e.key]].focus();
  };
});
function selectTune(cfg){
  const keep=paused&&frame>0;
  lastTune=null;choose(cfg,keep);
  if(!keep)watchTune();
  else if($('stage').getBoundingClientRect().top<0)reveal();
}
for(const cfg of tunes){
  const b=document.createElement('button');b.className='choice';
  b.onclick=()=>selectTune(cfg);$('rows').append(b);
}
$('customRow').onclick=()=>selectTune(custom);
for(const [k,[min,max]] of Object.entries(limits)){
  const box=document.createElement('div');box.className='tune';
  box.innerHTML=`<label for="${k}"></label><input id="${k}" type="range" min="${min}" max="${max}">
    <div class="numeric"><input id="${k}Val" type="number" min="${min}" max="${max}" inputmode="numeric" step="1"><span>ms</span></div>`;
  $('sliders').append(box);
  const slider=$(k),numeric=$(k+'Val');
  let drag=null;
  slider.onpointerdown=()=>{drag={params:{...params},rival,split,customRef}};
  slider.onpointerup=slider.onpointercancel=slider.onblur=()=>{drag=null};
  slider.oninput=()=>{
    if(drag){lastTune=drag;choose({...params,[k]:Number(slider.value)},true)}
    else changeTune({...params,[k]:Number(slider.value)});
  };
  numeric.onchange=()=>{
    const p={...params,[k]:numeric.valueAsNumber};
    if(!valid(p)){
      numeric.value=params[k];warn(t('请输入 ','Enter ')+min+'–'+max+' ms');return;
    }
    changeTune(p);
  };
  numeric.onkeydown=e=>{if(e.key==='Enter')numeric.blur()};
}
$('note').oninput=()=>{resetAdvice();setupText()};
$('reset').onclick=()=>{changeTune(stock);$('advice').textContent=t('已恢复原车。','Back to stock.')};
$('match').onclick=()=>{
  suspend();resetAdvice();
  const preview=Tuning.suggest($('note').value,keys,params);
  const {status,key,before,after,lost,gained}=preview;
  if(status!=='ready'){
    $('advice').textContent={
      unclear:t('请只描述一个变化，例如「松手后滑太远」。已保留原值。','Name one change, such as “less slide”. Settings kept.'),
      limit:t('已到调节边界，保留原值。','Already at the limit. Settings kept.'),
      'no-effect':key==='reverse'?t('这局没有可测的反打变化，试试连续左右转。','No measurable reversal. Try steering left then immediately right.'):
        t('这局测不到相应变化，先试驾一次。','No measurable change on this lap. Try driving first.')
    }[status];
    return;
  }
  const moved=before.glide==null?'':t(' · 滑行 ',' · Glide ')+fmt(before.glide)+' → '+fmt(after.glide);
  const list=a=>a.map(i=>i+1).join(', ');
  const trade=(lost.length?t(' · 丢门 ',' · Lost ')+list(lost):'')+(gained.length?t(' · 救回 ',' · Gained ')+list(gained):'');
  $('advice').textContent=t('本局 ','This lap ')+before.score+'/3 → '+after.score+'/3'+moved+trade;
  $('advice').classList.toggle('loss',lost.length>0);
  hint=preview.params;
  $('useHint').textContent=t('试用 ','Try ')+knobName(key)+' '+params[key]+' → '+hint[key]+' ms';
  $('useHint').hidden=false;
};
$('useHint').onclick=()=>{
  if(!hint)return;
  const prior=params,next=hint,priorRival=rival,previousSplit=split,priorRef=customRef;
  rival=rememberRef(prior);split=true;
  lastTune={params:prior,rival:priorRival,split:previousSplit,customRef:priorRef};
  choose(next,true);
  const first=after.hits.findIndex((hit,i)=>hit!==before.hits[i]);
  if(first>=0){jump(gates[first].frame);reveal()}
  else watchTune();
};
function show(html){
  suspend();$('sheet').innerHTML=html;
  $('sheet').querySelector('h2').id='sheetTitle';$('sheet').scrollTop=0;
  if(!$('modal').open)$('modal').showModal();
  else $('close').focus({preventScroll:true});
  $('modal').scrollTop=0;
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
  '<h3>'+t('松手后滑行量','Release glide')+'</h3><p>'+t('单屏以原车为对照，分屏以左车为对照。每次松手后统计最多 0.25 秒的横移，取平均值，除以半幅路宽。更短的滑行也可能让车转弯不够。','The first number is stock in single view or the left car in split view. The second is your setup. We measure up to 250 ms of sideways motion after each release and average it as a share of half the road width. Less glide can mean turning too little.')+'</p>'+
  '<h3>'+t('提前松手与接管','Release timing and handoff')+'</h3><p>'+t('每格代表一帧。柱高是当前车过门数，菱形表示两车至少有一道门的判定不同。缩短按住后松开的动作，至少留一帧。直接反打或按到终点不变。暂停后点「从这里开」，第一次转向才开始录。','Each column represents one frame. Height shows your score. A diamond marks different gate outcomes. Holds before a release retain at least one tick. Direct reversals and holds to the finish stay intact. Pause and choose Take over. Recording starts when you steer.')+'</p>'+
  '<div class="shortcuts"><kbd>K</kbd><span>'+t('播放或暂停回放','Play or pause the replay')+'</span>'+
  '<kbd>, / .</kbd><span>'+t('上一帧或下一帧','Previous or next frame')+'</span>'+
  '<kbd>F / Esc</kbd><span>'+t('进入或退出专注模式','Enter or exit focus mode')+'</span></div>');
async function copy(text){
  try{await navigator.clipboard.writeText(text);warn(t('已复制。','Copied.'))}
  catch{show('<h2>'+t('选中后复制','Select and copy')+'</h2><textarea id="manual" rows="6" readonly></textarea>');$('manual').value=text;$('manual').select()}
}
$('share').onclick=()=>{
  suspend();
  copy(shareURL());
};
$('copy').onclick=()=>{suspend();setupText();copy($('brief').value)};
$('saveTask').onclick=()=>{
  suspend();setupText();
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('brief').value],{type:'text/plain;charset=utf-8'}));
  a.download='LapPatch-task.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
$('download').onclick=$('handoffZip').onclick=async()=>{
  if(manual||exporting)return;
  suspend();exporting=$('download').disabled=$('handoffZip').disabled=true;
  setupText();
  try{
    await Kit.download({params:{...params},keys:[...keys],take:{...view(),base:pack(base)},...draft});
    warn(t('项目已打包。解压后打开 index.html。','Project ready. Extract it and open index.html.'));
  }catch{
    show('<h2>'+t('当前环境无法打包','Export unavailable')+'</h2><p>'+t('保留当前页面，可先保存任务。离线导出请使用发布包里的 LapPatch.html，或用本地服务器打开项目。','Save your task before leaving. Use LapPatch.html from the release or serve the project over HTTP.')+'</p><a href="https://github.com/a842869143-source/lappatch/releases/latest" target="_blank" rel="noopener">GitHub Releases '+icon('out')+'</a>');
  }finally{exporting=false;$('download').disabled=$('handoffZip').disabled=manual}
};
function soundLabel(){
  $('sound').setAttribute('aria-pressed',sound);
  title($('sound'),sound?t('关闭过门音效','Mute checkpoint sounds'):t('打开过门音效','Enable checkpoint sounds'));
  $('sound').innerHTML=icon(sound?'audio':'mute')+'<span>'+(sound?t('关闭音效','Mute'):t('打开音效','Enable sound'))+'</span>';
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
      t('“松手了还在飘，按住时的速度别变。”在「调校」里预览改法。网页用本地规则试算，原文会写入「交给 AI」。','“It still slides when I let go. Keep the speed when I hold the key.” Try this in Tune. Local rules match a few keywords. Handoff keeps your full feedback.'),
      clip('TX7pBc03TPs',503,t('听他反馈 · 08:23','Listen to the feedback · 08:23')))+
    step(3,t('给不同方案同一道考题','Replay the same inputs'),
      t('三个独立的 Codex 会话都改了松手衰减。选 C，点「定位首次分歧」。左边是 B，右边是 C。把提前量从 12 帧调回 11 帧，看看两辆车的位置。','Three Codex sessions adjusted coast. Pick C and choose Find first split. Compare B and C. Change the cut from 12 frames to 11 to see what changes.'),
      clip('WExBE9BEEzc',10,t('看五组同时开发 · 00:10','Five studios, one brief · 00:10')))+
    step(4,t('带回自己的项目','Take it home'),
      t('导出 ZIP，解压后打开 index.html。把项目和 GOAL.md 交给编程助手。装好技能后可用 $xqc-playtest 继续。','Export the ZIP, unzip and open index.html. Give the project and GOAL.md to your coding agent. You can also install the optional $xqc-playtest skill.'),
      link(repo+'/tree/main/skills/xqc-playtest','xqc-playtest')+link(repo+'/blob/main/METHOD.md',t('实测与出处','Evidence'))));
}
function shortcuts(){
  const actions=[
    ['drive','race',t('自己开一局','Drive a lap'),'R'],
    ['play','play',t('播放或继续','Play or resume'),'K'],
    ['cases','multi',t('试试三局复测','Try three laps'),''],
    ['lib','pin',t('回放库与链接','Laps and links'),''],
    ['rules','help',t('调校与判定规则','Tuning and scoring'),''],
    ['guide','book',t('跟 xQc 学开发','Playtest like xQc'),'']
  ];
  const shortcuts=[['← → / A D',t('转向，松开滑行','Steer, release to coast')],
    ['H',t('试驾时开关松手预判','Toggle the coast guide while driving')],['1  2  3',t('跳到检查门','Go to a gate')],[',  .',t('逐帧查看','Step one frame')],
    ['K',t('暂停或继续','Pause or resume')],['F',t('专注模式','Focus mode')],['Esc',t('取消试驾或退出','Cancel or exit')]];
  show('<h2>'+t('玩法与按键','How to play')+'</h2><p>'+
    t('车会自动前进。左右转向穿过三道门。白点预判现在松手后的车位，进入绿区即可松手。跑完后换一套调校复测。',
      'The car moves forward on its own. Steer through three gates. The white marker shows where you would coast. Release in the green zone. Switch setups to retest the same inputs.')+
    '</p><div class="actionList">'+actions.map(([id,i,name,k])=>
      '<button data-do="'+id+'"'+(manual&&!['play','guide','rules'].includes(id)?' disabled':'')+'>'+
      icon(i)+name+(k?'<kbd>'+k+'</kbd>':icon('arrow'))+'</button>').join('')+
    '</div><div class="shortcuts">'+shortcuts.map(([k,name])=>'<kbd>'+k+'</kbd><span>'+name+'</span>').join('')+'</div>');
  all('[data-do]').forEach(b=>b.onclick=()=>{
    $('modal').close();
    const id=b.dataset.do;
    if(id==='cases')drill('suite');
    else if(id==='lib')retest.library();
    else if(id==='rules')$('explain').click();
    else if(id==='guide')tutorial();
    else $(id).click();
  });
}
$('guide').onclick=shortcuts;
$('lesson').onclick=tutorial;
function language(){
  document.documentElement.lang=zh?'zh-CN':'en';
  document.title=t('LapPatch · 跟 xQc 学做游戏','LapPatch · Learn by playtesting');
  all('[data-zh]').forEach(el=>el.textContent=t(el.dataset.zh,el.dataset.en));
  $('lang').querySelector('span').textContent=t('EN','中文');
  title($('lang'),t('Switch to English','切换为中文'));
  title($('download'),t('导出项目 ZIP','Export project ZIP'));
  title($('guide'),t('玩法与按键','How to play')+' (?)');
  title($('tally'),t('生成复测战报，保存图片或复制成绩表','Retest card · Save PNG or copy table'));
  title($('more'),t('分享、音效与专注模式','Share, sound and focus'));
  speak(document.querySelector('.tabs'),t('车库','Garage'));
  speak(document.querySelector('.garage'),t('车库','Garage'));
  title($('share'),t('复制当前帧的回放链接，不含反馈文字','Copy a replay link to this frame without notes'));
  title($('drive'),t('自己开 (R) · 方向键或 A / D，松开滑行','Drive (R) · Hold ← → or A / D, release to coast'));
  title($('cancelDrive'),t('取消本次试驾，返回原来的回放帧','Cancel this drive and restore the replay frame')+' (Esc)');
  title($('explain'),t('查看松手衰减与判定规则','How coast and gate scoring work'));
  speak($('sample'),t('选择操作记录','Replay inputs'));
  title($('ghost'),t('原车影子','Show stock ghost'));
  speak($('seek'),t('定位回放','Seek'));
  speak($('view'),t('日落海岸赛道','Sunset Coast'));
  speak($('left'),t('左转','Left'));speak($('right'),t('右转','Right'));
  speak($('close'),t('关闭','Close'));
  $('note').placeholder=t('例如，松手还在飘','Try “still sliding”');
  if(!$('note').value||$('note').value===t('I let go and the car keeps sliding. Keep the speed and steering feel.','我都松手了，这车怎么还在飘？帮我修一下，别改车速，也别把转向手感改坏了。'))$('note').value=complaint();
  for(const k of knobs){
    $(k).parentElement.querySelector('label').textContent=knobName(k);
    speak($(k+'Val'),knobName(k)+' (ms)');
  }
  soundLabel();focusLabel();coachLabel();localizeLab();sync();switchTab(tab);
}
$('lang').onclick=()=>{zh=!zh;language();thumbnails()};
// A fragment-only navigation must not evict a recording or a typed note.
let acceptedURL=location.href;
addEventListener('hashchange',()=>{
  const data=new URLSearchParams(location.hash.slice(1));
  if(location.hash&&!data.has('r')&&!data.has('p'))return;
  if(manual){
    try{history.replaceState(null,'',acceptedURL)}catch{}
    warn(t('试驾尚未结束。结束后再打开回放链接。','Finish your drive before opening a replay link.'));
    return;
  }
  acceptedURL=location.href;
  halt();frame=0;
  if(focused)$('focus').click();
  if($('modal').open)$('modal').close();
  zh=(new URL(location.href).searchParams.get('lang')||Garage.lang||navigator.language).startsWith('zh');
  load();switchTab(0);language();reveal();
});
new ResizeObserver(()=>{fitSample();plot()}).observe(strip);
Coast.profile($('coupe').getContext('2d'));
load();language();
const initialDrill=url.searchParams.get('drill');
if(!location.hash&&['rescue','split','tune','suite'].includes(initialDrill))drill(initialDrill);
else if(!location.hash&&url.searchParams.get('lab')==='coast')openMap();
else if(!location.hash&&url.searchParams.get('lab')==='suite')drill('suite',url.searchParams.get('setup')??undefined);
document.fonts.ready.then(()=>{thumbnails();fitSample();if(!manual&&!active)paint()});
})();
