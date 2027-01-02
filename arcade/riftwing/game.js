(() => {
  const $=selector=>document.querySelector(selector);
  const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  const {num,format}=View;
  const menu=$('#menu'),field=$('#field'),scene=$('#scene'),notice=$('#notice');
  const coarse=matchMedia('(any-pointer:coarse)');
  const storageKey='riftwing.flight.v1',rankKey='riftwing.ranked.v1';
  function read(key){
    try{return JSON.parse(localStorage.getItem(key));}
    catch{notice.hidden=false;}
  }
  function save(key=storageKey,data=saved){
    try{localStorage.setItem(key,JSON.stringify(data));}
    catch{notice.hidden=false;}
  }
  const saved=Runs.restore(read(storageKey),Rift.heroes,sectors.length);
  const table=Runs.board(read(rankKey),Rift.heroes,sectors.length);
  const rankedBest=()=>table.entries[0]?.score||0;
  let ranked=false,fresh=false,filter='';
  const modeName=()=>ranked?'Ranked':'Checkpoints';
  let page, game, stage=0, score=0, manualOrigin, action, last=0, pending=0;
  let hero=Rift.heroes[0];
  const bindings=Devices.bindings(saved.bindings);
  const key=bindings.key;
  let capture=null, controller='',drag=null,stick=null;
  const input=Rift.controls(), pad=document.querySelectorAll('[data-hold]');
  function syncPad(){
    for(const button of pad){
      const id=button.dataset.hold;
      const [x,y]=drag?.vector||[0,0];
      const dir={left:-x,right:x,up:-y,down:y};
      const active=drag?.vector && id!=='fire'?dir[id]>.38*Math.hypot(x,y):input.active(id);
      button.classList.toggle('held',active);
    }
  }
  function releaseAll(){
    input.clear();
    drag=stick=null;
    if(game)game.player.taps={};
    syncPad();
  }
  function show(name,html='',primary=''){
    releaseAll();
    capture=null;
    page=name;action=primary;document.body.dataset.page=name;
    menu.innerHTML=html;menu.hidden=name==='play';
    field.hidden=!['play','paused','lost'].includes(page) && !(page==='manual' && manualOrigin==='paused');
    $('#touch').hidden=name!=='play';
    $('#best b').textContent=format(Math.max(saved.best,rankedBest()));
    $('#pauseBtn').disabled=name!=='play';
    menu.scrollTop=0;
    document.activeElement?.blur();
    if(name==='play'){pending=0;last=performance.now();}
  }
  function button(id,text,symbol='play',primary=true){
    return '<button class="action '+(primary?'primary':'secondary')+'" data-act="'+id+'">'+
      (symbol?icon(symbol):'')+'<span>'+text+'</span></button>';
  }
  function home(){
    game=null;ranked=false;fresh=false;Sound.sleep(false);Sound.music(null);
    scene.style.backgroundImage='url(art/cover.webp?v=3)';
    const resume=saved.stage>0;
    const guide='<div class="guide"><span><kbd>'+['left','up','down','right'].map(key).join(' ')+'</kbd> Fly & aim</span>'+
      '<span><kbd>'+key('fire')+'</kbd> Fire</span><span><kbd>'+key('special')+'</kbd> Special</span>'+
      '<span><kbd>'+key('cycle')+'</kbd> Switch</span><span><i>»</i> Double-tap to boost</span></div>';
    show('home','<section class="title"><h1><img src="art/logo.svg" alt="Riftwing">'+
      '<span><i></i>The Lost Fleet<i></i></span></h1><div class="actions">'+
      (resume?button('continue',saved.cleared?'Replay stages':'Continue · '+num(saved.stage+1)):'')+
      button('start',resume?'New flight':'Start game','play',!resume)+
      button('scores','Leaderboard','trophy',false)+
      button('controls','Controls','controlsIcon',false)+button('manual','Field manual','book',false)+'</div></section>'+guide+
      '<div class="touchHint">Hold fire &nbsp; / &nbsp; Double-tap a direction to boost</div>',
      resume?'continue':'start');
  }
  function modes(){
    scene.style.backgroundImage='url(art/orbit.webp?v=3)';
    show('modes','<section class="paths"><div class="kicker">Riftwing</div><h2>Choose your mode</h2>'+
      '<div class="routes"><button data-act="checkpoint"><span>'+icon('flag')+'Unranked</span>'+
      '<strong>With checkpoints</strong><small>Save after each stage. Retry as often as you like or replay any unlocked stage.</small></button>'+
      '<button data-act="ranked"><span>'+icon('trophy')+'Ranked</span>'+
      '<strong>Without checkpoints</strong><small>One run from Stage 01. Win or lose, compete for the top 100 in this browser.</small></button></div>'+
      (saved.stage?'<p>Ranked runs leave your Stage '+num(saved.stage+1)+' checkpoint intact.</p>':'')+
      button('home','Back','back',false)+'</section>','checkpoint');
  }
  function newFlight(isRanked){
    ranked=isRanked;fresh=!ranked;stage=0;score=0;game=null;
    roster();
  }
  function resumeStage(index){
    if(!Number.isInteger(index) || index<0 || index>saved.stage)return;
    ranked=false;fresh=false;stage=index;score=saved.stops[index];
    if(!saved.hero){roster();return;}
    hero=Rift.heroes.find(h=>h.name===saved.hero);
    story();
  }
  function stages(){
    if(ranked || fresh)return;
    Sound.sleep(false);Sound.music('signal');
    scene.style.backgroundImage='url(art/orbit.webp?v=3)';
    const cards=sectors.map((s,i)=>{
      const open=i<=saved.stage;
      return '<button data-stage="'+i+'" style="--land:url(art/'+s.art+'.webp?v=3)"'+
        (open?'':' disabled')+'><span>'+num(i+1)+'</span><strong>'+s.name+'</strong><small>'+
        (open?format(saved.stops[i])+' pts':'Locked')+'</small></button>';
    }).join('');
    show('stages','<section class="stages"><div class="kicker">Checkpoints · Unranked</div>'+
      '<h2>Choose a stage</h2><div class="stageGrid">'+cards+'</div>'+
      button('home','Title screen','back',false)+'</section>','continueStage');
  }
  function roster(){
    scene.style.backgroundImage='url(art/orbit.webp?v=3)';
    const choices=Rift.heroes.map((j,i)=>
      '<button class="hero" data-hero="'+i+'" style="--paint:'+j.color+'">'+
      '<span class="serial">'+num(i+1)+'</span><span class="check" aria-hidden="true">✓</span>'+
      '<span class="model" style="background-position:'+i%2*100+'% '+Math.floor(i/2)*100+'%"></span>'+
      '<strong>'+j.name+'</strong><span class="power">'+Rift.specials[i].name+'</span>'+
      '<span class="perk">'+j.perk+'</span></button>').join('');
    show('roster','<section class="roster"><div class="kicker">Riftwing / '+modeName()+'</div>'+
      '<h2>Choose your hero</h2><div class="heroes" role="group" aria-label="Heroes">'+choices+'</div>'+
      '<div class="next">'+button(ranked||fresh?'start':'home','Back','back',false)+button('select','Fly')+'</div></section>','select');
    choose(Rift.heroes.findIndex(j=>j.name===saved.hero));
  }
  function choose(index){
    hero=Rift.heroes[index] || Rift.heroes[0];
    for(const option of menu.querySelectorAll('[data-hero]')){
      option.setAttribute('aria-pressed',Rift.heroes[option.dataset.hero]===hero);
    }
    menu.querySelector('[data-act=select] span').textContent='Play '+hero.name;
  }
  function story(){
    const end=stage===sectors.length;
    const spec=end?homecoming:sectors[stage];
    scene.style.backgroundImage='url(art/'+spec.art+'.webp?v=3)';
    if(!end)View.art(spec.art);
    Sound.sleep(false);Sound.music('signal');
    show(end?'ending':'story','<section class="story"><div class="kicker">'+
      modeName()+' · '+(end?'Mission complete':'Stage '+num(stage+1)+' / 10')+'</div>'+
      '<h2>'+spec.name+'</h2>'+spec.story.map(p=>'<p>'+p.replaceAll('{hero}',hero.name)+'</p>').join('')+
      '<div class="next">'+(end?(ranked?button('result','Results','trophy'):button('home','Title screen','back')):button('launch','Launch'))+
      (end||stage?'<b>Score &nbsp;'+format(score)+'</b>':'<small class="keyboard">Enter to launch</small>')+
      '</div>'+(!ranked && !fresh && saved.stage?'<button class="stageLink" data-act="stages">'+icon('flag')+'Choose stage</button>':'')+
      '</section>',end?(ranked?'result':'home'):'launch');
  }
  async function launch(){
    const trigger=menu.querySelector('[data-act=launch]');
    if(!trigger || trigger.disabled)return;
    trigger.disabled=true;
    trigger.querySelector('span').textContent='Loading…';
    try{
      await View.ready(sectors[stage]);
    }catch{
      trigger.disabled=false;
      trigger.querySelector('span').textContent='Retry load';
      return;
    }
    if(!trigger.isConnected)return;
    game=Rift.create(stage,sectors[stage],score,ranked?Math.max(score,rankedBest()):saved.best,hero.name);
    game.ranked=ranked;
    // Backing out of the selection or story keeps the existing save.
    if(!ranked){
      Runs.launch(saved,game,fresh);fresh=false;save();
    }
    View.reset(game);
    View.art(stage===sectors.length-1?'home':sectors[stage+1].art);
    Sound.sleep(false);Sound.music(stage%2?'pursuit':'ignition');
    show('play');
    View.draw(game);
  }
  function prompt(title,sub,options,primary,name='confirm'){
    show(name,'<section class="dialog"><div class="kicker">Riftwing</div><h2>'+title+'</h2><p>'+
      sub+'</p><div class="actions">'+options+'</div></section>',primary);
  }
  function pause(){
    if(page!=='play' || game.state!=='flight')return;
    Sound.sleep(true);
    prompt('Paused',modeName()+' · '+hero.name+' · Stage '+num(stage+1)+' · '+game.spec.name+
      (ranked?'<br>Leaving or restarting discards this run.':''),
      button('resume','Resume')+(ranked?button('restart','Restart run','play',false):button('launch','Retry stage','play',false))+
      button('controls','Controls','controlsIcon',false)+button('manual','Field manual','book',false)+
      button('home','Title screen','back',false),'resume','paused');
  }
  function result(){
    const entry=game.entry,rank=table.entries.indexOf(entry)+1;
    const status=rank?(notice.hidden?'Local rank #':'Session rank #')+rank:'Outside the top 100';
    Sound.music(null);
    scene.style.backgroundImage='url(art/'+game.spec.art+'.webp?v=3)';
    show('result','<section class="results"><div class="kicker">Ranked · '+entry.hero+' · Stage '+num(entry.stage+1)+'</div>'+
      '<h2>'+(entry.cleared?'Fleet rescued':'Hero down')+'</h2>'+
      '<div class="total">'+format(entry.score)+'</div><p>'+status+'</p>'+
      '<label>Player name <input id="nickname" type="text" maxlength="14" autocomplete="off" spellcheck="false" placeholder="Player 1"></label>'+
      '<div class="actions">'+button('scores','Leaderboard','trophy')+button('restart','Play again','play',false)+
      button('home','Title screen','back',false)+'</div></section>','scores');
    const nickname=$('#nickname');
    nickname.value=entry.name;
    nickname.onfocus=()=>nickname.select();
    nickname.oninput=()=>{
      table.name=entry.name=Runs.playerName(nickname.value);
      save(rankKey,table);
    };
    nickname.onblur=()=>{nickname.value=entry.name;};
  }
  function leaderboard(){
    const entry=game?.entry;
    const list=table.entries.filter(e=>!filter||e.hero===filter);
    const tabs=['',...Rift.heroes.map(h=>h.name)].map(name=>
      '<button data-filter="'+name+'" aria-pressed="'+(filter===name)+'">'+(name||'All')+'</button>').join('');
    const rows=list.map((e,i)=>{
      const j=Rift.heroes.findIndex(h=>h.name===e.hero);
      return '<tr'+(entry===e?' class="latest"':'')+'><td>'+num(i+1)+'</td><td class="playerName"></td>'+
        '<td style="color:'+Rift.heroes[j].color+'"><i style="background-position:'+j%2*100+'% '+Math.floor(j/2)*100+'%"></i>'+e.hero+'</td>'+
        '<td>'+(e.cleared?'Clear':num(e.stage+1))+'</td><td>'+format(e.score)+'</td></tr>';
    }).join('');
    scene.style.backgroundImage='url(art/halo.webp?v=3)';
    show('scores','<section class="board"><div class="kicker">'+(notice.hidden?'Local':'Session')+' top 100</div>'+
      '<h2>Leaderboard</h2><div class="filters">'+tabs+'</div>'+
      '<div class="standings" tabindex="0">'+(rows?'<table><thead><tr><th>#</th><th>Player</th><th>Hero</th><th>Stage</th><th>Score</th></tr></thead><tbody>'+rows+'</tbody></table>':
        '<div class="empty">'+icon('trophy')+'<strong>No ranked runs yet</strong><span>Play without checkpoints'+(filter?' as '+filter:'')+' to set a score.</span></div>')+'</div>'+
      '<p>Only runs without checkpoints count. '+(notice.hidden?'Scores stay in this browser.':'Scores last for this session.')+'</p>'+
      '<div class="next">'+button(entry?'result':'home',entry?'Results':'Back','back',false)+
      button('ranked','Ranked run','trophy')+'</div></section>',entry?'result':'home');
    // Player names are local user input. Render them only as text.
    menu.querySelectorAll('.playerName').forEach((td,i)=>td.textContent=list[i].name);
    menu.querySelector('.latest')?.scrollIntoView({block:'nearest'});
  }
  function manual(){
    manualOrigin=page;
    const touch=coarse.matches;
    const items=Object.entries(Rift.powers).map(([key,[name,color,desc,seconds,glyph]])=>
      '<li style="--color:'+color+'"><i><span>'+glyph+'</span></i><div><b>'+name+
      (seconds?' <small>'+seconds+'s</small>':'')+'</b> '+desc+'</div></li>').join('');
    show('manual','<section class="manual"><div class="kicker">Field guide</div><h2>Field manual</h2>'+
      '<p>'+(touch?'Drag on the direction pad to steer and hold Fire to shoot.':'Use the movement keys or left stick to steer. Hold '+key('fire')+' to shoot.')+
      ' Your hero fires where you fly. Release to hold your aim. Double-tap a direction to boost through fire and ram aliens. The gold bar shows when you can boost again.</p>'+
      '<p>Watch the edge arrows for incoming aliens. Defeat a gold-ringed ace to clear nearby enemies and bullets. Shoot the two linked helpers to interrupt a boss attack and collect their capsules.</p>'+
      '<p>Fly into capsules to combine upgrades. Every six kills raise your multiplier, up to ×5. Losing health breaks the chain. Each stage restores your health.</p>'+
      '<p>With checkpoints, retry from the stage’s opening score or revisit unlocked stages. Without checkpoints, start at Stage 01. Victory or defeat records your score on the local leaderboard. Leaving a live ranked run ends it without a score.</p>'+
      '<p class="keyboard"><kbd>'+key('pause')+'</kbd> Pause &nbsp; <kbd>'+key('mute')+'</kbd> Sound &nbsp; <kbd>'+key('full')+'</kbd> Fullscreen &nbsp; <kbd>Esc</kbd> Back</p>'+
      '<h3>Special attacks</h3><p>'+(touch?'Tap the attack name to switch and Special to fire.':
        'Press '+key('cycle')+' to switch and '+key('special')+' to fire.')+' Your hero’s signature power recharges in 9 seconds. The other three take 12 seconds. Switching keeps the current cooldown.</p>'+
      Rift.specials.map(s=>'<p><b style="color:'+s.color+'">'+s.name+'</b> · '+s.desc+'</p>').join('')+
      '<h3>Power-ups</h3><ul>'+items+'</ul>'+button('back','Back','back')+'</section>','back');
  }
  function act(id){
    Sound.unlock();Sound.play('click');
    switch(id){
      case 'continue':if(saved.cleared)stages();else resumeStage(saved.stage);break;
      case 'continueStage':resumeStage(saved.stage);break;
      case 'stages':stages();break;
      case 'start':modes();break;
      case 'checkpoint':
        if(saved.stage)prompt('New flight?','Launching Stage 01 replaces your unlocked stages through Stage '+num(saved.stage+1)+
          '.<br>Your records stay on file.',button('new','New flight')+button('start','Cancel','back',false),'new');
        else newFlight(false);break;
      case 'new':newFlight(false);break;
      case 'ranked':newFlight(true);break;
      case 'restart':stage=0;score=0;game=null;story();break;
      case 'result':result();break;
      case 'scores':filter='';leaderboard();break;
      case 'select':story();break;
      case 'home':home();break;
      case 'launch':launch();break;
      case 'resume':Sound.sleep(false);show('play');break;
      case 'manual':manual();break;
      case 'controls':controlsMenu();break;
      case 'back':
        if(manualOrigin==='paused'){page='play';pause();}
        else home();break;
    }
  }
  function refreshSound(){
    Sound.mute(saved.muted);
    $('#sound').innerHTML=icon(saved.muted?'silent':'volume');
    $('#sound').setAttribute('aria-label',saved.muted?'Unmute':'Mute');
  }
  refreshSound();
  $('#sound').onclick=()=>{saved.muted=!saved.muted;refreshSound();save();Sound.play('click');};
  $('#full').hidden=!document.fullscreenEnabled;
  $('#full').onclick=()=>{
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    else if(document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(()=>{});
  };
  document.addEventListener('fullscreenchange',()=>{
    $('#full').innerHTML=icon(document.fullscreenElement?'shrink':'expand');
    $('#full').setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Fullscreen');
  });
  $('#pauseBtn').onclick=pause;
  menu.addEventListener('click',e=>{
    const stop=e.target.closest('[data-stage]');
    if(stop){Sound.unlock();Sound.play('click');resumeStage(Number(stop.dataset.stage));return;}
    const tab=e.target.closest('[data-filter]');
    if(tab){
      filter=tab.dataset.filter;Sound.play('click');leaderboard();
      menu.querySelector('[aria-pressed=true]').focus({preventScroll:true});return;
    }
    const binding=e.target.closest('[data-slot]');
    if(binding){listen(binding);return;}
    if(e.target.closest('#defaults')){
      bindings.reset();storeBindings();return;
    }
    const option=e.target.closest('[data-hero]');
    if(option){
      Sound.unlock();Sound.play('click');choose(Number(option.dataset.hero));
      return;
    }
    const id=e.target.closest('[data-act]')?.dataset.act;
    if(id)act(id);
  });
  function controlsMenu(){
    manualOrigin=page;
    const rows=Object.entries(Devices.actions).map(([id,[label]])=>
      '<span>'+label+'</span>'+bindings.map[id].map((code,i)=>
        '<button data-bind="'+id+'" data-slot="'+i+'" aria-label="'+label+' '+['key','alternate key','controller'][i]+'">'+
        Devices.label(code)+'</button>').join('')).join('');
    show('controls','<section class="setup"><h2>Controls</h2>'+
      '<p id="device"></p><p id="bindingTip" role="status"></p>'+
      '<div class="mapping"><b>Action</b><b>Key</b><b>Alt key</b><b>Pad</b>'+rows+'</div>'+
      '<div class="next">'+button('back','Back','back')+'<button id="defaults">Restore defaults</button></div></section>','back');
    deviceLabel();listen(null);
  }
  function deviceLabel(){
    if(page==='controls')$('#device').textContent=controller?'Connected · '+controller+' · Left stick to fly':
      'Connect a controller by Bluetooth or USB, then press a button.';
  }
  function listen(el){
    if(capture){
      const {bind,slot}=capture.dataset;
      capture.textContent=Devices.label(bindings.map[bind][slot]);
      capture.classList.remove('listening');
    }
    capture=el===capture?null:el;
    $('#bindingTip').textContent=capture?'Press a '+(capture.dataset.slot==='2'?'controller button':'key')+' or tap the slot again to cancel.':
      'Choose a slot to change it. Occupied controls swap places.';
    if(capture){capture.classList.add('listening');capture.textContent='…';}
  }
  function storeBindings(){
    listen(null);
    saved.bindings=bindings.map;save();
    for(const el of menu.querySelectorAll('[data-slot]')){
      const {bind,slot}=el.dataset;
      el.textContent=Devices.label(bindings.map[bind][slot]);
    }
  }
  function remap(code){
    const {bind,slot}=capture.dataset;
    if(bindings.assign(bind,Number(slot),code))storeBindings();
    else $('#bindingTip').textContent='Choose an unused key or swap with a primary key.';
  }
  const directions=['left','right','up','down'];
  function press(code,id){
    if(page!=='play')return;
    switch(id){
      case 'special':if(!Rift.special(game))Sound.play('click');return;
      case 'cycle':Rift.cycle(game);Sound.play('click');return;
      case 'boost':Rift.boost(game);return;
      case 'pause':pause();return;
      case 'mute':$('#sound').click();return;
      case 'full':$('#full').click();return;
    }
    if(!id)return;
    if(id!=='fire'){drag=null;stick=null;}
    if(input.down(code,id))Rift.press(game,id);
    syncPad();
  }
  function release(code){
    if(drag?.id===code)drag=null;
    input.release(code);
    syncPad();
  }
  function moveSelection(dir){
    if(page==='roster'){
      const row=matchMedia('(orientation:portrait)').matches?2:1;
      const delta={left:-1,right:1,up:-row,down:row}[dir];
      const count=Rift.heroes.length;
      choose((Rift.heroes.indexOf(hero)+delta+count)%count);
      menu.querySelector('[aria-pressed=true]').focus();
    }else if(page==='modes' && !menu.contains(document.activeElement)){
      menu.querySelector(dir==='right'||dir==='down'?'[data-act=ranked]':'[data-act=checkpoint]').focus();
    }else if(page==='stages' && document.activeElement.hasAttribute('data-stage') && (dir==='up'||dir==='down')){
      const columns=matchMedia('(orientation:portrait)').matches?2:5;
      const index=Number(document.activeElement.dataset.stage)+(dir==='down'?columns:-columns);
      const next=menu.querySelector('[data-stage="'+index+'"]:enabled');
      (next||menu.querySelector('[data-act=home]')).focus();
    }else if(page==='scores' && (dir==='up'||dir==='down') && menu.querySelector('.standings table')){
      const list=menu.querySelector('.standings');
      list.scrollTop+=(dir==='down'?1:-1)*list.clientHeight*.72;
    }else{
      const options=[...menu.querySelectorAll('button:not(:disabled)')];
      if(!options.length)return;
      const i=options.indexOf(document.activeElement);
      const delta=dir==='left'||dir==='up'?-1:1;
      options[i<0?0:(i+delta+options.length)%options.length].focus();
    }
    Sound.play('click');
  }
  function back(){
    if(page==='paused')act('resume');
    else if(page==='manual'||page==='controls')act('back');
    else if(page==='scores' && game?.entry)result();
    else if(page==='ending' && ranked)result();
    else if(page==='confirm'||(page==='roster' && (ranked||fresh)))modes();
    else if(page!=='home' && page!=='play')home();
  }
  addEventListener('keydown',e=>{
    const code=e.code;
    if(e.target.id==='nickname'){
      if(code==='Enter'||code==='Escape'){e.preventDefault();e.target.blur();}
      return;
    }
    if(capture){
      e.preventDefault();
      if(!e.repeat){
        if(capture.dataset.slot!=='2')remap(code);
        else if(code==='Escape')listen(null);
      }
      return;
    }
    const id=bindings.action(code);
    // System shortcuts can suppress keyup. Drop any holds when they take over.
    const shortcut=prefix=>!bindings.action(prefix+'Left') && !bindings.action(prefix+'Right');
    if((e.ctrlKey && shortcut('Control')) || (e.metaKey && shortcut('Meta')) || (e.altKey && shortcut('Alt'))){
      if(page==='play')releaseAll();
      return;
    }
    if(page==='play'){
      if(id){e.preventDefault();if(!e.repeat)press(code,id);}
      return;
    }
    if(e.repeat)return;
    const dir={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[code];
    if((page==='roster' && (dir||directions.includes(id))) ||
       (dir && ['modes','result','stages','home','paused','lost','confirm','scores','story','ending'].includes(page))){
      e.preventDefault();moveSelection(dir||id);return;
    }
    if(code==='Escape'||(page==='paused' && id==='pause')){
      e.preventDefault();back();
    }else if((code==='Enter'||code==='Space') && action &&
       (!e.target.closest('button,a')||e.target.closest('[data-hero][aria-pressed=true]'))){
      e.preventDefault();act(action);
    }else if(id==='mute')$('#sound').click();
    else if(id==='full')$('#full').click();
  });
  addEventListener('keyup',e=>{
    if(e.code.startsWith('Meta'))releaseAll();
    else release(e.code);
  });
  const pollController=Devices.poll((index,down)=>{
    const code='pad'+index;
    if(!down){release(code);return;}
    if(capture){
      if(capture.dataset.slot==='2')remap(index);
      else if(index===1)listen(null);
      return;
    }
    if(page==='play'){press(code,bindings.action(index));return;}
    if(index>=12 && index<=15)moveSelection(['up','down','left','right'][index-12]);
    else if(index===1)back();
    else if(index===0 || index===9){
      const focused=document.activeElement;
      if(menu.contains(focused) && !focused.hasAttribute('data-hero'))focused.click();
      else if(action)act(action);
    }
  },(vector,dir,prev)=>{
    if(page==='play'){
      if(vector && !prev)Rift.press(game,dir);
      stick=vector;
    }else if(dir && dir!==prev && !capture)moveSelection(dir);
  },name=>{
    if(controller){releaseAll();pause();}
    controller=name;deviceLabel();
  });
  for(const button of pad){
    button.onpointerdown=e=>{
      if(page!=='play')return;
      e.preventDefault();button.setPointerCapture(e.pointerId);
      press(e.pointerId,button.dataset.hold);
      if(button.dataset.hold!=='fire')drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    };
    button.onpointermove=e=>{
      if(drag?.id!==e.pointerId || (!drag.vector && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6))return;
      const r=$('.dpad').getBoundingClientRect();
      const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
      drag.vector=Math.hypot(x,y)<r.width*.1?[0,0]:[x,y];
      syncPad();
    };
    button.onlostpointercapture=e=>release(e.pointerId);
    button.oncontextmenu=e=>e.preventDefault();
  }
  for(const type of ['pointerup','pointercancel'])addEventListener(type,e=>release(e.pointerId));
  for(const id of ['cycle','special'])$('#'+id).onclick=()=>press('touch',id);
  addEventListener('blur',()=>{releaseAll();pause();});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){releaseAll();pause();Sound.sleep(true);}
    else if(page!=='paused' && page!=='manual')Sound.sleep(false);
  });

  // Keep the motion in the sky separate from the title illustration.
  const sky=$('#stars'),skyContext=sky.getContext('2d');
  const sparks=Array.from({length:83},(_,i)=>[Math.random(),Math.random(),i%3+1,i*1.27]);
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function skyFrame(t){
    if(sky.width!==innerWidth || sky.height!==innerHeight){sky.width=innerWidth;sky.height=innerHeight;}
    skyContext.clearRect(0,0,innerWidth,innerHeight);
    skyContext.fillStyle='#c5faff';
    for(const [x,y,z,phase] of sparks){
      const u=innerWidth*x,v=innerHeight*y;
      skyContext.globalAlpha=.34+Math.sin(t*.002+phase)*.32;
      skyContext.fillRect(u,v,z,z);
      if(z===3 && skyContext.globalAlpha>.49){
        skyContext.fillRect(u-3,v+1,9,1);skyContext.fillRect(u+1,v-3,1,9);
      }
    }
    for(let i=0;i<3;i++){
      const progress=(t*.000117+i*.36)%1;
      if(progress>.18)continue;
      const u=(.55+i*.21-progress*2)*innerWidth,v=(.04+i*.12+progress*1.6)*innerHeight;
      const gradient=skyContext.createLinearGradient(u,v,u+135,v-65);
      gradient.addColorStop(0,'#e2feff');gradient.addColorStop(1,'#67aeff00');
      skyContext.globalAlpha=Math.sin(Math.PI*progress/.18)*.7;
      skyContext.strokeStyle=gradient;skyContext.beginPath();skyContext.moveTo(u,v);
      skyContext.lineTo(u+135,v-65);skyContext.stroke();
    }
  }
  function update(){
    input.keys.stick=drag?.vector||stick;
    Rift.step(game,input.keys);
    input.afterStep();
    View.update(game);
    for(const e of game.events){
      View.handle(e,game);Sound.play(e.type);
      if(e.type==='alarm')Sound.music('colossus');
    }
    game.events.length=0;
    if(!ranked && game.score>saved.best){saved.best=game.score;save();}
    if(ranked && !game.entry && Runs.record(table,game,sectors.length))save(rankKey,table);
    if(game.state==='lost' && game.timer>1.85){
      if(ranked){result();return;}
      Sound.music(null);
      prompt('Hero down','Unranked · Stage '+num(stage+1)+' · Score '+format(game.score)+
        '<br>Retry with '+format(score)+' points and full health.',
        button('launch','Retry stage')+(saved.stage?button('stages','Choose stage','flag',false):'')+
        button('home','Title screen','back',false),'launch','lost');
    }else if(game.state==='clear' && game.timer>=Rift.exit.end){
      if(!ranked){Runs.checkpoint(saved,game,sectors.length);save();}
      stage++;score=game.score;
      story();
    }
  }
  function frame(t){
    if(!document.hidden)pollController();
    if(page==='play'){
      pending+=Math.min(.1,Math.max(0,(t-last)/1000));
      while(pending>=Rift.STEP && page==='play'){pending-=Rift.STEP;update();}
      View.draw(game);
      if(coarse.matches){
        const p=game.player;
        const cycle='↻ '+Rift.specials[p.special].name;
        const status=p.charge>0?Math.ceil(p.charge)+'s':'Special';
        if($('#cycle').textContent!==cycle)$('#cycle').textContent=cycle;
        if($('#special').textContent!==status)$('#special').textContent=status;
      }
      const stats='Score '+game.score+' • Best '+game.best+' • Health '+game.player.hp+' • Stage '+(stage+1)+' • '+modeName();
      if($('#readout').textContent!==stats)$('#readout').textContent=stats;
    }else if(!still && (page==='home'||page==='roster'||page==='story'||page==='ending'))skyFrame(t);
    last=t;
    requestAnimationFrame(frame);
  }
  home();requestAnimationFrame(frame);
})();
