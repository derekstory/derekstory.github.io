// The same music player follows the user gesture from the story into combat.
const Sound = (() => {
  const player=new Audio();
  player.loop=true;
  let track, muted=false, context, noise, asleep=false;
  const levels={signal:.58,ignition:.4,pursuit:.31,colossus:.53};
  function unlock(){
    if(muted)return;
    if(!context && window.AudioContext){
      context=new AudioContext();
      noise=context.createBuffer(1,context.sampleRate,context.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    if(context?.state==='suspended')context.resume().catch(()=>{});
    if(track && player.paused && !asleep)player.play().catch(()=>{});
  }
  function music(key){
    if(key!==track){
      track=key;
      player.pause();
      if(key){
        player.src='audio/'+key+'.mp3';
        player.volume=levels[key];
      }
    }
    if(!muted && track && !asleep && player.paused)player.play().catch(()=>{});
  }
  function sleep(flag){
    asleep=flag;
    if(flag)player.pause();else music(track);
  }
  function mute(flag){
    if(muted===flag)return;
    muted=flag;
    if(flag)player.pause();else unlock();
  }
  function tone(hz,end,length,volume,wave='sine',delay=0){
    const t=context.currentTime+delay;
    const gain=context.createGain();
    const src=wave==='noise'?context.createBufferSource():context.createOscillator();
    if(wave==='noise'){
      src.buffer=noise;
      const low=context.createBiquadFilter();
      low.frequency.setValueAtTime(hz,t);
      low.frequency.exponentialRampToValueAtTime(end,t+length);
      src.connect(low);low.connect(gain);
    }else{
      src.type=wave;
      src.frequency.setValueAtTime(hz,t);
      src.frequency.exponentialRampToValueAtTime(end,t+length);
      src.connect(gain);
    }
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(volume,t+.005);
    gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    gain.connect(context.destination);src.start(t);src.stop(t+length);
  }
  let lastBoom=-1,lastShot=-1;
  function play(type){
    if(muted || !context || asleep)return;
    switch(type){
      case 'shoot':
        if(context.currentTime-lastShot<.073)return;
        lastShot=context.currentTime;
        tone(1030,210,.1,.046,'triangle');tone(200,65,.07,.055);break;
      case 'boost':tone(460,4200,.29,.26,'noise');tone(176,990,.28,.07,'triangle');break;
      case 'special':tone(75,1500,.53,.18,'triangle');tone(5600,160,.84,.31,'noise');break;
      case 'fallen':
        tone(960,58,.54,.16,'triangle');tone(180,40,1.22,.32,'sine',.51);
        tone(5100,75,1.27,.35,'noise',.51);break;
      case 'arrival':
        tone(3300,320,.53,.078,'noise');tone(380,82,.47,.052,'triangle');break;
      case 'detonate':
        tone(96,23,.72,.26);tone(4100,96,.85,.31,'noise');
        tone(410,70,.39,.14,'triangle',.1);break;
      case 'explode':
        if(context.currentTime-lastBoom<.053)return;
        lastBoom=context.currentTime;
        tone(2800,80,.39,.27,'noise');tone(127,31,.3,.17);break;
      case 'pickup':tone(485,1350,.17,.11);tone(970,1780,.19,.08,'sine',.067);break;
      case 'block':tone(910,145,.3,.12,'triangle');break;
      case 'damage':tone(298,41,.5,.1,'sawtooth');tone(4800,152,.48,.4,'noise');break;
      case 'charge':tone(130,950,.94,.08,'triangle');tone(4200,100,.54,.26,'noise',.92);break;
      case 'link':tone(560,92,.47,.12,'triangle');tone(1400,360,.49,.11,'noise');break;
      case 'alarm':case 'phase':
        if(type==='alarm'){
          tone(900,6600,.22,.19,'noise');
          tone(180,34,.84,.24,'sine',.15);
          tone(3600,140,.44,.23,'noise',.15);
        }
        for(let i=0;i<3;i++)tone(375,320,.32,.094,'triangle',i*.37);break;
      case 'victory':
        for(let i=0;i<5;i++)tone(3000,75,.86,.42,'noise',i*.16);
        tone(122,24,1.2,.31);
        tone(130,1020,1.1,.1,'triangle',.82);break;
      case 'jump':
        tone(270,6200,.79,.34,'noise');
        tone(110,1260,.68,.17,'sine');
        tone(240,31,.64,.31,'sine',.61);
        tone(6100,200,.62,.24,'noise',.61);break;
      case 'record':
        for(let i=0;i<5;i++)tone(650+i*135,970+i*225,.31,.084,'sine',i*.083);break;
      case 'click':tone(480,1120,.116,.085,'triangle');break;
    }
  }
  return {music,play,unlock,mute,sleep};
})();
