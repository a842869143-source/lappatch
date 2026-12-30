// Tideglass. Reflect the ray through four prisms. Step count is player moves.
(function(game){
  'use strict';
  const mirrors=[[1,4],[1,1],[6,1],[6,4]];
  const goal={id:'light',at:4,metric:'lit',op:'eq',value:true};
  function path(id,order,checks,role='tune'){
    return {id,seed:1,role,steps:order.length,source:'scripted',events:[...order].map((k,i)=>[i+1,'flip',+k]),checks};
  }
  const safe=at=>({id:'fuse',at,metric:'peak',op:'lte',value:17});
  const suite={format:'lappatch-suite/1',game:'prism',clock:{unit:'move'},
    base:{flux:20,loss:2},trial:{flux:27,loss:1},
    grid:{flux:[18,19,20,21,22,23,24,25,26,27,28],loss:[1,2,3]},
    cases:[
      path('beacon','0123',[goal]),
      path('fuse','01',[safe(2)]),
      path('reverse','3210',[goal,safe(4)],'verify')
    ]};
  function cast(s) {
    let x=-1,y=4,dx=1,dy=0,light=s.flux;
    s.ray=[[x,y]];s.lit=false;s.power=0;
    for(let i=0;i<50&&light>0;i++){
      x+=dx;y+=dy;light--;
      s.ray.push([x,y]);
      if(x<0||x>=9||y<0||y>=6){
        s.power=x===9&&y===4?light:0;
        s.lit=s.power>=2;
        break;
      }
      const k=mirrors.findIndex(([a,b])=>a===x&&b===y);
      if(k>=0){
        if(k===1)s.peak=Math.max(s.peak,light);
        light-=s.loss;
        const sign=s.modes[k]?1:-1;
        [dx,dy]=[dy*sign,dx*sign];
      }
    }
  }
  function reset(params){
    const {flux,loss}={...game.suite.trial,...params};
    if(!(flux>=1&&flux<=50&&loss>=0&&loss<=10))throw Error('Prism settings out of range');
    const state={flux,loss,modes:[1,1,0,0],peak:0,t:0,last:-1};
    cast(state);
    return state;
  }
  function step(s,events,t){
    if(events.length!==1||events[0][1]!=='flip'||![0,1,2,3].includes(events[0][2]))throw Error('Flip one prism 0–3');
    s.last=events[0][2];s.modes[s.last]^=1;s.t=t;cast(s);
  }
  const observe=s=>({peak:s.peak,lit:s.lit,power:s.power});
  Object.assign(game,{id:'prism',suite,reset,step,observe,mirrors,goal,playSteps:4});
})(typeof module==='object'?module.exports:((globalThis.ArcadeGames??={}).prism={}));
