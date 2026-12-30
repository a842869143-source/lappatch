// Salt Moon. A deterministic three-lane interceptor with travel time and a capacitor.
(function(game){
  'use strict';
  const times=[52,60,68,109,123,154,162,170];
  function waves(seed) {
    let x=seed%65521;
    return times.map((at,i)=>{ x=(x*75+74)%65521; return {at,lane:(i+Math.floor(seed/7)+Math.floor(i/3))%3,kind:x%3}; });
  }
  const shield=(at)=>({id:'hull',at,metric:'hp',op:'gte',value:3});
  function sortie(id,seed,taps,steps,checks,role='tune'){
    const fleet=waves(seed);
    return {id,seed,role,steps,source:'scripted',events:taps.map((at,i)=>[at,'pulse',fleet[i].lane]),checks};
  }
  const goal={id:'fleet',at:180,metric:'hits',op:'gte',value:7};
  const suite={format:'lappatch-suite/1',game:'orbit',clock:{unit:'frame',hz:60},
    base:{cooldown:12,drain:20},trial:{cooldown:5,drain:35},
    grid:{cooldown:[4,5,6,7,8,9,10,11,12],drain:[15,20,25,30,35]},
    cases:[
      sortie('burst',21,[38,46,54],70,[shield(70),{id:'wave',at:62,metric:'hits',op:'eq',value:3}]),
      sortie('reserve',21,[29,44,59],73,[{id:'reserve',at:67,metric:'charge',op:'gte',value:40}]),
      sortie('convoy',35,[40,48,56,96,108,140,148,156],180,[goal],'verify')
    ]};
  function reset(params,seed){
    const {cooldown,drain}={...game.suite.trial,...params};
    if(!Number.isInteger(cooldown)||cooldown<1||cooldown>60||!(drain>=1&&drain<=100))throw Error('Orbit settings out of range');
    return {cooldown,drain,waves:waves(seed),t:0,hp:3,charge:100,ready:0,hits:0,shots:[],lane:1,blocked:0};
  }
  function step(s,events,t) {
    s.t=t;
    s.charge=Math.min(100,s.charge+1);
    for(const [,verb,lane] of events){
      if(verb!=='pulse'||![0,1,2].includes(lane))throw Error('Pulse needs a lane 0–2');
      if(s.hp===0||s.charge<s.drain||s.ready>t){s.blocked=t;continue}
      s.lane=lane;s.shots.push({lane,t});s.ready=t+s.cooldown;s.charge-=s.drain;
    }
    s.shots=s.shots.filter(shot=>{
      if(shot.t+8>t)return true;
      const enemy=s.waves.find(w=>w.lane===shot.lane && w.at>=t && w.at-32<=t && !w.hit);
      if(enemy){enemy.hit=t;s.hits++}
      return false;
    });
    for(const w of s.waves)if(t===w.at&&!w.hit)s.hp=Math.max(0,s.hp-1);
  }
  const observe=s=>({hp:s.hp,charge:s.charge,hits:s.hits});
  Object.assign(game,{id:'orbit',suite,step,reset,observe,goal,playSteps:180});
})(typeof module==='object'?module.exports:((globalThis.ArcadeGames??={}).orbit={}));
