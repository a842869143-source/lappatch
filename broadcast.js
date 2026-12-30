// An identical camera crop and scoring graphic in the player and the PNG.
(() => {
  'use strict';
  const W=1280, H=720;
  const ink='#0c1223', paper='#fff9ed', blue='#9ed7ff', orange='#ff885c';
  const good='#65f6d6', bad='#ff8b73';
  function poly(c,points,color) {
    c.beginPath();
    c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();
    if(color){c.fillStyle=color;c.fill()}
  }
  function rect(c,x,y,w,h,color) {
    c.fillStyle=color;
    c.fillRect(x,y,w,h);
  }
  function type(c,text,x,y,size,color=paper,align='left',wide=1150,display=false) {
    c.textAlign=align;
    c.textBaseline='alphabetic';
    c.font=display?'italic 700 '+size+'px "Lap Display", sans-serif':
      '650 '+size+'px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
    c.fillStyle=color;
    c.fillText(text,x,y,wide);
  }
  function fade(c,top,bottom,...colors) {
    const g=c.createLinearGradient(0,top,0,bottom);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g;
  }
  const percent=n=>Lab.percent(n);
  function meter(c,x,y,len,value,limit,scale,color) {
    const edge=x+len*limit/scale;
    const pos=x+len*value/scale;
    rect(c,x,y,len,8,'#b2bbcf60');
    rect(c,x,y,pos-x,8,color);
    rect(c,edge-2,y-12,4,32,paper);
    poly(c,[pos-10,y-18,pos+10,y-18,pos,y-4],color);
  }
  function marks(c,x,y,hits) {
    for(let i=0;i<Lap.gates.length;i++){
      const l=x+i*37,hit=hits[i],color=hit===undefined?'#414c66':hit?good:bad;
      poly(c,[l+7,y,l+36,y,l+29,y+35,l,y+35],color);
      if(hit===undefined)continue;
      c.beginPath();
      if(hit){
        c.moveTo(l+10,y+18);c.lineTo(l+15,y+23);c.lineTo(l+26,y+11);
      }else{
        c.moveTo(l+12,y+11);c.lineTo(l+24,y+23);c.moveTo(l+24,y+11);c.lineTo(l+12,y+23);
      }
      c.lineWidth=4.5;c.strokeStyle=ink;c.stroke();
    }
  }
  function pane(c,index,side,frame,gate,scale,night,zh,small) {
    const start=682, end=598, color=index?orange:blue;
    const state=side.run.path[frame];
    const x=index?680:40;
    c.save();
    poly(c,index?[start+4,0,W,0,W,H,end+4,H]:[0,0,start-4,0,end-4,H,0,H]);
    c.clip();
    Coast.draw(c,state,{gates:Lap.gates,radius:Lap.radius,pane:index,night});
    rect(c,0,0,W,187,fade(c,0,187,'#060b20ab','#0a102800'));
    rect(c,0,510,W,210,fade(c,510,H,'#070b2000','#060c21b8','#080e20fc'));
    const l=index?W-455:0;
    poly(c,index?[l+34,0,W,0,W,102,l,102]:[0,0,455,0,423,102,0,102],ink+'f2');
    poly(c,index?[l+34,0,l+44,0,l+10,102,l,102]:[445,0,455,0,423,102,413,102],color);
    const tx=index?W-374:34;
    type(c,side.code,tx,77,72,color,'left',68,true);
    type(c,side.p.coast+' ms',tx+75,72,small?54:48,paper,'left',166,true);
    marks(c,tx+247,37,state.hits);
    if(gate>=0){
      const hit=side.run.hits[gate], tone=hit?good:bad;
      const label=zh?(hit?'通过':'漏门'):(hit?'Pass':'Miss');
      const gap=side.run.offsets[gate];
      type(c,label,x,680,small?47:36,tone,'left',115);
      meter(c,x+130,660,small?148:193,gap,Lap.radius,scale,tone);
      type(c,percent(gap),x+528,685,small?66:60,paper,'right',small?219:182,true);
    }else if(frame===Lap.total){
      type(c,side.name,x,673,small?48:41,color,'left',310);
      type(c,zh?'过门':'Gates',x+394,673,small?37:32,'#d1dbf0','right',124);
      type(c,side.run.score+'/3',x+528,679,64,paper,'right',110,true);
    }else{
      type(c,side.name,x,677,small?50:42,color,'left',232);
      // Same road scale and camera on both sides. The dot is the car center.
      const center=x+393;
      rect(c,center-133,660,266,6,'#e6edff63');
      for(const dx of [-133,0,133])rect(c,center+dx-2,651,4,24,paper);
      c.beginPath();c.arc(center+state.x*133,663,13,0,Math.PI*2);
      c.fillStyle=color;c.fill();c.lineWidth=4;c.strokeStyle=ink;c.stroke();
    }
    c.restore();
  }
  function dual(c,{frame,left,right,night,zh,small=false,playing=false}) {
    const gate=Lap.gates.findIndex(g=>g.frame===frame||(playing&&frame>g.frame&&frame-g.frame<.65*Lap.fps));
    const scale=gate<0?1:Math.max(.34,left.run.offsets[gate]+.036,right.run.offsets[gate]+.036);
    c.save();
    c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);
    rect(c,0,0,W,H,ink);
    pane(c,0,left,frame,gate,scale,night,zh,small);
    pane(c,1,right,frame,gate,scale,night,zh,small);
    poly(c,[503,0,791,0,769,68,481,68],'#0a1022ec');
    type(c,(frame/Lap.fps).toFixed(2)+' s',636,49,small?48:40,paper,'center',211,true);
    if(gate>=0){
      poly(c,[514,68,757,68,742,123,499,123],ink+'ed');
      type(c,(zh?'第 '+(gate+1)+' 门':'GATE 0'+(gate+1)),628,108,small?40:32,paper,'center',186);
    }
    c.restore();
  }
  function card(canvas,model) {
    const {zh,left,right,cut,night,frame}=model;
    const gate=Lap.gates.findIndex(v=>v.frame===frame);
    if(gate===-1)throw Error('Select a gate');
    const split=canvas.ownerDocument.createElement('canvas');
    split.width=1920;split.height=1080;
    dual(split.getContext('2d'),model);
    canvas.width=1600;canvas.height=1440;
    const c=canvas.getContext('2d');
    c.scale(1.25,1.25);
    rect(c,0,0,1280,1152,ink);
    const col=night?'#7688ff':orange;
    const tone=night?'#414882':'#a33634';
    rect(c,0,0,1280,140,fade(c,0,140,'#1f2945',ink));
    for(let i=0;i<7;i++){
      const x=767+i*74;
      poly(c,[x,0,x+54,0,x-11,140,x-65,140],i%2?'#ffffff08':'#ffffff04');
    }
    for(let i=0;i<3;i++){
      const x=45+i*22;
      poly(c,[x+18,37,x+34,37,x+16,91,x,91],i===1?paper:col);
    }
    type(c,'LapPatch',125,95,71,paper,'left',245,true);
    const isSplit=left.run.hits[gate]!==right.run.hits[gate];
    const caption=zh?(isSplit?'过门分歧':'过门对照'):(isSplit?'Split decision':'Gate comparison');
    type(c,caption,434,82,36,'#e0e6f5','left',415);
    type(c,(zh?'第 '+(gate+1)+' 门':'Gate 0'+(gate+1)),1230,67,40,paper,'right',270);
    type(c,(zh?'第 '+frame+' 帧':'Frame '+frame),1230,109,26,'#bdc7dd','right',256);
    rect(c,0,137,W,3,tone);
    c.drawImage(split,0,140,W,H);
    rect(c,0,860,W,1,'#414c68');
    [left,right].forEach(({p,run,code,name},i)=>{
      const x=42+634*i,color=i?orange:blue;
      type(c,code,x,932,52,color,'left',59,true);
      type(c,name,x+62,929,33,paper,'left',194);
      type(c,run.score+'/3',x+353,932,43,paper,'right',82,true);
      run.hits.forEach((pass,j)=>{
        const xx=x+389+j*58, accent=pass?good:bad;
        rect(c,xx,894,47,44,accent+'18');
        type(c,'0'+(j+1),xx+23,925,27,accent,'center',41,true);
        if(j===gate)rect(c,xx,938,47,3,accent);
      });
      const spec=(zh?'起转 ':'Turn ')+p.turn+'  /  '+(zh?'松手 ':'Coast ')+p.coast+'  /  '+(zh?'反打 ':'Reverse ')+p.reverse+' ms';
      type(c,spec,x,987,25,'#d4def0','left',552);
    });
    rect(c,635,897,2,95,'#35405b');
    rect(c,42,1022,1196,2,'#35405b');
    const release=zh?(cut?'松手最多提前 '+cut+' 帧':'原始按键'):(cut?'Up to '+cut+' frames early':'Original inputs');
    type(c,release,44,1075,30,paper,'left',530);
    type(c,zh?'白线表示过门上限，偏离门心不超过半幅路宽的 28%':'White tick = 28% of half the road width',44,1119,23,'#aab7ce','left',610);
    type(c,night?'Moonrise Bay':'Sunset Coast',1235,1080,40,night?'#b4beff':orange,'right',480,true);
    type(c,'github.com/a842869143-source/lappatch',1235,1118,23,'#cad5ed','right',540);
  }
  // The top band shares the illustrated pit with the garage. All remaining
  // pixels come from the public per-gate report, never a stored recording.
  function tally(canvas,report,{pit,coupe}) {
    const {rows,zh,flag}=report;
    const t=(a,b)=>zh?a:b;
    const y0=498, rowH=104, bottom=y0+rows.length*rowH;
    canvas.width=1600;canvas.height=(bottom+210)*1.25;
    const c=canvas.getContext('2d');
    c.scale(1.25,1.25);
    rect(c,0,0,W,bottom+210,ink);
    c.drawImage(pit,0,0,W,352);
    c.drawImage(coupe,565,64,695,260);
    const sky=fade(c,0,354,'#1a2b47','#111b31');
    poly(c,[0,0,639,0,503,352,0,352],sky);
    poly(c,[640,0,652,0,516,352,504,352],orange);
    for(let i=0;i<3;i++){
      const x=49+i*17;
      poly(c,[x+15,43,x+27,43,x+12,83,x,83],i===1?paper:orange);
    }
    type(c,'LapPatch',111,84,53,paper,'left',185,true);
    type(c,report.heading,329,80,34,blue,'left',242);
    type(c,report.counts,44,226,136,paper,'left',472,true);
    type(c,'+ '+report.up,50,308,36,good,'left',223);
    type(c,'− '+report.down,283,308,36,rows.some(r=>r.cells.includes('loss'))?bad:'#c2cde2','left',212);
    rect(c,0,352,W,3,'#465b79');
    rect(c,0,355,W,77,'#1c2b44');
    type(c,t('当前调校','Candidate'),50,406,32,orange);
    type(c,report.label,866,405,29,'#c1d1e6','right',518);
    type(c,report.setup+' ms',1230,407,42,paper,'right',328,true);
    const labels=[t('回放','Lap'),t('原调校','Baseline'),t('原 → 现','Score'),'01','02','03'];
    const cols=[50,428,674,874,1022,1170];
    labels.forEach((name,i)=>type(c,name,cols[i],y0-20,28,'#acbdd6',i?'center':'left'));
    const colors={loss:bad,gain:good,pass:'#9db3cb',miss:'#e7b27c'};
    rows.forEach((row,i)=>{
      const y=y0+i*rowH,highlight=i===report.lap;
      rect(c,42,y,1196,1,'#364560');
      if(highlight){
        rect(c,42,y,1196,rowH,colors[flag]+'10');
        rect(c,42,y,7,rowH,colors[flag]);
      }
      type(c,row.name,68,y+66,38,paper,'left',232);
      type(c,row.baseline,cols[1],y+66,40,'#bfcee4','center',225,true);
      type(c,row.before+' → '+row.after,cols[2],y+68,49,paper,'center',150,true);
      row.cells.forEach((key,j)=>{
        const x=cols[j+3],cy=y+rowH/2,tone=colors[key],changed=key==='gain'||key==='loss';
        poly(c,[x-40,cy-32,x+57,cy-32,x+40,cy+32,x-57,cy+32],changed?tone:tone+'15');
        c.save();c.translate(x,cy);c.lineWidth=7;c.lineCap=c.lineJoin='round';
        c.strokeStyle=changed?ink:tone;
        c.beginPath();
        if(key==='pass'){c.moveTo(-16,-1);c.lineTo(-5,10);c.lineTo(18,-12)}
        else if(key==='miss'){c.moveTo(-13,-13);c.lineTo(13,13);c.moveTo(-13,13);c.lineTo(13,-13)}
        else{
          c.moveTo(-17,0);c.lineTo(17,0);
          if(key==='gain'){c.moveTo(0,-17);c.lineTo(0,17)}
        }
        c.stroke();c.restore();
      });
    });
    rect(c,42,bottom,1196,1,'#364560');
    const tags=zh?{loss:'丢门',gain:'救回',pass:'通过',miss:'未过'}:
      {loss:'Lost',gain:'Gained',pass:'Pass',miss:'Miss'};
    type(c,tags[flag]+'  /  '+report.detail,51,bottom+70,36,colors[flag],'left',1170);
    type(c,report.note,51,bottom+128,38,paper,'left',1170);
    type(c,'github.com/a842869143-source/lappatch',51,bottom+183,25,'#a3b8d6');
    for(let i=0;i<7;i++)for(let j=0;j<2;j++)if((i+j)%2===0)rect(c,1099+i*19,bottom+151+19*j,19,19,'#576888');
  }
  globalThis.Broadcast={dual,card,tally};
})();
