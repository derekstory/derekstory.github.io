(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const H=House, N=Night;
  const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.body.classList.toggle('touch',touch);
  if(!document.documentElement.requestFullscreen)$('full').hidden=true;
  const slot='vellunette.night.1', prefs='vellunette.options';
  let mode='title',overlay='',world,save,previous=null,pan=1,elapsed=0,filmTime=0;
  let mercy=false,mute=false,acc=0,last=performance.now(),now=0;
  function write(key,data){
    try{localStorage.setItem(key,JSON.stringify(data))}
    catch{$('storage').hidden=false}
  }
  function checkpoint(){if(save)write(slot,save)}
  try{
    const options=JSON.parse(localStorage.getItem(prefs)||'{}');
    mercy=!!options.mercy;mute=!!options.mute;
    const record=JSON.parse(localStorage.getItem(slot));
    if(record&&Number.isInteger(record.room)&&H.rooms[record.room]&&Array.isArray(record.owned)
      &&record.owned.every(i=>Number.isInteger(i)&&H.weapons[i])&&H.weapons[record.weapon]
      &&(record.room===0||record.owned.includes(0))&&Number.isFinite(record.time))save=record;
  }catch{$('storage').hidden=false}
  function settings(){
    Sound.set(mute,!!overlay&&overlay!=='story');$('mute').classList.toggle('off',mute);
    $('mute').setAttribute('aria-label',mute?'Enable sound':'Mute sound');
    write(prefs,{mercy,mute});
  }
  const pad={},press={},pointers=new Map();
  function reset(){
    for(const k in pad)delete pad[k];
    for(const k in press)delete press[k];
    pointers.clear();document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));
  }
  function screen(name,keepHeld=false){
    mode=name;
    if(!keepHeld)reset();
    elapsed=acc=0;
    for(const id of ['title','hud','film'])$(id).hidden=(id==='hud'?'play':id)!==name;
    $('pause').hidden=name!=='play';
    document.body.dataset.screen=name;
    document.activeElement.blur();
  }
  function hide(){
    overlay='';$('shade').hidden=true;$('panel').replaceChildren();reset();acc=0;
    $('tools').inert=false;$('title').inert=false;$('hud').inert=false;$('film').inert=false;
    Sound.set(mute,false);
  }
  function show(id,label,title,body,buttons){
    overlay=id;reset();
    for(const key of ['tools','title','hud','film'])$(key).inert=true;
    $('shade').hidden=false;
    const panel=$('panel');
    const who=world?.r.chapter;
    const portrait=id==='story'&&who<6
      ?'<div class="portrait" style="background-position:'+(who%3*50)+'% '+(who<3?0:100)+'%"></div>':'';
    panel.innerHTML=portrait+'<div class="eyebrow">'+label+'</div><h2 id="heading">'+title+'</h2>'+body+'<footer></footer>';
    for(const [caption,action] of buttons){
      const b=document.createElement('button');b.textContent=caption;b.onclick=()=>{hide();action()};
      panel.lastElementChild.appendChild(b);
    }
    panel.scrollTop=0;
    Sound.set(mute,id!=='story');
  }
  function guide(){
    show('help','Silas · House butler','How to play',
      '<small>Step over weapons to collect them. Hold strike to chain three cuts or deflect needles. Press thread pull to fly toward a nearby enemy or hanging heart. A plunge rebounds on impact.</small>'+
      (touch?'<p>Move with ‹ and ›. Hold ↑ to jump high. Hold ↓ to creep or tap in the air to plunge. Hold the blade to strike, » to dash, ⇄ to swap weapons and Pull to fly.</p><small>Landscape gives you a larger view of the rooms.</small>':
      '<dl><dt>Walk</dt><dd>A D / ← →</dd><dt>Jump · hold for height</dt><dd>Space / W / ↑</dd><dt>Creep · plunge in air</dt><dd>S / ↓</dd><dt>Strike · hold to repeat</dt><dd>J / X</dd><dt>Dash through danger</dt><dd>Shift / K</dd><dt>Swap weapon</dt><dd>Q</dd><dt>Thread pull</dt><dd>E / Enter</dd><dt>Pause</dt><dd>Esc / P</dd></dl>')+
      '<small>Gold shows dash recovery. Blue shows thread pull. Land hits to mend injuries. Doors save your progress. Gentle mode gives you more health.</small>',
      [['Back',()=>{if(mode==='play')pause()}]]);
  }
  function clock(s){return Math.floor(s/60)+'m '+String(Math.floor(s%60)).padStart(2,'0')+'s'}
  function info(r){
    return H.numbers[r.chapter]+' · '+r.act.wing+' &nbsp; / &nbsp; '+(r.i%24+1)+' of 24';
  }
  function pause(){
    if(mode!=='play'||world.dead)return;
    checkpoint();
    const r=world.r;
    show('pause',info(r),'Paused','<small>'+clock(save.time)+' &nbsp; · &nbsp; '+r.chapter+' of 6 rescued &nbsp; · &nbsp; Room '+(r.i+1)+' / 168</small>',
      [['Resume',()=>{}],['How to play',guide],['Gentle mode '+(mercy?'· On':'· Off'),()=>{
        mercy=!mercy;settings();world.mercy=mercy;
        world.p.max=mercy?12:7;world.p.hp=Math.min(world.p.max,world.p.hp+(mercy?5:0));pause();
      }],['Restart room',()=>enter(false)],['Save & quit',title]]);
  }
  function title(){
    checkpoint();screen('title');world=null;
    $('continue').hidden=!save;$('continue').textContent=save?.finished?'View ending':'Continue';
    $('begin').textContent=save?'New story':'Begin story';
    Sound.music('',true);
  }
  function cinema(end){
    screen('film');filmTime=0;$('subtitle').textContent='';
    $('skip').textContent='Skip  ›';$('film').dataset.ending=end?'yes':'no';
    Sound.music(end?'home':'call');
    for(const key of end?['thread','dawn']:['supper','bell','thread','family','wing0'])View.load(key);
  }
  function begin(){
    const launch=()=>{save=N.fresh();checkpoint();cinema(false)};
    if(save)show('confirm','New story','Start again?','<p>This replaces your saved story in room '+(save.room+1)+'.</p>',[['Keep save',()=>{}],['Start again',launch]]);
    else launch();
  }
  function finishFilm(){
    if($('film').dataset.ending==='yes'){
      show('credits','Vellunette · A Bell for Silas','All seven home',
        '<p>Six rescued. One remembered.</p><small>168 rooms &nbsp; · &nbsp; '+clock(save.time)+' &nbsp; · &nbsp; '+save.falls+' falls</small>',
        [['Return to title',title],['Replay ending',()=>cinema(true)]]);
    }else enter(false,true);
  }
  function events(id,x,n){
    if(id==='pick')checkpoint();
    Sound.fx(id,x===undefined?0:(x/world.r.w-.5)*1.38,n);
  }
  function enter(slide,story=false){
    previous=slide?world?.room:null;
    world=N.enter(save,events,mercy);pan=previous?0:1;
    screen('play',slide);checkpoint();
    const r=world.r;
    View.load('wing'+r.chapter);View.load('ink'+r.chapter);View.load('beast2');
    View.load(r.chapter<4?'toys':'puppets');
    if(r.chapter<6){View.load('wing'+(r.chapter+1));View.load('ink'+(r.chapter+1))}
    Sound.music(r.hunter||'zha'.includes(r.type)?'hunt':(r.row+r.chapter)%2?'attic':'silk');
    $('where').textContent=H.numbers[r.chapter]+'  /  '+r.title+'  ·  '+(r.i%24+1)+' of 24';
    $('health').innerHTML='';hud();
    if(story&&r.col===0){
      const first=r.row%4===0;
      const chapter=first?r.act.wing:r.title;
      const gifts=['','Nell’s ribbon · Jump again in midair.',
        'Kit’s compass · Reflected needles hit harder.',
        'Iris’s refrain · A parried charge mends your wounds faster.',
        'Otto’s watch · Dash again sooner.',
        'Ada’s thimble · Your thread pull recharges faster.',
        'Edwin’s key · Survive one fatal blow in each room.'];
      const gift=first&&r.chapter?'<small>'+gifts[r.chapter]+'</small>':'';
      show('story',first?H.numbers[r.chapter]+' · '+r.act.name+' / '+r.act.role:info(r),
        chapter,'<p>'+r.act.story[r.row%4]+'</p>'+gift,[[r.i?'Climb':'Find Nell',()=>{}]]);
    }
  }
  function leave(){
    const r=world.r;
    if(r.type==='z'){
      const end=r.chapter===6;
      show('story','Thread '+H.numbers[r.chapter]+'  ·  '+r.act.boss,end?'Silas':r.act.name+' is free',
        '<p>'+r.act.story[4]+'</p>',[[end?'Go home':'Follow the next thread',()=>{
          if(end){save.finished=true;checkpoint();cinema(true)}
          else{save.room++;enter(true,true)}
        }]]);
    }else{save.room++;enter(true,true)}
  }
  function fail(){
    checkpoint();
    show('fall',info(world.r),'The thread snapped','<small>'+world.r.title+' · Your weapons are safe.</small>',
      [['Try again',()=>enter(false)],...mercy?[]:[['Try with more health',()=>{mercy=true;settings();enter(false)}]],['Save & quit',title]]);
  }
  function put(id,txt){if($(id).textContent!==txt)$(id).textContent=txt}
  function hud(){
    const g=world,{r,p}=g;
    if($('health').childElementCount!==p.max)$('health').innerHTML='<b></b>'.repeat(p.max);
    [...$('health').children].forEach((b,i)=>b.classList.toggle('empty',i>=p.hp));
    put('equip',save.owned.length?H.weapons[save.weapon].name:'Unarmed');
    put('objective',N.objective(g,touch));
    const opponent=g.boss||g.hunter;
    $('boss').hidden=!opponent||opponent.hp<=0||g.clear;
    if(opponent)$('boss').firstElementChild.style.width=100*opponent.hp/opponent.max+'%';
    const dash=touch?'»':'Shift',down=touch?'↓':'S / ↓',pull=touch?'Pull':'E',jump=touch?'↑':'Space';
    $('dashGauge').style.transform='scaleX('+(1-p.recover/(r.chapter>=4?.51:.66))+')';
    $('threadGauge').style.transform='scaleX('+(1-p.bind/(r.chapter>=5?1.12:1.42))+')';
    let tip='';
    if(g.toastTime>0)tip=g.toast;
    else if(!g.clear){
      if(!r.i)tip=touch?'‹  ›   Move     ·     Hold blade to strike':'A D / ← →   Move     ·     Hold J to chain strikes';
      else if(g.gift)tip='Walk over a weapon to take it   ·   '+(touch?'⇄':'Q')+' to switch';
      else if(r.i===1)tip='Hold '+jump+' to leap over thorns   ·   '+dash+' to dodge';
      else if(r.i===2)tip=dash+'   Dash through the red curtain';
      else if(r.i===3)tip=pull+'   Pull yourself toward an enemy';
      else if(r.i===5)tip='Time a strike to parry a charge or deflect a needle';
      else if(r.type==='b'&&!g.released)tip='Jump above it, then tap '+down+' in the air to plunge';
      else if(r.type==='n'&&!g.alarm)tip='Hold '+down+' while moving to creep';
      else if(r.type==='m')tip='Your reflection repeats every strike';
      else if(g.hearts.length)tip=pull+'   Thread pull    ·    Aim knives toward the hearts';
      else if(g.traps.some(a=>a.kind==='razor'))tip='Hold '+down+' to duck under the wire';
      else if(g.traps.some(a=>a.kind==='curtain'))tip=dash+'   Dash through red curtains';
      else if(r.type==='l')tip='Clear the path, then stay near the pale light';
      else if(r.type==='z')tip='Land strikes to heal   ·   Dash through a red flash';
      else if(g.foes.some(f=>f.kind==='iron'))tip='Plunge or finish a combo to break an axe guard';
    }
    put('tip',tip);
  }
  const codes={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'jump',KeyW:'jump',ArrowUp:'jump',KeyS:'down',ArrowDown:'down',KeyJ:'attack',KeyX:'attack',KeyK:'dash',ShiftLeft:'dash',ShiftRight:'dash',KeyQ:'swap',KeyE:'use',Enter:'use'};
  function down(key){
    if(!pad[key])press[key]=true;
    pad[key]=true;
  }
  function fullscreen(){
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    else document.documentElement.requestFullscreen?.().catch(()=>{});
  }
  function toggleMute(){
    mute=!mute;settings();if(!mute)Sound.fx('chime');
  }
  function openAudio(){
    Sound.unlock();
    if(mode==='title')Sound.music('',true);
  }
  addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.code==='Tab')return;
    openAudio();
    const key=e.code;
    if(e.repeat){if(codes[key])e.preventDefault();return}
    if(key==='KeyM')return toggleMute();
    if(key==='KeyF')return fullscreen();
    if(overlay){
      const buttons=[...$('panel').querySelectorAll('button')];
      if(key==='Escape'||key==='KeyP'&&overlay==='pause'){e.preventDefault();buttons[0].click()}
      else if(key==='Enter'||key==='Space'){
        e.preventDefault();(buttons.includes(document.activeElement)?document.activeElement:buttons[0]).click();
      }
      return;
    }
    if((key==='Enter'||key==='Space')&&document.activeElement.matches('button,a'))return;
    if(mode==='title'){
      if(key==='Enter'||key==='Space'){e.preventDefault();$(save?'continue':'begin').click()}
    }else if(mode==='film'){
      if(key==='Escape'||key==='Enter'||key==='Space'){e.preventDefault();finishFilm()}
    }else if(key==='Escape'||key==='KeyP')pause();
    else if(codes[key]){e.preventDefault();down(codes[key])}
  });
  addEventListener('keyup',e=>{if(codes[e.code])pad[codes[e.code]]=false});
  addEventListener('pointerdown',openAudio,{capture:true});
  document.querySelectorAll('[data-key]').forEach(b=>{
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);
      const key=b.dataset.key;
      pointers.set(e.pointerId,key);b.classList.add('held');down(key);
    };
    b.onlostpointercapture=e=>{
      const key=pointers.get(e.pointerId);pointers.delete(e.pointerId);
      if(key&&![...pointers.values()].includes(key)){pad[key]=false;b.classList.remove('held')}
    };
  });
  $('mute').onclick=()=>{toggleMute();$('mute').blur()};
  $('full').onclick=()=>{fullscreen();$('full').blur()};
  $('pause').onclick=pause;$('begin').onclick=begin;$('skip').onclick=finishFilm;
  $('guide').onclick=guide;$('continue').onclick=()=>save.finished?cinema(true):enter(false);
  function blur(){
    reset();
    if(!overlay&&mode==='play')pause();
    checkpoint();
  }
  addEventListener('blur',blur);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)blur();
    Sound.set(mute||document.hidden,!!overlay);
    last=performance.now();
  });
  addEventListener('pagehide',checkpoint);
  function tick(ms){
    const d=Math.max(0,Math.min(.1,(ms-last)/1000));last=ms;
    if(!document.hidden){
      now+=d;
      if(!overlay)elapsed+=d;
      if(mode==='title')View.still('cover',reduced?0:now);
      if(mode==='film'){
        const end=$('film').dataset.ending==='yes';
        const old=filmTime;
        if(!overlay)filmTime+=d;
        if(!end&&old<21.6&&filmTime>=21.6)Sound.fx('bell');
        if(!end&&old<23&&filmTime>=23)Sound.fx('veil');
        if(!end&&old<31&&filmTime>=31)H.acts.forEach((_,i)=>{View.load('wing'+i);View.load('ink'+i)});
        if(!end&&old<46&&filmTime>=46)Sound.fx('door');
        if(!end&&old<49&&filmTime>=49)Sound.fx('veil');
        const [caption,opacity]=View.film(end,filmTime,reduced,touch);
        put('subtitle',caption);$('subtitle').style.opacity=opacity;
        if(!overlay&&filmTime>=(end?30:52))finishFilm();
      }
      if(mode==='play'){
        if(!overlay){
          if(pan<1)pan=Math.min(1,pan+d/(reduced?.22:.86));
          else{
            acc+=d;
            while(acc>=N.dt){
              N.step(world,{...pad,jump:pad.jump||press.jump,pressJump:press.jump,dive:press.down,down:press.down||pad.down,
                attack:press.attack||pad.attack,dash:press.dash,swap:press.swap,use:press.use});
              for(const key in press)delete press[key];
              acc-=N.dt;
              if(world.exit){leave();break}
              if(world.dead){fail();break}
            }
          }
        }
        View.play(world,now,previous,pan,touch,reduced);hud();
      }
    }
    requestAnimationFrame(tick);
  }
  View.load('cover');View.load('supper');View.load('ink0');View.load('beast0');View.load('beast1');
  settings();screen('title');
  $('continue').hidden=!save;$('continue').textContent=save?.finished?'View ending':'Continue';
  $('begin').textContent=save?'New story':'Begin story';
  requestAnimationFrame(tick);
})();
