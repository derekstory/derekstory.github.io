// Each encounter owns a short-lived state. Checkpoints sit between encounters.
// Clocks drive animation and demonstrations. Goals wait for the player.
const Challenges=(()=>{
  const extras=typeof module!=='undefined'?require('./wonders.js'):Wonders;
  const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
  const kinds=['grove','glow','koi','echo','gate','jump','dash',...extras.kinds];
  const cap=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
  const locked=e=>e&&(e.phase==='choose'||e.phase==='show'||e.phase==='answer'||e.phase==='ready'||e.phase==='air');
  const palettes=[
    ['Moonlight','#9bdfff',0],['Cherry blossom','#ff89bb',3],
    ['Jade river','#36fbc6',6],['Summer sun','#ffb93e',10],['Northern lights','#bc94ff',15]
  ];
  function start(g,level,gentle=false){
    if(!g||!kinds.includes(g.kind))return null;
    const e={g,level,age:0,phase:'seek',errors:0,n:0,hold:0,help:gentle?3:0,
      clock:0,flash:0,notice:'',noticeTime:0,done:false,aim:{x:g.x,y:g.y}};
    if(g.kind==='grove'){
      e.wings=Array.from({length:g.n},(_,i)=>({
        x:g.x,y:g.y,caught:false,dx:g.span*i/(g.n-1),
        dy:([0,-275,205,-50,325,-345,60])[i]*.75
      }));
    }
    if(g.kind==='echo')e.sequence=g.notes.split('').map(Number);
    if(g.kind==='jump')e.zone=85;
    if(extras.kinds.includes(g.kind))extras.start(e);
    return e;
  }
  function notify(e,msg){e.notice=msg;e.noticeTime=2.2}
  function bells(e){
    // Leave room for the piano to fade on entry. Replays are already quiet.
    e.clock=e.phase==='seek'?-.8:-.45;
    e.phase='show';e.n=0;e.lit=0;e.last=-1;e.flash=0;
  }
  function act(e,value){
    if(!e||e.done)return;
    if(e.phase==='choose'){extras.choose(e,value);return}
    if(e.phase==='answer'){
      if(value===0){bells(e);return}
      if(value!==e.sequence[e.n]){
        e.errors++;e.help=Math.min(4,e.help+1);
        notify(e,'Follow the little lights');return;
      }
      e.lit=value;e.flash=.42;e.tone=value;
      if(++e.n===e.sequence.length)e.done=true;
    }else if(e.phase==='ready'){
      e.phase='air';e.clock=0;
    }
  }
  function tick(e,p,dt){
    if(!e||e.done)return;
    const g=e.g,k=g.kind;
    e.age+=dt;e.noticeTime-=dt;e.flash-=dt;
    const near=distance(p,g);
    if(extras.kinds.includes(k)){extras.tick(e,p,dt,near);return}
    if(k==='grove'){
      let nearest=Infinity;
      for(const [i,b] of e.wings.entries()){
        if(b.caught)continue;
        const a=e.age*.68+i*1.7;
        b.x=g.x+b.dx+Math.sin(a)*65;b.y=g.y+b.dy+Math.cos(a*1.4)*85;
        const d=distance(b,p);
        if(d<105+e.help*6){
          b.caught=true;e.n++;e.burst=b;
          if(e.n===g.n)e.done=true;
        }else if(d<nearest){e.aim=b;nearest=d}
      }
    }
    if(k==='echo'){
      if(e.phase==='seek'&&near<150)bells(e);
      if(e.phase==='show'){
        e.clock+=dt;
        const beat=.88+e.help*.085,step=Math.floor(e.clock/beat);
        if(step>=e.sequence.length){
          e.phase='answer';e.lit=0;e.clock=0;
        }else if(step>=0&&step!==e.last){
          e.last=step;e.tone=e.lit=e.sequence[step];e.flash=beat*.72;
        }
      }
    }
    if(k==='jump'){
      if(e.phase==='seek'&&near<136)e.phase='ready';
      if(e.phase==='air'&&(e.clock+=dt)>=1.32)e.done=true;
    }
    if(k==='gate'){
      // The wind flows around a fixed opening. The dragon can wait beside it.
      e.gap=161+e.help*25;
      if(Math.abs(p.x-g.x)<60&&Math.abs(p.y-g.y)<e.gap)e.done=true;
      else if(p.x>g.x-34)e.push=true;
    }
    if(k==='koi'){
      e.radius=220+e.help*21;
      if(e.phase==='seek'&&near<e.radius)e.phase='swim';
      if(e.phase==='swim'){
        e.close=distance(e.aim,p)<=e.radius;
        if(e.close){
          e.n=cap(e.n+dt*g.speed/(g.span*(1+.1*e.help)));
          e.aim={x:g.x+g.span*e.n,y:g.y+Math.sin(e.n*g.waves*2*Math.PI)*g.amplitude};
          if(e.n>=1)e.done=true;
        }
      }
    }
    if(k==='glow'||k==='dash'){
      e.aim=g.nodes[e.n];
      const light=k==='glow'&&e.n>0;
      const radius=(light?140:112)+e.help*8;
      if(distance(p,e.aim)<radius){
        if(light){
          if(Math.hypot(p.vx,p.vy)<115+e.help*40)e.hold+=dt;
          if(e.hold<.5)return;
        }
        e.phase='run';e.hold=0;e.burst=e.aim;
        if(++e.n===g.nodes.length)e.done=true;
        else e.aim=g.nodes[e.n];
      }else e.hold=0;
    }
  }
  // The camera and the dragon stay anchored while the player answers a bell
  // pattern or decides when to launch.
  function anchor(e){
    const g=e.g;
    if(g.kind==='echo'||extras.puzzles.includes(g.kind))return {x:g.x,y:g.y+120};
    if(e.phase==='air'){
      const v=cap(e.clock/1.32);
      return {x:g.x+v*510,y:g.y+(g.end-g.y)*v-194*Math.sin(v*Math.PI)};
    }
    return {x:g.x,y:g.y};
  }
  function status(e,touch){
    const {g,n,phase}=e;
    if(extras.kinds.includes(g.kind))return extras.status(e,touch);
    let task='',hint='',meter='';
    if(g.kind==='grove'){
      task='Gather the butterflies';meter=n+' / '+g.n;
      hint='Catch them in any order';
    }
    if(g.kind==='glow'||g.kind==='dash'){
      const glow=g.kind==='glow';
      task=glow?'Light the lanterns':'Link the rings';
      meter=n+' / '+g.nodes.length;
      hint=n?(glow?'Hover at each lantern to light it':'Fly through the rings in order'):
        (glow?'Touch the first lantern to take a spark':'Follow the golden rings');
    }
    if(g.kind==='gate'){
      task='Cross the wind curtain';hint='Glide between the stars';
    }
    if(g.kind==='koi'){
      task='Swim with the koi';meter=Math.floor(n*100)+'%';
      hint=phase==='seek'?'Meet the sky koi':e.close?'Stay inside its circle':'The koi will wait for you';
    }
    if(g.kind==='echo'){
      task='Echo the bells';
      hint=phase==='seek'?'Fly to the bronze bell':phase==='show'?'Watch the order of the bells':
        touch?'Tap the bells in the same order':'Repeat the order with 1, 2 and 3';
      meter=n+' / '+e.sequence.length;
    }
    if(g.kind==='jump'){
      task='Leap to the next island';
      hint=phase==='seek'?'Approach the launch pad':phase==='ready'?
        (touch?'Tap Leap whenever you like':'Press Space whenever you like'):'';
    }
    return {task,hint:e.noticeTime>0?e.notice:hint,meter};
  }
  return {start,tick,act,locked,anchor,status,palettes};
})();
if(typeof module!=='undefined')module.exports=Challenges;
