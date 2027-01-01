(() => {
  'use strict';
  const X=Exchange,{lines,places,hunters,conditions,endings}=Story;
  const $=q=>document.querySelector(q),title=$('#title'),view=$('#view'),hud=$('#hud'),panel=$('#overlay');
  const KEY='mournwire.v1.', two=n=>String(n).padStart(2,'0');
  const stamp=s=>two(Math.floor(s/60))+':'+two(Math.floor(s%60));
  const roman=['I','II','III','IV','V','VI','VII','VIII','IX'];
  const small=s=>'<div class="small">'+s+'</div>';
  const btn=(id,label,primary=false)=>'<button data-btn="'+id+'" '+(primary?'class="primary"':'')+'>'+label+'</button>';
  const buttons=(...a)=>'<div class="buttons">'+a.join('')+'</div>';
  const storage={};
  let blocked=false;
  function read(k){
    try{return JSON.parse(localStorage.getItem(KEY+k))}catch{blocked=true;return storage[k]}
  }
  function persist(k,v){
    storage[k]=v;
    try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch{blocked=true}
  }
  const prefs={volume:.75,motion:!matchMedia('(prefers-reduced-motion:reduce)').matches,brightness:1,sensitivity:1,...read('prefs')};
  let saved=X.restore(read('save')),g,renderer,loading,mode='home',back,previous=0,clock=0;
  let touch=matchMedia('(pointer:coarse)').matches,drag,stick,run=false,keys=new Set(),note='',until=0,subUntil=0;
  const stickMove={x:0,z:0};
  function release(){
    keys.clear();drag=null;stick=null;run=false;stickMove.x=stickMove.z=0;
    $('#pad i').style.transform='';
  }
  function pauseInput(){
    release();
    if(document.pointerLockElement)document.exitPointerLock();
  }
  function modal(name,html,actions={},close=null,scene='',wide=false){
    mode=name;pauseInput();hud.hidden=true;
    back=close;
    panel.className=scene?'scene':'';
    panel.style.backgroundImage=scene?'linear-gradient(#02071040,#020710b0),url("art/'+scene+'.webp")':'';
    panel.innerHTML='<section class="sheet'+(wide?' wide':'')+'">'+html+'</section>';
    panel.hidden=false;panel.scrollTop=0;
    bind(panel,actions);
  }
  function bind(parent,actions){
    parent.querySelectorAll('[data-btn]').forEach(b=>{
      b.onclick=()=>{Sound.unlock();Sound.cue('switch');actions[b.dataset.btn]?.()};
    });
  }
  function home(){
    mode='home';pauseInput();g=null;back=null;
    title.hidden=false;panel.hidden=hud.hidden=true;
    const c=$('#choices');
    c.innerHTML=(saved?btn('continue','Continue',true)+'<small class="small">Line '+two(saved.index+1)+' · '+lines[saved.index][0]+'</small>':'')+
      btn('new',saved?'New game':'Answer the call',!saved)+btn('help','How to play')+btn('settings','Settings')+
      (blocked?small('Saving is unavailable in this browser.'):'');
    bind(c,{continue:()=>brief(saved),new:()=>{
      if(saved)modal('reset','<h2>Start over?</h2><p>This replaces the checkpoint on line '+two(saved.index+1)+'.</p>'+buttons(btn('new','Replace checkpoint',true),btn('back','Cancel')),{new:()=>brief(X.fresh()),back:home},home);
      else brief(X.fresh());
    },help:()=>help(home),settings:()=>settings(home)});
  }
  function settings(close){
    const label=(k,name,low,high)=>'<label>'+name+'<input id="'+k+'" type="range" value="'+prefs[k]+'" min="'+low+'" max="'+high+'" step=".05"></label>';
    modal('settings',small('The exchange')+'<h2>Settings</h2><div class="options">'+
      label('volume','Volume',0,1)+label('brightness','Brightness',.7,1.65)+label('sensitivity','Look speed',.35,2.5)+
      '<label>Camera motion<input id="motion" type="checkbox" '+(prefs.motion?'checked':'')+'></label></div>'+
      buttons(btn('back','Back',true)),{back:close},close);
    panel.querySelectorAll('input').forEach(el=>el.oninput=()=>{
      prefs[el.id]=el.type==='checkbox'?el.checked:+el.value;persist('prefs',prefs);
    });
  }
  function help(close){
    modal('help',small('Operator’s handbook')+'<h2>Keep the line alive</h2><div class="left">'+
      '<p>Follow the gold sparks to each ringing relay and connect it. Survive the transmission, then take the cyan lift. Each relay saves a checkpoint and restores one heart.</p>'+
      '<p>Hide in a red booth to break pursuit. After seven seconds the signal pauses until you leave. Throw an echo down a passage to draw hunters away.</p>'+
      '<p>Each violet receiver saves a caller. Save nine to open the public channel. The chart can guide you to a caller.</p>'+
      '<p class="keyboard">WASD move · Mouse or drag to look · ← → turn<br>Shift run · C crouch · E use or hide · F lamp<br>Q throw echo · M chart and log · Esc pause</p>'+
      '<p>On touchscreens, move with the left stick and drag to look. Tap Run or Low to change pace. Tap Use to interact.</p></div>'+
      buttons(btn('back','Back',true)),{back:close},close);
  }
  function dossier(line){
    return [...new Set(line[3].split(' '))].map(k=>'<p><em>'+hunters[k][0]+'</em> · '+hunters[k][1]+'</p>').join('');
  }
  function brief(save){
    const i=save.index,d=Math.floor(i/3),line=lines[i];
    title.hidden=true;
    const intro=i===0&&save.step===0?
      '<p>Eleven years ago the tide swallowed the exchange. Tonight a dead telephone rings in your kitchen. It’s your missing sister, Ada.</p><p><em>“Kit, bring your lamp. I’ve almost forgotten your face.”</em></p>':'';
    modal('brief',small(roman[d]+' · '+places[d][0]+' &nbsp; / &nbsp; Line '+two(i+1)+' of 27')+
      '<h2>'+line[0]+'</h2>'+intro+'<p>'+conditions[line[2]]+'</p><div class="left">'+dossier(line)+'</div>'+
      (save.step?small('Relay '+save.step+' · Checkpoint'):'')+
      buttons(btn('go',i===0&&!save.step?'Enter the exchange':'Open line',true),btn('home','Title')),
      {go:()=>start(save),home},home,places[d][1]);
  }
  function capture(){
    if(!touch&&!document.pointerLockElement){
      try{view.requestPointerLock?.()?.catch(()=>{})}catch{}
    }
  }
  async function start(save){
    modal('loading',small('Connecting')+'<h2>'+lines[save.index][0]+'</h2><p>Warming the lamp…</p>');
    capture();
    try{
      loading??=Lantern.create(view);
      renderer=await loading;
      g=X.begin(save);
      renderer.enter(g);
      renderer.draw(g,0,prefs);
      saved=g.save;persist('save',saved);
      note='';until=subUntil=0;
      $('#place').textContent=roman[g.district]+'  ·  '+g.place[0];
      $('#sub').hidden=true;
      resume();
    }catch(error){
      console.error(error);loading=null;
      modal('error','<h2>Line unavailable</h2><p id="problem"></p>'+buttons(btn('retry','Retry',true),btn('home','Title')),{retry:()=>start(save),home},home);
      $('#problem').textContent=error.message;
    }
  }
  function resume(){
    panel.hidden=true;hud.hidden=false;mode='play';back=null;
    hud.classList.toggle('touch',touch);
    previous=performance.now();refresh();capture();
  }
  function pause(){
    if(!g||mode==='death')return;
    modal('pause',small('Line '+two(g.index+1)+' · '+g.place[0])+'<h2>'+g.line[0]+'</h2>'+
      '<p>'+conditions[g.line[2]]+'</p>'+small((blocked?'Session only':'Checkpoint')+' · '+g.step+' / '+g.map.relays.length+' relays · '+g.save.voices.length+' voices')+
      buttons(btn('resume','Resume',true),btn('chart','Chart & log'),btn('help','Controls'),btn('settings','Settings'),btn('home','Title')),
      {resume,chart,help:()=>help(pause),settings:()=>settings(pause),home},resume);
  }
  function chart(){
    const transcript=g.line[4].slice(0,g.beat+1).map(l=>{const [who,words]=l.split('|');return '<p><b>'+who+'</b> &nbsp;'+words+'</p>'}).join('');
    modal('chart',small('Line '+two(g.index+1)+' · '+g.line[0])+'<h2>'+g.place[0]+'</h2>'+
      '<div class="row"><div><canvas id="plan" width="640" height="640"></canvas>'+
      '<div class="keyboard">▲ You · <span style="color:#ffc76b">● Relay</span> · <span style="color:#ff7562">■ Hide</span> · <span style="color:#dc94ff">◆ Voice</span> · □ Lift</div></div>'+
      '<div class="left"><em>'+conditions[g.line[2]]+'</em><div class="log">'+dossier(g.line)+transcript+
      (X.hasVoice(g)?'<p><b>Violet</b> &nbsp;'+g.line[5]+'</p>':'')+'</div>'+
      small(g.save.voices.length+' of 27 rescued · 9 for broadcast')+
      (!X.hasVoice(g)?btn('route',g.trackVoice?'Follow main line':'Find violet receiver'):'')+'</div></div>'+
      buttons(btn('resume','Resume',true),btn('pause','Pause menu')),
      {resume,pause,route:()=>{g.trackVoice=!g.trackVoice;X.guide(g);resume()}},resume,'',true);
    const m=g.map,ctx=$('#plan').getContext('2d'),scale=640/m.n;
    ctx.scale(scale,scale);ctx.fillStyle='#02080d';ctx.fillRect(0,0,m.n,m.n);
    ctx.fillStyle='#29424b';
    for(const i of m.open)ctx.fillRect(i%m.n,Math.floor(i/m.n),1.02,1.02);
    function mark(i,col,s,shape='rect'){
      const {x,z}=m.center(i);ctx.fillStyle=col;ctx.save();ctx.translate(x,z);
      if(shape==='diamond')ctx.rotate(Math.PI/4);
      if(shape==='circle'){ctx.beginPath();ctx.arc(0,0,s/2,0,Math.PI*2);ctx.fill()}
      else ctx.fillRect(-s/2,-s/2,s,s);
      ctx.restore();
    }
    ctx.strokeStyle=g.trackVoice?'#dd98ff':'#fff0b5';ctx.lineWidth=.083;ctx.beginPath();
    for(let i of g.guide){const {x,z}=m.center(i);ctx.lineTo(x,z)}
    ctx.stroke();
    m.booths.forEach(i=>mark(i,'#ff6851',.42));
    m.pools.forEach(i=>mark(i,'#379fff',.35,'circle'));
    m.relays.forEach((i,j)=>mark(i,j===g.step?'#ffbc37':j<g.step?'#427d68':'#956b3b',j===g.step?.69:.34,'circle'));
    if(!X.hasVoice(g))mark(m.voice,'#e981ff',.53,'diamond');
    mark(m.lift,'#67fffa',.8);mark(m.lift,'#15323b',.48);
    ctx.translate(g.p.x,g.p.z);ctx.rotate(g.p.yaw);ctx.fillStyle='white';ctx.beginPath();
    ctx.moveTo(0,-.56);ctx.lineTo(-.33,.39);ctx.lineTo(0,.21);ctx.lineTo(.33,.39);ctx.fill();
  }
  function died(kind){
    persist('save',g.save);
    modal('death',(kind==='surge'?'':'<img class="foe" src="art/'+kind+'.webp" alt="">')+
      small('Line lost')+'<h2>'+(hunters[kind]?.[0]||'Charged water')+'</h2>'+
      '<p>'+(hunters[kind]?.[1]||'Crouch during the surge or shelter in a red booth.')+'</p>'+
      buttons(btn('retry','Retry checkpoint',true),btn('home','Title')),{retry:()=>start(g.save),home},home);
  }
  function board(){
    const circuit=X.board(g.district);
    let turns=0;
    function paint(hint=false){
      const done=circuit.done();
      const actions={hint:()=>paint(true),go:next};
      const keys=Array.from({length:circuit.size},(_,i)=>{
        actions[i]=()=>{if(!done){circuit.press(i);turns++;paint()}};
        return '<button class="socket" aria-label="Contact '+(i+1)+'" data-btn="'+i+'" style="color:'+(circuit.lit(i)?'#77ffe4':'#ad6555')+'">'+(circuit.lit(i)?'◉':'○')+'</button>';
      });
      modal('board',small('District '+roman[g.district]+' · Switchboard')+'<h2>'+(done?'Circuit restored':'Patch the lift')+'</h2>'+
        '<p>Light every contact. '+circuit.rule+'</p><div class="switches">'+keys.join('')+'</div>'+
        (hint?'<p><em>Try contact '+(circuit.hint()+1)+' from the left.</em></p>':'')+
        buttons(done?btn('go',g.index===26?'Answer Ada':'Descend',true):btn('hint','Test lamp · Hint'))+
        small(turns+' switches'),actions,null,g.place[1]);
    }
    paint();
  }
  function next(){
    const data=X.advance(g);
    if(data){saved=data;persist('save',data);brief(data);return}
    const choices=endings.map(([title,info],i)=>!X.choices(g).includes(i)?'<p>Broadcast needs nine callers.</p>':btn('end'+i,title)+'<p>'+info+'</p>');
    modal('choice',small('Ada · Are you there?')+'<h2>The last word</h2>'+choices.join(''),
      {end0:()=>finish(0),end1:()=>finish(1),end2:()=>finish(2)},null,'abyss');
  }
  function finish(i){
    const [, ,name,a,b,text]=endings[i];
    const line=s=>'<p><em>'+s.split('|')[0]+'</em> &nbsp; '+s.split('|')[1]+'</p>';
    modal('ending',small('Mournwire · Ending '+roman[i])+'<h2>'+name+'</h2>'+line(a)+line(b)+
      '<p>'+text+'</p>'+small('27 lines · '+g.save.voices.length+' voices · '+stamp(g.save.elapsed)+' played')+
      buttons(btn('home','Return to title',true),btn('again','Revisit the choice')),{home,again:next},home,i===2?'dawn':i?'harbor':'abyss');
  }
  function message(text){note=text;until=clock+2.65}
  function events(){
    for(const {kind,text} of g.events.splice(0)){
      if(kind==='save'){
        saved=g.save;persist('save',saved);
        message(blocked?'Checkpoint · session only':'Checkpoint saved');continue;
      }
      if(kind==='note'){message(text);continue}
      Sound.cue(kind,g);
      if(kind==='hit'&&text!=='surge'&&prefs.motion){
        const scare=$('#scare');
        scare.src='art/'+text+'.webp';
        scare.style.objectPosition='center '+(text==='hound'?'36%':'13%');
        scare.animate([{opacity:0},{opacity:.94,offset:.19},{opacity:.62,offset:.42},{opacity:0}],{duration:430});
      }
      if(kind==='radio'||kind==='voice'){
        const [who,words]=kind==='voice'?['Violet · Caller rescued',text]:text.split('|');
        $('#sub b').textContent=who;$('#sub span').textContent=words;subUntil=clock+Math.min(9,3+words.length*.052);
      }else if(kind==='death')died(text);
      else if(kind==='end'){if(g.index%3===2)board();else next()}
      else if(kind==='echo')message('Echo cast');
      else if(kind==='complete')message(X.ready(g)?'Lift open':'Finish the remaining relays');
    }
  }
  const prompts={leave:'Leave booth',relay:'Connect relay',voice:'Rescue caller',booth:'Hide in booth',lift:'Take lift',locked:'Check lift'};
  const text=(selector,s)=>{const el=$(selector);if(el.textContent!==s)el.textContent=s};
  function refresh(){
    const m=g.map,p=g.p,left=g.line[1]-g.time,all=g.step===m.relays.length;
    const goal=X.target(g),near=X.near(g);
    const name=g.trackVoice?'Rescue caller':all?X.ready(g)?'Take the lift':'Survive until the lift opens':'Connect relay '+(g.step+1)+' / '+m.relays.length;
    text('#task',name);
    text('#clock',(g.hidden&&g.hideTime>=7?'Line paused':left>0?'On air  '+stamp(Math.ceil(left)):'Signal complete')+
      '   ·   '+(g.guide.length>1?(g.guide.length-1)*4+' m':'Here'));
    $('#link i').style.width=(g.time/g.line[1]*100)+'%';
    $('#breath i').style.width=(g.stamina*100)+'%';
    text('#life','◆'.repeat(g.health)+'◇'.repeat(3-g.health));
    text('#state',(g.hidden?'Hidden':g.crouch?'Crouched':g.running?'Running':'')+(touch?'':(g.echo>0?'  Q · '+Math.ceil(g.echo)+'s':'  Q · Echo')));
    text('#warning',g.warning);
    $('#shade').classList.toggle('sweep',g.hazard==='sweep');
    const crossing=g.enemies.some(e=>e.wind>0),flare=g.enemies.some(e=>e.flare);
    text('#danger',g.hidden?'':crossing?'Charge · Dodge sideways':flare?'Wire breach · Move away':g.chasing?'Pursuit · Break sight':g.panic>.49?hunters[g.closest.kind][0]:'');
    text('#tooltip',near?(touch?'Use':'E')+'  ·  '+prompts[near]:clock<until?note:'');
    text('#tutorial',!g.started?(touch?'Left stick to move · Drag to look · Use at a relay':'WASD move  ·  Mouse or arrows look  ·  E use  ·  Shift run  ·  M chart'):
      g.index===0&&g.age<28&&!touch?'C crouch  ·  F lamp  ·  Q echo  ·  E hide in red booth  ·  Esc pause':'');
    $('#sub').hidden=clock>=subUntil;
    $('#slits').hidden=!g.hidden;
    const dir=g.guide.length>1?m.center(g.guide[1]):m.fixture(goal);
    $('#reticle i').style.transform='rotate('+X.angle(X.heading(p,dir)-p.yaw)+'rad)';
    $('#reticle i').style.background=g.trackVoice?'#dd7bff':all?'#85fff7':'#ffd577';
    $('#reticle').hidden=g.hidden||g.line[2]==='static'&&!g.lamp;
    $('#hurt').style.opacity=Math.min(1,g.hit+g.pressure*.4+g.panic*(.2+.13*Math.sin(clock*6)));
    const lamp=$('#lamp');
    lamp.hidden=g.hidden;lamp.classList.toggle('off',!g.lamp);
    const bob=prefs.motion?(g.moving?Math.sin(g.steps*3.14)*2:Math.sin(clock*2)):0;
    lamp.style.transform='translateY('+(bob+(g.lamp?0:31)+(g.running?14:0))+'%) rotate('+bob+'deg)';
    if(touch){
      for(const [k,on] of Object.entries({light:g.lamp,low:g.crouch,run}))$('[data-act='+k+']').classList.toggle('active',on);
      text('[data-act=echo]',g.echo>0?Math.ceil(g.echo)+'s':'Echo');
    }
  }
  function act(action){
    if(mode!=='play')return;
    if(action==='use')X.interact(g);
    if(action==='echo')X.decoy(g);
    if(action==='light'){g.lamp=!g.lamp;Sound.cue('click')}
    if(action==='low'){g.crouch=!g.crouch;run=false}
    if(action==='run'){run=!run;g.crouch=false}
    events();
  }
  document.addEventListener('keydown',e=>{
    if(e.repeat)return;
    if(mode!=='play'){
      if(e.code==='Escape')back?.();
      if(mode==='chart'&&e.code==='KeyM')resume();
      if(e.code==='Enter'&&!e.target.closest('button,a,input'))$(panel.hidden?'#choices .primary':'#overlay .primary')?.click();
      return;
    }
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    e.preventDefault();keys.add(e.code);
    if(e.code==='Escape'||e.code==='KeyP')pause();
    else if(e.code==='KeyM')chart();
    else act(({KeyE:'use',Space:'use',KeyC:'low',KeyQ:'echo',KeyF:'light'})[e.code]);
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  $('#chart').onclick=chart;$('#pause').onclick=pause;
  document.addEventListener('pointerlockchange',()=>{
    if(!document.pointerLockElement&&mode==='play'&&!touch)pause();
  });
  function look(dx,dy){
    const speed=prefs.sensitivity*(touch?.005:.0027);
    g.p.yaw+=dx*speed;g.p.pitch=X.clamp(g.p.pitch-dy*speed,-.92,.94);
  }
  document.addEventListener('mousemove',e=>{
    if(mode==='play'&&document.pointerLockElement)look(e.movementX,e.movementY);
  });
  document.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'){touch=true;hud.classList.add('touch')}
    if(mode!=='play'||e.target.closest('button'))return;
    if(document.pointerLockElement){if(e.button===0)act('use');return}
    if(!touch)capture();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  $('#pad').onpointerdown=e=>{
    e.stopPropagation();stick=e.pointerId;
    $('#pad').setPointerCapture(stick);joystick(e);
  };
  function joystick(e){
    const r=$('#pad').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2;
    const scale=Math.max(Math.hypot(x,z),r.width*.34);
    stickMove.x=x/scale;stickMove.z=-z/scale;
    $('#pad i').style.transform='translate('+stickMove.x*34+'px,'+-stickMove.z*34+'px)';
  }
  document.addEventListener('pointermove',e=>{
    if(mode!=='play')return;
    if(e.pointerId===stick)joystick(e);
    if(e.pointerId===drag?.id&&!document.pointerLockElement){
      look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
    }
  });
  for(const name of ['pointerup','pointercancel'])document.addEventListener(name,e=>{
    if(e.pointerId===drag?.id)drag=null;
    if(e.pointerId===stick){stick=null;stickMove.x=stickMove.z=0;$('#pad i').style.transform=''}
  });
  document.querySelectorAll('[data-act]').forEach(b=>b.onpointerdown=e=>{e.preventDefault();act(b.dataset.act)});
  window.addEventListener('blur',()=>{if(mode==='play')pause()});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(mode==='play')pause();Sound.suspend()}
  });
  view.addEventListener('webglcontextlost',e=>{
    e.preventDefault();if(mode==='play')pause();
    modal('lost','<h2>Graphics interrupted</h2><p>The last checkpoint is saved.</p>'+buttons(btn('reload','Reload',true)),{reload:()=>location.reload()});
  });
  function frame(now){
    const dt=X.clamp((now-previous)/1000,0,.125);previous=now;
    if(mode==='play'){
      clock+=dt;
      const key=k=>+keys.has(k);
      g.p.yaw+=(key('ArrowRight')-key('ArrowLeft'))*dt*2.25*prefs.sensitivity;
      g.p.pitch=X.clamp(g.p.pitch+(key('ArrowUp')-key('ArrowDown'))*dt*1.48,-.92,.94);
      const input={x:key('KeyD')-key('KeyA')+stickMove.x,z:key('KeyW')-key('KeyS')+stickMove.z,run:run||key('ShiftLeft')||key('ShiftRight')};
      for(let t=dt;t>0;t-=1/40)X.update(g,input,Math.min(t,1/40));
      events();
      if(mode==='play'){renderer.draw(g,clock,prefs);refresh()}
    }
    Sound.mix(g,mode==='play',prefs.volume);
    requestAnimationFrame(frame);
  }
  $('#ash').innerHTML=Array.from({length:62},()=>'<i style="left:'+Math.random()*97+'%;animation-delay:-'+Math.random()*25+'s;animation-duration:'+(8+Math.random()*14)+'s"></i>').join('');
  home();requestAnimationFrame(frame);
})();
