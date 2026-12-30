// Original vector scenes. Gameplay is supplied by the adapters, never by the renderer.
(function(root){
  'use strict';
  const W=1000,H=520,PI=Math.PI;
  let c;
  const ink='#14223e',frost='#fff6dc',gold='#ffcb57',mint='#67ffe1';
  function local(x,y,s,fn,rot=0){
    c.save();c.translate(x,y);c.scale(s,s);if(rot)c.rotate(rot);fn();c.restore();
  }
  function fill(color){if(color){c.fillStyle=color;c.fill()}}
  function line(points,color,width=2,closed=false,body=null){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    if(closed)c.closePath();
    fill(body);
    if(color){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  }
  const poly=(points,color,edge,w=1)=>line(points,edge,w,true,color);
  function box(x,y,w,h,color,r=0,edge=null){
    c.beginPath();c.roundRect(x,y,w,h,r);fill(color);
    if(edge){c.lineWidth=2;c.strokeStyle=edge;c.stroke()}
  }
  function ellipse(x,y,rx,ry,color,edge=null,w=2,rot=0){
    c.beginPath();c.ellipse(x,y,rx,ry,rot,0,PI*2);fill(color);
    if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
  }
  function path(d,color,edge=null,w=2){
    const p=new Path2D(d);
    if(color){c.fillStyle=color;c.fill(p)}
    if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p)}
  }
  function text(s,x,y,size,col=frost,align='center'){
    c.fillStyle=col;c.textAlign=align;c.font='800 '+size+'px "Segoe UI", "Microsoft YaHei", sans-serif';c.fillText(s,x,y);
  }
  function shades(g,colors){colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
  const sky=(...colors)=>shades(c.createLinearGradient(0,0,0,H),colors);
  function glow(x,y,r,...colors) {
    const g=shades(c.createRadialGradient(x,y,0,x,y,r),colors);
    ellipse(x,y,r,r,g);
  }
  function rand(i){const n=Math.sin(i*71.361+172.4)*9163.527;return n-Math.floor(n)}
  function spark(x,y,r,color){
    poly([x,y-r,x+r*.23,y-r*.2,x+r*.76,y,x+r*.19,y+r*.19,x,y+r,x-r*.21,y+r*.22,x-r*.76,y,x-r*.21,y-r*.16],color);
  }
  function stars(seed,num,top=H){
    for(let i=1;i<=num;i++){
      const x=rand(seed+i)*W,y=rand(seed+i+90)*top;
      if(i%19===0)spark(x,y,rand(i)*6+2,'#fffbdaca');
      else box(x,y,rand(i)*2.7+.5,1.9,'#fff5e492');
    }
  }
  function cloud(x,y,s,col){
    local(x,y,s,()=>{
      path('M-148 10Q-109 3-91 4Q-82-7-68-4Q-41-42-10-23Q24-90 58-29Q85-32 87-9Q121-11 119 3L181 9Q84 16-110 12Z',col);
      box(-70,21,175,4,col,2);box(117,19,40,3,col,1);box(-101,29,48,3,col,2);
    });
  }
  function pine(x,y,size,a,b){
    local(x,y,size,()=>{
      line([0,0,0,-81],a,6);
      for(let i=0;i<4;i++){
        const j=-(i*19+5),d=27-i*4;
        poly([-d,j,-8,j-18,-d*.72,j-16,0,j-48,d*.86,j-16,10,j-16,d,j,5,j-5],a);
        poly([0,j-48,d*.86,j-16,8,j-20,d,j,0,j-13],b);
      }
    });
  }
  function tower(x,y,scale){
    local(x,y,scale,()=>{
      for(const [xx,h,r] of [[40,60,13],[-38,78,14],[-9,116,17],[20,89,12]]){
        box(xx-r,-h,2*r,h,'#708bad');
        box(xx+1,-h,r,h,'#546e99');
        poly([xx-r-5,-h,xx,-h-2.2*r,xx+r+5,-h],'#475987');
        box(xx-6,-h+10,4,13,'#ffe8a9',2);
        line([xx,-h-r*2,xx,-h-r*2-16],'#515377',2);
        poly([xx,-h-r*2-16,xx+21,-h-r*2-11,xx,-h-r*2-7],'#e86f53');
      }
    });
  }
  function cliff(x,w,n,t){
    local(x,392,1,()=>{
      const rock='#243b52';
      box(0,3,w,178,rock);
      for(let j=0;j<w;j+=28){
        const k=n*19+j+1,d=Math.min(w-j,31),h=27+rand(k)*73;
        poly([j,0,j+d,0,j+d,h*.7,j+d*.45,h,j,h*.73],rand(k+17)>.6?'#3b5262':'#34495c');
        poly([j,2,j+d*.4,13,j+d*.18,h*.7,j,h*.76],'#4a6972');
        if(j+d<w)poly([j+d*.4,h+9,j+d,h*.71,j+d*.65,148,j+2,173],'#1b3048');
      }
      for(let j=0;j<w;j+=19){
        const k=n*238+j;
        const d=Math.min(19,w-j);
        const h=12+rand(k)*15;
        poly([j,0,j+d,0,j+d,h,j+d*.6,h+3,j+d*.44,h-6,j+d*.08,h],'#287365');
        poly([j,2,j+d,0,j+d,8,j+d*.2,h*.7],'#73b64d');
        if(rand(k)>.43){
          const stem=7+rand(k+2)*16;
          line([j+4,0,j+2,-stem*.66,j+7,-stem],'#7ba94f',2.5);
          ellipse(j+5,-stem,3.3,2.8,rand(k+9)>.5?'#fff1aa':'#ffa45e');
        }
        if(rand(k+7)>.64) {
          const x=j+d/2;
          const len=30+rand(k+8)*58;
          line([x,5,x+3,32,x,len],'#22685d',2);
          for(let i=15;i<len;i+=11)ellipse(x+(i%2?4:-3),i,3,6,'#3c9070',null,0,i%2?-.63:.63);
        }
      }
      box(-2,-4,w+4,11,'#8fd759',4);
      box(0,-4,w,4,'#ffe58f',2);
      const pole=w-18;
      if(n<2){
        line([pole,0,pole,-76],'#402e4b',4);
        ellipse(pole,-76,4,4,gold);
        path('M'+pole+' -74 q15 -3 26 2t24 '+Math.sin(t*.22)*6+' l-11 11 8 9 q-14 2 -24 -2 t-23 0z','#f55639');
        line([pole+9,-68,pole+16,-61,pole+9,-55],frost,3);
      }else{
        box(223,-86,80,86,'#7f4645',3);poly([210,-85,262,-128,317,-85],'#a03529');
        box(243,-61,23,61,'#643b39',4);box(273,-59,22,27,'#fff092',2);
      }
    });
  }
  function courier(x,y,t,v,fall,ghost){
    local(x,y,1.08,()=>{
      if(ghost){c.globalAlpha=.46;c.filter='brightness(2) saturate(.3)'}
      const run=Math.sin(t*.61),swing=v?Math.min(1,Math.abs(v)/7):run;
      local(-15,-18,1,()=>{
        path('M2 4C-21 9-47-2-50-31C-27-25-22-35-2-11Z','#e76929',ink,3);
        path('M-29-13L-41-10L-48-27L-26-24L-32-21Z','#fff0c3');
      },swing*.15);
      for(const dir of [-1,1])local(dir*6,-17,1,()=>{
        path('M-5-3L4-4L6 10L11 13L10 17L-6 17Z','#293454',ink,3);
        box(-5,11,16,5,'#4f4664',1);
      },dir*(v?.65:run*.79));
      path('M-14-34L12-35L17-12Q-1-6-17-14Z','#ffa143',ink,3);
      box(-22,-33,17,20,'#b15a34',4,ink);
      box(-22,-30,16,4,'#eba949',1);
      local(1,-45,1,()=>{
        path('M-22 6L-20-28L-5-16Q3-19 9-16L21-31L23 0L29 3Q24 16-1 15Q-16 15-25 8Z','#ff8734',ink,3);
        poly([-18,-20,-8,-13,-16,-10],'#e2592c');poly([18,-23,19,-12,13,-14],'#e2592c');
        path('M-19 5Q-8-6 3 4Q14-2 25 4Q19 17-2 13Z','#fff0cc');
        if(fall)line([7,-7,14,-1,8,3],ink,3);
        else ellipse(12,-4,2.8,5.2,ink);
        ellipse(24,3,4,3.3,ink);
        ellipse(4,0,4,2,'#ea6631');
      },Math.max(-.22,Math.min(.31,-v*.025)));
      path('M12 -34Q1-29-17-37Q-33 '+(-47-run*3)+'-47 -40L-39 -36L-47 -31Q-31-36-13-27Q4-20 12-28Z','#ec3b38','#9e2b30',1.7);
      box(-7,-24,16,9,'#f3964e',4,ink);
    },fall?.73:0);
  }
  function jump(g,s,u,ghost){
    const t=s.t,scroll=t*8.6-350;
    c.fillStyle=sky('#377ba8','#84c3d2','#fae3ac','#f8b47f','#7893af');c.fillRect(0,0,W,H);
    const sun=694-scroll*.071;
    glow(sun,158,194,'#fff5a8','#fff5ae57','#fff7cc00');
    ellipse(sun,158,62,62,'#fff2bd');
    cloud(238-scroll*.12,155,.97,'#fff9e186');
    cloud(788-scroll*.12,193,.7,'#fff4cde0');
    cloud(473-scroll*.1,90,.48,'#fff9e05e');
    for(let i=-1;i<11;i++){
      const x=i*145-scroll*.14,h=100+rand(38+i)*129;
      poly([x-154,351,x,351-h,x+59,276,x+82,258,x+182,362],'#91a5bf');
      poly([x-154,351,x,351-h,x-25,293,x-93,341],'#bfc6ce');
      poly([x-43,351-h*.71,x,351-h,x+24,351-h*.68,x-10,351-h*.79,x-8,351-h*.88],'#f5e7d4');
    }
    cloud(187-scroll*.1,280,1.15,'#ffeabd');
    cloud(904-scroll*.16,286,1.36,'#ffefd3');
    const isle=871-scroll*.21;
    local(isle,250,1,()=>{
      poly([-95,19,-62,-3,39,-9,69,3,127,41,80,92,-87,99,-122,37],'#8295ac');
      poly([-95,19,-62,-3,-18,0,-25,58,-95,64,-122,39],'#a9adb6');
      line([-83,8,-43,-2,37,-6,68,3],'#91a9a3',8);
    });
    tower(isle,249,1);
    cloud(isle+56,275,.61,'#ffeaca');
    for(let i=-1;i<11;i++){
      const x=i*168-scroll*.21,y=288+rand(i+21)*76;
      poly([x-150,y+72,x-41,y+8,x+64,y-24,x+118,y+39,x+180,396,x+182,528,x-162,528],'#547fa2');
      for(let j=0;j<8;j++)pine(x+j*16-36,y+11-j*1.7,.17+rand(i*13+j+123)*.29,'#457294','#507f9c');
    }
    const mist=shades(c.createLinearGradient(0,265,0,520),['#d0e2de00','#bad4d3aa','#e4ebde']);
    box(0,250,W,286,mist);
    for(let i=0;i<8;i++){
      const x=i*245-161-scroll*.42,y=366+rand(100+i)*40;
      poly([x-83,y+102,x-12,y+7,x+42,y,x+106,y+116],'#2a626e');
      for(let j=0;j<7;j++)pine(x+j*11-20,y+16,.48+rand(i+j+100)*.64,'#27636d','#31847a');
    }
    for(let i=0;i<4;i++){
      const x=550+31*i-scroll*.22,y=122+14*Math.sin(5+i+.03*t);
      path('M'+x+' '+y+' q5 -2 10 3 q3 -6 9 -6',null,'#4a6d82',2.2);
    }
    for(const [i,[a,b]] of g.platforms.entries()){
      const x=a*8.6-scroll,w=(b-a)*8.6;
      if(x>1030||x+w< -60)continue;
      if(i!==1)pine(x+50,393,1.53,'#194453','#24675e');
      if(i===1){
        pine(x+192,393,1.22,'#20575c','#32826f');
        pine(x+224,393,.87,'#174653','#29615c');
      }
      cliff(x,w,i,t);
    }
    const rx=g.roof[0]*8.6-scroll,ry=392-g.roof[2]*1.42-65;
    if(rx<1020 && rx> -200){
      for(let j=0;j<3;j++){
        const x=rx+43*j;
        box(x,ry-28,41,28,'#33445a',3);
        box(x,ry-28,41,8,'#5b7381',2);
        poly([x+2,ry,x+20,ry+10,x+38,ry],'#ef6d4c');
      }
      line([rx,ry-31,rx+129,ry-31],'#ffc26d',5);
    }
    if(ghost && (ghost.y!==s.y||ghost.t!==t))courier(ghost.t*8.6-scroll,392-ghost.y*1.42,ghost.t,ghost.v,ghost.fall,true);
    if(s.ground)ellipse(350,391,32,4,'#132a42a0');
    for(let i=0;i<12;i++){
      const k=rand(i+2);
      spark(300-k*89,354-s.y*1.42+rand(i+11)*41-16,2+k*4,'#fffbd08f');
    }
    courier(350,392-s.y*1.42,t,s.v,s.fall,false);
    for(let i=0;i<9;i++){
      const x=(i*176-scroll*.6+3000)%1200-64;
      ellipse(x,513+rand(i+33)*22,85,33,'#173948');
      pine(x,543,rand(78+i)*.6,'#173948','#1c4b50');
    }
  }


  function spacecraft(x,y,dir,t){
    local(x,y,1,()=>{
      glow(0,25,65,'#91e8ff','#60adff00');
      for(const d of [-1,1]){
        path('M'+(d*13)+' 16 l-4 12 6 '+(24+Math.sin(t*.4)*9)+' 6 -27 -3 -9Z','#81efff');
        c.save();c.scale(d,1);
        poly([5,-18,39,10,52,1,57,31,27,21,11,25,-3,18],'#7391bd','#0c1646',3);
        poly([30,8,50,12,50,20,30,16],'#ff8d45');
        poly([6,-18,44,12,22,8,5,-5],'#e2f6fa');
        box(9,14,12,15,'#305081',2,'#101a45');
        box(10,25,10,5,mint,2);
        c.restore();
      }
      poly([0,-49,14,-8,10,16,0,26,-10,16,-14,-8],'#d5eff2','#142452',3);
      poly([0,-46,14,-8,10,16,0,26],'#88a7d9');
      poly([0,-20,7,1,0,8,-7,1],'#4cddff','#203661',3);
      line([0,10,0,20],'#ef684a',4);
    },dir*.11);
  }
  const laneX=k=>215+k*285;
  function orbit(g,s,u){
    c.fillStyle=sky('#0c1538','#322263','#963971','#ed8474','#332152');c.fillRect(0,0,W,H);
    glow(594,197,419,'#f6847f7a','#f76b6500');
    stars(7,197,320);
    local(757,147,1,()=>{
      ellipse(0,0,200,36,null,'#ffcd8c9e',7);
      ellipse(0,0,177,29,null,'#ffcd8c8c',12);
      ellipse(0,0,104,104,shades(c.createLinearGradient(-40,-100,34,100),['#ffe8a7','#fb8277','#a8487d','#522c69']));
      c.save();c.clip();
      for(let i=0;i<9;i++)ellipse(20,-112+i*25,162,rand(i+7)*6+5,'#65559831');
      ellipse(36,42,106,122,'#2e145860');
      c.restore();
      path('M-185 11 C-111 49 126 44 184 12',null,'#ffcd8cbe',7);
      path('M-167 4 C-102 39 98 38 172 6',null,'#ffd89d97',10);
    },-.31);
    for(let i=0;i<8;i++){
      const x=rand(i+4)*1000,y=rand(i+131)*165;
      line([x,y,x-74,y+33],'#fff7d374',1.2);
      ellipse(x-74,y+33,2,2,'#fff5da');
    }
    ellipse(489,877,878,593,'#261943','#ffbc90',8);
    ellipse(489,906,877,611,'#191638','#da7459a6',7);
    for(let i=0;i<134;i++) {
      const x=rand(i+21)*1020;
      box(x,315+Math.pow((x-484)/46,2)+rand(i+8)*108,rand(i+4)*22,3,'#fa95704b');
    }
    for(let lane=0;lane<3;lane++) {
      const x=laneX(lane),dx=lane-1;
      poly([x+28*dx-117,520,x-61*dx-52,111,x-61*dx+52,111,x+28*dx+117,520],'#180d33a1');
      c.setLineDash([5,10]);line([x-45*dx,124,x,398],'#efa9d374',2);c.setLineDash([]);
      line([x-112,500,x-61*dx-54,112],'#ffffff27',2);
      line([x+112,500,x-61*dx+54,112],'#ffffff27',2);
      box(x-24,362,48,32,s.lane===lane?'#3889afad':'#492e59cd',10,'#6f6c9c');
      text(lane+1,x,385,19);
    }
    for(const w of s.waves){
      const remain=w.at-s.t;
      if(remain>39||remain<0)continue;
      const x=laneX(w.lane),y=343-remain*5.95;
      if (w.hit) {
        if(s.t-w.hit<9){
          glow(x,y,55,'#fff5c7','#ff835688','#ff5b4100');
          for(let j=0;j<9;j++)spark(x+Math.sin(j*3)*37,y+Math.cos(j*3)*36,rand(j)*9+3,'#ffeda4');
        }
        continue;
      }
      local(x,y,.78+Math.max(0,31-remain)*.01,()=>{
        const hue=['#ff6951','#ffbc5d','#ff598d'][w.kind];
        glow(0,0,52,hue+'90',hue+'00');
        poly([-36,23,-42,-22,-18,-11,0,-32,18,-11,42,-22,36,23,18,15,0,33,-18,15],'#3e2257','#ffbaa1',3);
        poly([-32,11,-24,-9,0,-14,26,-9,31,12,0,21],hue);
        box(-19,-5,38,16,'#46225e',8);
        box(-10,0,20,6,'#ffe6ae',3);
        line([-33,-5,-45,-32,0,-16,47,-32,35,-5],hue,4);
      },Math.sin(w.at+s.t*.08)*.11);
    }
    for(const b of s.shots){
      const x=laneX(b.lane),y=406-(s.t-b.t)*20;
      glow(x,y,35,'#9aedff','#1961ff00');box(x-3,y,6,35,'#edfff9',3);
    }
    spacecraft(laneX(s.lane),425,s.lane-1,s.t);
    box(40,458,153,14,'#171839',6,'#496286');box(43,461,147*s.charge/100,8,mint,4);
    for(let i=0;i<3;i++)poly([829+i*32,452,852+i*32,452,846+i*32,473,823+i*32,473],i<s.hp?'#ff825e':'#4b4363');
    box(856,102,96,39,'#191738b0',12);
    text(String(s.hits)+' / 8',905,131,24);
  }
  function knight(t){
    const steel='#617cb1',bright='#9ee8e9';
    ellipse(0,2,108,14,'#101834a5');
    path('M-18-119Q-55-76-95-57L-76-54L-117-15Q-76-11-43-31L-52-12Q-12-15 23-83Z','#97345f','#271942',4);
    path('M-26-105Q-76-51-110-64Q-60-24-16-65Z','#f26156');
    for(const k of [-1,1]){
      local(22*k,-53,1,()=>{
        poly([-13,-16,16,-22,13,26,29,37,28,47,-19,47,-19,13],'#38335a','#171634',4);
        poly([-15,-4,5,1,-5,36,-15,37],steel);
        box(-16,26,32,7,'#936a60',2);
      },k*-.24);
    }
    poly([-36,-108,-21,-135,31,-123,41,-76,28,-49,-18,-45,-43,-83],steel,'#1d173c',4);
    poly([-36,-109,37,-104,33,-87,-37,-75],'#b24562');
    poly([-9,-80,21,-86,17,-53,-8,-51],'#302650');
    local(45,-77,1,()=>{
      poly([-6,6,-12,-91,-2,-128,11,-90,7,4],bright,'#122354',3);
      poly([-4,-20,-4,-91,0,-122,9,-88,6,-20],'#fcffff');
      line([-2,-7,0,-108],'#44bbdf',3);
      box(-28,-12,54,9,'#f9b85b',3,'#512857');box(-6,-4,12,28,'#44395f',2);
      ellipse(0,11,12,12,steel,ink);
    },t?1.14:.55);
    path('M-21-136Q-87-136-85-212Q-60-193-37-197Q2-198 0-161Z','#ff754f','#332145',4);
    path('M-43-132Q-48-185 0-183Q39-181 38-143L25-123L-14-116Z','#6282af','#151634',4);
    path('M-32-151Q8-183 42-149L38-160L19-179Q-29-193-32-151Z','#b2ecee');
    poly([-8,-151,39,-148,32,-135,39,-125,14,-111,-10,-129],'#292344','#101534',3);
    line([2,-140,28,-137],mint,5);
    poly([-42,-112,-7,-88,-19,-38,-46,-27,-74,-61,-78,-99],'#74557e','#ffbb66',5);
    poly([-45,-96,-27,-75,-47,-45,-63,-76],gold);
    poly([-45,-87,-37,-74,-47,-57,-54,-74],'#a74a57');
  }
  function briar(hp){
    ellipse(0,0,114,15,'#170f389c');
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      path('M0-12Q43-138 8-209Q76-223 125-246Q104-184 88-156L124-168L99-121L133-140L93-72L100-88L79-32Z','#34204a','#b34d85',4);
      poly([21,-195,109,-224,66,-172,91,-176,48,-125],'#7e346c');
      poly([14,-114,47,-128,92,-85,80,-37,97,-6,53,-8,34,-56,12,-44],'#502b5e','#221638',5);
      poly([78,-101,60,-87,76,-66,48,-82,55,-103],'#b35272');
      path('M15-188Q72-218 80-249Q89-177 36-146Z','#ffb369','#49214c',5);
      c.restore();
    }
    poly([-57,-124,-33,-166,0,-150,41,-164,55,-117,45,-44,19,-22,0,-36,-32,-26,-44,-69],'#55255b','#281439',5);
    poly([-32,-117,0,-104,38,-118,27,-79,0,-53,-26,-79],'#9f3e67');
    glow(0,-90,50,'#ff784ab3','#fb406a00');
    poly([0,-111,14,-91,0,-68,-14,-91],'#ffce72');
    poly([-47,-191,0,-211,46,-187,43,-146,19,-120,-23,-121,-43,-142],'#7d315d','#331538',5);
    poly([-46,-185,0,-202,42,-183,0,-171],'#e56974');
    poly([-46,-164,0,-151,44,-167,23,-136,0,-122,-27,-141],'#32153b');
    line([-34,-158,-7,-149],'#ffc354',6);line([9,-149,34,-158],'#ffc354',6);
    spark(0,-182,14,'#ffdb79');
    if(!hp)ellipse(0,-117,167,144,'#27103988');
  }


  function duel(g,s,u,cover){
    c.fillStyle=sky('#151934','#372756','#9f4983','#f68c6a','#34244e');c.fillRect(0,0,W,H);
    glow(488,204,350,'#ffd78b','#ff946055','#cf345700');
    ellipse(500,221,117,117,'#ffe49b');ellipse(516,209,102,102,'#58265d');
    stars(629,123,279);
    for(let i=-1;i<14;i++){
      const x=i*90,y=340-rand(i+19)*97;
      poly([x-70,400,x-50,y-14,x-26,y,x+8,y-49,x+54,y+18,x+102,395],'#622955');
      tower(x,y,.55);
    }
    for(const side of [-1,1]){
      c.save();c.translate(500,0);c.scale(side,1);
      for(let j=0;j<3;j++){
        const x=115+j*154;
        path('M'+x+' 290V136q0-97 123-162h451v42h-420q-116 59-116 132V290Z','#291d47');
        box(x-15,142,69,17,'#422858',2,'#754064');
        box(x-10,331,57,69,'#312049');box(x,159,36,185,'#422657');
        box(x+6,159,4,170,'#754366');box(x+12,159,5,170,'#573561');
        for(let i=0;i<7;i++) {
          const k=x+3+rand(i*x)*45;
          line([k,69,k,88+rand(i+173)*66],'#301f4d',4);
        }
      }
      c.restore();
    }
    box(0,364,1000,156,'#261936');
    for(let i=0;i<10;i++){
      const x=i*106-17;
      poly([x,371,x+95,371,x+132,401,x-26,402],'#835376','#513154',3);
      box(x,404,99,30,'#42274d',2);
    }
    line([0,371,1000,371],'#f5a070',4);
    for(let i=0;i<50;i++)spark(rand(i+135)*1000,130+rand(i+56)*234,rand(i+64)*4,'#ffd677');
    local(269+(s.move==='slash'&&!s.spentTurn?35:0),377,1.18,()=>knight(s.move==='slash'&&!s.spentTurn));
    local(735,377,1.06,()=>briar(s.enemy));
    if(cover)return;
    for(const [x,value,total,col] of [[149,s.hp,14,mint],[620,s.enemy,15,'#ff7967']]){
      box(x,100,229,25,'#1b1939',8,'#b17483');box(x+5,105,(219*value)/total,15,col,4);
      text(value+' / '+total,x+114,95,20);
    }
    for(let i=0;i<4;i++){
      const x=201+i*35;
      poly([x,139,x+13,152,x,165,x-13,152],i<s.energy?'#68e9fb':'#321f45','#86bed7',2);
    }
    const next=s.swings[s.t%6];
    if(s.hp&&s.enemy){
      box(454,190,92,70,'#2e1d3c',12,'#ffc082');
      text(u?'下次攻击':'Incoming',500,214,15,'#ffc082');
      text(next,500,248,31);
    }
    const cards=u?['斩击','格挡','治疗']:['Slash','Guard','Mend'];
    const values=['−'+s.damage,'+'+5,'+'+5];
    for(let i=0;i<3;i++){
      const x=184+i*217,hi=['slash','guard','mend'][i]===s.move;
      const col=['#ffab7b','#98caff','#78e9c7'][i];
      box(x,417,198,78,hi?'#453453':'#281e3c',12,hi?'#ffe09f':'#71577e');
      if(i===0)poly([x+23,472,x+26,450,x+54,431,x+40,464],col);
      if(i===1)poly([x+18,440,x+39,432,x+57,440,x+53,462,x+38,478,x+24,464],col);
      if(i===2){box(x+31,436,15,43,col,4);box(x+17,450,43,15,col,4)}
      text(cards[i],x+76,464,22,frost,'left');
      text(values[i],x+181,464,20,col,'right');
    }
    if(s.spentTurn){box(403,296,194,44,'#381632',8);text(u?'能量不足':'Not enough energy',500,325,18,'#ff9479')}
  }
  const cell=(i,j)=>[220+70*i,90+65*j];
  function prism(g,s,u,cover){
    c.fillStyle=sky('#092a42','#196676','#1a8681','#104958');c.fillRect(0,0,W,H);
    glow(481,195,513,'#5cd4a955','#2aaa9300');
    for(let i=0;i<180;i++){
      const x=rand(i+25)*W,y=rand(i+135)*H;
      line([x,y,x+rand(i+22)*69,y],'#7ddbbb39',rand(i)*3+1);
      if(i%14===0)spark(x,y,9,'#94f7dc89');
    }
    for(let i=0;i<16;i++){
      const x=rand(442+i)*150+(i%2?840:-25),y=rand(421+i)*475+45;
      local(x,y,.4+rand(i+55)*.74,()=>{
        ellipse(0,22,50,15,'#001d409e');
        path('M0 0 L-42-8C-46-45 32-52 51-11C70 41-41 48-42 2Z','#438d6a','#79bd76',3);
        if(i%3===0){
          for(const dir of [-1,1]){
            c.save();c.scale(dir,1);
            poly([0,6,2,-20,28,-23,18,1,0,10],'#ffc99d');
            c.restore();
          }
          poly([0,-34,10,-14,0,6,-10,-14],'#fff4d2');
        }
      });
    }
    box(165,52,670,425,'#0c2b40',24,'#2a535a');
    box(171,45,658,414,'#284b58',19,'#d99f5f');
    box(182,54,636,397,'#102e45',12,'#f6dc94');
    for(let i=0;i<9;i++)for(let j=0;j<6;j++){
      const [x,y]=cell(i,j);
      box(x-33,y-30,66,61,(i+j)%2?'#174559':'#1b4b5c',8);
      line([x-25,y-24,x+25,y-24],'#37747b',2);
      ellipse(x,y,3,3,'#68aca84d');
      if((i+j*5)%9===3)poly([x-9,y,x,y-9,x+9,y,x,y+9],null,'#58a39755',2);
    }
    const ray=s.ray.map(([a,b])=>cell(a,b)).flat();
    c.save();c.shadowColor='#ffe375';c.shadowBlur=12;
    line(ray,'#ffbd4075',15);line(ray,'#fff09a',6);line(ray,'#fffde7',2);c.restore();
    for(const k of [-1,9]){
      const [x,y]=cell(k,4),on=k===-1||s.lit;
      const col=on?gold:'#59818e';
      glow(x,y,82,on?'#ffed7791':'#003846','#389c9000');
      poly([x-38,y,x,y-44,x+38,y,x,y+44],'#164457',col,4);
      poly([x-20,y,x,y-24,x+20,y,x,y+24],col);
      if(on)spark(x,y,16,frost);
    }
    for(const [n,pt] of g.mirrors.entries()){
      const [x,y]=cell(...pt),col=n===1&&s.peak>17?'#ff826d':'#ffca71';
      ellipse(x,y+2,37,37,'#092737',col,3);
      ellipse(x,y,30,30,'#20536a','#5597a4');
      local(x,y,1,()=>{
        box(-36,-7,72,14,'#d7f9e7',5,'#9b6e55');
        box(-27,-5,54,5,mint,2);
        ellipse(-30,0,6,6,col);ellipse(30,0,6,6,col);
      },s.modes[n]?.75:-.75);
      if(cover)continue;
      ellipse(x+30,y-26,15,15,col,ink);
      text(n+1,x+30,y-20,17,ink);
    }
    if(cover)return;
    box(285,467,430,42,'#102739d1',9);
    text((u?'峰值 ':'Peak ')+s.peak+' / 17',398,495,21,s.peak>17?'#ffa08b':mint);
    text((u?'出口 ':'Exit ')+s.power+' / 2',601,495,21,s.lit?mint:'#ffda8e');
  }
  function draw(canvas,game,state,zh,reference,cover=false) {
    c=canvas.getContext('2d');
    c.save();
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    c.lineJoin='round';c.lineCap='round';
    ({jump,orbit,duel,prism})[game.id](game,state,zh,game.id==='jump'?reference:cover);
    c.restore();
  }
  root.Paint={draw};
})(globalThis);
