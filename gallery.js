// Original cartridge covers for the browser shelf. No remote images.
(function(root){
  'use strict';
  const sky=(a,b)=>[a,b];
  const skyline=(colors,scene)=>({colors,scene});
  const glitter=(x,y,r=4)=>`<path fill="#fff8d6" d="M${x} ${y-r}l${r*.24} ${r*.76} ${r*.76} ${r*.24} -${r*.76} ${r*.24} -${r*.24} ${r*.76} -${r*.24} -${r*.76} -${r*.76} -${r*.24} ${r*.76} -${r*.24}Z"/>`;
  const sparkles=glitter(85,18,4)+glitter(165,56,3)+glitter(101,31,2)+glitter(154,12,3);
  const pine=(x,y,k)=>`<path fill="#144554" transform="translate(${x} ${y}) scale(${k})" d="M0 0l-8 15h4l-7 9h6l-8 10h26l-8-10h6l-7-9h4Z"/>`;
  const scenes={
    jump:skyline(sky('#208fb2','#ffdf99'),`
      <circle cx="151" cy="28" r="19" fill="#ffedbb"/>
      <path fill="#fff7d7" d="M64 21h40q-3-4-9-4-8-13-16 0-10-1-15 4M125 28h67v6h-52Z"/>
      <path fill="#678eb1" d="M47 75l33-41 14 10 10-12 26 19 24-28 35 34v23Z"/>
      <path fill="#faf3dd" d="M149 29l5-6 10 10-9-3-3 5zM72 45l8-11 11 10-8-3-4 4-2-4Z"/>
      <path fill="#236979" d="M0 61Q88 41 126 61T180 49V87H0Z"/>
      ${pine(168,35,1.45)}${pine(155,50,.8)}${pine(79,40,1.25)}
      <g stroke="#322334" stroke-width="2.2" stroke-linejoin="round" transform="translate(112 24) rotate(-14)">
      <path fill="#fb7131" d="M6 21Q-11-6-28 3q4 24 28 24Z"/><path fill="#fff2d3" d="M-24 12l-7-11 13 1-4 3 3 3Z" stroke="none"/>
      <path fill="#d84326" d="M3 14l-19-7 3 5-6 3 22 2"/><path fill="#f87227" d="M-3 10L0-9l9 9h8l10-8 1 15 6 5-16 7-6 11-15-3Z"/>
      <path d="M1 11l8 2 10-1 10-6 4 6-16 7-14-3Z" stroke="none" fill="#fff4d8"/>
      <path fill="#24364a" d="M-1 23l4 4-7 7-4-3zm12 3 9 5-4 5-9-7Z"/>
      <path fill="#ffbd46" d="M-6 13l17 3-2 9-15-3Z"/><path d="M22 6v3m8 2h4" stroke-linecap="round" stroke-width="3"/></g>${sparkles}`),
    orbit:skyline(sky('#221d57','#a84c83'),`
      <circle cx="160" cy="5" r="33" fill="#d66779"/><path d="M126 0q20 13 61 6M130 12q24 11 61 5" fill="none" stroke="#f29679" stroke-width="5"/>
      <ellipse cx="155" cy="11" rx="54" ry="8" transform="rotate(-12 155 11)" stroke="#ffd79b" stroke-width="3" fill="none"/>
      <path d="M55 67L94 7M155 65l16-22M104 74l16-27" stroke="#ff9974" stroke-width="2"/>
      <g transform="translate(125 35) rotate(24)" stroke="#1b2445" stroke-width="2" stroke-linejoin="round">
        <path d="M-7 9L0 46 8 9" fill="#70dcff" stroke="none"/><path fill="#fff5c8" d="M-5 11L0 32l5-21Z" stroke="none"/>
        <path d="M0-28l9 21 21 20v9L9 15 0 19-9 15l-21 7v-9L-9-7Z" fill="#fbefd2"/>
        <path d="M-9 1l-20 17 16-6L-6 16M9 1l20 17-16-6-7 4" fill="#ff773c"/>
        <path d="M0-26l8 21L6 9l-6 7-6-7-2-14Z" fill="#4889d8"/>
        <path fill="#c0fbff" d="M0-15l4 9-4 6-4-6Z" stroke="none"/>
      </g>${sparkles}${glitter(91,44,5)}`),
    duel:skyline(sky('#512956','#eb865c'),`
      <circle cx="130" cy="34" r="32" fill="#ffd98d"/>
      <path fill="#452744" d="M53 66l37-32 1-27 6 9 3 22 24 12 30-10 8-34 6 24 15 3v44H55Z"/>
      <path fill="#fd7447" d="M120 31Q99-8 73 20l17 2-5 8q14-12 30 5"/>
      <g stroke="#171e38" stroke-width="2.6" stroke-linejoin="round">
       <path fill="#5261ae" d="M100 81l8-32 23-4 18 34"/>
       <path fill="#8dddee" d="M101 36q1-26 20-26t25 21l-11 19-30-5Z"/>
       <path fill="#314067" d="M101 36q3-20 15-23-10 11-4 24l23 6v8l-32-6Z"/>
       <path fill="#24243f" d="M119 30l28 2-8 22-20-9Z"/>
       <path d="M125 35l16 1" stroke="#85f6e4" stroke-linecap="round"/>
       <path fill="#fff7be" d="M141 54l29-35 1 14-22 28Z"/>
       <path d="M137 48l17 14" stroke="#ffb74b" stroke-width="5"/>
       <path d="M89 44l20-5 17 11-8 19-14 8-13-14Z" fill="#e7593e" stroke="#ffcd73" stroke-width="4"/>
       <path d="M108 48l6 10-8 8-6-10Z" fill="#ffd778" stroke="none"/>
      </g>${glitter(155,17,5)}`),
    prism:skyline(sky('#125464','#142942'),`
      <path stroke="#327278" stroke-width="1.1" fill="none" d="M0 15h180M0 37h180M0 59h180M86 0v78M108 0v78M130 0v78M152 0v78M174 0v78"/>
      <path fill="none" d="M46 53h51V17h59v36h24" stroke="#e2b35b" stroke-width="5"/>
      <path fill="none" d="M46 53h51V17h59v36h24" stroke="#fff9af" stroke-width="2.3"/>
      <g transform="translate(127 36)">
       <path fill="#ffe797" d="M0-35L28 0 0 35-28 0Z"/>
       <path fill="#68dfee" d="M0-29L23 0 0 29-23 0Z"/>
       <path fill="#13689a" d="M0 29L-23 0h46Z"/><path fill="#c6faff" d="M0-29L-9 0h-14Z"/>
       <path fill="#2296ba" d="M0-29L9 0h14Z"/><path fill="#225188" d="M0 29L-9 0H9Z"/>
      </g>${sparkles}${glitter(116,19,7)}`),
    farm:skyline(sky('#80c7c3','#ffd89c'),`
      <circle cx="93" cy="26" r="15" fill="#fff6bd"/><path fill="#508880" d="M48 45l36-25 13 8 15-15 16 14 21-21 36 27v43H55Z"/>
      <path fill="#bbd066" d="M0 49q57-17 112-9t70-6v50H0Z"/>
      <circle cx="159" cy="37" r="19" fill="#61963a"/><circle cx="164" cy="27" r="14" fill="#a9c53b"/>
      <path fill="#ad4d2a" d="M96 55V32l18-19 27 2 15 19v21Z"/>
      <path fill="#ef8f37" d="M96 55V32l18-19 17 19v23Z"/><path fill="#b7392c" d="M114 13h29l20 21h-32Z"/>
      <path stroke="#ffefbf" stroke-width="3.5" fill="none" d="M91 35l22-23 20 22m-38 0h39m-29 22V40h16v16m-16 0 16-16m0 16-16-16"/>
      <path fill="#f7b34a" d="M26 53q73 6 154-3v35H0Z"/>
      <path stroke="#fbd66d" stroke-width="4" d="M48 75l61-20m-17 20 31-20m17 0 12 22m2-23 21 19"/>
      <path stroke="#784d2d" stroke-width="3" d="M164 42v24M155 47h18M133 60l-6 12m6-12 1-10"/>
      <path fill="#fff4b6" d="M113 22l5 6h-10Z"/>`),
    beacon:skyline(sky('#25225f','#517fa5'),`
      <circle cx="127" cy="28" r="21" fill="#ffd58c"/>
      <path fill="#0b444d" d="M0 55l82-33 29 23 23-12 32-11 19 18v39H0Z"/>
      <path fill="#197989" d="M0 51l48-7 66 7 71-5v32H0Z"/>
      <path fill="none" stroke="#5dd7c9" stroke-width="1.6" d="M95 55h14m37 8h16m-5-9h20m-67 9h17m-54-2h8m26 8h44"/>
      <path fill="#fce59985" d="M123 15L23 55l100-33M132 15l49-16v26l-49-3"/>
      <path fill="#131d40" d="M83 62l22-12 25 2 22 12Z"/>
      <g transform="translate(125 1)" stroke="#2a2e48" stroke-width="2">
        <path fill="#ffedb5" d="M-12 54l6-33H6l6 33Z"/>
        <path fill="#fa6850" stroke="none" d="M-8 31l16-4 1 8-18 5Zm-2 14 20-4 1 6-22 5Z"/>
        <path fill="#ffba44" d="M-7 11H7v11H-7Z"/><path fill="#fa6846" d="M-11 11L0 3l11 8Z"/>
        <path stroke-width="3" d="M-11 22h22M0 5V0"/>
        <circle cy="16.5" r="4" fill="#fffdd3" stroke="none"/>
      </g>${glitter(158,21,4)}${glitter(97,10,3)}`),
    noodle:skyline(sky('#252448','#bd4651'),`
      <path d="M0 0h180v7H0zM0 50h180v24H0zM60 0h5v55h-5zM156 0h5v55h-5z" fill="#321f35"/>
      <circle cx="108" cy="23" r="17" fill="#fab662" opacity=".3"/>
      <path fill="#f97f45" d="M49 6h20v3q12 16 0 27H49q-11-11 0-27z"/>
      <path fill="#ffcd72" d="M54 9h10q5 14 0 24H54q-5-9 0-24"/>
      <path stroke="#fbd39d" stroke-width="3" d="M109 43l50-28m-41 27 48-21"/>
      <path d="M85 38Q92 68 119 68T153 38Z" fill="#fae6b4" stroke="#122845" stroke-width="2"/>
      <path d="M89 48Q117 59 149 48L144 55Q119 65 94 55Z" fill="#259aa1"/>
      <ellipse cx="119" cy="38" rx="34" ry="10" fill="#eb7b37" stroke="#ffebbc" stroke-width="3"/>
      <path d="M128 40q-7-9-14-1t-14-1m3-3q5-6 12 0t9-1" stroke="#ffdb7d" stroke-width="2"/>
      <ellipse cx="135" cy="36" rx="9" ry="5" fill="#fff4cd"/><ellipse cx="134" cy="36" rx="5" ry="3.5" fill="#ffae26"/>
      <path d="M101 25c-11-7 9-8 0-15m14 14c-9-9 9-10 0-19" stroke="#ffe7bb" stroke-width="3" opacity=".7"/>${glitter(77,22)}`),
    race:skyline(sky('#794a97','#ff804f'),`
      <circle cx="128" cy="23" r="20" fill="#ffd390"/>
      <path fill="#794a97" d="M103 24h48v1h-48zm0 5h48v2h-48zm0 5h48v2h-48Z"/>
      <path fill="#512b61" d="M0 47l52-28 41 11 18 9 21-3 34-16 21 12v47H0Z"/>
      <path fill="#302447" d="M116 36h14l60 37H52Z"/>
      <path stroke="#ffe6a3" stroke-width="2" d="M115 38L51 75m79-37 57 37"/>
      <path fill="#ff8247" stroke="#241e39" stroke-width="2" stroke-linejoin="round" d="M92 59l5-10 9-3 9-9h23l7 9 8 3 3 10Z"/>
      <path fill="#24284a" d="M107 46l9-8h20l5 8ZM91 56h66v9H91Z"/>
      <path stroke="#ffdeb3" stroke-width="4" d="M96 53h14m29 0h13"/>
      <path stroke="#fc6946" stroke-width="3" d="M97 59h13m27 0h13"/>
      <path stroke="#ff9b65" stroke-width="3" d="M99 68l-42 14m87-14 27 14"/>${glitter(161,11)}`)
  };
  // Project data comes only from the bundled release, never from imported runs.
  // Escape inline script ends and data separately. Keep the project reusable.
  function page({files},lang,drive,ice=false){
    const script=value=>'<script>\n'+value.replace(/<(?=\/?script\b|!--)/gi,'\\x3c')+'\n</script>';
    const need=path=>{
      if(!Object.hasOwn(files,path))throw Error('Missing project source '+path);
      return files[path];
    };
    const html=need('index.html')
      .replace('<head>','<head><meta name="lp-lang" content="'+lang+'">'+(ice?'<meta name="lp-challenge" content="ice">':''))
      .replace(/<link rel=["']stylesheet["'] href="([^"]+)">/g,(_,css)=>'<style>'+need(css).replace(/<(?=\/style\b)/gi,'\\3c ')+'</style>')
      .replace(/<script src="(?:\.\/)?([^"]+)"><\/script>/g,(_,js)=>script(need(js)));
    if(!drive)return html;
    const data=JSON.stringify(files).replaceAll('<','\\u003c');
    return html.replace('</head>',()=>'<script type="application/json" id="lap-patch-sources">'+data+'</script></head>');
  }
  root.Cartridges={page,art(key,instance='shelf'){
    const {colors,scene}=scenes[key],id=instance+'-'+key;
    return `<svg viewBox="0 0 180 74" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient></defs>
      <rect width="180" height="74" fill="url(#${id})"/>${scene}</svg>`;
  }};
})(globalThis);
