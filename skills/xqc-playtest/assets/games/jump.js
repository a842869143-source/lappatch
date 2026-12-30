// Windpost. Heights are measured from the top of each island.
(function(game){
  'use strict';
  const platforms=[[0,42],[75,116],[150,202]];
  const roof=[129,144,126];
  const landing=(at)=>({id:'shore',at,metric:'landings',op:'gte',value:1});
  const finish={id:'deliver',at:180,metric:'finished',op:'eq',value:true};
  function route(id,taps,steps,checks,role='tune') {
    return {id,seed:17,source:'scripted',role,steps,events:taps.map(t=>[t,'jump']),checks};
  }
  const suite={
    format:'lappatch-suite/1',game:'jump',clock:{unit:'frame',hz:60},
    base:{grace:2,lift:12},trial:{grace:8,lift:14},
    grid:{grace:[0,1,2,3,4,5,6,7,8,9],lift:[11,11.5,12,12.5,13,13.5,14]},
    cases:[
      route('late',[47],96,[landing(96)]),route('latest',[48],96,[landing(96)]),
      route('ceiling',[40,114],180,[{id:'headroom',at:136,metric:'bumped',op:'eq',value:false},finish]),
      route('control',[39,118],180,[landing(90),finish],'verify')
    ]
  };
  function reset(params) {
    const {grace,lift}={...game.suite.trial,...params};
    if(!Number.isInteger(grace)||grace<0||grace>24||!(lift>=6&&lift<=18))throw Error('Jump settings out of range');
    return {grace,lift,t:0,y:0,v:0,last:0,ground:true,spent:false,bumped:false,landings:0,fall:false,finished:false};
  }
  function step(s,events,t) {
    if(events.some(e=>e.length!==2||e[1]!=='jump'))throw Error('Expected a jump');
    if(s.fall||s.finished)return;
    s.t=t;
    if(events.length && !s.spent && (s.ground || t-s.last<=s.grace)) {
      s.v=s.lift; s.spent=true; s.ground=false;
    }
    const was=s.y;
    s.v-=.62;
    s.y+=s.v;
    if(t>=roof[0]&&t<=roof[1]&&s.y>roof[2]){
      s.bumped=true; s.y=roof[2]; s.v=-9;
    }
    const floor=platforms.find(([a,b])=>t>=a&&t<=b);
    s.ground=!!floor&&was>=0&&s.y<=0;
    if(s.ground){
      if(s.spent&&floor[0]!==0)s.landings++;
      s.v=0; s.y=0; s.last=t; s.spent=false;
    }
    if(s.y < -93)s.fall=true;
    if(t>=180&&s.ground)s.finished=true;
  }
  function observe(s){
    return {height:Math.round(s.y*100)/100,landings:s.landings,bumped:s.bumped,finished:s.finished,fall:s.fall};
  }
  Object.assign(game,{id:'jump',suite,reset,step,observe,platforms,roof,playSteps:180,goal:finish});
})(typeof module==='object'?module.exports:((globalThis.ArcadeGames??={}).jump={}));
