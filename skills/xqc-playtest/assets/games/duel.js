// Briar Keep. Energy carries across turns. The next enemy strike is visible.
(function(game){
  'use strict';
  const goal={id:'win',at:6,metric:'won',op:'eq',value:true};
  function hand(id,seed,sequence,checks,role='tune') {
    return {id,seed,role,steps:sequence.length,source:'scripted',
      events:[...sequence].map((v,i)=>[i+1,['slash','guard','mend'][+v]]),checks};
  }
  const suite={format:'lappatch-suite/1',game:'duel',clock:{unit:'turn'},
    base:{damage:4,cost:2},trial:{damage:6,cost:3},
    grid:{damage:[3,4,5,6,7],cost:[1,2,3]},
    cases:[
      hand('rush',5,'01010',[{id:'finish',at:5,metric:'won',op:'eq',value:true}]),
      hand('counter',6,'0010',[{id:'chain',at:2,metric:'spentTurn',op:'eq',value:false},
        {id:'safety',at:3,metric:'hp',op:'gte',value:6}]),
      hand('attrition',13,'120010',[goal],'verify')
    ]};
  function reset(params,seed) {
    const {damage,cost}={...game.suite.trial,...params};
    if(!(damage>=1&&damage<=20)||!Number.isInteger(cost)||cost<1||cost>4)throw Error('Duel settings out of range');
    return {damage,cost,enemy:15,hp:14,energy:4,move:'',t:0,spentTurn:false,
      swings:[2,5,3,4,6,3].map((_,i,a)=>a[(i+seed)%6])};
  }
  function step(s,events,t){
    if(events.length!==1||!['slash','guard','mend'].includes(events[0][1])||events[0].length!==2)
      throw Error('Choose one card on every turn');
    if(s.enemy===0||s.hp===0)return;
    s.t=t; s.move=events[0][1];s.spentTurn=false;
    let block=0;
    if(s.move==='slash') {
      if(s.energy<s.cost)s.spentTurn=true;
      else {s.energy-=s.cost;s.enemy=Math.max(0,s.enemy-s.damage)}
    }
    if(s.move==='guard'){block=5;s.energy+=1}
    if(s.move==='mend')s.hp=Math.min(14,s.hp+5);
    if(s.enemy>0)s.hp=Math.max(0,s.hp-Math.max(0,s.swings[(t-1)%6]-block));
    s.energy=Math.min(4,s.energy+1);
  }
  const observe=s=>({hp:s.hp,enemy:s.enemy,energy:s.energy,spentTurn:s.spentTurn,won:s.enemy===0&&s.hp>0});
  Object.assign(game,{id:'duel',suite,reset,step,observe,goal,playSteps:6});
})(typeof module==='object'?module.exports:((globalThis.ArcadeGames??={}).duel={}));
