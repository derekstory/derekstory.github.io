function AudioDeck() {
  let ctx,muted=false,track='',paused=false,unlocked=false;
  const sounds={},songs=new Map();
  function clip(name){
    const a=new Audio('sound/'+name+'.mp3?v=5');
    a.preload='auto';a.loop=name!=='rush'&&name!=='win';
    return a;
  }
  for(const name of ['rush','rail','carve'])sounds[name]=clip(name);
  function song(name){
    if(!songs.has(name))songs.set(name,{a:clip(name),level:0,target:0});
    return songs.get(name);
  }
  song('menu');song('win');
  function enable(){
    if(!ctx && window.AudioContext)ctx=new AudioContext();
    if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
    if(!unlocked){unlocked=true;mix()}
  }
  function play(a,vol,speed=1){
    if(!vol||!unlocked||muted||paused){if(!a.paused)a.pause();return}
    a.volume=Math.min(1,vol);
    if(Math.abs(a.playbackRate-speed)>.04)a.playbackRate=speed;
    if(a.paused)a.play().catch(()=>{});
  }
  // Use gain nodes on mobile browsers that ignore element volume.
  // Local file playback stays on the element to avoid cross-origin silence.
  function fade(entry,target,ms){
    const {a}=entry;
    if(!entry.gain&&ctx&&location.protocol!=='file:'){
      const gain=ctx.createGain();
      ctx.createMediaElementSource(a).connect(gain).connect(ctx.destination);
      entry.gain=gain.gain;
    }
    const set=v=>{
      entry.level=v;
      if(entry.gain)entry.gain.value=v;
      else a.volume=v;
    };
    clearInterval(entry.timer);
    entry.target=target;
    const from=entry.level,start=performance.now();
    set(from);
    if(target&&a.paused)a.play().catch(()=>{});
    const tick=()=>{
      const f=ms?Math.min(1,(performance.now()-start)/ms):1;
      set(from+(target-from)*f);
      if(f===1){
        clearInterval(entry.timer);
        if(!target)a.pause();
      }
    };
    if(ms)entry.timer=setInterval(tick,20);
    tick();
  }
  function mix(ms=320){
    const audible=unlocked&&!muted&&!paused;
    if(!audible)for(const a of Object.values(sounds))a.pause();
    for(const [key,entry] of songs){
      const target=key===track&&audible?(key==='menu'?.49:key==='win'?.7:.66):0;
      if(target!==entry.target||(!audible&&!entry.a.paused))
        fade(entry,target,audible?(target&&key==='win'?45:ms):0);
    }
  }
  function music(key,ms=430,restart=false){
    if(track===key&&!restart)return;
    track=key;
    if(key){
      const entry=song(key);
      if(key!=='menu')entry.a.currentTime=0;
    }
    mix(ms);
  }
  function chirp(hz,to,duration,volume=.07,type='sine',delay=0){
    if(!ctx||muted||paused)return;
    const oscillator=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+delay;
    oscillator.type=type;
    oscillator.frequency.setValueAtTime(hz,t);
    oscillator.frequency.exponentialRampToValueAtTime(to,t+duration);
    gain.gain.setValueAtTime(.001,t);
    gain.gain.exponentialRampToValueAtTime(volume,t+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(t);oscillator.stop(t+duration+.02);
  }
  function effect(name){
    switch(name){
      case 'boost':sounds.rush.currentTime=0;play(sounds.rush,.51);chirp(440,1160,.32,.035);break;
      case 'go':chirp(900,990,.45,.125,'triangle');break;
      case 'count':chirp(460,460,.26,.16,'triangle');break;
      case 'jump':chirp(125,462,.23,.041,'triangle');break;
      case 'land':chirp(166,45,.24,.19);break;
      case 'spin':chirp(360,970,.15,.027);break;
      case 'grab':chirp(291,73,.12,.08,'triangle');chirp(1390,840,.1,.032,'sine',.08);break;
      case 'shield':chirp(260,1660,.39,.099);chirp(1410,2010,.44,.053,'sine',.18);break;
      case 'block':chirp(1560,530,.45,.088);chirp(176,60,.24,.148);break;
      case 'pulse':chirp(1140,75,.56,.115,'triangle');chirp(86,27,.53,.28);break;
      case 'plunge':chirp(571,48,1.06,.19,'triangle');chirp(144,30,1.14,.22);break;
      case 'hook':chirp(97,2240,.86,.11,'triangle');break;
      case 'return':chirp(182,29,.28,.25);break;
      case 'bump':chirp(1020,84,.11,.10,'triangle');chirp(160,49,.165,.17);break;
      case 'crash':chirp(173,31,.61,.118,'sawtooth');chirp(264,32,.38,.19);chirp(840,85,.18,.05,'triangle',.07);break;
      case 'rail':sounds.rail.currentTime=0;break;
      default:chirp(555,860,.108,.081);
    }
  }
  return {enable,effect,
    cross(hero){
      sounds.rail.pause();sounds.carve.pause();
      sounds.rush.currentTime=0;play(sounds.rush,.67);
      chirp(169,27,.74,.29);
      music(hero?'win':'',hero?760:1850);
    },
    setMuted(v){muted=v;mix()},
    pause(v){paused=v;mix()},
    music,
    update(s){
      play(sounds.carve,!s.air&&!s.rail&&!s.rescue?.33+.18*Math.abs(s.vx)+s.speed*.002:0,.82+s.speed/93);
      play(sounds.rail,s.rail?.49:0);
    }};
}
