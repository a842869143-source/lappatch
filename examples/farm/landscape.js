// Paint at the actual plot state. Decorative randomness is local to this view.
globalThis.drawValley=function(canvas,state,rain){
  const c=canvas.getContext('2d');
  c.setTransform(canvas.width/1000,0,0,canvas.height/500,0,0);
  let seed=773;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const between=(a,b)=>a+(b-a)*random();
  const pick=a=>a[Math.floor(random()*a.length)];
  function dot(x,y,rx,ry,fill,angle=0){
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,2*Math.PI);c.fill();
  }
  function poly(points,fill){
    c.beginPath();c.moveTo(...points[0]);
    for(const p of points.slice(1))c.lineTo(...p);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  function line(x,y,a,b,width,color){
    c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
  }
  function blend(top,bottom,start,end){
    const g=c.createLinearGradient(0,start,0,end);g.addColorStop(0,top);g.addColorStop(1,bottom);return g;
  }
  function hill(color,curve){c.fillStyle=color;c.fill(new Path2D('M-10 500L'+curve+'L1010 500Z'))}
  const late=state.day===6;
  const sky=rain?['#72a7b6','#e7e8d2']:late?['#9c8aab','#ffcc87']:['#72c6c3','#ffe4ae'];
  rect(0,0,1000,250,blend(...sky,0,181));
  dot(777,91,61,61,'#fff6c838');dot(777,91,39,39,'#fff3bc');
  function cloud(x,y,k){
    const col=rain?'#dae5e0':'#fff3d3';
    for(const [i,j,r,h] of [[23,-5,21,8],[50,-11,27,15],[84,-4,25,8],[119,-1,20,3]])
      dot(x+i*k,y+j*k,r*k,h*k,col);
    rect(x,y,120*k,4*k,col);
  }
  cloud(44,42,1.05);cloud(255,92,.7);cloud(857,48,.82);cloud(662,107,.75);
  for(const [x,y,k] of [[605,113,1],[628,98,.76],[577,98,.58],[904,74,.6]]){
    line(x-8*k,y-3*k,x,y+1,2,'#4c6965');line(x,y+1,x+7*k,y-4*k,2,'#4c6965');
  }
  const ridges=[[42,82,155],[227,56,175],[375,110,142],[513,83,164],[643,126,112],[885,91,207],[985,87,158]];
  for(const [x,y,w] of ridges){
    poly([[x-w,207],[x-w*.48,y+47],[x,y],[x+w*.65,y+65],[x+w,207]],'#859f9f');
    poly([[x-w,207],[x-w*.48,y+47],[x,y],[x-w*.08,y+40],[x-w*.35,207]],'#b4b9ac');
    poly([[x-42,y+27],[x,y],[x+49,y+31],[x+14,y+19],[x+20,y+33],[x+3,y+21],[x-28,y+37],[x-13,y+21]],'#fff0cb');
  }
  hill('#568886','-10 145 Q90 106 242 160T483 167T850 158T1010 123');
  for(let i=0;i<130;i++){
    const x=between(0,1000),y=156+9*Math.sin(.023*x)+9*Math.cos(.037*x);
    const h=between(8,34);
    poly([[x-6,y+20],[x,y-h],[x+9,y+20]],'#568886');
  }
  hill('#80a569','-10 188 Q200 150 416 189T727 163T1010 154');
  hill('#bfd071','-10 206 Q200 160 412 204T728 184T1010 185');
  hill('#87bdb1','-10 220 Q120 184 425 198L651 203L595 211L688 221L628 241L1010 220');
  for(let i=0;i<50;i++)rect(between(280,635),between(202,229),between(6,55),2,pick(['#dfe1ab','#b7d6b2']));
  hill('#638e50','-10 183 Q255 188 374 223 Q594 247 733 203T1010 184');
  hill(blend('#afc755','#679644',229,465),'-10 192 Q152 207 357 235T704 225T1010 201');
  function pine(x,y,k){
    c.save();c.translate(x,y);c.scale(k,k);
    rect(-4,-43,8,43,'#5e4a2e');
    for(let i=0;i<3;i++){
      const w=32-i*7,dy=-14-i*25;
      poly([[-w,dy],[0,dy-60],[w,dy],[10,dy-5],[0,dy+2],[-12,dy-6]],['#215949','#286650','#387455'][i]);
      poly([[-w,dy],[0,dy-60],[-6,dy-16],[0,dy-9],[-16,dy-10]],'#589054');
    }
    c.restore();
  }
  for(let j=0;j<26;j++){
    const x=j<16?between(-14,280):between(761,1020);
    pine(x,between(193,234),between(.43,1.25));
  }
  function tree(x,y,k){
    c.save();c.translate(x,y);c.scale(k,k);
    dot(8,-2,52,9,'#4e7139');
    rect(-6,-82,12,82,'#604630');rect(-6,-80,4,72,'#906033');
    line(0,-14,-23,-59,6,'#604630');line(0,-32,30,-68,7,'#604630');
    for(const [a,b,r] of [[-25,-62,30],[5,-65,39],[32,-63,29],[11,-98,36],[-24,-87,28]]){
      dot(a,b,r,r,'#49743c');dot(a-5,b-8,r*.87,r*.84,'#80a538');dot(a-8,b-15,r*.72,r*.61,'#b6c840');
    }
    for(let j=0;j<30;j++){
      const u=between(-39,43),v=between(-112,-55);
      dot(u,v,between(2,5),3,pick(['#d8d958','#f59438','#d9572c','#81a13c']));
    }
    c.restore();
  }
  tree(44,230,1.25);tree(121,229,.85);tree(920,221,1.3);tree(1000,248,1.1);
  function barn(x,y,k){
    c.save();c.translate(x,y);c.scale(k,k);
    dot(36,4,114,13,'#667f35');
    rect(52,-111,16,44,'#88462b');rect(50,-115,20,6,'#edb681');
    rect(-50,-66,104,69,'#d47b3b');rect(52,-68,78,71,'#a74d32');
    for(let i=-45;i<127;i+=13)rect(i,-59,2,60,'#8f422659');
    poly([[-52,-60],[1,-115],[54,-60]],'#eb9945');
    poly([[-10,-120],[85,-120],[141,-59],[49,-59]],'#af3f29');
    for(let j=0;j<8;j++)line(-5+j*11,-118,52+j*11,-61,3,'#d6582a');
    line(-62,-58,0,-120,9,'#ffe6a3');line(0,-120,56,-58,9,'#ffda90');
    rect(-55,-64,111,6,'#ffe09a');
    for(const u of [-52,47,125])rect(u,-60,6,62,'#edbb76');
    rect(-27,-44,51,46,'#80412b');
    for(const [a,b,j,l] of [[-25,-41,22,0],[-25,0,22,-41],[-26,-44,-26,1],[24,-44,24,1],[-27,-44,25,-44]])
      line(a,b,j,l,4,'#ffda91');
    for(const [u,v] of [[-10,-88],[78,-42],[105,-42]]){
      rect(u-2,v-2,19,21,'#fee5a1');rect(u,v,15,17,'#424840');rect(u+6,v,3,17,'#efbc74');
    }
    c.restore();
  }
  barn(230,220,.84);
  for(let i=0;i<300;i++){
    const x=between(0,1000),y=between(228,501);
    const col=pick(['#c9d659','#498246','#89aa32','#edc35a','#4a8446']);
    line(x,y,x-2,y-between(3,8),2,col);
    if(i%5===0)dot(x,y-6,3,2,pick(['#fff1b2','#e97633']));
  }
  hill('#ddac5d','-10 500L405 500Q471 410 458 284Q422 256 229 222L260 222Q436 243 492 271L532 277Q537 401 629 500L1010 500');
  hill('#f6ca79','-10 500L421 500Q482 402 477 279Q407 251 229 222L249 222Q420 243 480 271L518 277Q546 406 613 500L1010 500');
  for(let i=0;i<20;i++){
    const y=between(297,500),x=between(499-(y-232)*.21,499+(y-232)*.21);
    dot(x,y,between(2,7),2,'#d29b58');
  }
  function fence(x,last){
    for(const h of [245,258]){
      rect(x,h,last-x,7,'#8c5332');rect(x,h,last-x,3,'#f0c17a');
    }
    for(let i=x;i<=last;i+=55){
      rect(i,232,10,39,'#8c5332');rect(i,232,6,35,'#cb873e');rect(i-1,231,12,4,'#ffcd7e');
    }
  }
  fence(-10,430);fence(554,1010);
  function plot(side,mode){
    seed=631+88*side;
    const at=(u,v)=>[(side?551:116)+u*(315+v*98)+(side?34:-95)*v,285+v*186];
    const tile=(a,b,d,e,color)=>poly([at(a,b),at(d,b),at(d,e),at(a,e)],color);
    tile(0,0,1,1.06,'#634425');
    tile(0,0,1,1,mode===undefined?'#7a9737':'#b56733');
    tile(.014,.024,.986,.966,mode===undefined?'#91b43d':mode===2?'#744638':'#99532d');
    if(mode===undefined){
      for(let i=0;i<278;i++){
        const [x,y]=at(between(.04,.96),between(.08,.94));
        line(x,y,x+between(-4,4),y-between(5,15),3,pick(['#61913a','#b8ca4c','#d9d56e']));
        if(i%8===0)dot(x,y-8,4,3,pick(['#fff1c4','#ffb337']));
      }
      const [u,v]=at(.5,.4);rect(u-5,v-12,10,42,'#72472b');rect(u-27,v-22,54,33,'#5f4126');rect(u-27,v-25,54,33,'#e7ab58');
      rect(u-3,v-21,6,11,'#634329');rect(u-6,v-20,12,4,'#634329');rect(u-10,v-12,20,14,'#634329');rect(u-3,v-9,6,7,'#ffda7a');
      return;
    }
    for(let j=0;j<5;j++){
      const v=.11+j*.177;
      tile(.04,v,.96,v+.08,mode===2?'#805441':'#b96d39');
      tile(.04,v+.08,.96,v+.114,mode===2?'#58392e':'#773c21');
      for(let i=0;i<14;i++){
        const [x,y]=at(.075+.064*i,v+between(.028,.08));
        dot(x,y,10,3,'#623e2c8a');
        if(mode===0){dot(x-2,y-3,4,2,pick(['#d28945','#db8548']));continue}
        if(mode===1||mode===2){
          line(x,y,x,y-11,3,'#649036');
          dot(x-5,y-12,8,4,'#92bd3e',.6);dot(x+6,y-16,10,4,'#bed652',-.7);
          if(mode===2)dot(x+12,y+3,7,2,'#96c8b4');
          continue;
        }
        for(let n=-1;n<=1;n++){
          const h=between(23,43),tip=x+n*6;
          line(x,y,tip,y-h,2,'#ffd660');
          line(x,y-1,x+n*12,y-18,2.4,'#f3a832');
          dot(tip,y-h,4,11,pick(['#ffe475','#ffca40','#ffb433']),n*.23);
          dot(tip-1,y-h-2,1.6,8,'#fff2a7',n*.23);
        }
      }
    }
  }
  plot(0,state.fields[0]);plot(1,state.fields[1]);
  for(let i=0;i<260;i++){
    const x=between(0,1000),y=between(493,523);
    line(x,y,x+between(-13,13),y-between(9,25),4,pick(['#85ac36','#336c3e','#598f37']));
    if(i%9===0)dot(x,y-16,5,4,pick(['#ffd967','#ffefb9','#f6782d']));
  }
  if(rain){
    rect(0,0,1000,500,'#32699434');
    for(let i=0;i<145;i++){
      const x=random()*1000,y=random()*500;
      line(x,y,x-5,y+11,1.6,'#f3fffa96');
    }
  }
};
