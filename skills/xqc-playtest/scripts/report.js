// Portable HTML from validated measurements. No adapters are copied into the report.
(function (root) {
  'use strict';
  const node = typeof module === 'object' && module.exports;
  const R = node ? require('./replay.js') : root.Playtest;

  // Keep only the first trace after verifying the repeat. Leave unrelated run
  // metadata, old trial settings and unmeasured parameter ranges out of the file.
  function snapshot(data, frozen, index) {
    if (!R?.review) throw Error('Load replay.js before report.js');
    if (data?.format !== 'lappatch-runs/1') throw Error('Expected raw runs. Save with --save, not --out.');
    if (frozen != null && frozen?.format !== 'lappatch-runs/1') throw Error('Expected raw runs for --before');
    const reader = R.review(data.plan, data, frozen);
    const suite = data.plan.suite;
    const focus = reader.at(index);
    const cases = suite.cases.map(c => ({
      id:c.id, steps:c.steps, role:c.role ?? 'tune', source:c.source, seed:c.seed, events:c.events
    }));
    const indices = new Map(cases.map((c,i) => [c.id,i]));
    const rules = focus.rows.map(r => ({
      owner:indices.get(r.case), id:r.id, metric:r.metric, at:r.at, op:r.op, value:r.value, tolerance:r.tolerance
    }));
    function frames(run) { return run.traces.map(t => t.frames) }
    const runs = data.runs.map((run,i) => {
      const result = i === index ? focus : reader.at(i);
      return {
        params:result.params, frames:frames(run),
        changes:result.cases.map(c => c.firstChange),
        states:result.rows.map(r => r.was ? (r.now ? 'p':'l') : (r.now ? 'g':'m')).join('')
      };
    });
    return {
      game:suite.game, clock:suite.clock, lock:data.plan.lock, cases, rules, runs,
      index, selected:reader.selected, baseline:frozen ? frames(frozen.runs[0]) : null
    };
  }

  function html(data, {frozen,lang='en',index=1}={}) {
    if (!['en','zh'].includes(lang)) throw Error('Use --lang zh or --lang en');
    const encoded = JSON.stringify(snapshot(data,frozen,index))
      .replace(/[\u2028\u2029<>&]/g, ch => '\\u'+ch.charCodeAt(0).toString(16).padStart(4,'0'));
    // A fresh nonce covers only the local viewer and style block. No remote resources.
    const nonce = Array.from(root.crypto.getRandomValues(new Uint8Array(18)), v=>v.toString(16).padStart(2,'0')).join('');
    const tag = 'scr'+'ipt';
    return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>LapPatch</title>
<style nonce="${nonce}">${styles}</style>
</head>
<body>
<noscript>Enable JavaScript to read the local report. 请启用 JavaScript 查看本地报告。</noscript>
<${tag} type="application/json" id="measurements">${encoded}</${tag}>
<${tag} nonce="${nonce}">(${viewer.toString()})();</${tag}>
</body>
</html>
`;
  }

  function cli(argv) {
    const fs = require('node:fs');
    const usage = 'node report.js RUNS.json --out FILE.html [--before OLD_RUNS.json] [--lang zh|en] [--index N]';
    if (argv.length===1 && argv[0]==='--help') { console.log(usage); return }
    const options = {};
    let input;
    for (let i=0;i<argv.length;i++) {
      const flag=argv[i];
      if (!flag.startsWith('--') && !input) { input=flag;continue }
      if (!['--before','--lang','--out','--index'].includes(flag) || Object.hasOwn(options,flag.slice(2)) ||
          !argv[i+1] || argv[i+1].startsWith('--')) throw Error(usage);
      options[flag.slice(2)] = argv[++i];
    }
    if (!input || !options.out || !/\.html?$/i.test(options.out)) throw Error(usage);
    function read(file) {
      const stat=fs.statSync(file);
      if (!stat.isFile() || stat.size>32*1024*1024) throw Error('Expected a raw runs JSON file of at most 32 MiB');
      const source=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
      try { return JSON.parse(source) }
      catch { throw Error('Unreadable JSON. Use the raw file from --save.') }
    }
    if (options.index!==undefined && !/^\d+$/.test(options.index)) throw Error(usage);
    const index=Number(options.index??1);
    const frozen=options.before?read(options.before):undefined;
    if(options.before && frozen?.format!=='lappatch-runs/1')throw Error('Expected raw runs for --before');
    const result=html(read(input),{frozen,lang:options.lang,index});
    fs.writeFileSync(options.out,result,{flag:'wx'});
    console.log('Offline report saved. Review raw inputs and observations before sharing.');
  }

  const styles = `
:root{--sea:#0c1422;--panel:#121e30;--soft:#192940;--line:#2b3d55;--muted:#afc1d6;--paper:#fff7e8;--orange:#ffa572;--teal:#68ddc4;--red:#ffa1a5;color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:var(--sea);color:var(--paper);font:15px/1.45 "Segoe UI",system-ui,"Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
button,input,select{font:inherit;color:inherit;min-width:0;max-width:100%}
button,select{cursor:pointer}
button,select,input:not([type=range]){background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:7px 11px}
button{font-weight:620;line-height:1.24}
button:disabled{opacity:.36;cursor:default}
button:hover:not(:disabled),select:hover{background:#243950;border-color:#526882}
button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible,.graph:focus-within{outline:2px solid var(--orange);outline-offset:2px}
input::placeholder{color:var(--muted)}
button.quiet{background:transparent;border-color:transparent;color:var(--muted)}
button[aria-pressed=true]{color:var(--paper);background:#304660;border-color:#536d8f}
button[data-tone=l][aria-pressed=true]{color:var(--red);background:#472d3d;border-color:#8d5266}
button[data-tone=g][aria-pressed=true]{color:var(--teal);background:#183f40;border-color:#327368}
select{max-width:100%;text-overflow:ellipsis}
a,button,input,select{touch-action:manipulation}
bdi,code{unicode-bidi:isolate}
code{font:inherit;user-select:all;white-space:pre-wrap}
h1,h2,h3,p{margin:0}
h1{font-size:clamp(24px,2.7vw,34px);font-weight:700;letter-spacing:-.03em;line-height:1.13}
h2{font-size:20px;line-height:1.28}
h3{font-size:15px}
small,.small{font-size:13px}
.muted,small{color:var(--muted)}
.warm{color:var(--orange)}
.cool,.g{color:var(--teal)}
.l,.m{color:var(--red)}
.p{color:var(--muted)}
[hidden]{display:none!important}
.line{display:flex;align-items:center;gap:10px;min-width:0}
.wrap{flex-wrap:wrap}
.spread{justify-content:space-between}
.flex{flex:1;min-width:0}
.cut{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;min-width:0}
.shell{width:min(1290px,94%);margin:auto}
header{border-bottom:1px solid var(--line)}
header>.line{min-height:62px}
.brand{gap:5px;font-size:22px;font-weight:850;font-style:italic;letter-spacing:-.055em}
.brand svg{width:30px;height:26px;fill:var(--orange)}
.tagline{border-left:1px solid var(--line);padding:2px 0 2px 17px;margin-left:8px}
.privacy{color:var(--muted);font-size:13px;margin-left:auto}
.privacy svg{flex:none;width:17px;stroke:var(--orange);stroke-width:1.7;fill:none}
#lang{font-size:13px;min-width:42px}
.top{display:grid;grid-template-columns:minmax(0,1fr) minmax(330px,42%);align-items:center;gap:25px;padding:27px 0}
.score{font-size:24px;font-weight:700;letter-spacing:-.035em;white-space:nowrap}
.score .muted{font-weight:520;font-size:.76em;letter-spacing:0}
#firstLoss{display:inline-flex;align-items:center;gap:7px;min-height:36px;color:var(--red);background:#382533;border-color:#7d465b;font-size:14px}
#firstLoss:hover{background:#512d3d;border-color:var(--red)}
#firstLoss svg{fill:none;stroke:currentColor;stroke-width:1.8;width:15px;height:15px}
#stats{margin-top:9px;gap:7px 16px;font-size:14px}
#stats b{padding-left:5px}
.ticker{height:5px;display:flex;border-radius:3px;gap:3px;overflow:hidden;width:min(100%,480px);margin-top:14px}
.ticker i{background:#526e88;min-width:3px}
.ticker .g{background:var(--teal)}.ticker .l{background:var(--red)}.ticker .m{background:#99505e}
.controls{font-size:14px}
.controls select{width:100%;font-weight:620}
#best{flex:none;color:var(--teal)}
#best.rejected{color:var(--red)}
#base{margin:8px 0 3px}
#legend{color:var(--muted)}
.board{display:grid;grid-template-columns:clamp(320px,30%,382px) minmax(0,1fr);border:1px solid var(--line);background:var(--panel);border-radius:16px;overflow:hidden}
aside{border-right:1px solid var(--line);min-width:0;display:flex;flex-direction:column;background:#101b2c}
.menu{padding:17px;border-bottom:1px solid var(--line)}
#query{min-width:0;width:55%;flex:1}
#role{max-width:45%}
#filters{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}
#filters button{flex:auto;padding:6px;font-size:13px;font-weight:560}
#match{margin:12px 0 0}
#list{flex:1;min-height:320px;max-height:min(760px,78vh);overflow:auto;padding:0 8px 12px;scrollbar-width:thin;scrollbar-color:#425673 transparent}
.group{position:sticky;top:0;z-index:1;background:#101b2c;padding:14px 10px 6px;color:var(--muted)}
.group strong{font-size:14px}
.group small{flex:none;font-size:12px}
.rule{display:grid;grid-template-columns:18px 1fr max-content;align-items:center;gap:7px;width:100%;text-align:left;font-size:14px;min-height:48px;margin:3px 0;background:transparent;border-color:transparent;font-weight:560;padding:6px 9px}
.rule b{font-size:16px;text-align:center}
.rule .title{display:block}
.rule small{display:block;font-size:12px;font-weight:480}
.rule .place{color:var(--muted);font-size:12px;align-self:center}
.rule[aria-current=true]{background:#263950;box-shadow:inset 3px 0 var(--orange)}
#empty{padding:24px 8px}
#empty button{margin-top:12px}
#mobile{display:none}
.inspect{min-width:0;padding:21px clamp(16px,2.1vw,29px)}
.pager{gap:6px;margin-left:auto}
.pager button,.steer{padding:5px 0;width:35px;height:35px;flex:none;font-size:22px;line-height:1}
.pager small{margin-right:4px}
#status{font-weight:680}
#case{font-size:13px;flex:1;min-width:86px}
#reproduce{margin-top:6px;font-size:13px;color:var(--teal);padding:6px 10px}
#caseDialog{color:var(--paper);background:var(--panel);border:1px solid var(--line);width:min(550px,94%);padding:clamp(14px,4vw,24px);border-radius:16px}
#caseDialog::backdrop{background:#040c19c9}
#caseDialog[open]{display:grid;gap:12px}
#caseDialog>*{min-width:0}
#caseBrief,#caseDialog code{width:100%;padding:10px;color:var(--paper);background:var(--sea);border:1px solid var(--line);border-radius:9px;font:13px/1.55 ui-monospace,Consolas,monospace}
#caseBrief{resize:vertical}
#caseBrief:focus-visible{outline:2px solid var(--orange)}
#caseDownload{color:var(--sea);background:var(--teal)}
#caseCopyState:empty{display:none}
#name{margin-top:7px}
#ruleText{font-size:14px;padding:7px 0 0}
#ruleText strong{font-size:16px}
#ruleText .pair{border-left:1px solid #45617e;padding-left:11px}
.plot{margin:18px 0 10px;background:#0d1727;border-radius:11px;padding:15px 16px}
.plotInfo{gap:8px 20px}
.plotInfo .cool::before,.plotInfo .warm::before{content:"";display:inline-block;width:15px;margin-right:6px;vertical-align:middle;border-bottom:3px solid}
.plotInfo .cool::before{border-bottom-style:dashed}
.plotInfo .name{font-size:14px;font-weight:660;padding:5px 7px;flex:1;min-width:110px}
.plotInfo .cool,.plotInfo .warm{font-size:14px;max-width:100%}
.graph{height:150px;position:relative;margin:10px 0 2px}
#chart{width:100%;height:100%;display:block;overflow:visible}
#scrub{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0;touch-action:pan-y}
.axis{color:var(--muted);font-size:12px}
.axis .caption{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#stepBar{gap:8px;margin-top:12px;flex-wrap:wrap}
#stepBar label{gap:5px;font-weight:580}
#jump{width:78px;text-align:right;padding:5px 6px;min-height:36px}
#stepBar .links{margin-left:auto;flex-wrap:wrap;gap:6px}
#stepBar .links button{font-size:13px;padding:7px 9px}
#atRule{color:var(--orange)}
#events{max-height:118px;overflow:auto;scrollbar-width:thin;padding:2px 0;font-size:14px}
#events code{display:inline-block;background:var(--soft);padding:3px 7px;margin:2px 5px 2px 0;border-radius:5px;max-width:100%}
#move{font-size:13px;gap:5px}
#move button{font-size:13px;padding:7px;min-height:34px}
#eventsHead{margin:16px 0 4px}
.valuesHead{margin-top:16px;padding-top:13px;border-top:1px solid var(--line)}
#delta{font-size:13px}
table{width:100%;table-layout:fixed;border-collapse:collapse;margin-top:7px;text-align:left}
th,td{padding:7px 10px;border-bottom:1px solid var(--line);text-align:right;vertical-align:middle;font-size:14px;overflow-wrap:anywhere}
th{color:var(--muted);font-size:13px;font-weight:570}
th:first-child,td:first-child{width:33%;text-align:left;padding-left:0}
th:last-child,td:last-child{padding-right:0}
td:first-child{font-weight:560}
tr.diff td:nth-child(2){color:var(--teal)}
tr.diff td:nth-child(3){color:var(--orange)}
tr.diff td:first-child::before{content:"";border-left:3px solid var(--orange);margin-right:7px}
#same{font-size:14px;padding:12px 0}
footer{padding:18px 0 30px;color:var(--muted);font-size:13px}
kbd{font:inherit;border:1px solid var(--line);border-radius:4px;padding:1px 5px}
@media(max-width:1040px){
 .shell{width:95%}
 .board{grid-template-columns:290px minmax(0,1fr)}
 .menu{padding:14px}
 #filters{gap:4px}
 .inspect{padding:17px}
 #stepBar .links{margin-left:0}
 .top{gap:16px}
}
@media(max-width:820px){
 .shell{width:min(94%,704px)}
 .top{grid-template-columns:minmax(0,1fr);gap:17px;padding:20px 0}
 .ticker{width:100%}
 .board{grid-template-columns:minmax(0,1fr)}
 aside{border-right:0;border-bottom:1px solid var(--line)}
 #mobile{display:flex;min-height:48px;padding:10px 16px;width:100%;border:0;background:transparent}
 #mobile::after{content:"⌄";font-size:19px}
 #mobile[aria-expanded=true]::after{transform:rotate(180deg)}
 aside:not(.expanded) .menu,aside:not(.expanded) #list{display:none}
 #list{max-height:35vh;min-height:160px}
 .tagline{font-size:14px}
 header>.line{flex-wrap:wrap;padding:11px 0;gap:5px 10px}
 .privacy{order:5;width:100%;margin-left:0}
 #lang{margin-left:auto}
 footer .shortcuts{display:none}
}
@media(max-width:490px){
 body{font-size:14px}
 .shell{width:94%}
 .brand{font-size:20px}
 .top{padding:16px 0}
 .score{font-size:21px}
 #stats{font-size:13px;gap:5px 10px}
 #stats b{padding-left:3px}
 .controls{font-size:13px}
 .controls .line{flex-wrap:wrap;gap:7px}
 #best{flex:0 1 auto}
 .inspect{padding:14px}
 .plot{margin:14px 0 9px;padding:12px}
 .plotInfo{gap:6px 12px}
 .plotInfo .name{flex:none;width:100%}
 .graph{height:122px}
 #stepBar{gap:6px}
 #stepBar .links button{padding:7px 6px}
 .pager button,.steer{width:34px;height:36px}
 #jump{width:62px}
 .rule{min-height:50px}
 #ruleText{line-height:1.65}
 th,td{font-size:13px;padding:7px 5px}
 #name{font-size:18px}
 #status{font-size:14px}
 #move button{font-size:12px}
 .menu{padding:11px}
 .privacy{font-size:12px}
 #eventsHead{gap:3px}
}
@media(max-width:350px){
 .tagline{padding-left:7px;margin-left:0}
 .inspect{padding:12px}
 #filters button{font-size:12px;padding:7px 4px}
 #stepBar .links{width:100%}
 #stepBar .links button{flex:auto}
 .pager{gap:4px}
 #eventsHead{flex-wrap:wrap}
}
`;

  // Serialized as a self-contained reader. User data only reaches text nodes,
  // numeric SVG geometry and validated control values.
  function viewer() {
    'use strict';
    const $=id=>document.getElementById(id);
    const model=JSON.parse($('measurements').textContent);
    const {game,clock,cases,rules,runs,selected,lock}=model;
    const base=model.baseline||runs[0].frames;
    let lang=document.documentElement.lang;
    const t=(zh,en)=>lang==='zh'?zh:en;
    const shell=document.createElement('div');
    document.body.append(shell);
    const el=(tag,text,cls)=>{
      const e=document.createElement(tag);
      if (text!==undefined) e.textContent=text;
      if (cls) e.className=cls;
      return e;
    };
    const read=(frame,k)=>Object.hasOwn(frame,k)?frame[k]:undefined;
    const val=x=>x===undefined?'—':typeof x==='string'?JSON.stringify(x):String(x);
    const source=key=>({recorded:t('录制','Recorded'),scripted:t('脚本','Scripted'),generated:t('生成','Generated')})[key];
    const role=key=>key==='verify'?t('验证','Verify'):t('调校','Tune');
    const outcome=key=>({l:t('退步','Lost'),g:t('改善','Gained'),p:t('通过','Passed'),m:t('仍未通过','Still failing')})[key];
    const symbol={l:'−',g:'+',m:'×',p:'✓'};
    const unit=()=>({frame:t('帧','Frame'),turn:t('回合','Turn'),move:t('步','Move'),tick:t('步','Tick')})[clock.unit];
    const at=n=>unit()+' '+n;
    const params=obj=>Object.keys(obj).map(k=>k+' '+obj[k]).join('  ·  ')||t('默认设置','Defaults');
    const tone=(k,i=point)=>runs[i].states[k];
    const indexList=rules.map((_,i)=>i);
    const statuses=['l','g','m','p'];
    const suggested=(rows)=>statuses.map(code=>rows.find(i=>tone(i)===code)).find(i=>i!==undefined);
    const score=(i,roleFilter)=>{
      let count=0,after=0,before=0;
      for(let j=0;j<rules.length;j++){
        if(roleFilter && cases[rules[j].owner].role!==roleFilter)continue;
        const s=tone(j,i);
        count++;before+=Number('pl'.includes(s));after+=Number('pg'.includes(s));
      }
      return {count,before,after};
    };
    const ratio=s=>s.after+'/'+s.count;
    const opts={role:'all',filter:'all',query:'',changed:false};
    let point=model.index, pick=suggested(indexList), step=rules[pick].at;
    let filtered=[], actionAt=new Map(), owner, current, chosen, left, right, metric;
    const narrow=matchMedia('(max-width:820px)');
    function expand(on){
      $('sidebar').classList.toggle('expanded',on);
      $('mobile').setAttribute('aria-expanded',String(on));
      if(on)reveal();
    }

    function setup(){
      document.documentElement.lang=lang;
      document.title=game+' · '+t('复测报告','Replay report')+' · LapPatch';
      // No imported values are interpolated in this fixed bilingual template.
      shell.innerHTML=`
      <header><div class="shell line">
        <div class="brand line"><svg viewBox="0 0 34 26" aria-hidden="true"><path d="M6 1H34L29 8H4ZM3 10H24L19 17H2ZM1 19H15L10 26H0Z"/></svg>LapPatch</div>
        <strong class="tagline">${t('复测报告','Replay report')}</strong>
        <div class="privacy line"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v4"/></svg>${t('含原始操作和观测值，分享前请检查。','Contains raw inputs and observations. Review before sharing.')}</div>
        <button id="lang" aria-label="${t('Switch to English','切换到中文')}">${t('EN','中')}</button>
      </div></header>
      <main class="shell">
        <section class="top">
          <div>
            <div class="line wrap">
              <h1 id="game"></h1><div class="score line" id="score" aria-live="polite"></div>
              <button id="firstLoss" aria-controls="inspect" hidden>${t('跳到首个退步','First loss')}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2v7h11m-5-5 5 5-5 5"/></svg></button>
            </div>
            <div class="line wrap" id="stats"></div>
            <div class="ticker" id="ticker" aria-hidden="true"></div>
          </div>
          <div class="controls">
            <div class="line">
              <select class="flex" id="point" aria-label="${t('已测参数','Measured settings')}"></select>
              <button id="best"></button>
            </div>
            <p id="base"></p>
            <p id="legend" class="small"></p>
          </div>
        </section>
        <div class="board">
          <aside id="sidebar" aria-label="${t('检查项','Checks')}">
            <button id="mobile" class="line" aria-controls="list" aria-expanded="false"></button>
            <section class="menu">
              <div class="line">
                <input id="query" type="search" maxlength="100" placeholder="${t('搜索场景、指标','Search checks')}" aria-label="${t('搜索场景、检查项或指标','Search case, check or metric')}">
                <select id="role" aria-label="${t('场景用途','Case role')}">
                  <option value="all">${t('全部场景','All cases')}</option>
                  <option value="tune">${role('tune')}</option><option value="verify">${role('verify')}</option>
                </select>
              </div>
              <div id="filters" role="group" aria-label="${t('检查结果','Outcomes')}"></div>
              <p class="small muted" id="match" aria-live="polite"></p>
            </section>
            <div id="list"></div>
          </aside>
          <section class="inspect" id="inspect" aria-label="${t('复测详情','Replay detail')}">
            <div class="line spread">
              <div id="status" aria-live="polite"></div>
              <div class="pager line">
                <small id="index"></small>
                <button id="previous" aria-label="${t('上一项','Previous check')}">↑</button>
                <button id="next" aria-label="${t('下一项','Next check')}">↓</button>
              </div>
            </div>
            <div class="line spread wrap"><p id="case" class="muted"></p>
              <button id="reproduce" aria-haspopup="dialog">${t('单局复现','Reproduce case')}</button></div>
            <h2 id="name" tabindex="-1" aria-describedby="status case ruleText"></h2>
            <p id="ruleText" class="line wrap"></p>
            <div class="plot">
              <div class="plotInfo line wrap">
                <select id="measure" class="name" aria-label="${t('绘制指标','Plot metric')}"></select>
                <span class="cool" id="before"></span><span class="warm" id="after"></span>
              </div>
              <div class="graph">
                <svg id="chart" viewBox="0 0 1000 180" preserveAspectRatio="none" aria-hidden="true"></svg>
                <input id="scrub" type="range" min="1" step="1" aria-label="${t('查看每步观测','Inspect each step')}">
              </div>
              <div class="line spread axis"><span>1</span><span class="caption" id="range"></span><span id="end"></span></div>
              <div class="line" id="stepBar">
                <button class="steer" id="back" aria-label="${t('上一步','Previous step')}">‹</button>
                <label class="line">${unit()} <input id="jump" type="number" inputmode="numeric" min="1" step="1"></label>
                <button class="steer" id="forward" aria-label="${t('下一步','Next step')}">›</button>
                <div class="line links">
                  <button id="first"></button>
                  <button id="atRule"></button>
                </div>
              </div>
            </div>
            <div class="line spread" id="eventsHead">
              <h3 id="inputs"></h3>
              <div id="move" class="line">
                <button id="prevInput">${t('上次输入','Prior input')}</button>
                <button id="nextInput">${t('下次输入','Next input')}</button>
              </div>
            </div>
            <div id="events"></div>
            <div class="line spread valuesHead">
              <h3>${t('观测值','Observations')}</h3>
              <button id="delta">${t('只看差异','Changes only')}</button>
            </div>
            <table>
              <thead><tr><th>${t('指标','Metric')}</th><th>${t('基准','Baseline')}</th><th>${t('当前方案','Compared')}</th></tr></thead>
              <tbody id="values"></tbody>
            </table>
            <p id="same" class="muted">${t('这一步的观测值相同。','Observations agree here.')}</p>
          </section>
        </div>
      </main>
      <dialog id="caseDialog" aria-labelledby="caseHeading">
        <div class="line spread">
          <h2 id="caseHeading">${t('单局复现','Reproduce this case')}</h2>
          <button id="caseClose" autofocus>${t('关闭','Close')}</button>
        </div>
        <p id="caseNote" class="cool"></p>
        <textarea readonly rows="8" spellcheck="false" id="caseBrief" aria-label="${t('检查摘要','Check summary')}"></textarea>
        <p class="small muted">${t('摘要只描述当前检查。case.json 包含这一局全部原始操作、目标和两组参数，不含逐步观测或其他场景。分享前请检查文件。','The summary describes one check. The file contains this case’s raw inputs, checks and two settings. It omits traces and other cases. Review before sharing.')}</p>
        <div class="line wrap">
          <button id="caseCopy">${t('复制摘要','Copy summary')}</button>
          <button id="caseDownload">${t('下载 case.json','Save case.json')}</button>
        </div>
        <p class="small muted">${t('在对应的 JS 游戏目录运行。其他引擎用此文件生成计划。','Run in the matching JS game folder. For other engines, generate a plan from this file.')}</p>
        <code>node playtest.cjs run case.json ./game.js --strict</code>
        <p id="caseCopyState" class="small cool" role="status"></p>
      </dialog>
      <footer class="shell line wrap spread">
        <span>${t('离线报告。两次运行的观测值在导出时一致。','Offline report. Both traces agreed at export.')}</span>
        <span class="shortcuts"><kbd>/</kbd> ${t('搜索','Search')}　<kbd>↑ ↓</kbd> ${t('检查项','Checks')}　<kbd>← →</kbd> ${t('逐步','Steps')}　<kbd>A D</kbd> ${t('输入','Inputs')}</span>
      </footer>`;
      $('game').textContent=game;
      $('reproduce').onclick=reproduce;
      $('caseClose').onclick=()=>$('caseDialog').close();
      $('lang').onclick=()=>{lang=t('en','zh');setup();$('lang').focus()};
      $('query').value=opts.query;
      $('role').value=opts.role;
      $('query').oninput=()=>{opts.query=$('query').value;filter()};
      $('role').onchange=()=>{opts.role=$('role').value;filter()};
      $('mobile').onclick=()=>expand(!$('sidebar').classList.contains('expanded'));
      for(const key of ['all','l','g','m']){
        const b=el('button');
        b.dataset.tone=key;
        b.onclick=()=>{opts.filter=key;filter()};
        $('filters').append(b);
      }
      for(const [i,run] of runs.entries()){
        const title=i===0?t('本版原值','Current base'):i===1?t('试值','Trial'):'#'+(i-1);
        const mark=i===selected?' ★':'';
        $('point').add(new Option(title+mark+' · '+params(run.params)+' · '+ratio(score(i)),String(i)));
      }
      $('point').onchange=()=>compare(Number($('point').value));
      $('firstLoss').onclick=jumpToLoss;
      $('best').hidden=selected<0;
      if(selected>=0){
        const rejected=runs[selected].states.includes('l');
        $('best').classList.toggle('rejected',rejected);
        $('best').textContent=rejected?t('查看验证退步','Inspect rejected'):t('查看优选','Inspect pick');
        $('best').onclick=()=>compare(selected,rejected);
      }
      $('base').textContent=(model.baseline?t('旧版基准','Frozen base'):t('本版基准','Baseline'))+' · '+params(runs[0].params)+
        (lock.length?t('　锁定 ','  Pinned ')+lock.join(', '):'');
      const tested=runs.length-2;
      $('legend').textContent=tested?(tested+t(' 组实测。',' measured. ')+(selected<0?
        t('未找到能保住原有调校结果的方案。','No setting preserved every tuning pass.'):
        t('★ 只用调校场景选出，验证场景未参与排名。','★ Chosen on tuning checks. Verification is held out.'))):
        t('可切换原值和试值。','Switch between the current base and the trial.');
      $('previous').onclick=()=>page(-1);
      $('next').onclick=()=>page(1);
      $('scrub').oninput=()=>seek(Number($('scrub').value));
      $('jump').onchange=()=>seek($('jump').valueAsNumber);
      $('jump').onkeydown=e=>{if(e.key==='Enter')seek($('jump').valueAsNumber)};
      $('back').onclick=()=>seek(step-1);
      $('forward').onclick=()=>seek(step+1);
      $('atRule').onclick=()=>{display(current.metric);seek(current.at)};
      $('measure').onchange=()=>display($('measure').value);
      $('first').onclick=()=>seek(runs[point].changes[owner]);
      $('prevInput').onclick=()=>move(-1);
      $('nextInput').onclick=()=>move(1);
      $('delta').onclick=()=>{opts.changed=!opts.changed;seek(step)};
      compare(point);
    }
    function compare(n,findLoss=false){
      // Retain the exact checkpoint and scrub position when inspecting another setting.
      point=n;
      $('firstLoss').hidden=!runs[n].states.includes('l');
      $('point').value=String(n);
      $('point').title=$('point').selectedOptions[0].textContent;
      const s=score(n);
      $('score').replaceChildren(el('span',s.before+'/'+s.count,'muted'),el('span','→','muted'),el('span',ratio(s)));
      const parts=[];
      for(const key of ['l','g']){
        const count=indexList.filter(i=>tone(i)===key).length;
        parts.push(el('span',symbol[key]+count+' '+outcome(key),count?key:'muted'));
      }
      for(const key of ['tune','verify']){
        const subtotal=score(n,key);
        if(subtotal.count){
          const part=el('span',role(key),'muted');
          part.append(el('b',ratio(subtotal)));
          parts.push(part);
        }
      }
      $('stats').replaceChildren(...parts);
      $('ticker').replaceChildren();
      for(const key of ['p','g','m','l']){
        const count=indexList.filter(i=>tone(i)===key).length;
        if(!count)continue;
        const slot=el('i',undefined,key);slot.style.flex=String(count);$('ticker').append(slot);
      }
      if(findLoss)jumpToLoss();else filter();
    }
    function matchesQuery(i,tokens){
      const r=rules[i], c=cases[r.owner];
      const full=(c.id+' '+r.id+' '+r.metric).toLowerCase();
      return tokens.every(word=>full.includes(word));
    }
    function queryTokens(){return opts.query.trim().toLowerCase().split(/\s+/)}
    function jumpToLoss(){
      // Use the whole measured run, even when the list is empty or filtered.
      const loss=runs[point].states.indexOf('l');
      if(loss<0)return;
      pick=loss;
      step=rules[pick].at;
      metric=rules[pick].metric;
      if(!matchesQuery(pick,queryTokens()))opts.query=$('query').value='';
      if(opts.role!==cases[rules[pick].owner].role)opts.role=$('role').value='all';
      if(opts.filter!=='l')opts.filter='all';
      if(narrow.matches)expand(false);
      filter();
      $('name').focus({preventScroll:true});
      if(narrow.matches)$('mobile').scrollIntoView({block:'start'});
      else $('ruleText').scrollIntoView({block:'nearest'});
    }
    function resetFilter(){
      opts.query=$('query').value='';
      opts.role=$('role').value='all';
      opts.filter='all';
    }
    function filter(){
      const tokens=queryTokens();
      const matching=indexList.filter(i=>
        (opts.role==='all'||opts.role===cases[rules[i].owner].role)&&matchesQuery(i,tokens));
      for(const b of $('filters').children){
        const key=b.dataset.tone;
        const label={all:t('全部','All'),l:t('退步','Lost'),g:t('改善','Gains'),m:t('未过','Miss')}[key];
        b.textContent=label+' '+(key==='all'?matching.length:matching.filter(i=>tone(i)===key).length);
        b.setAttribute('aria-pressed',String(opts.filter===key));
      }
      filtered=matching.filter(i=>opts.filter==='all'||tone(i)===opts.filter);
      const count=filtered.length+' / '+rules.length;
      $('match').textContent=t('检查项 ','Checks ')+count;
      $('mobile').textContent=t('查找检查项','Find checks')+' · '+count;
      $('list').replaceChildren();
      if(!filtered.length){
        const empty=el('div');
        empty.id='empty';empty.append(el('p',t('没有匹配的检查项。','No matching checks.')));
        const clear=el('button',t('清除筛选','Clear filters'));
        clear.onclick=()=>{resetFilter();filter();$('query').focus()};
        empty.append(clear);$('list').append(empty);
        $('inspect').hidden=true;
        if(narrow.matches)expand(true);
        return;
      }
      $('inspect').hidden=false;
      let lastCase=-1;
      for(const i of filtered){
        const r=rules[i],c=cases[r.owner],s=tone(i);
        if(lastCase!==r.owner){
          lastCase=r.owner;
          const heading=el('div',undefined,'group line spread');
          const name=el('strong',c.id,'cut');name.title=c.id;
          heading.append(name,el('small',role(c.role)));
          $('list').append(heading);
        }
        const row=el('button',undefined,'rule');
        row.dataset.rule=i;
        const label=el('span',undefined,'cut');
        label.append(el('span',r.id,'cut title'),el('small',r.metric,'cut'));
        const stepLabel=at(r.at);
        row.title=[c.id,r.id,r.metric,stepLabel,outcome(s)].join(' · ');
        row.setAttribute('aria-label',row.title);
        row.append(el('b',symbol[s],s),label,el('span',stepLabel,'place'));
        row.onclick=()=>{
          inspect(i);
          if(narrow.matches){expand(false);$('mobile').scrollIntoView({block:'start'});$('mobile').focus({preventScroll:true})}
        };
        $('list').append(row);
      }
      if(filtered.includes(pick))inspect(pick,step);
      else inspect(suggested(filtered));
    }
    function reveal(){
      const row=$('list').querySelector('[aria-current=true]');
      if(!row)return;
      const box=$('list').getBoundingClientRect(),target=row.getBoundingClientRect();
      const edge=Math.min(box.bottom,window.innerHeight-20);
      const header=$('list').querySelector('.group').offsetHeight;
      if(target.top<box.top+header||target.bottom>edge){
        // Keep a little local context without clipping the first visible row
        // behind its sticky case heading.
        let anchor=row;
        for(let i=0;i<2&&anchor.previousElementSibling?.classList.contains('rule');i++){
          const prev=anchor.previousElementSibling;
          if(target.bottom-prev.getBoundingClientRect().top+header>edge-box.top)break;
          anchor=prev;
        }
        $('list').scrollTop+=anchor.getBoundingClientRect().top-box.top-header;
      }
    }
    function page(delta){
      const next=filtered[filtered.indexOf(pick)+delta];
      if(next===undefined)return;
      const focus=$('list').contains(document.activeElement);
      inspect(next);
      if(focus)$('list').querySelector('[aria-current=true]').focus({preventScroll:true});
    }

    // Export only a validated scenario's inputs, not the report's other
    // scenarios, observed frames or an inferred parameter grid.
    function reproduce(){
      const checks=rules.filter(rule=>rule.owner===owner).map(({owner,...check})=>check);
      const single={format:'lappatch-suite/1',game,clock,base:runs[0].params,
        trial:runs[point].params,grid:{},cases:[{...chosen,checks}]};
      const target=current.metric+' '+({gte:'≥',lte:'≤',eq:'=',near:'≈'})[current.op]+' '+val(current.value)+
        (current.op==='near'?' ± '+current.tolerance:'');
      const row=current.at-1;
      const delta=runs[point].changes[owner];
      const text=[
        game+' / '+chosen.id+' / '+current.id+' · '+outcome(tone(pick)),
        source(chosen.source)+' · '+role(chosen.role)+' · '+t('种子 ','Seed ')+chosen.seed+' · '+
          at(chosen.steps)+(clock.hz?' · '+clock.hz+' Hz':''),
        (model.baseline?t('旧版基准','Frozen base'):t('本版原值','Current base'))+'  '+JSON.stringify(single.base),
        t('当前方案','Compared')+'  '+JSON.stringify(single.trial),
        at(current.at)+' · '+target,
        t('实际结果','Observed')+'  '+val(left[row][current.metric])+' → '+val(right[row][current.metric]),
        delta?t('首次变化','First change')+'  '+at(delta):t('所有观测都相同','All observations agree')
      ];
      if(model.baseline)text.push(t('对照来自旧版。复现需在原来的两个版本分别运行同一局。','Frozen comparison. Run this case on both original builds.'));
      $('caseBrief').value=text.join('\n');
      $('caseNote').textContent=chosen.id+' · '+chosen.events.length+t(' 次操作',' inputs')+' · '+checks.length+t(' 项检查',' checks');
      $('caseCopyState').textContent='';
      $('caseDownload').onclick=()=>{
        const file=new Blob([JSON.stringify(single)],{type:'application/json'});
        if(file.size>32*1024*1024){
          $('caseCopyState').textContent=t('文件超过 32 MiB，请缩短录制。','Over 32 MiB. Try a shorter recording.');
          return;
        }
        const a=el('a');a.href=URL.createObjectURL(file);a.download='case.json';a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),15000);
      };
      $('caseCopy').onclick=async()=>{
        const field=$('caseBrief'),info=$('caseCopyState');
        try{
          await navigator.clipboard.writeText(field.value);
          info.textContent=t('已复制上面的摘要。','Summary copied.');
        }catch{
          if(!field.isConnected||!$('caseDialog').open)return;
          field.focus();field.select();info.textContent=t('请复制选中文字。','Copy the selected text.');
        }
      };
      $('caseDialog').showModal();
    }
    function inspect(i,atStep=rules[i].at){
      const previous=i===pick?metric:null;
      pick=i;
      current=rules[i];owner=current.owner;chosen=cases[owner];
      left=base[owner];right=runs[point].frames[owner];
      $('list').querySelector('[aria-current=true]')?.removeAttribute('aria-current');
      $('list').querySelector('[data-rule="'+pick+'"]').setAttribute('aria-current','true');
      reveal();
      const pos=filtered.indexOf(i);
      $('previous').disabled=pos===0;$('next').disabled=pos===filtered.length-1;
      $('index').textContent=(pos+1)+' / '+filtered.length;
      const s=tone(i);
      $('status').textContent=symbol[s]+' '+outcome(s);
      $('status').className=s;
      $('case').textContent=[chosen.id,source(chosen.source),role(chosen.role),t('种子 ','Seed ')+chosen.seed].join(' · ');
      $('name').textContent=current.id;
      const aim={gte:'≥ ',lte:'≤ ',eq:'= ',near:'≈ '}[current.op]+val(current.value)+
        (current.op==='near'?' ± '+current.tolerance:'');
      const a=val(left[current.at-1][current.metric]),b=val(right[current.at-1][current.metric]);
      const pair=el('span',undefined,'line pair');
      pair.append(el('strong',a,'cool'),el('span','→','muted'),el('strong',b,'warm'));
      $('ruleText').replaceChildren(el('span',at(current.at)+' · '+current.metric+' '+aim,'muted'),pair);
      const first=runs[point].changes[owner];
      $('first').textContent=first?t('首次变化 ','First change ')+first:t('观测相同','No change');
      $('first').disabled=!first;
      $('first').title=t('此场景任意观测值首次变化的位置','First difference in any metric in this case');
      $('atRule').textContent=t('检查点 ','Check ')+current.at;
      const names=new Set([current.metric]);
      // Metric keys can change during a game. Bound the selector for highly
      // dynamic traces, while still exposing all keys at the current step.
      if(previous && [left,right].some(frames=>frames.some(f=>Object.hasOwn(f,previous))))names.add(previous);
      for(const frames of [left,right])for(const row of frames){
        if(names.size>=96)break;
        for(const key of Object.keys(row))names.add(key);
      }
      $('measure').replaceChildren();
      for(const key of names)$('measure').add(new Option(key,key));
      $('measure').dataset.count=String(names.size);
      metric=names.has(previous)?previous:current.metric;
      $('scrub').max=$('jump').max=chosen.steps;
      $('scrub').disabled=$('jump').disabled=chosen.steps===1;
      $('end').textContent=chosen.steps;
      actionAt=new Map();
      for(const e of chosen.events){
        if(!actionAt.has(e[0]))actionAt.set(e[0],[]);
        actionAt.get(e[0]).push(e);
      }
      step=atStep;
      display(metric);
    }

    function display(name){
      metric=$('measure').value=name;
      $('measure').title=name;
      plot();
      seek(step);
    }
    function shape(kind,attrs){
      const node=document.createElementNS('http://www.w3.org/2000/svg',kind);
      for(const [key,v] of Object.entries(attrs))node.setAttribute(key,String(v));
      $('chart').append(node);
      return node;
    }
    function mark(x1,y1,x2,y2,stroke,width=1,dash='none'){
      return shape('line',{x1,y1,x2,y2,stroke,'stroke-width':width,'stroke-dasharray':dash,'vector-effect':'non-scaling-stroke'});
    }
    function xStep(n){return 1000*(n-.5)/chosen.steps}
    function plot(){
      const width=1000/chosen.steps;
      const checked=metric===current.metric;
      let first;
      for(let i=0;i<chosen.steps&&first===undefined;i++)first=read(left[i],metric)??read(right[i],metric);
      const expected=checked?current.value:typeof first==='boolean'?true:first;
      const numeric=typeof expected==='number';
      const track=frames=>frames.map(frame=>{
        const v=read(frame,metric);
        if(typeof v!==typeof expected)return null;
        return numeric?v:Number(v===expected);
      });
      const a=track(left),b=track(right);
      const known=a.concat(b).filter(x=>x!==null);
      let low=numeric?Math.min(...known):0,high=numeric?Math.max(...known):1;
      const y=v=>low===high?72:Math.round(136-(v-low)/(high-low)*126);
      $('range').textContent=numeric?(low===high?t('恒定 ','Constant ')+low:low+' – '+high):
        t('高位表示 ','High = ')+val(expected);
      $('range').title=$('range').textContent;
      $('chart').replaceChildren();
      for(const h of [10,73,136,164])mark(0,h,1000,h,'#273b54',1,'3 4');
      for(let i=1;i<10;i++)mark(i*100,0,i*100,139,'#192b43');
      // One step has one observation. A missing metric leaves a gap.
      for(const [values,color,dash] of [[b,'#ffa572','none'],[a,'#68ddc4','6 4']]){
        const path=[];
        values.forEach((v,i)=>{
          if(v===null)return;
          const start=(i*width).toFixed(2),end=((i+1)*width).toFixed(2);
          path.push((i===0||values[i-1]===null?'M'+start+' ':'V')+y(v)+'H'+end);
        });
        shape('path',{d:path.join(''),fill:'none',stroke:color,'stroke-width':2.8,
          'stroke-dasharray':dash,'stroke-linejoin':'round','vector-effect':'non-scaling-stroke'});
      }
      for(const [n,events] of actionAt){
        const x=xStep(n);
        mark(x,172,x,158-Math.min(10,(events.length-1)*3),'#849cb8',2);
      }
      const anchor=xStep(current.at);
      mark(anchor,1,anchor,177,'#ffa572',1.7,'4 3');
      shape('path',{d:'M'+anchor+' 11l-10 -10h20z',fill:'#ffa572'});
      mark(0,1,0,178,'#fff7e8',1.7).id='cursor';
    }
    function move(by){
      const times=[...actionAt.keys()];
      const next=by<0?times.reverse().find(n=>n<step):times.find(n=>n>step);
      if(next!==undefined)seek(next);
    }
    function seek(n){
      if(Number.isInteger(n))step=Math.max(1,Math.min(chosen.steps,n));
      $('jump').value=$('scrub').value=step;
      $('scrub').setAttribute('aria-valuetext',at(step)+' / '+chosen.steps);
      $('back').disabled=step===1;
      $('forward').disabled=step===chosen.steps;
      $('atRule').disabled=step===current.at&&metric===current.metric;
      $('cursor').setAttribute('x1',xStep(step));$('cursor').setAttribute('x2',xStep(step));
      const a=left[step-1],b=right[step-1];
      $('before').textContent=t('基准 ','Base ')+val(read(a,metric));
      $('after').textContent=t('当前 ','Now ')+val(read(b,metric));
      const events=actionAt.get(step)||[];
      const times=[...actionAt.keys()];
      $('prevInput').disabled=!times.length||times[0]>=step;
      $('nextInput').disabled=!times.length||times[times.length-1]<=step;
      $('inputs').textContent=t('输入 ','Inputs ')+events.length;
      const words=events.map(e=>el('code',e[1]+(e.length===3?' '+JSON.stringify(e[2]):'')));
      if(!words.length)words.push(el('small',t('这一步没有输入。','No input at this step.')));
      $('events').replaceChildren(...words);
      $('events').scrollTop=0;
      $('delta').setAttribute('aria-pressed',String(opts.changed));
      const keys=[...new Set([...Object.keys(a),...Object.keys(b)])];
      const selector=$('measure'),fixed=Number(selector.dataset.count);
      if(fixed>=96){
        while(selector.length>fixed)selector.remove(fixed);
        const known=new Set(Array.from(selector.options,o=>o.value));
        for(const name of new Set([metric,...keys]))if(!known.has(name))selector.add(new Option(name,name));
        selector.value=metric;
      }
      const diff=k=>Object.hasOwn(a,k)!==Object.hasOwn(b,k)||a[k]!==b[k];
      const priority=k=>k===metric?2:Number(diff(k));
      keys.sort((x,y)=>priority(y)-priority(x));
      const rows=[];
      const cell=(obj,key)=>el('td',Object.hasOwn(obj,key)?val(obj[key]):'—');
      for(const k of keys){
        if(opts.changed&&!diff(k))continue;
        const tr=el('tr',undefined,diff(k)?'diff':'');
        tr.append(el('td',k),cell(a,k),cell(b,k));
        rows.push(tr);
      }
      $('values').replaceChildren(...rows);
      $('same').hidden=!!rows.length;
    }
    document.addEventListener('keydown',e=>{
      if($('caseDialog').open||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.defaultPrevented)return;
      if(e.key==='Escape'){
        if(document.activeElement===$('query')&&opts.query){
          e.preventDefault();opts.query=$('query').value='';filter();
        }else if(narrow.matches&&filtered.length&&$('sidebar').classList.contains('expanded')){
          expand(false);$('mobile').focus();
        }
        return;
      }
      if(e.target.closest('select,input,textarea,[contenteditable]'))return;
      if(e.key==='/'){
        e.preventDefault();expand(true);$('query').focus();return;
      }
      if(!filtered.length)return;
      const moveKey={ArrowLeft:()=>seek(step-1),ArrowRight:()=>seek(step+1),ArrowUp:()=>page(-1),
        ArrowDown:()=>page(1),Home:()=>seek(1),End:()=>seek(chosen.steps),a:()=>move(-1),d:()=>move(1)};
      if(Object.hasOwn(moveKey,e.key)){e.preventDefault();moveKey[e.key]()}
    });
    setup();
  }

  if (node) {
    module.exports={html};
    if(require.main===module){
      try { cli(process.argv.slice(2)) }
      catch(e){ console.error('Report: '+e.message);process.exitCode=2 }
    }
  } else root.PlaytestReport={html};
})(globalThis);
