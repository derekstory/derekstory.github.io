// Local score stems crossfade against a positional layer of synthesized foley.
const Sound = (() => {
  let ctx,out,noise,tracks=[],foot=0,next=0,breath=0,ring=0;
  function unlock(){
    if(!window.AudioContext)return;
    if(ctx){ctx.resume();return}
    ctx=new AudioContext();
    out=ctx.createGain();out.gain.value=.001;out.connect(ctx.destination);
    noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    for(const key of ['tide','deep','hunt']){
      const src=new Audio('audio/'+key+'.mp3'),level=ctx.createGain();
      src.loop=true;level.gain.value=0;
      ctx.createMediaElementSource(src).connect(level).connect(out);
      src.play().catch(()=>{});
      tracks.push({src,level,key});
    }
  }
  function effect(type,a,b,duration,volume,pan=0,delay=0,attack=.009,q=1){
    if(!ctx)return;
    const t=ctx.currentTime+delay;
    const gain=ctx.createGain(),side=ctx.createStereoPanner();
    let source,node;
    if(type==='noise'){
      source=ctx.createBufferSource();source.buffer=noise;source.loop=true;
      node=ctx.createBiquadFilter();node.type='bandpass';node.Q.value=q;
      source.connect(node);
    }else{
      source=node=ctx.createOscillator();node.type=type;
    }
    node.frequency.setValueAtTime(a,t);node.frequency.exponentialRampToValueAtTime(b,t+duration);
    side.pan.value=pan;
    gain.gain.setValueAtTime(.00001,t);gain.gain.exponentialRampToValueAtTime(volume,t+attack);
    gain.gain.exponentialRampToValueAtTime(.00001,t+duration);
    node.connect(gain).connect(side).connect(out);source.start(t);source.stop(t+duration+.025);
  }
  function cue(name,g){
    if(!ctx)return;
    const fx=effect;
    if(name==='step'){
      const v=g.crouch?.022:g.running?.16:.075,pan=foot++%2?.26:-.26;
      fx('noise',320,75,.29,v*2,pan);fx('noise',3000,560,.42,v,pan,.046,.03);
      fx('sine',116,32,.22,v,pan);
    }else if(name==='hit'||name==='death'){
      fx('sawtooth',202,24,1,.19);fx('noise',2990,40,1.36,.65);
      fx('noise',500,2200,1.2,.33,.2,0,.15,8);
    }else if(name==='relay'||name==='echo'||name==='complete'){
      for(let j=0;j<6;j++)for(const f of [758,1037,2083])
        fx('sine',f,f*.988,.32,.063,0,j*.076);
    }else if(name==='door'){
      fx('noise',590,62,.45,.4);fx('triangle',137,37,.29,.31);
    }else if(name==='alarm'){
      fx('noise',150,1540,1.45,.36,0,0,.54,6);
      fx('triangle',74,46,.99,.23);
    }else{
      fx('noise',4000,188,.23,.12);fx('triangle',700,154,.05,.09);
      if(name==='radio'||name==='voice')fx('noise',1500,1800,2,.043);
    }
  }
  function mix(g,live,vol){
    if(!ctx)return;
    const t=ctx.currentTime;
    out.gain.setTargetAtTime(vol,t,.06);
    for(const {key,level} of tracks){
      const chase=live&&g.chasing,track=g?.place[5]||'tide';
      const gain=key==='hunt'?(chase?.46:0):key===track?(key==='tide'?.77:.36)*(chase?.33:live?1:.47):0;
      level.gain.setTargetAtTime(gain,t,key==='hunt'?.39:1.3);
    }
    if(!live)return;
    if(t>ring&&g.started&&!g.hidden){
      ring=t+5.6;
      const receiver=g.map.fixture(Exchange.target(g));
      const range=Exchange.dist(g.p,receiver);
      if(range<4.5&&(g.step<g.map.relays.length||Exchange.ready(g)||g.trackVoice)){
        const pan=Math.sin(Exchange.heading(g.p,receiver)-g.p.yaw);
        const level=.036/(1+range*.65);
        for(let j=0;j<4;j++){
          effect('sine',854,841,.33,level,pan,j*.09);
          effect('sine',1187,1172,.24,level,pan,j*.09);
        }
      }
    }
    if(t>next){
      next=t+1.07-g.panic*.7;
      if(g.closest){
        const e=g.closest,pan=Math.sin(Exchange.heading(g.p,e)-g.p.yaw);
        const f={ear:970,moth:2600,hound:130,doll:1640,diver:70,mother:455}[e.kind];
        effect('noise',f,f*.41,.91,.32*g.panic+.002,pan,0,.16,4);
        effect('sine',82,43,.28,.28*g.panic+.002);effect('sine',62,35,.25,.21*g.panic+.002,0,.14);
        if(e.kind==='diver')effect('triangle',99,28,.4,.24*g.panic+.01,pan);
      }else if(Math.random()<.3){
        effect('sine',1100,381,.17,.035,Math.random()*2-1);
      }
    }
    if(t>breath){
      breath=t+1.4+g.stamina*2;
      effect('noise',560,245,1.35,.011+(1-g.stamina)*.095,0,0,.47);
      effect('noise',177,63,3.9,.10,Math.random()-.5,0,.54);
    }
  }
  function suspend(){ctx?.suspend()}
  return {unlock,cue,mix,suspend};
})();
