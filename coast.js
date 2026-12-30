/* LapPatch — Pacific Run. Original Canvas 2D scenery and vehicle art.
 * The camera, wheels and roadside props depend only on the current simulation state.
 * No mutable particle systems: a replay can be paused or scrubbed in either direction.
 */
(() => {
  'use strict';

  const W = 1280, H = 720, HORIZON = 245, RISE = 352;
  const LENS = 38, HALF_ROAD = 490, CAR_Y = HORIZON + RISE;
  const PI = Math.PI, { cos, sin, floor, abs, pow, max, min } = Math;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const frac = n => n - floor(n);
  const rand = n => frac(sin(n * 12.9898 + 70.184) * 43758.5453);
  const gold = '#ffedaf', cream = '#fff4d9', ink = '#141933';
  const defaultGates = [{frame:116,x:-.5}, {frame:240,x:.5}, {frame:374,x:-.5}];

  // Fill a polygon, or stroke the same data as a polyline.
  function path(c, pts, color, weight = 0) {
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i+1]);
    if (weight) {
      c.lineWidth = weight;
      c.strokeStyle = color;
      c.stroke();
    } else {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
  }
  function box(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x,y,w,h);
  }
  function oval(c,x,y,rx,ry,color) {
    c.beginPath();
    c.ellipse(x,y,rx,ry,0,0,2*PI);
    c.fillStyle = color;
    c.fill();
  }
  function gradient(c, x,y, x1,y1, ...colors) {
    const g = c.createLinearGradient(x,y,x1,y1);
    for (let i=0;i<colors.length;i++) {
      const a = colors[i];
      if (Array.isArray(a)) g.addColorStop(a[0],a[1]);
      else g.addColorStop(i/(colors.length-1),a);
    }
    return g;
  }
  const wash = (c,top,bottom,...colors) => gradient(c,0,top,0,bottom,...colors);
  function glow(c,x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
    box(c,x-r,y-r,r*2,r*2,g);
  }

  // Resolve an offscreen surface from a browser canvas or from a headless renderer.
  function paint(source,w,h,painter,scale=1.5) {
    const element = source.canvas;
    const target = element.ownerDocument ?
      element.ownerDocument.createElement('canvas') : new element.constructor(w,h);
    target.width = Math.round(w*scale);
    target.height = Math.round(h*scale);
    const ctx = target.getContext('2d');
    ctx.scale(scale,scale);
    painter(ctx);
    return target;
  }

  function cloud(c,x,y,w,h,top,bottom) {
    const pts = [0,0, .24,-.12, .3,-.32, .42,-.47, .51,-.92, .54,-1, .65,-.85,
      .66,-.64, .76,-.61, .82,-.37, .9,-.19, 1,0, .75,.05, .42,.05];
    c.save();
    c.translate(x,y); c.scale(w,h);
    path(c,pts,bottom);
    path(c,[0,0, .24,-.12, .3,-.32, .42,-.47, .51,-.92, .54,-1, .65,-.85,
      .66,-.64, .76,-.61, .84,-.31, .725,-.47, .615,-.41, .555,-.72, .51,-.71,
      .47,-.35, .32,-.25, .255,-.06],top);
    path(c,[.08,.18,.53,.07,.74,.15,.94,.12,.77,.2,.3,.25],top);
    c.restore();
  }

  function distantCoast(c) {
    const sunX=382, sunY=176;
    c.translate(96,0);
    box(c,-96,0,W+192,409,wash(c,0,HORIZON,
      '#67c4d8',[.37,'#f8a890'],[.75,'#ffc17c'],'#ffdfa3'));
    glow(c,sunX,sunY,444,'#ff995aeb');
    glow(c,sunX,sunY,263,'#ffd97de3');
    for(let i=0;i<47;i++) {
      const x=rand(i)*1500-110, y=rand(i+29)*219;
      path(c,[x,y,x+90+rand(i+4)*160,y+2,x+14,y+2.2],'#ffe8ab51');
    }
    cloud(c,-60,83,332,49,'#fff1c2','#fbad9a');
    cloud(c,160,107,167,16,'#fff1c2','#ffc0a4');
    cloud(c,481,109,528,76,'#ffeac0','#f4908b');
    cloud(c,422,126,251,22,'#ffedb9','#ffab84');
    cloud(c,824,63,474,34,'#fff5c2','#ffd4a2');
    cloud(c,1051,81,473,31,'#fff9d3','#ffb997');
    glow(c,sunX,sunY,155,'#fff395ef');
    oval(c,sunX,sunY,93,93,wash(c,100,250,'#ffffdc','#fff4b0','#ffe18e'));
    for (let i=0;i<5;i++) {
      const y=197+i*11, width=Math.sqrt(93*93-(y-sunY)**2);
      box(c,sunX-width,y,width*2,i*.7+1.3,'#ffbd74ac');
    }
    cloud(c,31,184,332,30,'#ffedb7','#ffae85');
    cloud(c,418,167,324,20,'#fff6bc','#ffbe86');

    // Several warm-to-cool planes of cliffs across the bay.
    path(c,[-100,159,-49,147,13,161,85,179,110,184,152,173,197,187,223,211,263,211,310,233,
      365,245,-100,251],'#f69581');
    path(c,[392,249,448,226,486,225,525,200,550,195,607,164,646,182,685,177,718,146,750,163,
      836,122,900,148,988,89,1031,96,1114,74,1400,111,1400,252],'#e78e88');
    path(c,[484,242,564,218,603,201,653,199,683,176,726,186,775,152,822,148,853,131,872,137,
      911,119,971,132,1070,58,1105,86,1145,71,1400,54,1400,261,539,256],'#b1778c');
    path(c,[651,200,683,176,726,186,765,161,744,193,703,191,664,224,624,230],'#d17a87');
    path(c,[-100,164,-27,154,33,170,93,197,152,200,200,219,246,227,274,248,-100,253],'#aa798e');
    for (let i=0;i<6;i++) {
      const x=555+rand(i+32)*133,y=103+rand(i+82)*41,s=3+rand(i+7)*6;
      path(c,[x-s,y-s*.22,x-s*.33,y-s*.14,x,y+s*.23,x+s*.3,y-s*.28,x+s*.86,y-s*.59,
        x+s*.44,y-s*.19,x,y+s*.46,x-s*.5,y+.06*s],'#8b5b74');
    }
    box(c,-96,HORIZON,W+192,H-HORIZON,wash(c,HORIZON,525,'#ffcf90',[.1,'#6bc9c4'],
      [.41,'#188ca1'],[.67,'#1a8194'],'#1b6f87'));
    box(c,-96,HORIZON,W+192,2,gold);
    const shine = gradient(c,135,0,649,0,'#ffc27500','#ffcc7eea','#ffc27500');
    box(c,135,HORIZON,514,282,shine);
    // Horizontal facets create a reflection broken up by sea swell.
    for(let i=0;i<990;i++) {
      const t=rand(i*2+801),x=rand(i*3+40)*1020-180;
      const y=HORIZON+3+t*t*365;
      const r=rand(i+191),w=6+r*61*t;
      const lit = abs(x-sunX) < (1.25-t)*rand(i+74)*141;
      const color=lit ? (i%5?'#fffcc1dc':'#ffbd78') : (i%3?'#aff3dd7c':'#01678341');
      box(c,x-w/2,y,w,.5+t*2.6,color);
    }
    for(let [x,y,s] of [[185,307,1.05],[527,275,.65],[564,285,.39],[99,267,.43],[311,259,.28]]){
      c.save(); c.translate(x,y); c.scale(s,s);
      path(c,[-24,-7,19,-5,13,0,-16,0],'#354f72');
      path(c,[-22,-6,22,-6,16,-3,-21,-4],gold);
      path(c,[0,-56,0,-5],'#59455a',1.2);
      path(c,[1,-52,1,-11,20,-10],cream); path(c,[-2,-45,-22,-10,-2,-10],'#ffc697');
      path(c,[-21,-1,15,0,54,3,-15,2],'#ffefd1c0');
      c.restore();
    }
    path(c,[414,252,472,239,526,236,571,215,607,216,639,191,662,195,710,163,744,177,779,164,
      841,158,866,149,916,116,955,118,1046,93,1139,129,1400,38,1400,283,616,264],'#745e83');
    path(c,[413,252,469,245,509,236,546,230,578,236,626,212,690,204,736,168,790,155,846,159,915,131,
      961,139,1089,119,1132,161,1400,69,1400,276,797,276,486,261],'#476480');
    path(c,[527,269,607,246,656,238,703,210,753,202,791,192,832,190,880,163,981,155,1400,61,1400,344,
      850,303,654,277],'#25576b');
    path(c,[530,269,576,255,607,246,657,238,703,210,753,202,724,212,702,221,714,232,667,242,674,250,605,256,
      582,269],'#ffb276');
    path(c,[612,241,646,232,700,203,749,199,810,182,883,180,824,205,746,207,667,235],'#829457');
    path(c,[615,241,652,229,693,204,749,199,735,205,688,210,658,232],gold);
    path(c,[526,269,612,268,720,279,611,276,567,279,599,274,523,272,493,272],'#ffd3a0');

    // A lighthouse with a low keeper's cottage.
    c.save(); c.translate(762,201);
    path(c,[-13,0,-7,-63,8,-63,16,0],cream);
    path(c,[1,-63,8,-63,16,0,8,0],'#efad84');
    path(c,[-11,-21,-9,-36,11,-36,13,-21],'#e34f41');
    path(c,[-8,-51,-7,-63,8,-63,9,-51],'#e34f41');
    box(c,-12,-65,24,4,'#563f53'); box(c,-7,-76,15,11,'#793e49');
    box(c,-4,-75,8,8,'#ffeb8c'); glow(c,-3,-71,18,'#ffeca9');
    path(c,[-11,-76,0,-84,11,-76],'#e55143'); box(c,0,-88,1.7,6,'#783950');
    box(c,-5,-14,6,14,'#36495d'); box(c,-3,-47,4,7,'#36495d');
    box(c,14,-15,31,15,'#ffeebc'); path(c,[11,-15,20,-24,40,-24,49,-15],'#e85e41');
    box(c,32,-10,6,10,'#314360'); box(c,21,-10,6,6,'#546681');
    c.restore();
    for (let j=0; j<90;j++) {
      const x=695+rand(j+80)*303,y=199-(x-736)*.21;
      const size=rand(j+44)*8+1.5;
      if(x>740 && x<810) continue;
      oval(c,x,y,size,size*1.3,j%3?'#1e5359':'#34745b');
    }
    path(c,[508,308,604,282,660,274,720,246,751,243,811,207,931,182,1415,33,1415,440,
      750,346,578,328],'#194059');
    path(c,[507,308,586,282,707,246,759,233,832,199,990,141,847,207,797,235,768,238,709,260,
      632,279,612,300,570,303],'#cc6a51');
    path(c,[516,307,549,294,580,291,612,278,676,259,762,228,829,202,837,204,778,237,669,266,609,282,
      581,296,556,301],'#ffb76f');
    path(c,[504,307,537,303,573,306,583,305,558,311,490,310,456,305],'#fff2c2');
  }

  // A frond is a bowed central ridge with individual split leaves.
  // A second print of the same course. Only the distant skyline is baked.
  // Moving lamp pools and reflections use the road projection at this tick.
  function moonBay(c) {
    c.translate(96,0);
    box(c,-96,0,W+192,H,wash(c,0,256,'#122055',[.44,'#4941a2'],[.76,'#ab61ab'],'#ffae8c'));
    glow(c,370,110,346,'#8669ff84');
    for(let j=0;j<242;j++) {
      const x=rand(j+542)*1490-95, y=rand(j+70)*204;
      const r=rand(j+23)**4*1.45+.35;
      oval(c,x,y,r,r,j%4?'#deeaffb0':'#fff3cf');
      if(j%23===1){
        path(c,[x,y-6,x-.9,y-.8,x-5,y,x-1,y+.8,x,y+6,x+1,y+1,x+5,y,x+1,y-.7],'#ffffff');
        glow(c,x,y,20,'#b9bbff88');
      }
    }
    const moon=368;
    glow(c,moon,132,170,'#919cffcd');
    glow(c,moon,132,100,'#deffffb3');
    oval(c,moon,132,65,65,wash(c,64,210,'#fffce0','#ebecff','#a9bcff'));
    for (const [x,y,r] of [[321,114,10],[340,144,18],[369,172,8],[377,168,5],[336,123,7],[391,110,8],[400,117,9],[401,134,5],[415,127,3],[355,79,6]]) {
      oval(c,x,y,r,r*.9,'#97abf733');
    }
    for (const [x,y,w,h] of [[-31,73,312,12],[41,156,390,22],[428,118,240,10],[547,93,213,16],[374,174,320,12],[878,42,317,20]]) {
      cloud(c,x,y,w,h,'#c5aeef8c','#7061c978');
    }
    // A headland at each side of the bay, with a cable bridge in perspective.
    path(c,[-96,96,-38,116,12,107,99,156,151,135,214,180,246,176,293,201,355,245,-96,249],'#493d85');
    path(c,[412,245,497,191,552,202,644,118,685,134,738,107,811,161,915,72,1129,97,1418,25,1418,254],'#523d82');
    path(c,[523,245,629,178,673,181,738,136,771,163,846,111,897,178,1400,37,1400,258],'#332f6f');
    path(c,[-96,113,54,182,108,198,137,189,183,219,284,245,-96,248],'#252957');
    box(c,-96,HORIZON,W+192,H-HORIZON,wash(c,HORIZON,616,'#8273c6',[.08,'#3e60b4'],[.35,'#1b438a'],'#121638'));
    box(c,184,245,367,375,gradient(c,185,0,550,0,'#9ffbff00','#bbe1ff85','#9ffbff00'));
    for(let j=0;j<123;j++){
      const x=j*7-96, w=5+rand(180+j)*22, h=7+(rand(j+45)**2)*min(75,abs(x-375)*.27);
      const y=HORIZON-h;
      if(x>302&&x<448)continue;
      box(c,x,y,w,h,'#22275c');
      if(j%4===0)box(c,x+w*.4,y-6,1,6,'#201642');
      for(let k=0;k<h-5;k+=5){
        for(let s=1;s<w-4;s+=5)if(rand(s*j*7+k*13)>.56){
          box(c,x+s+1,y+k+3,2.7,1.9,j%3?'#ffc79a':'#87e7ff');
        }
      }
      if(j%4===1)glow(c,x,244,15,'#ff9e5988');
    }
    for(let j=0;j<1570;j++){
      const d=rand(j+22),x=rand(j+30)*968-142,y=247+304*d*d;
      const lit=abs(x-moon)<rand(j+20)*121*(1.1-d*.7);
      box(c,x,y,(3+rand(j+62)*69*d)*(lit?.68:1),1+d*1.7,lit?'#daffffbf':j%5===1?'#c49aff7a':'#70cfff5e');
    }
    for(const [x,y,s] of [[168,306,1.17],[252,275,.57],[476,264,.38]]){
      c.save();c.translate(x,y);c.scale(s,s);
      path(c,[-26,-9,19,-9,11,-1,-16,-1],'#10183c');
      path(c,[0,-53,0,-14,20,-12],'#f1cdaf');path(c,[-3,-47,-21,-14,-3,-14],'#9996eb');
      box(c,-17,-10,23,2,'#ffe293');glow(c,1,-46,11,'#ffd399d9');
      path(c,[-13,0,12,0,36,4,-11,3],'#ab94de');
      c.restore();
    }
    path(c,[437,276,490,252,547,248,614,215,676,210,714,176,774,184,912,123,1410,41,1410,376,612,339],'#21295c');
    path(c,[490,307,636,267,700,240,755,224,799,199,1091,112,1410,72,1410,527,706,321],'#101c42');
    path(c,[474,258,544,245,668,204,696,201,711,184,775,183,714,192,696,204,551,250],'#cf96d4');
    c.save();c.translate(756,191);
    path(c,[-15,0,-9,-65,7,-65,16,0],'#d7c9e8');
    path(c,[0,-65,7,-65,16,0,5,0],'#574781');
    box(c,-10,-47,20,12,'#fc5b76');box(c,-12,-65,24,5,'#27315e');
    box(c,-7,-80,14,15,'#fff4bb');path(c,[-15,-80,0,-92,15,-80],'#ff6a77');
    box(c,20,-13,35,16,'#191d4b');box(c,24,-8,7,6,'#ffe780');
    glow(c,0,-72,44,'#ffe5a9ed');glow(c,0,-72,17,'#ffffec');
    c.restore();
    for(let i=0;i<73;i++){
      const x=541+rand(i+78)*294,y=263-(x-548)*.256-rand(i)*8;
      box(c,x,y,3.3,2.4,i%3?'#ffba89':'#d2e8ff');
    }
  }

  function afterDark(c,t,project,offset) {
    // Indigo shade on lit props, repeating marker lights and the car's lamps.
    box(c,0,0,W,H,wash(c,0,H,'#0c154300',[.36,'#11134113'],[.64,'#1623523b'],'#090f3088'));
    for(let i=floor((t+148)/18);i>=floor((t-7)/18);i--){
      const p=project(i*18-t);
      for(const side of [-1,1]) {
        const x=p.x+p.w*1.165*side, y=p.y-p.s*34;
        const color=side<0?'#61e4ff':'#ff80ad';
        glow(c,x,y,p.s*34,color+'af');
        box(c,x-p.s*10,y,20*p.s,5*p.s,'#fff4cd');
        path(c,[x-p.s*4,p.y,x+p.s*5,p.y,x+side*48*p.s,p.y+117*p.s],color+'5c');
      }
    }
    const p=project(0), x=p.x+offset*p.w;
    const end=project(62);
    path(c,[x-142,p.y,x+142,p.y,end.x+end.w*offset+172,end.y,end.x+end.w*offset-172,end.y],
      wash(c,end.y,p.y,'#dff3ff00','#b4d9ff4d','#ffefc120'));
    for(const side of [-1,1]){
      const x1=x+side*91;
      path(c,[x1-21,p.y-3,x1+21,p.y-3,x1+side*56+31,725,x1+side*56-31,725],
        wash(c,p.y,717,'#ff3c6785','#ff405500'));
      glow(c,x1,p.y-4,62,'#ff285554');
    }
  }

  function palm(c) {
    c.translate(236,603);
    path(c,[-22,5,-10,-127,12,-266,42,-383,70,-479,84,-471,56,-382,28,-246,20,-112,22,6],
      gradient(c,-12,0,63,0,'#245258','#593f48','#ad583b'));
    path(c,[20,0,8,-27,12,-66,16,-154,27,-247,49,-362,79,-478,91,-486,62,-385,34,-246,21,-116,30,5],
      '#fa9a49');
    for(let i=0;i<26;i++){
      const a=i/26,y=-468*a,x=77*a*a,w=22-a*13;
      path(c,[x-w-2,y,x+w,y-4,x-w+2,y+11],i%4?'#221f35':'#44283b');
    }
    c.translate(78,-475);
    const sprays = [
      [-83,-108,-135,-107],[-45,-99,-39,-117],[53,-151,136,-96],
      [103,-98,210,9],[-129,-74,-267,20],[-153,-5,-226,122],
      [149,-51,206,102],[-112,-58,-184,-50],[-121,-6,-133,147],
      [97,17,113,156],[91,-43,161,-28],[-49,7,-46,148],[27,-59,72,-81]
    ];
    for(let i=0;i<sprays.length;i++){
      const [a,b,x,y] = sprays[i];
      const f = t => [2*t*(1-t)*a+t*t*x,2*t*(1-t)*b+t*t*y];
      const points=[], edge=[];
      for(let j=0;j<=20;j++){
        const t=j/20, [px,py]=f(t); points.push(px,py);
        edge.push(px+4,py+5*sin(PI*t));
      }
      const sign=x<0?-1:1;
      const base=['#174257','#155056','#163d50','#0e6660','#095659','#10384e'][i%6];
      const rim=['#efac40','#8daa3b','#63ad58','#1c8874'][i%4];
      for(let j=20;j>=0;j--){
        const t=j/20,[px,py]=f(t);
        const gap=1-rand(j+10*i)*.56;
        const dd=sin(PI*t)**.62 * (i<8?45:35);
        const g=j%3?dd:dd*.5*gap;
        points.push(px+g*sign*.55,py+g);
        if(j%3===1)points.push(px+g*sign*.67,py+g*1.18);
      }
      path(c,points,base);
      path(c,edge,rim,4);
      if(i%3!==0){
        const [a1,b1]=f(.35),[a2,b2]=f(.61),[a3,b3]=f(.57);
        path(c,[a1,b1,a2,b2,a3+sign*17,b3+31], '#329369');
      }
    }
    oval(c,4,11,10,14,'#332638'); oval(c,-11,17,9,12,'#392b30');
  }

  // The coupe is drawn in two halves around the center of the rear axle.
  function coupe(c) {
    c.translate(175,166);
    for (const mirror of [1,-1]){
      c.save(); c.scale(mirror,1);
      const light=mirror===-1;
      path(c,[87,-47,134,-48,135,-11,129,-3,96,-3,91,-6],ink);
      box(c,108,-25,19,22,'#191b2b');
      for(let i=99;i<133;i+=8) box(c,i,-17,2,13,'#423148');
      path(c,[97,-72,124,-94,147,-95,152,-84,145,-80,123,-81,110,-68],'#641d3a');
      path(c,[123,-94,144,-98,151,-93,142,-87,122,-88],light?'#ffb353':'#f35025');
      // Roof and glass.
      path(c,[-1,-153,58,-153,73,-149,89,-128,106,-96,122,-90,137,-77,142,-58,139,-31,
        125,-22,-1,-16], '#771730');
      path(c,[-1,-154,51,-154,72,-150,94,-119,110,-97,134,-86,141,-64,139,-36,126,-27,-1,-26],
        gradient(c,0,-133,65,-49,'#ff7428','#ff3814','#bf1731'));
      path(c,[-1,-147,62,-147,70,-143,97,-99,-1,-99],'#4a1630');
      path(c,[-1,-143,62,-143,89,-103,-1,-103],wash(c,-146,-102,'#37314c','#193455','#11182b'));
      path(c,[-1,-143,61,-143,79,-115,46,-118,25,-126,-1,-125],light?'#386b83':'#255072');
      path(c,[3,-143,49,-143,56,-138,31,-136,26,-132,6,-132],light?'#f2ad85':'#4a6d87');
      for (let i=0;i<5;i++) box(c,-1,-136+i*7,64+i*5,.85,'#fa949e60');
      path(c,[72,-144,80,-134,105,-92,97,-95],light?'#fbc44a':'#b41134');
      path(c,[-1,-154,55,-154,74,-150,63,-149,-1,-151],gold);
      path(c,[64,-143,89,-106,97,-103,88,-119],light?'#ffd85b':'#ff4917');
      path(c,[96,-98,127,-90,139,-78,142,-66,-1,-70,-1,-99],
        wash(c,-99,-69,light?'#ff9b4a':'#ff6b29','#fd3318','#b30f32'));
      path(c,[106,-98,134,-89,140,-78,107,-91,38,-93],light?'#fff07b':'#ffa136');
      path(c,[-1,-99,49,-99,23,-94,-1,-94],'#ffcf68');
      // A split ivory stripe runs over the roof, wing and bumper.
      box(c,3,-154,12,6,cream);
      path(c,[3,-99,17,-99,21,-72,3,-72],cream);
      // Spoiler brackets and airfoil.
      path(c,[91,-75,87,-90,102,-91,108,-75],'#33162b');
      path(c,[103,-88,107,-80,111,-79,110,-90],'#92102d');
      path(c,[-1,-88,125,-93,127,-90,119,-82,-1,-78],'#48132d');
      path(c,[-1,-91,126,-95,133,-92,119,-87,-1,-84],light?'#ff5a20':'#db1b29');
      path(c,[-1,-91,130,-95,127,-93,-1,-88],light?'#ffe36e':'#ff9954');
      path(c,[3,-91,20,-91,18,-84,3,-84],cream);
      path(c,[119,-83,128,-100,137,-96,134,-80],'#c81e24');
      path(c,[119,-83,128,-100,136,-97,128,-96],'#ffe576');
      // Faceted tail, diffuser and four LED rings.
      path(c,[-1,-72,122,-76,141,-68,139,-41,112,-37,-1,-35],'#5e142f');
      path(c,[-1,-68,119,-72,134,-68,131,-46,105,-44,-1,-42],'#251c36');
      path(c,[109,-75,140,-79,148,-66,144,-39,137,-23,116,-23,132,-36,136,-71],light?'#ff761c':'#f52510');
      path(c,[138,-77,145,-71,146,-48],light?'#fff9a9':'#ffb321');
      for(const x of [70,105]){
        const y=-58-(x===105?1:0);
        glow(c,x,y,26,'#ff1808ea');
        oval(c,x,y,14,13,'#620c22'); oval(c,x,y,12,11,'#ff3915');
        oval(c,x,y,10.8,9.7,'#ffe37c'); oval(c,x,y,7.9,7.1,'#ef1b18');
        oval(c,x,y,5.4,5,'#831333'); oval(c,x-2,y-2,2.3,1.7,'#ffa947');
      }
      box(c,33,-60,15,4,'#ffac44'); box(c,33,-55,15,4,cream);
      path(c,[-1,-43,131,-47,145,-40,144,-26,139,-19,109,-16,-1,-14],light?'#ec271e':'#c0192a');
      path(c,[-1,-42,131,-46,141,-42,-1,-38],light?'#ffab43':'#ff6e39');
      path(c,[-1,-22,40,-21,65,-32,111,-32,123,-20,99,-11,-1,-8],'#361c32');
      path(c,[-1,-18,45,-18,65,-29,107,-29,116,-18,97,-11,-1,-10],'#0c1629');
      path(c,[3,-39,18,-39,19,-21,3,-20],cream);
      box(c,55,-24,3,12,'#443140');
      for(const x of [80,99]){
        oval(c,x,-18,9.1,8.6,'#89849b'); oval(c,x,-18,7,6.7,'#060f20');
        path(c,[x-7,-20,x-4,-25,x+3,-26],cream,1.8);
      }
      path(c,[123,-20,133,-24,146,-26,141,-20,137,-16,120,-16],light?'#ff651b':'#891033');
      c.restore();
    }
    box(c,-25,-65,50,25,ink);
    box(c,-23,-63,46,21,'#ffdf88');
    c.fillStyle=ink;c.font='bold 15px sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillText('LP 77',0,-51,41);
    box(c,-21,-72,42,3,'#ff7339');
  }

  // Foreground plants and broken stone. Seeded details keep nearby and distant
  // shots exactly repeatable when changing speed or scrubbing through a run.
  function flowers(c) {
    c.translate(202,113);
    for(let i=0;i<36;i++) {
      const x=rand(149+i)*260-130,y=-rand(207+i)*45;
      const w=22+rand(304+i)*18;
      oval(c,x,y,w,w*.8,['#194a50','#1a5c57','#52793e','#d7b73d','#448446'][i%5]);
    }
    for(let i=0;i<41;i++) {
      const x=rand(181+i)*276-138,y=rand(280+i)*24;
      const w=(rand(333+i)-.5)*121,h=-28-rand(i+12)*63;
      path(c,[x-8,y,x+w*.43,y+h*.63,x+w,y+h,x+12+w*.66,y+h*.52,x+16,y],
        ['#235456','#2a8662','#166a58','#286749','#8eaa38'][i%5]);
      path(c,[x+2,y-8,x+w,y+h,x+14+w*.68,y+h*.57],i%3?'#2e8e63':'#e2b833');
    }
    for(let i=0;i<16;i++) {
      const x=rand(303+i)*255-127,y=-rand(606+i)*52;
      const r=3+rand(79+i)*8;
      path(c,[x-r,y-r,x+1,y-r*.55,x+r,y-r,x+r*.73,y+5,x,y+9,x-r*.84,y+4],i%2?'#ff6f29':'#ee3130');
      path(c,[x-r,y-r,x+1,y-r*.55,x+r,y-r,x+.5*r,y],gold);
    }
  }

  function rocks(c) {
    c.translate(204,410);
    path(c,[-199,20,-172,-104,-126,-156,-118,-223,-62,-291,4,-305,30,-345,73,-355,
      135,-396,224,-364,250,-221,237,-144,266,-14,123,22],
      wash(c,-350,5,'#db7850','#7a3c53','#183a46'));
    path(c,[-199,20,-172,-104,-126,-156,-118,-223,-62,-291,4,-305,30,-345,73,-355,
      135,-396,165,-388,80,-343,28,-314,9,-261,-76,-182,-75,-111,-122,-79,-148,-30],
      '#df7940');
    path(c,[-175,-102,-122,-162,-115,-222,-65,-288,5,-303,-41,-270,-90,-201,-116,-137],
      '#faaa56');
    path(c,[-62,-39,-22,-150,3,-140,24,-225,148,-295,204,-222,124,-168,127,-63,
      31,-70,-7,-12],'#542e4b');
    path(c,[14,-177,34,-218,148,-295,86,-213,72,-166,29,-100],'#d26840');
    path(c,[-163,-119,-123,-203,-88,-232,-110,-172,-88,-195,-92,-162,-55,-185,-105,-109],
      '#b75b48');
    for(let i=0;i<11;i++){
      const x=rand(i+202)*230-106;
      const y=-293-x*.52+rand(i+89)*49;
      const r=rand(i+86)*14+7;
      oval(c,x,y,r*1.5,r,i%2?'#276856':'#28554c');
      oval(c,x-r*.7,y-r*.39,r*.75,r*.45,i%3?'#568143':'#ca923a');
    }
  }

  function sign(c,p,side) {
    c.save();c.translate(p.x+p.w*side*1.245,p.y);c.scale(side*p.s,p.s);
    box(c,-6,-117,12,114,ink);box(c,-6,-117,4,114,'#f6ce88');
    path(c,[-56,-179,81,-162,81,-76,-56,-79],ink);
    path(c,[-50,-171,75,-156,75,-82,-50,-86],'#ffc626');
    for(let i=0;i<2;i++){
      const a=i*53;
      path(c,[-42+a,-126+a*.09,-10+a,-164+a*.13,14+a,-161+a*.13,-16+a,-124+a*.08,
        14+a,-90+a*.04,-13+a,-91+a*.04],ink);
    }
    c.restore();
  }

  function banner(c,p,side) {
    c.save();c.translate(p.x+p.w*side*1.23,p.y);c.scale(side*p.s,p.s);
    box(c,-4,-241,8,241,'#493348');
    box(c,-4,-241,3.8,241,cream);
    path(c,[0,-241,30,-235,62,-221,56,-124,0,-74],'#f84325');
    path(c,[0,-230,30,-225,62,-211,60,-198,27,-210,0,-219],gold);
    path(c,[0,-93,58,-140,56,-123,0,-76],cream);
    path(c,[6,-194,24,-190,19,-131,7,-122],cream);
    path(c,[30,-187,49,-179,44,-147,29,-139],cream);
    c.restore();
  }

  function guide(c,project,d,x,radius) {
    // Three chevrons painted on the road before each checkpoint.
    // The threshold is measured at the center of the rear axle.
    for(let j=0;j<3;j++) {
      const dst=d-9-9*j;
      if(dst< -10 || dst>146)continue;
      const ps=[];
      for(const [side,m] of [[-1,0],[0,3.8],[1,0],[1,3],[0,6.8],[-1,3]]) {
        const p=project(dst+m);
        ps.push(p.x+p.w*(x+side*radius*.65),p.y);
      }
      c.save();
      c.globalAlpha=clamp((145-dst)/21)*(.8-j*.12);
      path(c,ps,'#79ffe7');
      c.restore();
    }
  }

  function particles(c,frame,p,hit) {
    const life=frame/33;
    if(!hit||life<0||life>=1)return;
    c.save();
    c.globalAlpha=1-life*life;
    const x=p.x,y=p.y;
    for(let i=0;i<42;i++) {
      const side=i%2?1:-1;
      const dx=side*(164+life*(rand(i+1)-.32)*524);
      const dy=-42-life*(rand(i+2)*405+335)+life*life*481;
      c.save();
      c.translate(x+dx,y+dy);c.rotate(11*life+i);
      box(c,-3,-6,6,14,[cream,'#00f2cc','#ff9039','#ffe14a'][i%4]);
      c.restore();
    }
    c.restore();
  }

  function spray(c,state) {
    // Tire spray depends on lateral speed, never wall clock time.
    const v=state.v,slip=clamp((abs(v)-.26)/1.24);
    if(!slip||!state.frame)return;
    c.save();
    for(const side of [-1,1]) {
      const x=side*112;
      c.globalAlpha=slip*.33;
      path(c,[x-12,-6,x+16,-6,x+17+side*52-v*80,132,x-22+side*52-v*80,132],
        wash(c,-3,134,'#13192a','#24223400'));
      for(let i=0;i<10;i++) {
        const life=frac(state.frame/16+i*.2487),dx=side*(38+rand(i)*48)-v*58;
        const width=18+life*39;
        c.globalAlpha=slip*(1-life)*.33;
        oval(c,x+dx*life,(108-rand(i+12)*66)*life-8,width,width*.55,'#d0e9e9');
        c.globalAlpha=slip*(1-life)*.54;
        const x0=x+dx*life,y0=135*life;
        path(c,[x0-2,y0,x0+2,y0,x0+dx*.27,y0+41],i%2?'#ffca5e':cream);
      }
    }
    c.restore();
  }

  function portal(c,p) {
    c.save(); c.translate(p.x,p.y); c.scale(p.w/25,p.w/25);
    path(c,[-78,0,-58,-25,-29,-47,1,-52,47,-47,75,-20,87,37,34,8,-41,2],
      wash(c,-44,15,'#e97b46','#865365','#344052'));
    path(c,[-79,0,-48,-35,-23,-49,21,-53,59,-45,34,-37,-7,-45,-38,-34,-71,-3],'#35694f');
    for(let i=0;i<3;i++){
      const r=[38,34,30][i];
      c.fillStyle=['#9b5362','#ffc77f','#201b37'][i];
      c.beginPath(); c.arc(0,-3,r,PI,PI*2); c.lineTo(r,4); c.lineTo(-r,4); c.fill();
    }
    for(let side of [-1,1]){
      for(let i=0;i<4;i++) {
        const scale=1-.19*i;
        box(c,side*21*scale-2,-21*scale,4*scale,3*scale,'#ffd785');
      }
    }
    c.restore();
  }

  function glitter(c,t) {
    // Specular flecks along the sun's reflection.
    for(let i=0;i<34;i++){
      const x=402+(rand(i+9)-.5)*419,y=251+rand(i+42)*132;
      const mag=max(0,sin(t*.066+rand(i+73)*2*PI))**4;
      const r=(1.7+rand(i+19)*5.5)*mag;
      if(r<1.1)continue;
      path(c,[x-r*1.8,y,x-r*.22,y+.8,x,y+r,x+r*.25,y+.9,x+r*1.8,y,
        x+r*.22,y-.9,x,y-r,x-r*.25,y-.8],'#fffcdc');
    }
  }


  // Road width and lane position use the same projection as the center of each gate.
  // Distance is in simulation ticks. The car sits at d=0, where the scale is 1.
  function camera(t,playerX) {
    const turn = -.8*cos(t/63)+.38*sin(t/40);
    const bend = 195-60*sin(t*.024);
    const follow = HALF_ROAD * .38 * playerX;
    function project(d) {
      const s=LENS/(LENS+d), r=1-s;
      const shift=s>=1?0:r*r*(bend*r*r*r+turn*528*s);
      return {s, x:W/2-follow*s+shift, y:HORIZON+RISE*s, w:HALF_ROAD*s};
    }
    return project;
  }

  function roadway(c,t,project,night) {
    const near=LENS*RISE/(H+4-HORIZON)-LENS;
    const road=[project(700)];
    for(let i=0; i<=64;i++){
      const s=.07+i*(1.62-.07)/64;
      road.push(project(LENS*(1/s-1)));
    }
    function strip(a,b,col){
      const pts=[];
      for (const p of road) pts.push(p.x+p.w*a,p.y);
      for (let i=road.length-1;i>=0;i--){
        const p=road[i];
        pts.push(p.x+p.w*b,p.y);
      }
      path(c,pts,col);
    }
    // Sunlit ledges and jagged foreground outcrops on the landward side.
    const edge=[],wall=[];
    for(const p of road){
      edge.push(p.x+p.w*1.07,p.y);
      wall.push(p.x+p.w*1.17,p.y-36*p.s);
    }
    path(c,[...edge,W+12,H+16,W+12,225,763,246],wash(c,265,H,
      '#ffc87a','#d88453','#61464c','#271d36'));
    path(c,[...wall,W+20,H+16,W+50,-45,1150,-33,1092,33,1033,44,1003,97,981,96,914,163,
      874,173,823,238,775,254],wash(c,35,574,'#cd6652','#943f51','#482f4c','#152f43'));
    path(c,[831,237,897,164,942,153,977,101,1009,89,1031,43,1084,37,1145,-28,1235,-18,1124,59,
      1101,113,1051,149,1021,214,960,264,976,193,963,178,925,211,882,233],'#fa9453');
    path(c,[903,188,938,157,949,153,981,101,1009,89,1030,43,1091,34,1140,-29,1145,-17,1092,44,1040,51,
      1016,97,983,110,949,168,936,162],'#ffdc70');
    path(c,[1065,216,1086,119,1153,71,1202,17,1286,-13,1303,158,1212,187,1162,322,1066,362,1011,418,
      899,386,964,304,1004,300],'#542f49');
    path(c,[1102,158,1158,61,1297,-44,1294,24,1204,94,1179,164,1114,266,1152,145,1111,205,1052,260],
      '#c65a46');
    path(c,[1125,163,1162,65,1267,-20,1278,-11,1177,81,1170,118],'#ff9c45');

    if(night){
      // Clip the tint to the cliff profile so it never dims the stars.
      path(c,[828,240,900,164,944,154,981,97,1011,89,1030,43,1092,33,1139,-5,1300,-5,1300,736,880,720,776,253],wash(c,0,H,'#20194cce','#202464d6','#0e103bd9'));
      path(c,[916,168,967,117,998,90,1052,41,1118,23,1056,54,999,98,974,121],'#e480b4');
    }
    portal(c,road[0]);
    // Road shoulder and edge paint.
    strip(-1.58,1.30,wash(c,260,605,'#ffb867','#ffb456','#e86731','#8b453e'));
    strip(-1.195,-1.127,'#ffd37a');
    strip(1.126,1.35,wash(c,260,H,'#ffbe68','#a7624a','#482438'));
    strip(-1.04,1.04,night?wash(c,254,H,'#83699f','#35457a','#162653','#101637'):wash(c,255,HORIZON+RISE*1.4,'#8d7888',[.22,'#646984'],[.57,'#464d70'],'#282f49'));
    strip(-1.025,-.45,gradient(c,76,0,632,6,'#ff894524','#ffa16057','#ffbc7800'));
    strip(.47,1,gradient(c,866,0,1220,0,'#38275001','#221e4785'));
    for(let side of [-1,1]){
      strip(1.0*side,1.099*side,'#ef3b2f');
      strip(1.097*side,1.114*side,'#963037');
      strip(.975*side,1.00*side,cream);
      strip(.935*side,.943*side,'#ffc77e');
      strip(.902*side,.936*side,'#34355440');
      strip(.363*side,.406*side,'#2a21381c');
      strip(.598*side,.626*side,'#301f361c');
    }
    for(let i=floor((t+373)/4); i>=floor((t+near)/4);--i) {
      const d=i*4-t;
      const p=project(max(near,d)),q=project(d+4);
      function bar(a,b,fill) {
        path(c,[p.x+a*p.w,p.y,p.x+b*p.w,p.y,q.x+b*q.w,q.y,q.x+a*q.w,q.y],fill);
      }
      if(i%2===0) {
        bar(1,1.099,'#fff1ca');
        bar(-1.099,-1,'#fff1ca');
      }
      if(i%3===0) bar(-.019,.019,'#ffe8a9');
      if(i%3===1) {
        bar(.906,.93,'#fff1c5');
        bar(-.906,-.93,'#fff1c5');
      }
      for(let j=0;j<(i*4-t<110?3:0);j++){
        const x=rand(i*11+j)*1.84-.92;
        bar(x,x+.004, j%2?'#2a233113':'#fffced14');
      }
    }
  }

  function barriers(c,t,project){
    const road=[];
    for(let i=0;i<=54;i++)road.push(project(LENS/(.068+1.56*i/54)-LENS));
    // Low coastal safety rail broken into posts and highlighted steel bands.
    function rail(side,x,top,bottom,paint) {
      const points=[];
      for(const p of road)points.push(p.x+side*x*p.w,p.y-p.w*top);
      for(let j=road.length-1;j>=0;--j){
        const p=road[j]; points.push(p.x+side*x*p.w,p.y-p.w*bottom);
      }
      path(c,points,paint);
    }
    for(let side of [-1,1]) {
      for(let i=floor((t+226)/10);i>=floor((t-14)/10);--i){
        const p=project(i*10-t);
        const x=p.x+side*1.19*p.w;
        box(c,x-7*p.s,p.y-49*p.s,14*p.s,49*p.s,'#253748');
        box(c,x-9*p.s,p.y-49*p.s,9*p.s,29*p.s,'#f04a28');
        box(c,x-9*p.s,p.y-50*p.s,18*p.s,8*p.s,gold);
      }
      rail(side,1.163,.081,.027,'#59415a');
      rail(side,1.163,.078,.051,'#ffe7bb');
      rail(side,1.163,.063,.056,'#ffad61');
      rail(side,1.163,.043,.036,'#a69096');
    }
  }

  function gate(c,p,hole,radius,hit,index) {
    if (p.s<.09) return;
    c.save(); c.translate(p.x+p.w*hole,p.y); c.scale(p.s,p.s);
    const half=HALF_ROAD*radius, top=-236-max(0,p.s-1)*121;
    const neon=hit===false?'#ff8267':'#27ffdf';
    const dark=hit===false?'#ad2551':'#0c6f7d';
    path(c,[-half-13,0,half+13,0,half+13,18,-half-13,18],'#16213675');
    box(c,-half,-6,half*2,10,neon);
    for(let j=0;j<12;j++)box(c,-half+(j+.1)*half/6,-1,half/12,5,cream);
    for(let side of [-1,1]) {
      c.save(); c.scale(side,1);
      path(c,[half,0,half,top+17,half+26,top,half+26,0],ink);
      box(c,half+3,top+10,17,-top-10,dark);
      box(c,half,top+6,9,-top-6,neon);
      box(c,half+4,top+6,4,-top-6,'#ebfff3');
      for(let i=0;i<4;i++){
        const v=-i*46;
        path(c,[half+10,v-7,half+23,v-20,half+23,v-38,half+10,v-28],neon);
      }
      path(c,[half-3,0,half-3,-32,half+25,-52,half+34,-5,half+34,0],ink);
      box(c,half-3,-20,31,7,neon);
      glow(c,half,-6,42,hit===false?'#ff783a9c':'#52fff98d');
      c.restore();
    }
    path(c,[-half-28,top,-half-5,top-33,half+5,top-33,half+28,top,half+28,top+17,-half-28,
      top+17],ink);
    box(c,-half-26,top+6,(half+26)*2,10,neon);
    for(let i=-8;i<8;i++) {
      for(let r=0;r<2;r++) if((i+r)%2===0)box(c,i*half/8,top-29+r*17,half/8,17,cream);
    }
    c.translate(0,top-3);
    const badge=1+clamp((.5-p.s)*2)*.75;
    c.scale(badge,badge);
    path(c,[-56,-38,56,-38,35,16,0,35,-35,16],dark);
    path(c,[-42,-30,42,-30,29,14,0,29,-29,14],neon);
    if(hit===true) {
      path(c,[-21,-4,-7,9,19,-17],ink,10);
    } else if(hit===false) {
      path(c,[-15,-19,15,10],ink,10);
      path(c,[15,-19,-15,10],ink,10);
    } else {
      c.fillStyle=ink; c.textBaseline='middle'; c.textAlign='center'; c.font='900 49px sans-serif';
      c.fillText(String(index+1),0,1);
    }
    c.restore();
  }

  function roadside(c,t,project,art,options,state) {
    const objects=[];
    const add=(d,draw)=>{
      if(d>=-14 && d<315)objects.push({d,draw});
    };
    function palmAt(d,side,size,offset) {
      add(d,p=>{
        c.save();c.translate(p.x+p.w*side*offset,p.y); c.scale(-side*p.s*size,p.s*size);
        const resolution=p.s*size*c.canvas.width/W;
        c.drawImage(art.palms.find(m=>m.width/612>=resolution*1.05)||art.palms.at(-1),-236,-603,612,640);
        c.restore();
      });
    }
    for(let i=-2;i<10;i++) {
      palmAt(i*88+7-t,-1,.99+rand(i)*.24,1.33);
      if(i%3===1)palmAt(i*88+22-t,-1,.73+rand(i+61)*.13,1.53);
      palmAt(i*97+8-t,1,1.12+rand(i+33)*.21,1.34);
      if(i%3!==1)palmAt(i*97+31-t,1,.85+rand(i+13)*.23,1.28);
    }
    function vergeAt(d,side,size,offset,stone) {
      add(d,p=>{
        const x=p.x+p.w*side*offset;
        if(x-264*p.s*size>W || x+264*p.s*size<0)return;
        c.save();c.translate(x,p.y);
        const s=p.s*size;
        c.scale(s,s);
        const idx=clamp(floor(s*c.canvas.width/W*3.4),0,2);
        if(stone) c.drawImage(art.stones[idx],-204,-410,480,448);
        else c.drawImage(art.bushes[idx],-202,-113,400,144);
        c.restore();
      });
    }
    for(let i=floor((t-17)/14);i*14<t+206;i++){
      const d=i*14-t;
      if(i%3===0)vergeAt(d,1,.78+rand(i+1)*.63,1.72,true);
      vergeAt(d+4,1,.64+rand(i+5)*.55,1.48,false);
      vergeAt(d,-1,.49+rand(i+11)*.37,1.44,false);
    }
    (options.gates || defaultGates).forEach((obj,i)=>{
      const side=obj.x<0?1:-1;
      add(obj.frame-93-t,p=>{
        if(i>0)c.globalAlpha*=clamp((125-obj.frame+t)/17);
        sign(c,p,side);
      });
      add(obj.frame-10-t,p=>banner(c,p,-side));
      add(obj.frame+11-t,p=>banner(c,p,-side));
      add(obj.frame+33-t,p=>banner(c,p,-side));
    });
    objects.sort((a,b)=>b.d-a.d);
    for(const o of objects) {
      c.globalAlpha=clamp((315-o.d)/84);
      o.draw(project(o.d));
    }
    c.globalAlpha=1;
  }

  function driver(c,p,state,art,ghostX) {
    const ghost=Number.isFinite(ghostX),speed=ghost?0:clamp(state.v/2.2,-1,1);
    const x=p.x+p.w*(ghost?ghostX:state.x);
    c.save(); c.translate(x,CAR_Y+sin(state.frame*1.27)*.5);
    c.scale(.88,.88);
    if(ghost)c.globalAlpha=.55;
    else spray(c,state);
    oval(c,4,-6,153,24,'#05142a5d');
    oval(c,3,-6,144,19,'#101626aa');
    c.rotate(speed*.051);
    c.transform(1,0,-speed*.13,1,0,0);
    c.drawImage(ghost?art.ghost:art.coupe,-175,-166,350,181);
    c.restore();
  }

  // Tint transparent roadside sprites once per size. Keep the amber edge
  // light on the upper leaves without adding a filter to every frame.
  function nightArt(c,art) {
    const shade=(images,top,bottom)=>images.map(source=>paint(c,source.width,source.height,g=>{
      const w=source.width,h=source.height;
      g.drawImage(source,0,0);
      g.globalCompositeOperation='source-atop';
      box(g,0,0,w,h,wash(g,0,h,top,bottom));
    },1));
    return {
      palms:shade(art.palms,'#2338774d','#1616489e'),
      bushes:shade(art.bushes,'#2f458c66','#071439b5'),
      stones:shade(art.stones,'#493b908f','#0c1648d9')
    };
  }
  let surfaces;
  function draw(ctx,state,options={}) {
    const c=ctx;
    if (!surfaces) {
      const car=paint(c,350,181,coupe,2);
      surfaces={
        scenery:paint(c,W+192,H,distantCoast,c.canvas.width>W?1.5:1),
        palms:[.125,.25,.5,1.5].map(scale=>paint(c,612,640,palm,scale)),
        stones:[.25,.5,1.25].map(s=>paint(c,480,448,rocks,s)),
        bushes:[.25,.5,1.25].map(s=>paint(c,400,144,flowers,s)),
        coupe:car,
        ghost:paint(c,350,181,g=>{
          g.drawImage(car,0,0,350,181);
          g.globalCompositeOperation='source-atop';
          box(g,0,0,350,181,'#36d9ffac');
          path(g,[34,91,65,75,106,13,232,12,280,73,314,90], '#d3fffe',5);
        })
      };
    }
    const t=state.frame,project=camera(t,state.x);
    c.save();
    c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);
    c.globalAlpha=1;
    c.globalCompositeOperation='source-over';
    if(options.pane!=null){
      // In split view pan with the axle. Leave space toward the nearest gate.
      const shift=clamp(state.x*238,-256,256);
      c.translate((options.pane ? 320 : -320)-shift,0);
    }
    const dx=-state.x*20+32*sin(t/91);
    if(options.night){
      surfaces.night??=paint(c,W+192,H,moonBay,1.25);
      c.drawImage(surfaces.night,-96+dx,0,W+192,H);
      const y=119+sin(t/63)*39;
      path(c,[756+dx,119,410+dx,y-27,410+dx,y+27],
        gradient(c,410+dx,0,756+dx,0,'#feffc500','#fff6cc78'));
    }else{
      c.drawImage(surfaces.scenery,-96+dx,0,W+192,H);
      glitter(c,t);
    }
    roadway(c,t,project,options.night);
    if(options.night)surfaces.shaded??=nightArt(c,surfaces);
    roadside(c,t,project,options.night?surfaces.shaded:surfaces,options,state);
    barriers(c,t,project);
    if(options.night)afterDark(c,t,project,state.x);
    const gates=options.gates||defaultGates, radius=options.radius??.28;
    for(let i=gates.length-1;i>=0;i--){
      const obj=gates[i],d=obj.frame-t;
      if(d<0||d>=280)continue;
      guide(c,project,d,obj.x,radius);
      c.globalAlpha=clamp((280-d)/120);
      gate(c,project(d),obj.x,radius,d===0?state.hits?.[i]:undefined,i);
      c.globalAlpha=1;
    }
    if(Number.isFinite(options.ghostX))driver(c,project(0),state,surfaces,options.ghostX);
    driver(c,project(0),state,surfaces);
    if(options.night){
      const p=project(0);
      for(const side of [-1,1])glow(c,p.x+p.w*state.x+side*91,p.y-62,40,'#ff355d99');
    }
    // A short center marker distinguishes the scored axle point from the art.
    gates.forEach((obj,i)=>{
      const delta=t-obj.frame;
      if(delta < -19 || delta > 10)return;
      const p=project(0), x=p.x+p.w*state.x;
      const color=delta<0 ? gold : state.hits?.[i] ? '#49f9d6' : '#ff6845';
      c.globalAlpha=clamp((19+delta)/8)*clamp((10-delta)/7);
      path(c,[x-15,p.y-5,x+15,p.y-5,x,p.y+13],ink);
      path(c,[x-10,p.y-3,x+10,p.y-3,x,p.y+8],color);
      c.globalAlpha=1;
    });
    gates.forEach((obj,i)=>{
      const passed=t-obj.frame;
      if(passed<=0||passed>=33)return;
      if(passed<15){
        c.globalAlpha=clamp((15-passed)/16);
        gate(c,project(-passed),obj.x,radius,state.hits?.[i],i);
        c.globalAlpha=1;
      }
      const p=project(0);
      particles(c,passed,{x:p.x+obj.x*p.w,y:p.y},state.hits?.[i]);
    });
    c.restore();
  }

  // Side elevation for the garage. The warm belt line, split white stripe,
  // rear wing and LP 77 number follow the car in the driving view.
  function profile(c) {
    const fill=(d,paint)=>{
      c.fillStyle=paint;
      c.fill(new Path2D(d));
    };
    const line=(d,color,width=2)=>{
      c.strokeStyle=color;c.lineWidth=width;
      c.stroke(new Path2D(d));
    };
    function wheel(x,y) {
      c.save();c.translate(x,y);
      oval(c,0,0,57,57,wash(c,-58,58,'#0b0d16','#262635','#080811','#10111c'));
      oval(c,0,0,50,50,'#0c0d15');
      oval(c,0,0,44,44,wash(c,-44,44,'#eeccaa','#65687c','#1c1d2d','#958c91'));
      oval(c,0,0,40,40,'#090c19');
      oval(c,0,0,32,32,wash(c,-32,32,'#444658','#14182a'));
      oval(c,0,0,26,26,'#17192a');
      fill('M-27 -19 Q-41 -1 -29 15 L-20 8 -19 -12Z','#eb5036');
      for(let i=0;i<5;i++){
        c.rotate(PI*2/5);
        fill('M-7 1 -13 -36 -9 -39 1 -13 9 -39 13 -36 7 1Z','#383e53');
        fill('M-3 -6 -13 -36 -10 -38 0 -13 10 -38 7 -22 3 -7Z',
          wash(c,-38,-6,'#bcbac1','#676e80','#a9a8b1'));
        line('M-12 -35 -3 -13 0 -12','#ecded3',1.3);
      }
      oval(c,0,0,12,12,'#303343');
      oval(c,0,0,7,7,'#0c0d1a');
      oval(c,0,0,4,4,'#ffc878');
      c.restore();
    }
    c.save();
    c.setTransform(c.canvas.width/800,0,0,c.canvas.height/300,0,0);
    c.clearRect(0,0,800,300);
    c.save();c.translate(398,244);c.scale(1,.13);
    glow(c,0,0,395,'#db432d59');c.restore();
    oval(c,396,249,353,17,'#08091296');
    oval(c,397,247,315,9,'#07090ec7');
    // Underside and wing.
    fill('M51 189H730V223H633L606 212H184L156 228H83Z','#0b0c16');
    fill('M81 142 75 100 93 99 109 140Z','#8e1022');
    fill('M92 104 98 125H104L100 104Z','#ff8d51');
    fill('M28 80 103 84 114 94 105 105 43 103Z',wash(c,79,106,'#ffce84','#ff3f19','#7e1426'));
    fill('M28 80 102 84 92 88 39 86Z','#ffdc96');
    fill('M50 95H88L109 99 105 104H53Z','#591527');
    // Roof and glass.
    fill('M110 125 245 63Q280 48 328 49L407 51Q442 53 473 71L560 122Z',
      wash(c,47,126,'#ffda8f','#ff5720','#c71625','#e52121'));
    fill('M138 119 251 66Q276 55 316 56L404 58Q434 59 455 70L544 123Z','#131420');
    fill('M264 68Q284 59 313 60L404 62Q429 63 451 73L531 119 179 115Z',
      wash(c,64,119,'#667790','#344359','#1c2132','#111522'));
    fill('M419 64Q439 65 455 74L543 121H517Z','#0c1220');
    fill('M436 68 457 77 535 116 515 110Z','#aeb5b7');
    fill('M434 66 459 75 543 119 536 118Z','#ffdfab');
    fill('M308 60H324L303 116H286Z','#10101c');
    fill('M327 60H331L316 115H310Z','#171625');
    fill('M282 66 303 62 241 111H209Z','#ffcdad45');
    fill('M346 63 397 64 350 98 314 104Z','#ffdfbc27');
    fill('M245 103Q260 81 279 92L286 109 273 115H224Z','#131a29');
    fill('M339 112Q341 94 362 90L373 95 384 115Z','#131826');
    line('M406 117 442 107 449 113 475 114','#131829',7);
    line('M221 77 254 62 Q281 49 327 50L406 52Q436 54 467 68L519 96','#ffd597',4);
    // Fenders, sill, side intake and door.
    const body='M39 130 54 115 135 113 219 108 489 114 573 118 687 143 732 160 750 180 745 201 757 215 730 225 675 226 Q677 147 612 145 Q541 141 546 225 L247 227 Q251 144 180 144 Q111 144 115 219 L58 208 39 187Z';
    fill(body,wash(c,108,227,'#ffb555',[.12,'#ff5d21'],[.38,'#ff3020'],[.46,'#f83b1c'],[.5,'#aa1026'],[.78,'#da1825'],'#710e26'));
    fill('M55 116 219 108 491 114 573 118 685 143 640 140 559 127 331 121 109 124 41 131Z','#ff762e');
    fill('M39 131 58 115 215 108 491 114 572 118 684 142 566 123 219 114 61 120Z','#ffcf80');
    fill('M39 132 81 130 83 154 40 151Z','#381020');
    fill('M40 136 77 135 78 144 40 146Z','#ff442a');
    fill('M40 136 75 135 77 139 40 140Z','#ffe072');
    fill('M40 161 102 162 94 172H40Z','#12131f');
    fill('M41 185 107 196 111 214 60 206Z','#741126');
    line('M101 162Q148 119 209 135L270 153H545L583 137 649 143 680 161 728 164','#ff9854',4);
    line('M111 183 Q122 139 180 139 Q240 139 249 197M543 196Q554 137 612 139Q664 138 680 196','#a61223',5);
    line('M114 182Q135 125 203 143M556 160Q605 114 662 158','#ffbd65',3);
    fill('M201 121 314 120 277 147 248 147Z','#ff4a18');
    fill('M244 151 321 143 289 200 260 204Z','#a51221');
    fill('M253 156 306 150 284 193 266 197Z','#161625');
    for(let j=0;j<3;j++)path(c,[257+j*4,163+j*10,298-j*5,158+j*10],'#f73625',3);
    fill('M318 124 499 126 516 146 496 199 301 200Z',
      wash(c,124,203,'#ff5c20','#ff3215','#c41420','#eb2820'));
    line('M315 121 303 163 303 200 491 201 511 180 517 143 492 120','#9b1421',2);
    line('M309 190 450 184 501 165 490 195 312 197','#ff4f24',3);
    fill('M259 202 535 195 544 220 246 225Z','#910f23');
    fill('M249 211 538 209 540 217 247 221Z','#ff4222');
    fill('M243 223H546L552 230 234 233Z','#090a12');
    fill('M299 215 374 211 510 208 525 211 308 218Z','#ffb64a');
    fill('M322 135H357L353 143H318Z','#471829');
    box(c,323,135,29,3,'#ffbd78');
    fill('M479 121 489 100H512L520 110 513 116H495L492 124Z','#0d1120');
    fill('M478 109 484 99 510 100 514 108Z','#ff5121');
    line('M483 101 505 100','#ffcf7b',3);
    // White rally stripes and a low front splitter.
    fill('M599 124 614 127 635 139 618 136ZM619 128 629 130 653 142 639 139Z','#fff4d4');
    fill('M680 149 728 160 742 174 705 172Z','#160f1c');
    fill('M687 152 727 162 735 170 706 168Z','#ffdd90');
    fill('M700 157 725 162 731 166 714 165Z','#fffbe7');
    fill('M685 184H747L744 197H689Z','#240e1b');
    fill('M703 186H742L741 191H706Z','#090d17');
    fill('M677 216 754 210 767 218 762 226 674 229Z','#100f18');
    line('M685 215 746 210 754 213','#ffb461',3);
    fill('M371 128H441L425 197H355Z','#fff0d4');
    c.save();c.translate(377,139);c.transform(1,0,-.22,1,0,0);
    for(let i=0;i<2;i++){
      fill('M0 0H24V10L14 48H2L14 10H0Z','#211a25');
      c.translate(26,0);
    }
    c.restore();
    wheel(181,203);wheel(611,203);
    c.restore();
  }

  // Viewed from the paddock. The same car stays visible in profile when
  // a replay pauses with its nose directly under a gate.
  function pit(c, night) {
    c.save();
    c.setTransform(c.canvas.width/1152,0,0,c.canvas.height/320,0,0);
    const sky=night?['#12204e','#5254ac','#bb8ab4']:['#4d7692','#ec8a67','#ffde94'];
    box(c,0,0,1152,205,wash(c,0,190,...sky));
    const sun=night?948:869;
    if(night)for(let i=0;i<88;i++)oval(c,320+rand(i)*838,rand(i+360)*112,1.4,1.4,'#dcecff9e');
    glow(c,sun,91,151,night?'#6e98ffc9':'#ffb246be');
    oval(c,sun,91,63,63,night?'#edeaff':'#fff2af');
    if(night)oval(c,sun-19,68,58,56,'#4e59a1');
    cloud(c,654,34,233,23,night?'#7583c9':'#f8ba88',night?'#5564b2':'#f09a73');
    cloud(c,977,111,314,27,night?'#918ac7':'#ffdaa2',night?'#635baa':'#f7ae79');
    path(c,[390,174,444,97,531,83,648,132,694,128,770,154,826,155,917,118,951,132,1049,77,1152,84,1152,185,390,185],
      night?'#423b76':'#bd675e');
    path(c,[334,122,450,108,537,136,622,127,737,168,933,164,981,142,1034,148,1152,92,1152,204,320,204],
      night?'#2e3668':'#674768');
    box(c,0,180,1152,30,night?'#5585ae':'#eaad85');
    const dim=night?'#132047':'#222940';
    for(let i=0;i<32;i++){
      const x=392+i*24,h=12+Math.floor(rand(i+666)*48);
      box(c,x,184-h,22,h,dim);
      for(let j=0;j<h/10-1;j++)box(c,x+4,188-h+j*10,11,3,j%3?'#7092ad':'#ffc989');
    }
    for(const [x,s] of [[492,.29],[1060,.26],[1117,.4],[596,.21]]){
      c.save();c.translate(x,212);c.scale(-s,s);c.translate(-236,-603);palm(c);c.restore();
    }
    box(c,0,197,1152,25,'#232839');
    box(c,0,197,1152,4,night?'#a4cef0':'#ffe4a5');
    box(c,0,222,1152,98,wash(c,222,320,night?'#534c79':'#915c60','#232940','#151d30'));
    for(let i=0;i<8;i++)path(c,[i*170,280,i*170+99,280,i*170+85,284,i*170-14,284],'#ffead479');
    path(c,[0,0,517,0,386,320,0,320],gradient(c,0,0,465,170,'#15223b','#1e2b44'));
    for(let i=0;i<3;i++){
      const x=468+i*29;
      path(c,[x,0,x+16,0,x-115,320,x-131,320],i===2?'#ff9665b8':'#ffffff21');
    }
    path(c,[0,0,1152,0,1152,10,0,10],'#10192d');
    for(let i=0;i<5;i++)box(c,490+i*154,9,86,4,'#fbe5c8');
    c.restore();
  }
  globalThis.Coast = {draw,profile,pit};
})();
