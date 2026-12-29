// Regenerate the README diagram from the same simulation used in the app.
// node docs/coast-plot.cjs [--check]
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const L=require('../physics.js'),P=require('../pit.js');
const grid=[...P.coastGrid(L.demo,P.presets[3])];
const bounds=[12,13,18].map(cut=>({cut,...P.coastRanges(grid,cut,65)}));
const [lo,hi]=L.limits.coast;
const x=n=>Math.round(240+(n-lo)*565/(hi-lo));

function diagram(zh){
  const t=(a,b)=>zh?a:b;
  const title=t('三道门都能过的调校范围','Coast settings that clear every gate');
  const rows=bounds.map(({cut,ranges},i)=>{
    const y=116+i*73;
    const color=['#65ebca','#87d8f9','#adbbff'][i];
    const bars=ranges.map(([a,b])=>`<rect x="${x(a)}" y="-14" width="${x(b)-x(a)+1}" height="28" rx="3" fill="${color}"/>
      <path d="M${x(a)} -21v42M${x(b)} -21v42" stroke="${color}" stroke-width="4"/>`).join('');
    const label=P.formatRanges(ranges)+' ms';
    return `<g transform="translate(0 ${y})">
      <text x="36" y="11" fill="#dbe7f7" font-size="32">0–${cut} ${t('帧','frames')}</text>
      <rect x="${x(lo)}" y="-14" width="${x(hi)-x(lo)}" height="28" rx="3" fill="#253450"/>
      ${bars}
      <text x="1051" text-anchor="end" y="11" font-size="35" fill="${color}">${label}</text>
    </g>`;
  }).join('\n');
  const ticks=[lo,200,400,hi].map(n=>`<path d="M${x(n)} 81V301" stroke="#607398" opacity=".52" stroke-dasharray="4 6"/>
    <text x="${x(n)}" y="330" text-anchor="middle" fill="#afbfda" font-size="23">${n}</text>`).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1090 356" width="1090" height="356" role="img">
  <title>${title}</title>
  <defs><linearGradient id="track"><stop stop-color="#0d1423"/><stop offset=".76" stop-color="#152035"/></linearGradient></defs>
  <rect width="1090" height="356" fill="url(#track)" rx="16"/>
  <g font-family="Segoe UI, PingFang SC, Microsoft YaHei, sans-serif" font-weight="600">
    <path d="M47 29h10L46 57H36zm16 0h10L62 57H52zm16 0h10L78 57H68z" fill="#ff895c"/>
    <text x="110" y="55" fill="#f7fbff" font-size="32">${title}</text>
    <text x="1047" y="55" text-anchor="end" fill="#a6bbd9" font-size="25" font-weight="700">${t('示例按键','DEMO')} · ms</text>
    ${ticks}
    ${rows}
  </g>
</svg>
`;
}
for(const zh of [true,false]){
  const file=path.join(__dirname,'showcase','map-'+(zh?'zh':'en')+'.svg');
  const data=diagram(zh);
  if(process.argv.includes('--check')){
    if(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')!==data)throw Error('Regenerate '+file);
  }else fs.writeFileSync(file,data);
}
