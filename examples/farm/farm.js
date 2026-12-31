// A regular browser game. Its only test hooks are the recorder and an optional panel.
(async function(game,R){
  'use strict';
  const $=id=>document.getElementById(id);
  const query=new URLSearchParams(location.search);
  const zh=(query.get('lang')||document.querySelector('meta[name=lp-lang]')?.content||navigator.language).toLowerCase().startsWith('zh');
  const t=(a,b)=>zh?a:b;
  const actions=['sow','water','harvest','buy','night'];
  const labels={
    price:t('地价','Land'),sow:t('播种','Sow'),water:t('浇水','Water'),harvest:t('收获','Reap'),buy:t('扩田','Buy'),night:t('过夜','Sleep'),
    'dry-field':t('白原','Plain'),'spring-shower':t('青溪','Brook'),drought:t('旱地对照','Drought'),
    day:t('日期','Day'),grain:t('粮仓','Grain'),plots:t('田地','Plots'),bought:t('购田日','Day bought'),
    wet:t('已浇','Watered'),ripe:t('成熟','Ripe'),lastHarvest:t('上次收获','Last harvest'),earned:t('总收成','Yield'),
    result:t('结局','Result'),finish:t('过冬','Survive'),expand:t('扩田日期','Day bought'),ownership:t('买下第二块田','Own two plots'),
    'no-credit':t('不能赊账','No credit'),'ready-to-grow':t('已浇水','Ready to grow'),'too-early':t('还买不起','Too early'),
    'sow-both':t('两田同播','Sow both'),'max-plots':t('最多两块田','Plot limit'),retained:t('保住收成','Keep yield'),
    'no-water-no-wheat':t('旱地无收成','No water, no wheat'),'no-profit':t('没有收益','No profit'),'time-up':t('霜降','Frost'),food:t('余粮够过冬','Store ten grain')
  };
  for(let i=2;i<=6;i++){
    labels['harvest-day-'+i]=t('第 '+i+' 天收获','Harvest day '+i);
    labels['first-harvest-'+i]=t('首次收成','First yield');
    labels['repeat-harvest-'+i]=t('禁止重复领粮','No double harvest');
    labels['nonnegative-'+i]=t('余粮非负','No debt');
  }
  const icons=[
    'M12 21v-9Q4 13 3 5q8 0 9 7 1-10 10-10-1 10-10 10M4 21q8-5 16 0',
    'M12 2Q4 13 5 16a7 7 0 0014 0Q20 13 12 2M9 15q0 3 3 3',
    'M4 22L18 8M7 19q-6-2-4-8 6 2 4 8Q9 13 15 17q-2 5-8 2M13 13Q7 12 9 5q5 2 4 8 4-6 9-2-4 5-9 2M16 10q-2-6 5-8 2 6-5 8',
    'M3 8l9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5',
    'M10 3a9 9 0 1011 12Q10 16 10 3M18 2v6M15 5h6'
  ];
  const goals={ownership:{metric:'plots',op:'gte',value:2},finish:{metric:'result',op:'eq',value:'won'},food:{metric:'grain',op:'gte',value:10}};
  document.documentElement.lang=zh?'zh-CN':'en';
  $('title').textContent=t('霜前六日','Six Days Before Frost');
  document.title=$('title').textContent+' · LapPatch';
  $('goal').textContent=t('第 6 天过夜前，拥有 2 块田，存下 10 份粮。','Own two plots and store ten grain before the sixth night.');
  $('source').textContent=t('源代码','Source');$('archive').textContent=t('下载游戏','Get ZIP');
  const home='https://a842869143-source.github.io/lappatch/';
  $('home').href=home+'?lang='+t('zh','en');
  $('language').textContent=t('EN','中');$('language').href='?lang='+t('en','zh');$('language').hreflang=t('en','zh');
  $('opening').options[0].textContent=t('白原 · 晴','Plain · Sun');$('opening').options[1].textContent=t('青溪 · 雨','Brook · Rain');
  $('opening').setAttribute('aria-label',t('开局','Opening'));
  $('target').setAttribute('aria-label',t('复测目标','Replay goal'));
  for(const g of Object.keys(goals))$('target').add(new Option(labels[g],g));
  $('record').textContent=t('加入复测','Add replay');
  $('restart').textContent=t('↻ 重来','↻ Restart');
  $('again').textContent=t('再来一局','Play again');
  $('tip').textContent=t('播种免费。浇水后过夜，每块田收 2 粮，每天只能收一次。数字键 1–5 操作，R 重来。','Sow for free. Water and sleep to grow two grain per plot. Harvest once per day. Keys 1–5 play. R restarts.');
  $('guide').textContent=t('改地价，查看同一局的差异。「用试值重开」才会改变正在玩的地价。操作和实测文件只在本机处理。','Change the land price to compare the same moves. Choose Play trial to restart at that price. Inputs and files stay local.');
  $('help').textContent=t('给我的游戏装上这个面板 ↗','Use this panel in my game ↗');
  const deck=document.querySelector('.deck');deck.setAttribute('aria-label',t('操作','Actions'));
  const keys=actions.map((name,i)=>{
    const key=document.createElement('button');
    key.type='button';key.id=name;key.title=(i+1)+' · '+labels[name];
    key.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg><span></span>';
    key.onclick=()=>move(name);
    deck.append(key);return key;
  });
  let state,rec,count=0,serial=0,price,tools=null,recorded=0;
  const ready=()=>state.fields.includes(3)&&state.lastHarvest!==state.day;
  function start(params){
    price=params?.price??price;
    state=game.reset(price?{price}:{},Number($('opening').value));
    price=state.price;
    count=0;recorded=0;
    rec=R.recorder('run-'+(++serial),state.seed);
    $('feedback').textContent='';
    render(game.rainy(state)?t('首日有雨，播完种就能过夜。','Rain waters the seeds today. Sow, then sleep.'):
      t('白原空仓开局。先播种，再浇水。','Your barn is empty. Sow and water the first field.'));
  }
  function render(message){
    const {day,grain,fields,price,result}=state;
    $('news').textContent=message;
    $('day').textContent=t('第 '+day+' / 6 天','Day '+day+' / 6');
    $('bin').textContent=t('余粮 '+grain+' / 10','Grain '+grain+' / 10');
    $('owned').textContent=t('田地 '+fields.length+' / 2','Plots '+fields.length+' / 2');
    const names=zh?game.fieldNames:['Ready to sow','Dry','Watered','Ripe'];
    const plots=[...$('plots').children];
    for(const [i,node] of plots.entries())node.textContent=names[fields[i]]??t(price+' 粮可买','Buy for '+price);
    $('field').setAttribute('aria-label',plots.map(n=>n.textContent).join(' · '));
    drawValley($('field'),state,game.rainy(state));
    $('ending').hidden=result==='playing';
    $('ending').firstElementChild.textContent=result==='won'?t('满仓过冬','Enough for winter'):t('霜降封田','Frost has arrived');
    const next=ready()?'harvest':fields.length===1&&grain>=price?'buy':fields.includes(0)?'sow':fields.includes(1)?'water':'night';
    for(const [i,key] of keys.entries()){
      key.lastElementChild.textContent=labels[actions[i]]+(key.id==='buy'?(state.bought?' ✓':' '+price):'');
      key.classList.toggle('focus',key.id===next&&result==='playing');
      key.disabled=result!=='playing';
    }
    $('record').disabled=count===0||!tools;
    $('length').textContent=t('已记录 '+count+' 步',count+(count===1?' move':' moves'));
  }
  function english(verb,prior){
    if(state.result==='won')return 'Two fields and enough grain. You win!';
    if(state.result==='lost')return 'The fields have frozen. Try another rotation.';
    if(verb==='sow')return prior.empty?(game.rainy(state)?'The rain watered your seedlings.':'Sown. Water the dry sprouts.'):'No empty field.';
    if(verb==='water')return prior.dry?'Watered. Sleep to ripen the wheat.':'No dry sprouts.';
    if(verb==='harvest')return state.grain>prior.grain?'Stored '+(state.grain-prior.grain)+' grain.':state.lastHarvest===state.day?'Already harvested today.':'No ripe wheat.';
    if(verb==='buy')return prior.owned?'Both fields are yours.':state.bought?'You can sow both fields now.':'You need '+(state.price-state.grain)+' more grain.';
    return ready()?'Ripe. Harvest now.':'A new day.';
  }
  function move(verb){
    if(state.result!=='playing')return;
    if(count>=4096){$('news').textContent=t('这局录制已满。先加入复测，或重来。','Recording full. Add replay or restart.');return}
    const prior={dry:state.fields.includes(1),empty:state.fields.includes(0),owned:state.bought,grain:state.grain};
    rec.push(++count,verb);
    const message=game.command(state,verb);
    $('feedback').textContent='';
    render(zh?message:english(verb,prior));
  }
  function restart(params){
    start(params);
    $('field').focus({preventScroll:true});
    $('field').scrollIntoView({block:'nearest'});
  }
  $('restart').onclick=$('again').onclick=$('opening').onchange=()=>restart();
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.repeat||e.target.closest('aside,input,select,textarea,a'))return;
    if(e.code==='KeyR'){e.preventDefault();start()}
    else if(/^[1-5]$/.test(e.key)){e.preventDefault();move(actions[+e.key-1])}
  });
  $('record').onclick=()=>{
    try{
      const id=$('target').value;
      const check={id,at:count,...goals[id]};
      const row=rec.finish(count,[check]);
      row.id+='-'+(recorded+1);
      tools.addCase(row,game.observe(state),{price:state.price});
      recorded++;
      $('feedback').textContent=t('已加入。面板里可以对比同一局的不同地价。','Added. Compare different prices in the panel.');
      $('panel').scrollIntoView({block:'nearest'});
      $('record').disabled=true;
    }catch(e){$('feedback').textContent=e.message}
  };
  start();
  try{
    const text=$('fixtures').textContent.trim();
    const suite=text?JSON.parse(text):await fetch('suite.json',{mode:'same-origin'}).then(r=>r.json());
    suite.trial={price:state.price};
    tools=R.mount($('panel'),{game,suite,labels,onTry:restart});
    $('record').disabled=!count;
  }catch(e){
    $('panel').textContent=t('请从发布包打开离线版。复测面板加载失败。','Use the release ZIP offline. Panel unavailable. ')+e.message;
  }
})(globalThis.Frost,globalThis.Playtest);
