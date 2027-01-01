// Two piano decks keep the outgoing sky audible while the next comes into view.
function Score(save){
  const first=document.getElementById('score'),voice=new Audio(),pianos=[first,new Audio()];
  const warning=new Audio();
  let warningActive=false,held=false;
  const library={Stillwind:first.src,...window.movements};
  const src=name=>library[name]||'music/'+name+'.mp3';
  const levels=new Map();
  let current='Stillwind',deck=0,mix=1,duck=1,enabled=false,speaking=false,spoken=-1;
  voice.id='narration';pianos[1].id='nextScore';
  document.body.append(pianos[1],voice);
  for(const piano of pianos)piano.loop=true;
  function volume(a,n){
    const gain=levels.get(a);
    if(gain)gain.gain.setTargetAtTime(n,gain.context.currentTime,.025);
    else a.volume=Math.min(1,n);
  }
  volume(first,.82);volume(pianos[1],0);volume(voice,.78);volume(warning,.78);
  function mobile(context){
    for(const a of [...pianos,voice,warning]){
      const gain=context.createGain();
      gain.gain.value=a===voice||a===warning?.78:a===pianos[deck]?.82:0;
      context.createMediaElementSource(a).connect(gain).connect(context.destination);
      levels.set(a,gain);
    }
  }
  function play(a){if(a.paused)a.play().catch(()=>{})}
  function resume(ready){
    enabled=ready&&!save.mute&&!document.hidden;
    for(let i=0;i<2;i++){
      if(enabled&&(i===deck||mix<1))play(pianos[i]);else pianos[i].pause();
    }
    if(enabled&&save.voice&&speaking&&!held&&!warningActive)play(voice);else voice.pause();
    if(warningActive&&!save.mute&&save.voice&&!document.hidden)play(warning);else warning.pause();
  }
  function track(name){
    if(name===current)return;
    deck=1-deck;current=name;mix=0;
    const to=pianos[deck];volume(to,0);
    to.src=src(name);if(enabled)play(to);
  }
  // One voice at a time. Leaving a screen also discards any remaining lines.
  let queue=[],serial=0;
  function hush(){
    serial++;queue=[];speaking=held=false;voice.pause();spoken=-1;
    voice.onended=voice.onerror=null;
  }
  function next(){
    if(!queue.length){hush();return}
    const ticket=++serial;
    spoken=queue.shift();
    voice.src=window.spoken?.[spoken]||'voice/'+spoken+'.mp3';
    const done=()=>{if(serial===ticket)next()};
    voice.onended=voice.onerror=done;
    speaking=true;
    if(enabled&&!warningActive)voice.play().catch(e=>{if(e.name!=='AbortError')done()});
  }
  function read(...ids){
    hush();
    if(!save.voice||!enabled)return;
    queue=ids.filter(Narration.has);
    if(queue.length)next();
  }
  function holdVoice(hold){
    held=hold;
    if(hold||warningActive)voice.pause();
    else if(enabled&&speaking)play(voice);
  }
  // A change of sky or a new breathing cue must not cut the warning short.
  function stopWarning(){
    warningActive=false;warning.onended=warning.onerror=null;warning.pause();
    if(enabled&&save.voice&&speaking&&!held)play(voice);
  }
  function warn(id,onTime){
    if(save.mute||!save.voice||document.hidden)return;
    voice.pause();warningActive=true;
    function say(key){
      warning.src=window.spoken?.[key]||'voice/'+key+'.mp3';
      warning.onended=key===id&&onTime?()=>say('sleepHome'):stopWarning;
      warning.onerror=stopWarning;
      warning.play().catch(e=>{if(e.name!=='AbortError')stopWarning()});
    }
    say(id);
  }
  function update(dt,level){
    const incoming=pianos[deck],outgoing=pianos[1-deck];
    if(mix<1&&(!enabled||incoming.readyState>=2)){
      mix=Math.min(1,mix+dt/5.6);
      if(mix===1)outgoing.pause();
    }
    const reading=speaking||warningActive;
    duck+=((reading?.25:1)-duck)*(1-Math.exp(-dt*(reading?8:1.35)));
    volume(incoming,level*duck*Math.sin(mix*Math.PI/2));
    if(mix<1)volume(outgoing,level*duck*Math.cos(mix*Math.PI/2));
  }
  return {mobile,track,read,hush,resume,update,holdVoice,warn,stopWarning,get speaking(){return speaking},get paused(){return pianos[deck].paused}};
}
