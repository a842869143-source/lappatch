// Hand-drawn scene. Fixed simulation coordinates, interpolated display only.
// The far coast and islands are cached at the canvas's output resolution.
(function (G) {
  'use strict';
  const W=1000,H=600,PI=Math.PI,TAU=2*PI;
  const sea='#082036', foam='#66dacf', brass='#ffd777';
  function paint(ctx){
    function path(d,fill,stroke,width=1){
      const p=typeof d==='string'?new Path2D(d):d;
      if(fill){ctx.fillStyle=fill;ctx.fill(p)}
      if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke(p)}
    }
    function line(d,color,width=1){path(d,null,color,width)}
    function oval(x,y,w,h,fill,stroke,weight=1,rotation=0){
      const p=new Path2D();p.ellipse(x,y,w,h,rotation,0,TAU);
      path(p,fill,stroke,weight);
    }
    function box(x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)}
    function shade(top,bottom,stops){
      const grad=ctx.createLinearGradient(0,top,0,bottom);
      stops.forEach(([p,col])=>grad.addColorStop(p,col));return grad;
    }
    function glow(x,y,r,col){
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
      box(x-r,y-r,r*2,r*2,g);
    }
    function at(x,y,s,draw){
      ctx.save();ctx.translate(x,y);ctx.scale(s,s);draw();ctx.restore();
    }
    return {path,line,oval,box,shade,glow,at};
  }
  function coast(canvas){
    const c=canvas.getContext('2d'),{path,line,oval,box,shade,glow,at}=paint(c);
    c.scale(canvas.width/W,canvas.height/H);c.lineJoin='round';c.lineCap='round';
    let seed=11973;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    function pine(x,y,h,sunlit=true){
      at(x,y,h/52,()=>{
        box(-2,-20,4,20,'#0b182d');
        path('M0-54L12-27H8L17-12H12L21-3H-20L-11-13H-15L-6-28H-10Z','#0b2036');
        if(sunlit)path('M0-54L11-28H7L16-13H11L19-5L5-9L2-24L-2-29Z','#225665');
      });
    }
    function shack(x,y,s,roof='#994459'){
      at(x,y,s,()=>{
        path('M-12 0V-23L0-39L13-24V0Z','#e0a87a','#182637',1.5);
        path('M13-24H38V-2L13 0Z','#514064');
        path('M-17-21L0-44L29-44L46-22L13-20L0-35L-11-21Z',roof,'#192b45',2);
        line('M-17-21L0-44H28L43-24M0-43L13-21','#ff9764',2);
        box(-5,-11,9,11,'#533549');box(-2,-26,5,7,'#fff1a6');
        for(let i=0;i<3;i++)box(16+7*i,-16,3,7,i===1?'#f19d49':'#ffd564');
        glow(23,-12,13,'#ffa42360');
      });
    }
    function isle(x,y,k){
      at(x,y,k,()=>{
        oval(0,12,81,34,'#06192ba8');
        oval(0,8,75,29,'#2ea0a4','#87dbc8',1.8);
        path('M-68-4L-51-22L-24-27L17-31L47-23L66-10L64 14L33 27L-22 29L-63 14Z','#142c43');
        path('M-67-5L-39 7L-31 26L-62 14Z','#496783');
        path('M-39 7L-12 12L-18 29L-29 26Z','#213551');
        path('M-7 14L22 12L13 24L-12 28Z','#344866');
        path('M29 8L66-9L62 13L31 25Z','#4b4662');
        path('M-70-7L-52-23L-21-33L24-32L54-24L69-10L43 5L7 14L-32 12Z','#31686b','#0a3440',3);
        line('M-68-8L-55-19L-24-31L19-31L52-24L66-15','#7ab39a',3);
        path('M-48-6L-29-23L20-23L45-7L30 9L-30 9Z','#1c2334','#ca9163',3);
        for(let i=0;i<6;i++)line('M-26 '+(-22+i*5)+'h51','#76535b',2);
        for(const dir of [-1,1]){
          box(dir*48-3,-14,6,17,'#55374b');oval(dir*48,-13,4,2,'#ffd378');
          glow(dir*48,-13,14,'#ffb13d8c');
        }
        line('M-85 12L-69 20M27 36L57 29M59 27L72 20','#90f2d9b0',2);
      });
    }
    box(0,0,W,145,shade(0,145,[[0,'#182648'],[.43,'#4b4276'],[.8,'#cd6a87'],[1,'#ffa87b']]));
    for(let i=0;i<134;i++){
      const x=rnd()*W,y=rnd()*96;
      oval(x,y,.6+rnd(),.5+rnd(),'#ffedc8be');
      if(i%23===0)line('M'+x+' '+(y-4)+'v8m-3-4h6','#fff3cc9a',1);
    }
    glow(227,61,136,'#ffa66258');glow(227,61,73,'#ffdf8180');
    oval(227,61,34,34,'#fff1c2');oval(227,61,39,39,null,'#fffcdb50',1.4);
    path('M111 49Q134 45 165 46T256 47Q202 51 152 52ZM164 78L276 68L329 73L257 77Z','#efbdac85');
    path('M275 100Q338 73 398 85L342 90L443 95L314 101ZM653 58L757 41L825 50L713 54Z','#a5729382');
    path('M0 123L0 75L51 91L104 54L178 111L315 63L362 102L398 94L428 110L503 75L589 115L705 68L806 89L863 85L965 45L1000 79V145H0Z','#5b4c78');
    path('M104 54L136 79L114 73L92 84L99 70L78 77ZM315 63L346 90L319 81L310 92L299 80L273 90ZM705 68L764 80L713 79L686 90L698 74Z','#d58d90');
    path('M0 118L39 74L78 98L134 92L196 121L251 105L290 119L341 94L404 111L481 98L513 94L548 94L601 113L643 106L696 113L785 85L810 110L931 82L978 65L1000 68V160H0Z','#293c64');
    for(let i=0;i<250;i++){
      const x=rnd()*1000,h=5+rnd()*23;
      path('M'+x+' 134l3 -'+h+'l4 '+h,'#22375b');
    }
    box(0,131,W,H-131,shade(131,H,[[0,'#276c81'],[.22,'#197284'],[.62,'#10516a'],[1,'#123050']]));
    for(let i=0;i<69;i++){
      const y=130+rnd()*184,w=5+rnd()*(y-88)*.46;
      box(224+(rnd()-.5)*(y-69)-w/2,y,w,1+rnd()*1.5,y<165?'#f5bf998c':'#82d7d063');
    }
    for(let i=0;i<930;i++){
      const x=rnd()*W,y=131+rnd()*(H-131),w=rnd()**2*41+3;
      line('M'+x+' '+y+'q'+w/2+' 3 '+w+' 0',i%2?'#91dfcb27':'#071d3b36',1+rnd()*2);
    }
    for(let i=0;i<29;i++){
      const x=418+i*12;
      shack(x,131+rnd()*4,.19+.29*rnd(),i%2?'#723d59':'#604057');
      box(x,140+22*rnd(),1+rnd()*6,1+rnd()*3,'#ffb96891');
    }
    line('M407 136H772','#f5ad7e95',2);
    path('M0 68L99 133L100 151L80 165L57 188L30 220L35 249L0 279Z','#0a243d');
    for(let i=0;i<15;i++)pine(75*rnd(),142+rnd()*57,40+rnd()*60);
    line('M29 222L39 250L20 266L16 267M74 165L47 194','#6fc1b6',3);
    // The light station, an ochre village and the protected docks.
    oval(954,242,163,59,'#0f3043c2');oval(956,229,157,52,'#7ed8c1');
    path('M796 230L828 176L925 154L1002 141L1000 261L944 274L902 268L858 275L819 268Z','#1a2a43');
    path('M794 225L832 229L832 258L812 249ZM848 227L872 220L864 266L837 263ZM894 222L926 211L906 264L881 269Z','#4c5470');
    path('M792 225L815 187L879 166L970 142L1008 136V202L959 218L906 219L873 234L819 232Z','#386266');
    line('M806 202L826 190L950 147M810 231L846 234L909 222','#86b99d',3);
    for(let i=0;i<21;i++)pine(817+rnd()*184,182+rnd()*24,28+rnd()*50);
    shack(931,188,.95);shack(984,193,.75);shack(902,206,.7);
    for(let x=826;x<=1000;x+=35){
      line('M'+x+' 245v43','#4a3343',7);oval(x,247,7,4,'#d89659');
      box(x-4,259,8,12,'#fec66a');glow(x,267,25,'#ffab4166');
    }
    for(let x=827;x<1004;x+=13){
      path('M'+x+' 241l12 0 -2 15h-12Z',x%2?'#9c6555':'#704552','#322b43',1);
    }
    line('M819 256H1000','#df9c63',3);
    for(let i=0;i<80;i++){
      const x=824+rnd()*174,y=277+rnd()*99;
      box(x,y,rnd()*17,1+rnd()*3,y<313?'#ffbd5790':'#f2ba6d46');
    }
    at(864,216,1.05,()=>{
      oval(0,-1,47,12,'#1d2f42');
      path('M-16-103H16L30 0Q0 9-30 0Z','#f9dda7','#122842',3);
      path('M0-103L16-103L29 0L5 4Z','#948795');
      path('M-20-81Q0-76 20-81L23-60Q0-54-23-60ZM-26-38Q0-33 26-38L29-18Q0-12-29-18Z','#d8594d');
      path('M5-81L20-81L23-60L6-58ZM6-37L26-38L29-18L7-14Z','#824364');
      for(const y of [-70,-37]){box(-5,y-7,8,12,'#293049');box(-3,y-6,4,9,'#ffc577')}
      path('M-8 2V-11Q0-21 8-11V2Z','#4b3443');
      box(-21,-135,42,34,'#1b3048');box(-16,-130,32,24,'#ffffb3');
      box(-2,-130,4,24,'#dd964b');box(-28,-109,56,6,'#17243e');
      line('M-27-104v-13h54v13m-46 0v-13m38 0v13','#293249',2);
      line('M0-145V-164L18-160L1-156','#ffc262',2);
      path('M-29-134L0-156L29-134Z','#ea6c4a','#272a46',3);
      path('M0-155L27-135H6Z','#92394f');
      glow(0,-118,59,'#ffd363c9');glow(0,-118,27,'#fff0b8');
    });
    // Foreground cliffs create sheltered water. Keep the sailing line free.
    path('M0 486L94 467L137 480L234 461L347 504L401 600H0Z','#0b212f','#6db9a7',4);
    path('M0 505L88 479L109 488L174 476L275 488L285 525L360 560L361 600H0Z','#214855');
    path('M0 543L127 511L178 536L242 522L294 563L360 600H0Z','#14334a');
    for(let i=0;i<25;i++)pine(350*rnd(),518+rnd()*83,26+rnd()*77);
    shack(112,532,.84);shack(184,520,1.15);shack(254,559,.96);shack(87,604,1.32);
    for(let i=0;i<18;i++)pine(278*rnd(),574+rnd()*42,36+rnd()*92);
    path('M662 600L734 544L800 525L865 452L942 465L1000 389V600Z','#162e45','#5ab5ac',4);
    path('M680 600L780 545L827 538L856 477L939 473L1000 423V600Z','#33556a');
    for(let i=0;i<31;i++){
      const x=731+290*rnd();
      pine(x,600-(x-731)*.43+rnd()*65,47+rnd()*61);
    }
    for(let i=0;i<4;i++){shack(874+29*i,537+rnd()*33,.8+rnd()*.48)}
    for(let i=0;i<17;i++)pine(830+197*rnd(),600+30*rnd(),40+rnd()*102);
    for(const [x,y] of G.piers)isle(x,y,.95);
    for(const [x,y] of [[55,247],[195,416],[202,434],[551,239],[709,430],[762,466],[806,481],[396,208],[344,165],[626,155],[630,568]]){
      const k=9+rnd()*13;
      oval(x,y,k+3,k*.36,'#62b8b1');
      path('M'+(x-k)+' '+y+'l'+k*.4+' -'+k*.65+'h'+k*.83+'l'+k*.77+' '+k*.55+'Z','#1d3348');
      line('M'+(x-k)+' '+y+'l'+k*.4+' -'+k*.65+'h'+k*.83,'#789499',3);
    }
    for(const [x,y,k] of [[431,55,1],[449,46,.75],[414,43,.6],[276,74,.55],[591,91,.53]]){
      at(x,y,k,()=>line('M-11-4Q-4-4 0 1Q4-4 10-4','#152844',2.5));
    }
    const route=new Path2D();
    route.moveTo(...G.course[0]);for(let i=5;i<=1000;i+=5)route.lineTo(...G.course[i]);
    c.lineCap='round';line(route,'#072f4277',71);line(route,'#0f526668',61);
    c.setLineDash([3,12]);line(route,'#ace9cd99',3);c.setLineDash([]);
    for(const n of [84,295,487,695,910]){
      const [x,y]=G.course[n],a=G.course[n-8];
      at(x,y,1,()=>{c.rotate(Math.atan2(y-a[1],x-a[0]));line('M-6-6L2 0L-6 6','#73d3c6',3)});
    }
    for(const [x,y] of [[57,325],[89,399],[321,189],[451,488],[586,526],[703,226]]){
      oval(x,y+5,8,3,'#83d5c8');path('M'+x+' '+y+'l-6 4h12Z','#c25a4b');
      box(x-2,y-11,4,13,'#f68054');oval(x,y-10,3,3,'#fcf395');glow(x,y-10,11,'#ffaf3d88');
    }
  }
  function gun(c,kind,level,theta=0){
    const {path,line,oval,box,glow}=paint(c),steel='#192642';
    oval(0,-6,32,16,'#091928');
    path('M-28-5L-21-36H21L28-5L0 5Z','#557284',steel,3);
    path('M0 3V-36H21L27-7Z','#274461');
    oval(0,-35,22,10,kind==='coil'?'#37c3cb':'#c57e46',steel,3);
    if(kind==='coil'){
      c.save();c.translate(0,-48);
      for(let i=0;i<3;i++)oval(0,8-i*8,15-i*2,6,'#23344d','#89f8dc',2.5);
      path('M-11-24L0-41L11-24L0-8Z','#48b8eb',steel,3);
      path('M0-41L9-24L0-11Z','#d3ffeb');
      glow(0,-23,35,'#52f4e2b5');glow(0,-23,14,'#d6ffea');
      c.restore();
    }else{
      oval(0,-44,18,18,'#c75e41','#192a45',3);
      path('M-14-48Q-11-65 6-59L11-50Z','#ffae5d');
      c.save();c.translate(0,-46);c.rotate(theta);
      path('M-8-10H35V10H-8Z','#28354c',steel,3);
      box(5,-9,6,18,brass);box(29,-12,10,24,'#ffc263');
      box(33,-11,6,22,'#a45d40');c.restore();
      oval(0,-46,8,8,brass,steel,2);
    }
    if(level===2){
      for(const x of [-8,6]){box(x-3,-26,6,13,brass);glow(x,-21,8,'#ffae4880')}
    }
  }
  function ship(c,u,x,y,angle,t,ghost=false){
    const {path,line,oval,box,glow}=paint(c),spec=G.fleet[u.type];
    const heavy=spec.armor>0,flag=u.type==='crown';
    const k=flag?1.3:heavy?1.08:u.type==='skiff'?.79:.94;
    c.save();c.translate(x,y);c.scale(k,k);c.rotate(angle*.38);
    if(ghost)c.globalAlpha=.48;
    const tilt=Math.sin(t*3+u.id)*2;
    c.translate(0,tilt);
    line('M-60 12L-22 8L13 6M-44 25L-32 19L-12 17M-51-3L-18-4L21 4',ghost?'#ff8d81':'#a0e7d7a8',3);
    oval(1,10,38,9,'#08223a90');
    path('M-35-11L-22-17L12-12L38-6L22 11L-22 13Z',heavy?'#354565':'#723345','#111d36',3);
    path('M-31-11L-20-15L14-10L34-6L-24 0Z','#c3714b');
    line('M-30-2L-21 4L20 1L36-6',flag?brass:'#d88858',3);
    if(heavy){
      for(let i=0;i<5;i++)oval(-18+i*8,6,2,2,'#ffd16f');
      box(-23,-23,14,10,'#354568');box(-24,-24,16,3,'#edbb6d');
    }
    line('M-2-9V-58','#261d32',3);
    path('M-2-57L-22-55L-17-51L-24-49L-2-47Z',flag?'#ffd76c':'#ff734b');
    path('M0-43Q-21-36-18-14L18-17Q6-26 9-40Z',heavy?'#735583':'#ce4354','#3e2545',2.5);
    path('M0-42L9-40Q6-26 17-18L4-17Q-5-30 0-42Z',heavy?'#b786c2':'#ff7956');
    line('M-13-27L6-29',flag?brass:'#ffe9bc',3);
    if(flag)path('M-9-32L-6-38L-2-32L3-36L5-29L-10-28Z',brass);
    oval(24,-8,3,3,'#fff3b2');glow(24,-8,12,'#ffad5588');
    c.restore();
    if(!ghost){
      const w=flag?56:40;
      box(x-w/2-1,y-68*k-1,w+2,7,'#092438');
      box(x-w/2,y-68*k,w*u.life/spec.life,5,flag?'#fed464':'#ff7866');
    }
  }
  function create(canvas){
    const bg=document.createElement('canvas');bg.width=canvas.width;bg.height=canvas.height;coast(bg);
    const c=canvas.getContext('2d'),{path,line,oval,glow,at}=paint(c);
    c.scale(canvas.width/W,canvas.height/H);c.lineJoin='round';c.lineCap='round';
    function draw(s,t,selected,kind,blend=1,ghost=null){
      c.drawImage(bg,0,0,W,H);
      if(s.light){
        const rise=89+53*Math.sin(t*.41);
        const cone=c.createLinearGradient(863,93,164,rise);
        cone.addColorStop(0,'#fff8ae9c');cone.addColorStop(1,'#ffe59700');
        path('M862 87L124 '+(rise-43)+'V'+(rise+55)+'L862 99Z',cone);
        glow(864,93,44+Math.sin(t*2)*5,'#ffe680b8');
      }else oval(864,93,17,14,'#342d4c');
      for(let i=0;i<28;i++){
        const x=(i*187+Math.sin(i+t)*8)%970,y=166+(i*117)%400;
        c.globalAlpha=.21+.15*Math.sin(i*3+t*2);
        line('M'+x+' '+y+'l9 -1','#d5fff2',2);
      }
      c.globalAlpha=1;
      if(selected!==null){
        const [x,y]=G.piers[selected];
        const r=G.stats(s,s.towers[selected]||{kind,level:1}).range;
        c.setLineDash([7,7]);oval(x,y,r,r,'#74f1dc1a','#a6fce4a6',2);c.setLineDash([]);
      }
      s.towers.forEach((tower,i)=>{
        if(!tower)return;
        const [x,y]=G.piers[i];
        const shot=s.shots.findLast(a=>a.pier===i);
        const target=shot?G.course[shot.points[0]]:G.course[[81,266,381,592,852][i]];
        at(x,y,1,()=>gun(c,tower.kind,tower.level,Math.atan2(target[1]-y+45,target[0]-x)));
      });
      function vessel(u,old){
        const d=Math.min(1000,Math.round(u.prior+(u.at-u.prior)*blend));
        const [x,y]=G.course[d],a=G.course[Math.max(0,d-12)],b=G.course[Math.min(1000,d+12)];
        ship(c,u,x,y,Math.atan2(b[1]-a[1],b[0]-a[0]),t,old);
        if(s.freeze&&!old)oval(x,y,42,20,'#61fffa2e','#7de6f6',2);
      }
      if(ghost)for(const v of ghost.ships)if(!s.ships.some(u=>u.id===v.id&&u.at===v.at))vessel(v,true);
      for(const u of [...s.ships].sort((a,b)=>G.course[a.at][1]-G.course[b.at][1]))vessel(u,false);
      for(const shot of s.shots){
        const coil=shot.kind==='coil',color=coil?'#5becff':'#ff9b42';
        const life=1-(s.age-shot.at+blend)/4;
        const origin=G.piers[shot.pier];
        let x=origin[0],y=origin[1]-(coil?72:45);
        for(const where of shot.points){
          const [a,b]=G.course[where];
          let d='M'+x+' '+y;
          if(coil){
            for(let i=1;i<9;i++)d+='L'+(x+(a-x)*i/9+Math.sin(i*57+where)*5)+' '+(y+(b-y)*i/9+Math.cos(i*36+where)*6);
          }
          d+='L'+a+' '+b;
          c.globalAlpha=Math.max(.08,life);
          line(d,color+'77',coil?10:8);line(d,coil?'#e7ffff':'#ffe897',3);
          glow(a,b,43,color+'dc');oval(a,b,11*life,11*life,'#fff8d9');
          for(let i=0;i<6;i++){
            const r=i*TAU/6+where;
            oval(a+Math.cos(r)*31*(1-life),b+Math.sin(r)*26*(1-life),2.8,2.8,color);
          }
          c.globalAlpha=1;x=a;y=b;
        }
      }
    }
    return draw;
  }
  function icon(canvas,kind){
    const c=canvas.getContext('2d');
    c.scale(canvas.width/94,canvas.height/94);c.translate(43,86);
    c.lineJoin='round';c.lineCap='round';gun(c,kind,1,-.54);
  }
  globalThis.Harbor={create,icon};
})(globalThis.Beacon);
