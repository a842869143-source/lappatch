// Beacon Watch. One deterministic model for the board, replay panel and CLI.
(function (game) {
  'use strict';
  const HZ = 10, LENGTH = 180, WAVES = 3, LIGHT = 6, START = 9, STIPEND = 4;
  const defaults = {reload:8, arc:120};
  const piers = [[116,213],[240,364],[451,231],[514,352],[770,405]];
  const towers = {
    cannon: {price:5, range:182, upgrade:3},
    coil:   {price:4, range:160, upgrade:3}
  };
  const fleet = {
    skiff: {life:11, speed:16, damage:1, armor:0},
    cutter:{life:17, speed:13, damage:1, armor:0},
    iron:  {life:24, speed:11, damage:2, armor:1},
    crown: {life:46, speed:10, damage:3, armor:1}
  };
  // Equal distance intervals along the curved shipping lane. The renderer uses
  // these same coordinates for the path, ships and shot effects.
  function lane() {
    const points=[[-24,390],[145,384],[100,210],[267,220],[431,230],[331,465],
      [519,472],[708,479],[604,214],[811,265]];
    const samples=[];
    let len=0;
    for(let seg=0;seg<3;seg++){
      const [a,b,c,d]=points.slice(seg*3,seg*3+4);
      for(let i=seg?1:0;i<=250;i++){
        const t=i/250,u=1-t;
        const v=k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k];
        const x=v(0),y=v(1);
        if(samples.length)len+=Math.hypot(x-samples.at(-1).x,y-samples.at(-1).y);
        samples.push({len,x,y});
      }
    }
    let n=1;
    return Array.from({length:1001},(_,i)=>{
      const q=len*i/1000;
      while(n<samples.length-1&&samples[n].len<q)n++;
      const l=samples[n-1],r=samples[n],f=(q-l.len)/(r.len-l.len);
      return [Math.round(l.x+f*(r.x-l.x)),Math.round(l.y+f*(r.y-l.y))];
    });
  }
  const course=lane();
  const manifests=[
    [[2,'skiff'],[13,'skiff'],[20,'cutter'],[37,'skiff'],[44,'skiff'],[64,'cutter'],[77,'skiff']],
    [[2,'iron'],[16,'cutter'],[24,'skiff'],[29,'skiff'],[34,'skiff'],[50,'iron'],[63,'cutter'],[76,'skiff']],
    [[2,'iron'],[12,'skiff'],[17,'skiff'],[22,'skiff'],[28,'crown'],[38,'cutter'],[51,'iron'],[62,'cutter'],[73,'skiff'],[80,'skiff']]
  ];
  function arrivals(seed,wave){
    let n=(seed^Math.imul(wave,12345))>>>0;
    return manifests[wave-1].map(([at,type],i)=>{
      n=(Math.imul(n,1664525)+1013904223)>>>0;
      return {at:at+(n>>>30),type,id:wave*100+i};
    });
  }
  function reset(params={},seed=31){
    const {reload,arc}={...defaults,...params};
    if(Object.keys(params).some(k=>!Object.hasOwn(defaults,k))||
       !Number.isInteger(reload)||reload<4||reload>16||
       !Number.isInteger(arc)||arc<40||arc>220)throw Error('Invalid tower setting');
    if(!Number.isSafeInteger(seed)||seed<0||seed>2147483647)throw Error('Invalid seed');
    return {seed,reload,arc,wave:0,age:0,phase:'plan',coins:START,light:LIGHT,
      towers:piers.map(()=>null),ships:[],shots:[],pending:[],kills:0,breaches:0,
      shotsFired:0,flare:true,freeze:0,invalid:0};
  }
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function stats(state,tower){
    const plus=tower.level===2;
    const range=towers[tower.kind].range+(plus?16:0);
    return tower.kind==='cannon'
      ?{damage:6+(plus?3:0),range,delay:state.reload}
      :{damage:2+(plus?1:0),range,delay:6};
  }
  function act(s,verb,pier){
    if(verb==='flare'){
      if(s.phase!=='fight'||!s.flare||!s.ships.length)return 'wait';
      s.flare=false;s.freeze=12;return 'frozen';
    }
    if(s.phase!=='plan')return 'wait';
    if(verb==='launch'){
      if(!s.towers.some(Boolean))return 'empty';
      s.wave++;s.age=0;s.phase='fight';s.flare=true;s.freeze=0;
      s.pending=arrivals(s.seed,s.wave);
      for(const t of s.towers)if(t)t.delay=0;
      return 'launched';
    }
    if(!Number.isInteger(pier)||pier<1||pier>piers.length)throw Error('Choose a pier from 1 to 5');
    const slot=pier-1,old=s.towers[slot];
    if(verb==='sell'||verb==='upgrade'){
      if(!old)return 'empty';
      const spec=towers[old.kind];
      if(verb==='sell'){
        s.coins+=spec.price+(old.level===2?spec.upgrade:0);
        s.towers[slot]=null;return 'sold';
      }
      if(old.level===2)return 'maximum';
      if(s.coins<spec.upgrade)return 'short';
      old.level++;s.coins-=spec.upgrade;return 'upgraded';
    }
    if(!Object.hasOwn(towers,verb))throw Error('Unknown order');
    if(old)return 'taken';
    if(s.coins<towers[verb].price)return 'short';
    s.coins-=towers[verb].price;
    s.towers[slot]={kind:verb,level:1,delay:0};
    return 'built';
  }
  const rejected=['wait','empty','maximum','short','taken'];
  function fire(s,tower,pier){
    if(tower.delay>0&&--tower.delay>0)return;
    const {range,damage,delay}=stats(s,tower);
    const targets=s.ships.filter(u=>u.life>0&&distance(piers[pier],course[u.at])<=range);
    if(!targets.length)return;
    // Earliest threat first. Ties resolve by spawn order (stable sort).
    targets.sort((a,b)=>b.at-a.at);
    const first=targets[0];
    const hit=tower.kind==='coil'
      ?targets.filter(u=>distance(course[first.at],course[u.at])<=s.arc).slice(0,3)
      :[first];
    for(const u of hit){
      u.life-=damage-fleet[u.type].armor;
      if(u.life<=0)s.kills++;
    }
    s.shotsFired++;tower.delay=delay;
    s.shots.push({pier,kind:tower.kind,at:s.age,points:hit.map(u=>u.at)});
  }
  function tick(s){
    s.age++;
    s.shots=s.shots.filter(a=>s.age-a.at<4);
    while(s.pending.length&&s.pending[0].at===s.age){
      const {type,id}=s.pending.shift();
      s.ships.push({type,id,life:fleet[type].life,at:0,prior:0});
    }
    for(const ship of s.ships){
      ship.prior=ship.at;
      if(!s.freeze)ship.at=Math.min(1000,ship.at+fleet[ship.type].speed);
    }
    if(s.freeze)s.freeze--;
    s.towers.forEach((tower,pier)=>{if(tower)fire(s,tower,pier)});
    s.ships=s.ships.filter(u=>{
      if(u.life<=0)return false;
      if(u.at<1000)return true;
      s.breaches++;s.light=Math.max(0,s.light-fleet[u.type].damage);
      return false;
    });
    if(!s.light)s.phase='lost';
    else if(s.age===LENGTH){
      if(s.pending.length||s.ships.length)throw Error('A ship outlasted its scheduled wave');
      if(s.wave===WAVES)s.phase='won';
      else {s.phase='plan';s.coins+=STIPEND}
    }
  }
  function step(s,events){
    if(s.phase==='won'||s.phase==='lost')return;
    for(const [,verb,arg] of events){
      const note=act(s,verb,arg);
      if(rejected.includes(note))s.invalid++;
    }
    if(s.phase==='fight')tick(s);
  }
  function observe(s){
    return {light:s.light,breaches:s.breaches,kills:s.kills,coins:s.coins,
      shots:s.shotsFired,wave:s.wave,phase:s.phase,ships:s.ships.length,invalid:s.invalid};
  }
  Object.assign(game,{id:'beacon',reset,step,observe,act,stats,arrivals,rejected,defaults,
    piers,towers,fleet,course,HZ,LENGTH,WAVES,LIGHT,START,STIPEND});
})(typeof module==='object'?module.exports:(globalThis.Beacon={}));
