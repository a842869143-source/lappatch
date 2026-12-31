// Midnight Noodles. Painted locally at display resolution, with a fixed layout seed.
// The illustration has its own random stream and never touches the ticket order.
(function (art) {
  'use strict';
  function brushes(canvas,w,h,scale,seed) {
    canvas.width=Math.round(w*scale);
    canvas.height=Math.round(h*scale);
    const c=canvas.getContext('2d');
    c.scale(scale,scale);
    c.lineJoin=c.lineCap='round';
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    function rect(x,y,w,h,color,r=0) {
      c.fillStyle=color;
      if (!r) return c.fillRect(x,y,w,h);
      c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
    }
    function ellipse(x,y,rx,ry,color,angle=0,edge,width=1) {
      c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
      if (color) {c.fillStyle=color;c.fill()}
      if (edge) {c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
    }
    function path(shape,fill,edge,width=1) {
      const p=new Path2D(shape);
      if (fill) {c.fillStyle=fill;c.fill(p)}
      if (edge) {c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
    }
    function grad(x,y,u,v,...stops) {
      const g=c.createLinearGradient(x,y,u,v);
      stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g;
    }
    function glow(x,y,r,color) {
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
      rect(x-r,y-r,r*2,r*2,g);
    }
    return {c,rnd,rect,ellipse,path,grad,glow};
  }
  function street(canvas,turn,won) {
    const w=canvas.clientWidth,h=canvas.clientHeight,sky=parseFloat(getComputedStyle(canvas.parentNode).getPropertyValue('--wood'));
    if (!w || !h) return;
    const y=h-sky, small=w<=600;
    const {c,rnd,rect,ellipse,path,grad,glow}=brushes(canvas,w,h,Math.min(2,window.devicePixelRatio||1),121);
    rect(0,0,w,y,grad(0,0,0,y,'#171c45','#303476','#686996','#548ab0'));
    glow(w*.7,y*.59,y*.75,'#fd98c65d');
    // Three planes of apartments and a high railway, beyond a rain-speckled pane.
    for (let plane=0;plane<3;plane++) {
      for (let left=-10;left<w;) {
        const bw=16+rnd()*(plane+1)*22;
        const top=y*(.08+plane*.16+rnd()*.36);
        const shade=['#484d85','#292f61','#17254c'][plane];
        rect(left,top,bw,y-top,shade);
        rect(left+1,top-1,bw*.76,1,'#9994c95c');
        if (rnd()<.43) {
          rect(left+6,top-8,bw*.43,9,shade);
          rect(left+8,top-25,1,26,shade);
          ellipse(left+8,top-25,1.4,1.4,'#ff786b');
          glow(left+8,top-25,6,'#ff7458a1');
        }
        for (let x=left+4;x<left+bw-5;x+=6+plane*2) {
          for (let z=top+5;z<y-4;z+=8+plane) {
            const n=rnd();
            if (n<.44) continue;
            const hue=n<.6?'#edc792':n<.77?'#7dd9fe':n<.9?'#9d9bdf':'#ff9978';
            rect(x,z,3+plane*1.4,4,hue+(rnd()<.5?'b0':'5f'));
            if (n>.96) glow(x+2,z+2,8,hue+'95');
          }
        }
        left+=bw+rnd()*6;
      }
    }
    const rail=y*(small?.79:.724);
    rect(0,rail-6,w,10,'#181e40');
    rect(0,rail+6,w,3,'#172746');
    rect(0,rail+3,w,2,'#75d3eaa8');
    for(let i=0;i<w;i+=74) rect(i,rail,9,70,'#172344');
    rect(0,rail+11,w,y-rail-11,grad(0,rail,0,y,'#22355a','#103359','#325d85'));
    for (let i=0;i<240;i++) {
      const x=rnd()*w,z=rail+10+rnd()*(y-rail-10);
      rect(x,z,1+rnd()*18,1+rnd()*1.6,['#efac844d','#8ee5f152','#f477804b'][i%3]);
    }
    if (turn<4 || won) {
      c.save();c.translate(w*(.73+turn*.052),rail-8);
      const f=small?.72:.94;c.scale(f,f);
      for(let x=0;x>-w/f-20;x-=181) {
        rect(x-181,-24,7,21,'#192139');
        rect(x-177,-31,177,31,grad(0,-31,0,1,'#9babcf','#cbd6d6','#646b93'),5);
        rect(x-171,-34,147,4,'#636883');
        rect(x-177,-10,177,4,'#b85853');
        for(let j=0;j<10;j++) {
          const pos=x-171+j*17;
          rect(pos,-25,13,12,'#2e385a',2);
          const light=j%3?'#ffe4a1':'#d9e9ed';
          rect(pos+1,-24,11,9,light,1);
          if(j%4===1) rect(pos-1,-13,15,12,'#65668795');
          if(j%3===0) ellipse(pos+9,-16,3,4,'#665477');
          glow(pos+5,-19,14,light+'77');
        }
      }
      path('M-4 -31Q6 -30 10 -4L8 0H-6Z','#7a84a5');
      path('M-5 -26H3L7 -14H-4Z','#273754');
      ellipse(7,-7,4,3,'#ffebae');glow(8,-7,22,'#ffba72');
      c.restore();
    }
    for (let i=0;i<9;i++) {
      const z=rail+14+rnd()*29,x=rnd()*w,col=['#ffd684','#fe7277','#87ffe7'][i%3];
      ellipse(x,z,2,2,col);glow(x,z,8,col+'b0');
    }
    // Overhead lines and station poles.
    const p=w*.62;
    rect(p,rail-108,4,110,'#172240');
    rect(p-9,rail-93,50,3,'#172240');
    path('M0 '+(rail-78)+' Q'+p*.48+' '+(rail-32)+' '+p+' '+(rail-92)+' Q'+(w*.83)+' '+(rail-54)+' '+w+' '+(rail-85),null,'#101c3c',1.7);
    const col=grad(0,0,0,rail,'#0e112aed','#16234b8f','#1d235114');
    rect(0,0,w,rail,col);
    rect(0,0,w*.64,rail,grad(0,0,w*.64,0,'#151329f5','#141a3fd8','#171b3900'));
    if(small)rect(0,0,w,rail,grad(0,0,0,rail,'#17193677','#131630e8','#12173500'));
    for (let i=0;i<w*.58;i++) {
      const x=rnd()*w,z=rnd()*y;
      if (i%4) {
        const len=rnd()*10+3;
        path('M'+x+' '+z+'l'+(-len*.23)+' '+len,null,'#c6ecff2b',.75);
      } else {
        ellipse(x,z,1.2,2.5,'#1c22414d',.23);
        ellipse(x+.2,z+1,.8,.6,'#c9f1ff8c');
      }
    }
    // Dark joinery and the projecting sill.
    for (const x of [0,w-7,...(small?[]:[w*.08,w*.688])]) {
      rect(x,0,8,y,'#19182d');
      rect(x+1,0,1,y,'#bb805688');
    }
    rect(0,y-20,w,20,grad(0,y-20,0,y,'#ac6042','#4b242a','#261b29','#422222'));
    rect(0,y-21,w,2,'#ffbe7f');
    rect(0,y-9,w,2,'#e07c514f');
    rect(0,0,w,8,'#261827');
    rect(0,8,w,2,'#995737');
    // Ribbed red paper lantern, with gold ink and a tassel.
    function lantern(cx,top,size) {
      c.save();c.translate(cx,top);c.scale(size,size);
      rect(-2,-170,4,180,'#5e3732');
      glow(0,70,146,'#ff6e225e');
      glow(0,53,81,'#ff8b2178');
      rect(-21,-3,42,13,'#332029',4);
      rect(-17,5,34,3,'#fabc60');
      const body='M-19 8C-55 19 -56 97 -20 112Q0 117 20 112C56 97 55 19 19 8Q0 4 -19 8Z';
      path(body,grad(-48,0,48,0,'#941831','#f34e29','#ffa132','#ff7120','#9d2030'),'#86212c',2);
      c.save();c.clip(new Path2D(body));
      glow(-4,63,55,'#ffdd5fc9');
      for(let i=0;i<=15;i++) {
        const h=i*7+5;
        path('M-50 '+h+'q50 10 100 0',null,'#9f282575',2.5);
        path('M-50 '+(h+1)+'q50 10 100 0',null,'#ffeca252',.9);
      }
      c.restore();
      path('M-19 12Q-43 47 -29 88',null,'#ffe8a4ae',2);
      rect(-21,111,42,10,'#39222b',3);
      rect(-18,112,36,2,'#eaa556');
      rect(-1,121,2,11,'#ffb151');
      ellipse(0,131,5,5,'#ffb859');
      path('M-3 135L-6 159L6 158L3 135Z','#de3930');
      rect(-4,136,8,2,'#ffbb64');
      c.restore();
    }
    lantern(w*(small?.026:.057),small?19:21,small?.41:Math.min(w/1100,1));
    if (!small && w>865) lantern(w*.715,11,.54);
    // Lacquer counter. Follow the grain instead of tiling a texture.
    rect(0,y,w,h-y,grad(0,y,0,h,'#6a332b','#b55c32','#c17b45','#814027','#643331'));
    for(let i=0;i<250;i++) {
      const x=rnd()*w*.9-90,z=y+rnd()*(h-y);
      const length=25+rnd()*w*.6;
      path('M'+x+' '+z+'q'+length/3+' '+(rnd()*5-2)+' '+length+' 0',null,i%4?'#45182725':'#ffcb854e',.4+rnd()*1.2);
    }
    for (const n of [.16,.4,.71,.97]) {
      const z=y+(h-y)*n;
      rect(0,z,w,2,'#491e22a8');rect(0,z+2,w,1,'#ffca7687');
    }
    rect(0,h-10,w,10,grad(0,h-10,0,h,'#efab5e','#71302a','#361d27'));
    rect(0,y,w,h-y,grad(0,0,w,0,'#32112866','#4b182100','#52232300','#29122673'));
  }
  function bowl(canvas,index) {
    const {c,rnd,rect,ellipse,path,grad,glow}=brushes(canvas,400,288,2,421+index);
    // One broad green bowl, one footed vermilion bowl, one fluted indigo bowl.
    const styles=[
      ['#102a35','#23615e','#46a688','#a3d698','#eeefb6','#854124','#c87628'],
      ['#4f1628','#a52728','#e95429','#fd9751','#ffe28d','#a4271b','#f26d28'],
      ['#1c1938','#303973','#487ab0','#95c3c6','#ffefa8','#833519','#d87821']
    ];
    const [dark,shade,glaze,light,rim,broth,hue]=styles[index];
    for(let i=0;i<12;i++)ellipse(198,251,181-i*5,26-i*.8,'#24122812');
    ellipse(202,249,102,13,'#1c142568');
    // The steam belongs to the hot food. Removing the bowl takes it with it.
    for(let i=0;i<3;i++){
      c.save();c.translate(132+52*i,99);c.scale(.85+(.2*rnd()),.74+rnd()*.31);
      path('M-8 0C-52 -39 27 -49 -6 -97C49 -51 -31 -43 5 0Z',
        grad(0,-95,0,0,'#fef5cd00','#fff4deaa','#fff4dc52'));
      c.restore();
    }
    const rx=[171,157,164][index],ry=[62,69,66][index],top=[151,133,140][index];
    c.save();c.translate(200,top);c.scale(rx/165,(249-top)/116);
    const foot=grad(-77,0,76,0,dark,shade,light,glaze,dark);
    path('M-68 86L-65 111Q0 130 65 111L68 86Z',foot,dark,3);
    path('M-64 106Q0 123 64 106',null,rim,2.2);
    const body='M-166 0C-146 74 -78 105 0 105C78 105 146 74 166 0Z';
    const ceramic=grad(-164,0,166,0,dark,shade,glaze,light,glaze,shade,dark);
    path(body,ceramic,dark,4);
    c.save();c.clip(new Path2D(body));
    path(body,grad(0,30,0,103,'#1113294f','#0c122000','#140d204a'));
    if(index===2) {
      for(let i=-8;i<=8;i++) {
        path('M'+(i*20)+' 35L'+(i*9)+' 110',null,'#e2f7fa9e',2.7);
        path('M'+(i*20+4)+' 35L'+(i*9+4)+' 110',null,'#1b1e4799',2.5);
      }
    } else {
      for(let i=-6;i<=6;i++) {
        c.save();c.translate(i*23,85-(i*i*1.1));c.rotate(-i*.092);
        if (index===0) {
          for(let j=0;j<3;j++)path('M-14 '+(j*4)+'q14 -19 28 0',null,'#fff8cb9a',2.2);
        } else {
          path('M-8 -8H8V6H-2V-1H3M10 -8V10H-10V-3',null,'#ffea99dc',2.2);
        }
        c.restore();
      }
    }
    path('M-84 36Q-75 83 -24 101Q-97 84 -114 40','#ffffff36');
    path('M-156 31 C-87 99 87 99 156 31',null,rim,2);
    path('M-129 64 C-67 112 67 112 129 64',null,rim,1.5);
    c.restore();c.restore();
    // Polished ceramic rim and stock.
    ellipse(200,top,rx+3,ry+4,'#f2d9ae',0,dark,3);
    ellipse(200,top,rx,ry,grad(30,0,356,0,glaze,rim,'#fff8db',light,rim),0,shade,2.2);
    ellipse(200,top,rx-8,ry-6,grad(0,top-ry,0,top+ry,dark,shade,light,rim),0,rim,1.6);
    c.save();
    ellipse(200,top+5,rx-14,ry-14,grad(0,top-ry,0,top+ry,broth,hue,broth));
    c.clip();
    glow(188,top+16,105,hue);
    for(let i=0;i<72;i++)ellipse(48+rnd()*309,top-55+rnd()*109,1+rnd()*5,1+rnd()*2,'#ffc34896',0,'#ffdf6dad',.8);
    // Each group of continuous strands wraps through the broth.
    for (let j=0;j<4;j++) {
      c.save();c.translate(134+(j%2)*101,top-22+Math.floor(j/2)*36);
      c.rotate((rnd()-.5)*.7);
      const bend=(j%2?1:-1)*(26+rnd()*16);
      const line='M-96 11C-49 '+(-bend)+' -37 '+bend+' 13 4S75 '+(-bend)+' 110 5';
      for (let i=0;i<7;i++) {
        c.translate(1,4.6);
        path(line,null,'#9c4218',6);
        path(line,null,'#ffd269',4.6);
        path(line,null,'#ffe599',1.9);
      }
      c.restore();
    }
    c.restore();
    function egg(x,y,r) {
      c.save();c.translate(x,y);c.rotate(r);
      ellipse(2,4,47,30,'#5c2b1ec7');
      ellipse(0,0,47,30,grad(-4,-30,0,30,'#fffde0','#f9cc78'),'0','#f6a844',2.8);
      ellipse(1,-2,44,25,'#fff8d8');
      ellipse(6,-1,25,19,grad(4,-13,0,16,'#ffce36','#ff9416','#e35816'),0,'#ffc13a',1.7);
      ellipse(0,-8,9,3,'#fff4b3c6',-.2);
      c.restore();
    }
    function tomato(x,y,r) {
      c.save();c.translate(x,y);c.rotate(r);
      path('M-40 -11Q0 -36 40 -11C40 37 -40 37 -40 -11Z','#d62b1d','#91251c',2.8);
      ellipse(0,-8,40,14,'#ff6034',0,'#ffb263',3);
      ellipse(-18,-8,13,7,'#ad211a');ellipse(17,-8,12,7,'#ba291a');
      for(const a of [-24,-17,-9,10,18,24])ellipse(a,-8+rnd()*7-3,3,1.7,'#ffdd78',rnd());
      path('M-31 3Q-23 12 -9 14',null,'#ffa358',2);
      c.restore();
    }
    function leaf(x,y,r,s=1) {
      c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);
      path('M1 10Q-36 10 -32 -8C-62 -17 -52 -41 -33 -40C-19 -70 10 -56 8 -27Q19 -37 23 -25Q38 -8 1 10',
        grad(-25,-43,0,10,'#1b432e','#4e8533','#bdd961'),'#214a32',2.3);
      path('M10 11Q-7 4 -23 -36M-9 -11L-35 -18M0 1L4 -27',null,'#c7e274',3.5);
      c.restore();
    }
    function onion(x,y,r) {
      ellipse(x,y,8,4.8,'#2b6533',r,'#1c472d',2);
      ellipse(x,y-2,8,4.5,'#2f7339',r,'#b9de65',3);
    }
    function pork(x,y,r) {
      c.save();c.translate(x,y);c.rotate(r);
      ellipse(1,6,45,24,'#793520',0,'#713123',3);
      ellipse(0,0,44,24,'#ffce86',0,'#a54428',3);
      ellipse(1,0,36,20,'#d56d44');
      path('M-27 11Q-45 -7 -20 -15Q12 -22 25 -6C34 8 0 18 -13 8Q-23 -4 5 -3',null,'#ffc995',5.4);
      ellipse(3,1,36,18,null,0,'#b25c39',2);
      c.restore();
    }
    if (index===0) {
      leaf(133,top-3,-.18,1.05);leaf(135,top-2,.74,.9);
      for(let i=0;i<11;i++) {
        const x=126+rnd()*80,y=top+5+rnd()*15;
        path('M'+x+' '+y+'q15 -13 31 0t38 -1',null,i%3?'#6c2d1f':'#84411c',4.8);
      }
      for(let i=0;i<31;i++)onion(149+rnd()*87,top-25+rnd()*36,rnd()*1.7);
      egg(274,top+1,-.43);
    } else if(index===1) {
      tomato(211,top-23,.14);tomato(264,top-12,.4);tomato(242,top+19,-.3);
      egg(135,top+1,-.24);
      for(let i=0;i<13;i++)onion(162+rnd()*52,top-34+rnd()*29,rnd()*1.7);
      leaf(295,top+9,1.2,.56);
    } else {
      for(let i=0;i<2;i++) {
        c.save();c.translate(123+i*36,top-8);c.rotate(-.35+i*.3);
        rect(-20,-71,40,76,'#172e32',3);
        for(let k=0;k<44;k++)rect(-16+rnd()*28,-69+rnd()*65,4,2,'#577867aa');
        c.restore();
      }
      for(let i=0;i<7;i++) {
        c.save();c.translate(233+rnd()*62,top-4+rnd()*22);c.rotate(rnd()*.74+.19);
        rect(-6,-48,12,57,'#8b4829',2);rect(-5,-49,10,54,'#edb449',2);
        rect(-4,-48,3,51,'#ffe896',2);c.restore();
      }
      pork(132,top-13,-.2);pork(155,top+15,.16);
      for(let i=0;i<16;i++)onion(176+rnd()*48,top-25+rnd()*36,rnd()*1.7);
    }
    for(let i=0;i<42;i++) {
      const x=98+rnd()*202,z=top-17+rnd()*52;
      ellipse(x,z,2.4,1.3,i%4?'#fff0af':'#633124',rnd()*3);
    }
    path('M55 '+(top+32)+'Q86 '+(top+52)+' 130 '+(top+55),null,'#fff8da9f',2.8);
  }
  Object.assign(art,{street,bowl});
})(globalThis.NoodleArt={});
