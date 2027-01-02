(() => {
  const $=selector=>document.querySelector(selector);
  const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  const {num,format}=View;
  const menu=$('#menu'),field=$('#field'),scene=$('#scene'),notice=$('#notice');
  const coarse=matchMedia('(any-pointer:coarse)');
  const storageKey='riftwing.flight.v1';
  let saved={best:0,stage:0,score:0,muted:false};
  function save(){
    try{localStorage.setItem(storageKey,JSON.stringify(saved));}
    catch{notice.hidden=false;}
  }
  try{
    const data=JSON.parse(localStorage.getItem(storageKey));
    const valid=n=>Number.isSafeInteger(n)&&n>=0;
    if(data && valid(data.best)){
      saved.best=data.best;saved.muted=!!data.muted;
      if(valid(data.stage) && data.stage<sectors.length && valid(data.score) && data.score<=data.best){
        saved.stage=data.stage;saved.score=data.score;
      }
    }
  }catch{notice.hidden=false;}
  let page, game, stage=0, score=0, manualOrigin, action, last=0, pending=0;
  const keys={},held=new Map(),tapped=new Set();
  function releaseAll(){
    held.clear();tapped.clear();
    for(const k in keys)keys[k]=false;
    if(game)game.player.taps={};
    document.querySelectorAll('.held').forEach(el=>el.classList.remove('held'));
  }
  function show(name,html='',primary=''){
    releaseAll();
    page=name;action=primary;document.body.dataset.page=name;
    menu.innerHTML=html;menu.hidden=name==='play';
    field.hidden=!['play','paused','lost'].includes(page) && !(page==='manual' && manualOrigin==='paused');
    $('#touch').hidden=name!=='play';
    $('#best b').textContent=format(saved.best);
    $('#pauseBtn').disabled=name!=='play';
    menu.scrollTop=0;
    document.activeElement?.blur();
    if(name==='play'){pending=0;last=performance.now();}
  }
  function button(id,text,symbol='play',primary=true){
    return '<button class="action '+(primary?'primary':'secondary')+'" data-act="'+id+'">'+
      (symbol?icon(symbol):'')+'<span>'+text+'</span></button>';
  }
  const guide='<div class="guide"><span><kbd>WASD</kbd> <em>or</em> <kbd>← ↑ ↓ →</kbd> Move</span>'+
    '<span><kbd>Space</kbd> Fire</span><span><i>»</i> Double-tap to boost</span></div>';
  function home(){
    game=null;Sound.sleep(false);Sound.music(null);
    scene.style.backgroundImage='url(art/cover.webp)';
    const resume=saved.stage>0;
    show('home','<section class="title"><h1><img src="art/logo.svg" alt="Riftwing">'+
      '<span><i></i>The Lost Fleet<i></i></span></h1><div class="actions">'+
      (resume?button('continue','Continue · '+num(saved.stage+1)):'')+
      button('start',resume?'New flight':'Start game','play',!resume)+
      button('manual','Flight manual','book',false)+'</div></section>'+guide+
      '<div class="touchHint">Hold fire &nbsp; / &nbsp; Double-tap a direction to boost</div>',
      resume?'continue':'start');
  }
  function newFlight(){
    stage=0;score=0;story();
  }
  function story(){
    const end=stage===sectors.length;
    const spec=end?homecoming:sectors[stage];
    const art=stage===0?'cockpit':spec.art;
    scene.style.backgroundImage='url(art/'+art+'.webp)';
    if(!end)View.art(spec.art);
    Sound.sleep(false);Sound.music('signal');
    show(end?'ending':'story','<section class="story"><div class="kicker">'+
      (end?'Mission complete':'Stage '+num(stage+1)+' / 10')+'</div>'+
      '<h2>'+spec.name+'</h2>'+spec.story.map(p=>'<p>'+p+'</p>').join('')+
      '<div class="next">'+(end?button('home','Title screen','back'):button('launch','Launch'))+
      (end||stage?'<b>Score &nbsp;'+format(score)+'</b>':'<small class="keyboard">Enter to launch</small>')+
      '</div></section>',end?'home':'launch');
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
    if(stage===0 && saved.stage){
      saved.stage=0;saved.score=0;save();
    }
    game=Rift.create(stage,sectors[stage],score,saved.best);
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
    prompt('Paused','Stage '+num(stage+1)+' &nbsp; / &nbsp; '+game.spec.name,
      button('resume','Resume')+button('manual','Flight manual','book',false)+
      button('home','Title screen','back',false),'resume','paused');
  }
  function manual(){
    manualOrigin=page;
    const touch=coarse.matches;
    const items=Object.entries(Rift.powers).map(([key,[name,color,desc,seconds,glyph]])=>
      '<li style="--color:'+color+'"><i><span>'+glyph+'</span></i><div><b>'+name+
      (seconds?' <small>'+seconds+'s</small>':'')+'</b> '+desc+'</div></li>').join('');
    show('manual','<section class="manual"><div class="kicker">Pilot guide</div><h2>Flight manual</h2>'+
      '<p>'+(touch?'Move with the direction pad and hold Fire to shoot.':'Move with WASD or the arrow keys. Hold Space to shoot. ')+
      ' Double-tap a direction to boost through fire and ram drones. The gold bar shows when you can boost again.</p>'+
      '<p>Target the gold-ringed ace inside a squadron. Its explosion knocks out nearby drones and bullets. Drop eight boss escorts for an extra capsule.</p>'+
      '<p>Fly into capsules to combine upgrades. Every six kills raises your multiplier, up to ×5. Hull damage breaks the chain. Each stage restores your hull and saves your starting score for retries.</p>'+
      '<p class="keyboard"><kbd>P</kbd> Pause &nbsp; <kbd>M</kbd> Sound &nbsp; <kbd>F</kbd> Fullscreen &nbsp; <kbd>Esc</kbd> Back</p>'+
      '<h3>Power-ups</h3><ul>'+items+'</ul>'+button('back','Back','back')+'</section>','back');
  }
  function act(id){
    Sound.unlock();Sound.play('click');
    switch(id){
      case 'continue':stage=saved.stage;score=saved.score;story();break;
      case 'start':
        if(saved.stage)prompt('New flight?','Launching Stage 01 replaces the Stage '+num(saved.stage+1)+
          ' checkpoint. Your best score stays on file.',button('new','New flight')+button('home','Cancel','back',false),'new');
        else newFlight();break;
      case 'new':newFlight();break;
      case 'home':home();break;
      case 'launch':launch();break;
      case 'resume':Sound.sleep(false);show('play');break;
      case 'manual':manual();break;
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
    const id=e.target.closest('[data-act]')?.dataset.act;
    if(id)act(id);
  });
  const bindings={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowRight:'right',KeyD:'right',
    ArrowLeft:'left',KeyA:'left',Space:'fire'};
  function press(code,key){
    if(held.has(code))return;
    if(![...held.values()].includes(key))Rift.press(game,key);
    held.set(code,key);
    tapped.add(key);
    keys[key]=true;
  }
  function release(code){
    const key=held.get(code);held.delete(code);
    if(key && !tapped.has(key) && ![...held.values()].includes(key))keys[key]=false;
  }
  addEventListener('keydown',e=>{
    if(e.ctrlKey || e.metaKey || e.altKey)return;
    const code=e.code;
    if(page==='play' && bindings[code]){
      e.preventDefault();if(!e.repeat)press(code,bindings[code]);return;
    }
    if(e.repeat)return;
    if(code==='KeyM')$('#sound').click();
    else if(code==='KeyF')$('#full').click();
    else if(code==='Escape'||code==='KeyP'){
      if(page==='play')pause();
      else if(page==='paused')act('resume');
      else if(page==='manual')act('back');
      else if(code==='Escape' && page!=='home')home();
    }else if((code==='Enter'||code==='Space') && action && !e.target.closest('button,a')){
      e.preventDefault();act(action);
    }
  });
  addEventListener('keyup',e=>release(e.code));
  for(const button of document.querySelectorAll('[data-hold]')){
    button.onpointerdown=e=>{
      e.preventDefault();button.setPointerCapture(e.pointerId);
      button.classList.add('held');press(e.pointerId,button.dataset.hold);
    };
    button.onlostpointercapture=e=>{release(e.pointerId);button.classList.remove('held');};
    button.oncontextmenu=e=>e.preventDefault();
  }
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
    Rift.step(game,keys);
    // A quick tap can begin and end between two simulation steps.
    for(const key of tapped)if(![...held.values()].includes(key))keys[key]=false;
    tapped.clear();
    View.update(game);
    for(const e of game.events){
      View.handle(e);Sound.play(e.type);
      if(e.type==='alarm')Sound.music('colossus');
    }
    game.events.length=0;
    if(game.score>saved.best){saved.best=game.score;save();}
    if(game.state==='lost' && game.timer>.86){
      Sound.music(null);
      prompt('Ship lost','Stage '+num(stage+1)+' &nbsp; / &nbsp; Score '+format(game.score)+
        '<br>Retry with '+format(score)+' points and a full hull.',
        button('launch','Retry stage')+button('home','Title screen','back',false),'launch','lost');
    }else if(game.state==='clear' && game.timer>2.45){
      stage++;score=game.score;
      saved.stage=stage===sectors.length?0:stage;saved.score=saved.stage?score:0;
      save();story();
    }
  }
  function frame(t){
    if(page==='play'){
      pending+=Math.min(.1,Math.max(0,(t-last)/1000));
      while(pending>=Rift.STEP && page==='play'){pending-=Rift.STEP;update();}
      View.draw(game);
      const stats='Score '+game.score+' • Best '+game.best+' • Hull '+game.player.hp+' • Stage '+(stage+1);
      if($('#readout').textContent!==stats)$('#readout').textContent=stats;
    }else if(!still && (page==='home'||page==='story'||page==='ending'))skyFrame(t);
    last=t;
    requestAnimationFrame(frame);
  }
  home();requestAnimationFrame(frame);
})();
