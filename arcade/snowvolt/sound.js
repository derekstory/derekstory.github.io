function AudioDeck() {
  let ctx,muted=false,track='',paused=false,unlocked=false;
  const sounds={};
  for(const name of ['day','night','rush','rail','carve']){
    const a=sounds[name]=new Audio('sound/'+name+'.mp3?v=3');
    a.loop=name!=='rush';
    a.preload='auto';
  }
  function enable(){
    unlocked=true;
    if(!ctx && window.AudioContext)ctx=new AudioContext();
    if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
    mix();
  }
  function play(a,vol,speed=1){
    if(!vol||!unlocked||muted||paused){if(!a.paused)a.pause();return}
    a.volume=Math.min(1,vol);
    if(Math.abs(a.playbackRate-speed)>.04)a.playbackRate=speed;
    if(a.paused)a.play().catch(()=>{});
  }
  function mix(){
    for(const [name,a] of Object.entries(sounds)){
      if(name===track)play(a,.66);
      else if(muted||paused||name==='day'||name==='night'||!track)a.pause();
    }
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
      case 'win':chirp(265,1580,.6,.12,'triangle');chirp(1240,1240,.9,.08,'sine',.27);break;
      case 'rail':sounds.rail.currentTime=0;break;
      default:chirp(555,860,.108,.081);
    }
  }
  return {enable,effect,
    cross(hero){
      sounds.rail.pause();sounds.carve.pause();
      sounds.rush.currentTime=0;play(sounds.rush,.67);
      chirp(169,27,.74,.29);
      if(hero)effect('win');
    },
    setMuted(v){muted=v;mix()},
    pause(v){paused=v;mix()},
    music(key){track=key;mix()},
    update(s){
      play(sounds.carve,!s.air&&!s.rail&&!s.rescue?.33+.18*Math.abs(s.vx)+s.speed*.002:0,.82+s.speed/93);
      play(sounds.rail,s.rail?.49:0);
    }};
}
