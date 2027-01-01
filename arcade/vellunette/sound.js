// Music and weather are original recordings. Short gameplay sounds are
// synthesised at the instant of an action, positioned in the current room.
const Sound=(()=>{
  let ctx,master,bus,reverb,noise,muted=false,paused=false,theme='',quiet=false;
  const tracks={}, levels={call:.9,silk:.64,attic:.46,hunt:.44,home:.83,rain:.33};
  function unlock(){
    if(!ctx){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return;
      ctx=new AC();
      master=ctx.createGain();bus=ctx.createGain();reverb=ctx.createConvolver();
      const limit=ctx.createDynamicsCompressor();
      bus.connect(master);master.connect(limit);limit.connect(ctx.destination);
      const impulse=ctx.createBuffer(2,Math.floor(ctx.sampleRate*1.35),ctx.sampleRate);
      for(let n=0;n<2;n++){
        const ch=impulse.getChannelData(n);
        for(let i=0;i<ch.length;i++)ch[i]=(Math.random()*2-1)*(1-i/ch.length)**3;
      }
      reverb.buffer=impulse;
      const wet=ctx.createGain();wet.gain.value=.26;
      reverb.connect(wet);wet.connect(bus);
      noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1;
      mix();
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    for(const id in tracks){
      const track=tracks[id];
      if(track.active&&track.el.paused&&!track.el.ended)track.el.play().catch(()=>{});
    }
  }
  function mix(){
    if(!ctx)return;
    master.gain.setTargetAtTime(muted?0:paused?.17:.82,ctx.currentTime,.045);
    for(const id in tracks){
      const a=tracks[id], level=levels[id]*(quiet?.45:1);
      a.gain.gain.setTargetAtTime(a.active?level:0,ctx.currentTime,.34);
    }
  }
  function music(name,soft=false){
    quiet=soft;
    if(!ctx)return;
    for(const id of [name,'rain']){
      if(!id||tracks[id])continue;
      const el=new Audio('sound/'+id+'.mp3'), gain=ctx.createGain();
      el.loop=!['call','home'].includes(id);
      gain.gain.value=0;
      if(location.protocol!=='file:')ctx.createMediaElementSource(el).connect(gain);
      else el.volume=levels[id];
      gain.connect(master);tracks[id]={el,gain,active:false};
    }
    for(const id in tracks){
      const a=tracks[id], wanted=id===name||(id==='rain'&&name!=='home');
      if(a.active!==wanted){
        a.active=wanted;
        if(wanted){
          clearTimeout(a.timer);
          if(!a.el.loop)a.el.currentTime=0;
          a.el.play().catch(()=>{});
        }else a.timer=setTimeout(()=>{if(!a.active)a.el.pause()},1300);
      }
    }
    theme=name;mix();
  }
  function voice(type,hz,end,d,vol,pan,delay=0){
    const at=ctx.currentTime+delay, gain=ctx.createGain(), src=type==='air'?ctx.createBufferSource():ctx.createOscillator();
    const filter=ctx.createBiquadFilter(), spatial=ctx.createStereoPanner();
    if(type==='air'){
      src.buffer=noise;filter.type='bandpass';filter.Q.value=1.25;
      filter.frequency.setValueAtTime(hz,at);filter.frequency.exponentialRampToValueAtTime(end,at+d);
      src.connect(filter);filter.connect(gain);
    }else{
      src.type=type;src.frequency.setValueAtTime(hz,at);src.frequency.exponentialRampToValueAtTime(end,at+d);
      src.connect(gain);
    }
    gain.gain.setValueAtTime(.0001,at);
    gain.gain.exponentialRampToValueAtTime(vol,at+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,at+d);
    spatial.pan.value=pan;gain.connect(spatial);spatial.connect(bus);spatial.connect(reverb);
    src.start(at);src.stop(at+d+.01);
  }
  function fx(id,pan=0,n=1){
    if(!ctx||muted)return;
    const tone=(f,end,d,v,delay=0)=>voice('sine',f,end,d,v,pan,delay);
    const air=(f,end,d,v)=>voice('air',f,end,d,v,pan);
    const metal=(f,v,d)=>{
      for(const [j,m] of [1,2.012,2.79,4.118,5.43].entries())tone(f*m,f*m*.998,d/(1+j*.48),v/(1+j*.8));
    };
    switch(id){
      case 'jump':air(440,2100,.28,.085);tone(142,385,.155,.045);break;
      case 'step':air(485+Math.random()*270,147,.125,.138);tone(106,55,.084,.05);break;
      case 'land':air(650,74,.25,.24);tone(117,42,.18,.092);break;
      case 'whisper':air(560,2840,.57,.093);tone(220,370,.37,.022);break;
      case 'thread':air(340,5800,.235,.22);tone(120,910,.29,.073);metal(1178,.032,.54);break;
      case 'thud':air(420,72,.48,.32);tone(94,29,.51,.35);tone(137,51,.18,.13,.054);break;
      case 'lunge':air(2600,122,.35,.32);tone(201,38,.28,.14);break;
      case 'dash':air(2760,160,.42,.28);tone(280,40,.24,.1);break;
      case 'attack':air(620,4200,.21,.26);tone(530,81,.135,.08);break;
      case 'spit':air(1250,290,.32,.15);tone(880,221,.21,.046);break;
      case 'hit':case 'break':case 'parry':
        air(2800,534,.245,.28);metal(id==='parry'?1060:660,.047,.43);tone(168,41,.26,.19);
        if(id==='break')air(400,4200,.55,.24);break;
      case 'hurt':tone(135,27,.6,.36);air(1600,150,.41,.36);tone(81,45,.3,.17,.22);break;
      case 'veil':case 'death':tone(124,31,1.95,.27);tone(131,31,2.19,.23);air(920,110,.92,.22);break;
      case 'pick':case 'swap':metal(840,.075,.95);air(4200,910,.27,.19);break;
      case 'wrong':tone(230,99,.33,.135);break;
      case 'chime':metal(397*Math.pow(1.12246,n),.097,1.33);break;
      case 'open':metal(287,.086,2);tone(574,574,.95,.052,.23);break;
      case 'bell':metal(713,.19,4.7);tone(71,46,3,.21);break;
      case 'door':air(285,80,.55,.26);voice('triangle',103,68,.53,.14,pan);tone(78,28,.44,.17,.32);break;
    }
  }
  function set(m,p){
    muted=m;paused=p;mix();
    if(location.protocol==='file:')for(const a of Object.values(tracks))a.el.muted=m||p||!a.active;
  }
  return {fx,unlock,music,set};
})();
