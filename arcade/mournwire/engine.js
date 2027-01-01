const Exchange = (() => {
  const {lines,places} = typeof module !== 'undefined' ? require('./story.js') : Story;
  const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
  const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  const heading = (a,b) => Math.atan2(b.x-a.x,a.z-b.z);
  const angle = a => Math.atan2(Math.sin(a),Math.cos(a));
  function random(seed) {
    return () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296;
  }

  // All positions are in four-metre bays. An open bay includes all four edges.
  // Build a spanning tree, cut escape loops, then carve a district-specific nave.
  function floor(index) {
    const district=Math.floor(index/3), rand=random(67825+index*913);
    const n=15+2*(index%3)+2*(district>2), m=n>>1;
    const cells=Array(n*n).fill(0);
    const id=(x,z)=>z*n+x, at=p=>id(Math.floor(p.x),Math.floor(p.z));
    const center=i=>({x:i%n+.5,z:Math.floor(i/n)+.5});
    const sides=i=>[i-n,i+1,i+n,i-1];
    const adjacent=i=>sides(i).filter(j=>cells[j]);
    const pick=items=>items[Math.floor(rand()*items.length)];
    const stack=[n+1];
    cells[n+1]=1;
    while(stack.length){
      const i=stack.at(-1),x=i%n,z=Math.floor(i/n);
      const choices=[z>2&&-n,x<n-3&&1,z<n-3&&n,x>2&&-1].filter(d=>d&&!cells[i+d*2]);
      if(!choices.length){stack.pop();continue}
      const d=pick(choices);
      cells[i+d]=cells[i+d*2]=1;
      stack.push(i+2*d);
    }
    for(let z=1;z<n-1;z++)for(let x=1;x<n-1;x++){
      const i=id(x,z);
      const open=[
        Math.abs(x-m)<=1 && z%6!==0,
        z===m||x===m||Math.abs(z-m)+Math.abs(x-m)<=3,
        x%6===1||z%6===3,
        Math.abs(x-z)<2||Math.abs(x+z-n+1)<2,
        z%4===1,
        x%4===3||Math.max(Math.abs(x-m),Math.abs(z-m))===3,
        x===m||z%6===1||z===n-2,
        (x+z)%7===1||x===m,
        Math.max(Math.abs(x-m),Math.abs(z-m))%4===1||x===m
      ][district];
      if(open||rand()<.18)cells[i]=1;
    }
    const start=id(index===0?m:2+(index*7)%(n-4),n-2);
    const entryWidth=index===0||district===1||district===5?1:0;
    const depth=index===0?6:3+index%4;
    for(let j=0;j<depth;j++)for(let i=-entryWidth;i<=entryWidth;i++)cells[start+i-j*n]=1;
    // Remove isolated decorative voids and dead-end traps.
    for(let i=n;i<n*(n-1);i++)if(cells[i]&&adjacent(i).length<2){
      const cut=sides(i).filter(j=>j>n&&j<n*(n-1)&&j%n>0&&j%n<n-1&&!cells[j]&&adjacent(j).length>1);
      if(cut.length)cells[pick(cut)]=1;
    }
    function flood(origin) {
      const cost=new Int16Array(n*n).fill(-1),queue=[origin];
      cost[origin]=0;
      for(let k=0;k<queue.length;k++)for(const j of adjacent(queue[k]))if(cost[j]<0){
        cost[j]=cost[queue[k]]+1;queue.push(j);
      }
      return cost;
    }
    const fromStart=flood(start);
    const open=[];
    cells.forEach((v,i)=>{if(fromStart[i]<0)cells[i]=0;else open.push(i)});
    function route(a,b) {
      const cost=flood(b),result=[a];
      if(cost[a]<0)return result;
      while(a!==b){
        const last=result.at(-2);
        const next=adjacent(a).filter(i=>cost[i]===cost[a]-1);
        a=next.find(i=>i-a===a-last)??next[0];
        result.push(a);
      }
      return result;
    }
    const relays=[],taken=new Set([start]);
    function place(origin,min,max) {
      const cost=flood(origin);
      const available=open.filter(i=>!taken.has(i)&&cost[i]>=min&&cost[i]<=max);
      const i=available.length?pick(available):open.filter(j=>!taken.has(j)).sort((a,b)=>cost[b]-cost[a])[0];
      taken.add(i);
      return i;
    }
    const count=index===0?3:index%3===2?5:4;
    if(index===0){
      relays.push(start-n*3);
      taken.add(relays[0]);taken.add(start+1-n*2);
    }else{
      relays.push(place(start,5+index%4,10+index%4));
    }
    while(relays.length<count)relays.push(place(relays.at(-1),index===0?9:12,17));
    const lift=place(relays.at(-1),9,15);
    const voice=place(start,10,n+4);
    const booths=[index===0?start+1-n*2:place(start,2,4)];
    for(const i of open.slice().sort((a,b)=>((a*73)%347)-((b*73)%347))){
      if(!taken.has(i)&&adjacent(i).length>=2&&booths.every(j=>dist(center(i),center(j))>3.9)){
        booths.push(i);taken.add(i);
      }
    }
    const pools=[];
    if(lines[index][2]==='drain')for(let k=0;k<9;k++)pools.push(place(start,3,40));
    function clear(a,b,r=0) {
      const steps=Math.ceil(dist(a,b)*8);
      for(let i=1;i<=steps;i++){
        const x=a.x+(b.x-a.x)*i/steps,z=a.z+(b.z-a.z)*i/steps;
        if(!cells[id(Math.floor(x-r),Math.floor(z-r))]||!cells[id(Math.floor(x+r),Math.floor(z-r))]||
           !cells[id(Math.floor(x-r),Math.floor(z+r))]||!cells[id(Math.floor(x+r),Math.floor(z+r))])return false;
      }
      return true;
    }
    const radii=new Map([...booths.map(i=>[i,.21]),...[...relays,voice].map(i=>[i,.155]),[lift,.214]]);
    const fixture=i=>{
      const p=center(i);
      p.x+=i===relays[0]?-.23:.25;
      p.z+=i===relays[0]?-.25:.25;
      return p;
    };
    return {n,cells,id,at,center,adjacent,open,flood,route,clear,start,relays,lift,voice,booths,pools,radii,fixture,entryWidth,depth};
  }
  const fresh=()=>({index:0,step:0,time:0,voices:[],lost:0,elapsed:0});
  // Each board starts with a reversible sequence. Find the shortest remaining
  // sequence by testing subsets of at most eight switches.
  function board(district) {
    const size=5+Math.floor(district/3)+(district===8?1:0);
    const full=(1<<size)-1,mode=district%3;
    const rule=[
      'Each switch reverses its own light and those on either side.',
      'Each switch reverses its light and the one to its right. The last wraps to the first.',
      'Each switch reverses its light and the lights two places away. Skip the immediate neighbors.'
    ][mode];
    function mask(i){
      const b=1<<i;
      if(mode===1)return b | (1<<((i+1)%size));
      const offset=mode===0?1:2;
      return (b|(b<<offset)|(b>>offset))&full;
    }
    let state=full;
    for(const i of [district%size,(district+2)%size,size-1])state^=mask(i);
    if(state===full)state^=mask(1);
    function hint(){
      let shortest=size+1,best=null;
      for(let k=1;k<=full;k++){
        let check=state,count=0;
        for(let i=0;i<size;i++)if(k>>i&1){check^=mask(i);count++}
        if(check===full&&count<shortest){shortest=count;best=Math.log2(k&-k)}
      }
      return best;
    }
    return {size,rule,hint,lit:i=>!!(state>>i&1),press:i=>{state^=mask(i)},done:()=>state===full};
  }
  function choices(g){return g.save.voices.length>=9?[0,1,2]:[0,1]}
  function restore(data){
    if(!data||!Number.isInteger(data.index)||!lines[data.index]||!Array.isArray(data.voices))return null;
    const {index,time,step,lost,elapsed}=data;
    if(![time,step,lost,elapsed].every(v=>Number.isFinite(v)&&v>=0)||!Number.isInteger(step)||step>floor(index).relays.length)return null;
    const voices=[...new Set(data.voices.filter(n=>Number.isInteger(n)&&n>=0&&n<=index))];
    return {index,step,time:Math.min(time,lines[index][1]),voices,lost,elapsed};
  }
  function begin(save) {
    const {index,step,time}=save, map=floor(index), line=lines[index], district=Math.floor(index/3);
    const origin=map.relays[step-1]??map.start, pos=map.center(origin);
    const path=map.route(origin,map.relays[step]??map.lift);
    const rand=random(378+index*13+save.lost);
    const spawn=map.open.filter(i=>dist(map.center(i),pos)>6);
    const enemies=line[3].split(' ').map((kind,i)=>({
      ...map.center(spawn[Math.floor(rand()*spawn.length)]),kind,goal:null,stun:0,lock:0,
      wait:0,think:0,charge:0,wind:0,blink:14+i*2,flare:null,seen:false
    }));
    return {map,line,index,district,place:places[district],step,time,rand,enemies,
      save:{...save,voices:[...save.voices]},p:{...pos,yaw:heading(pos,map.center(path[1]??origin)),pitch:0},
      age:0,started:false,hidden:false,hideTime:0,lamp:true,crouch:false,stamina:1,exhausted:false,
      steps:0,trail:[],beat:-1,health:3,grace:5,echo:0,lure:null,panic:0,hit:0,pressure:0,
      tick:0,hazard:'',warning:'',chasing:false,events:[],guide:path,trackVoice:false};
  }
  function target(g){return g.trackVoice?g.map.voice:g.map.relays[g.step]??g.map.lift}
  function guide(g){
    const a=g.map.at(g.p),b=target(g);
    if(g.guide[0]!==a||g.guide.at(-1)!==b)g.guide=g.map.route(a,b);
    return g.guide;
  }
  const say=(g,kind,text)=>g.events.push({kind,text});
  const hasVoice=g=>g.save.voices.includes(g.index);
  const ready=g=>g.step===g.map.relays.length&&g.time>=g.line[1];
  function near(g) {
    if(g.hidden)return 'leave';
    const m=g.map,close=i=>i!==undefined&&dist(g.p,m.fixture(i))<.59&&m.clear(g.p,m.fixture(i));
    if(close(m.relays[g.step]))return 'relay';
    if(!hasVoice(g)&&close(m.voice))return 'voice';
    if(close(m.lift))return ready(g)?'lift':'locked';
    if(m.booths.some(close))return 'booth';
    return '';
  }
  function checkpoint(g){
    Object.assign(g.save,{step:g.step,time:g.time});
    say(g,'save');
  }
  function alert(g,e,i,seconds){
    e.goal=i;e.lock=seconds;e.think=0;
  }
  function interact(g){
    if(g.dead||g.done)return;
    const m=g.map,what=near(g);
    if(what==='leave'){
      g.hidden=false;g.grace=Math.max(g.grace,1.6);say(g,'door');return;
    }
    if(what==='booth'){
      g.hidden=true;g.hideTime=0;g.trail=[];say(g,'door');
      for(const e of g.enemies){
        e.lock=0;e.wind=e.charge=0;e.flare=null;
        e.goal=m.open.filter(i=>dist(m.center(i),g.p)>5)[Math.floor(g.rand()*3)]??m.start;
        e.think=0;
      }
    }else if(what==='relay'){
      g.step++;g.stamina=1;g.exhausted=false;g.health=Math.min(3,g.health+1);
      g.trackVoice=false;
      say(g,'relay');
      for(const e of g.enemies)if(g.line[2]==='pursuit'||e.kind==='ear'||dist(e,g.p)<4.5)
        alert(g,e,m.at(g.p),7);
      checkpoint(g);
    }else if(what==='voice'){
      g.save.voices.push(g.index);g.health=3;g.trackVoice=false;
      say(g,'voice',g.line[5]);checkpoint(g);
    }else if(what==='lift'){
      g.done=true;say(g,'end');
    }else if(what==='locked'){
      say(g,'note',g.step<m.relays.length?'Connect the gold relays first.':'Keep the line alive until the lift opens.');
    }
    guide(g);
  }
  function decoy(g){
    if(g.echo>0||g.hidden)return;
    const {p,map:m}=g;
    let landing=m.at(p);
    for(let d=.25;d<7;d+=.25){
      const i=m.at({x:p.x+Math.sin(p.yaw)*d,z:p.z-Math.cos(p.yaw)*d});
      if(!m.cells[i])break;
      landing=i;
    }
    if(landing===m.at(p)){say(g,'note','Aim down an open passage.');return}
    g.echo=16;g.lure={...m.center(landing),left:6};
    for(const e of g.enemies)alert(g,e,landing,6);
    say(g,'echo');
  }
  function harm(g,kind){
    if(g.grace>0||g.hidden||g.dead)return;
    g.health--;g.hit=1;g.grace=4;g.stamina=1;g.exhausted=false;
    say(g,'hit',kind);
    if(g.health<=0){g.dead=kind;g.save.lost++;say(g,'death',kind)}
  }
  function walk(m,p,dx,dz,r) {
    const free=(x,z)=>{
      const i=m.at({x,z});
      if(!p.kind&&m.radii.has(i)&&dist({x,z},m.fixture(i))<m.radii.get(i)+.035)return false;
      return m.cells[m.id(Math.floor(x-r),Math.floor(z-r))]&&m.cells[m.id(Math.floor(x+r),Math.floor(z-r))]&&
        m.cells[m.id(Math.floor(x-r),Math.floor(z+r))]&&m.cells[m.id(Math.floor(x+r),Math.floor(z+r))];
    };
    if(free(p.x+dx,p.z))p.x+=dx;
    if(free(p.x,p.z+dz))p.z+=dz;
  }
  function conditions(g,dt) {
    const period=24,phase=g.age%period;
    let mode=g.line[2];
    if(mode==='storm')mode=['sweep','blackout','surge'][Math.floor(g.age/period)%3];
    const names={hush:'Listening water · crouch or stop',sweep:'Red sweep · lamp off and stand still',surge:'Charged floor · crouch now',blackout:'Blackout · use your lamp'};
    const active=phase>=16&&phase<22&&names[mode];
    const warning=phase>=12&&phase<22&&names[mode];
    if(warning&&!g.warning)say(g,'alarm');
    g.warning=warning?(active?'':Math.ceil(16-phase)+'  ·  ')+warning:'';
    g.hazard=active?mode:'';
    const detected=(mode==='sweep'&&(g.moving||g.lamp))||(mode==='hush'&&g.moving&&!g.crouch);
    if(active&&!g.hidden){
      if(detected)for(const e of g.enemies)alert(g,e,g.map.at(g.p),9);
      if(mode==='surge'&&!g.crouch){
        g.pressure+=dt;
        if(g.pressure>=1.6){harm(g,'surge');g.pressure=0}
        return;
      }
    }
    g.pressure=0;
  }
  function hunt(g,e,dt) {
    const {map:m,p,rand}=g,kind=e.kind,d=dist(e,p),visible=d<7&&m.clear(e,p,.03);
    const exposed=!g.hidden&&g.age>4.5;
    e.seen=visible&&Math.abs(angle(heading(p,e)-p.yaw))<(g.fov||.76);
    e.lock=Math.max(0,e.lock-dt);e.stun-=dt;e.think-=dt;
    if(e.stun>0)return;
    if(kind==='mother'&&exposed){
      e.blink-=dt;
      if(e.blink<2.8&&!e.flare){
        e.flare=m.center(guide(g)[2]??m.at(p));
        say(g,'alarm');
      }
      if(e.blink<=0){
        Object.assign(e,e.flare);e.flare=null;e.blink=16+rand()*6;
        e.stun=.55;alert(g,e,m.at(p),5);return;
      }
    }
    if(kind==='doll'&&e.seen&&!g.hidden)return;
    if(kind==='hound'&&e.wind>0){
      e.wind-=dt;
      if(e.wind<=0)e.charge=1.25;
      return;
    }
    if(kind==='hound'&&e.charge>0){
      const old={x:e.x,z:e.z};
      walk(m,e,e.dx*dt*3.5,e.dz*dt*3.5,.09);e.charge-=dt;
      if(dist(old,e)<2.9*dt||e.charge<=0){e.charge=0;e.stun=2.4;e.lock=0}
    }else {
      if(e.think<=0){
        e.think=.28+rand()*.14;
        const hearing=g.running?8:g.crouch||!g.moving?0:3.3;
        const lit=g.lamp&&!g.hidden;
        let detects=visible&&d<(g.crouch&&!lit?2.1:lit?5.8:3.8);
        if(kind==='ear')detects=d<hearing;
        if(kind==='moth')detects=lit&&d<9;
        if(kind==='diver'&&exposed&&!g.lure){
          const print=g.trail.findLast(pt=>dist(pt,e)<5);
          if(print)alert(g,e,print.cell,5);
        }
        if(exposed&&detects&&!g.lure)alert(g,e,m.at(p),3.8);
        if(kind==='hound'&&visible&&exposed&&d<4.6&&d>.8&&e.lock>0&&!g.lure){
          e.wind=1.05;e.dx=(p.x-e.x)/d;e.dz=(p.z-e.z)/d;
          say(g,'alarm');return;
        }
        if(!e.lock&&(e.goal===null||dist(e,m.center(e.goal))<.23)){
          const options=m.open.filter(i=>dist(p,m.center(i))<5);
          e.goal=options[Math.floor(rand()*options.length)];
        }
        if(e.goal!==null){
          const end=m.center(e.goal),a=m.at(e);
          const route=m.route(a,e.goal);
          e.way=m.clear(e,end,.1)?end:m.center(route[m.clear(e,m.center(route[1]??a),.1)?1:0]??a);
        }
        if(e.lock>0)e.think=.24;
      }
      if(e.way){
        let dest=e.way;
        if(exposed&&e.lock>0&&!g.lure&&m.at(p)===e.goal&&visible)dest=p;
        const length=dist(e,dest);
        const speed=e.lock>0?({ear:.9,doll:1.22,hound:.8,moth:1,diver:.72,mother:.94})[kind]:.48;
        const f=Math.min(1,dt*speed/Math.max(.001,length));
        walk(m,e,(dest.x-e.x)*f,(dest.z-e.z)*f,.085);
      }
    }
    if(exposed&&dist(e,p)<.37&&m.clear(e,p)&&!g.grace){
      harm(g,kind);e.stun=3;e.charge=0;e.lock=0;
    }
  }
  function update(g,input,dt) {
    if(g.dead||g.done)return;
    const {p,map:m}=g;
    if(input.x||input.z)g.started=true;
    if(!g.started)return;
    g.age+=dt;g.save.elapsed+=dt;
    g.grace=Math.max(0,g.grace-dt);g.hit=Math.max(0,g.hit-dt*1.65);
    g.echo=Math.max(0,g.echo-dt);if(g.lure&&(g.lure.left-=dt)<=0)g.lure=null;
    const clock=g.time;
    if(g.hidden)g.hideTime+=dt;
    if(!g.hidden||g.hideTime<7)g.time=Math.min(g.line[1],g.time+dt);
    if(g.time===g.line[1]&&clock<g.time)say(g,'complete');
    const beat=Math.min(4,Math.floor(g.time/g.line[1]*5));
    if(g.beat!==beat){g.beat=beat;say(g,'radio',g.line[4][beat])}
    g.moving=!g.hidden&&!!(input.x||input.z);
    g.running=g.moving&&input.run&&!g.crouch&&!g.exhausted;
    const drain=g.line[2]==='drain';
    g.stamina=clamp(g.stamina+dt*(g.running?-.22:drain?.026:g.moving?.094:.18),0,1);
    if(drain&&m.pools.includes(m.at(p)))g.stamina=1;
    if(g.stamina===0)g.exhausted=true;
    if(g.stamina>.28)g.exhausted=false;
    if(g.moving){
      const v=dt*(g.crouch?.45:g.running?1.46:.82)/Math.max(1,Math.hypot(input.x,input.z));
      const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
      walk(m,p,(input.x*c+input.z*s)*v,(input.x*s-input.z*c)*v,.105);
      guide(g);
      const last=g.steps;
      g.steps+=v*2.55;
      if(Math.floor(last)!==Math.floor(g.steps)){
        say(g,'step');
        if(!g.crouch)g.trail.push({...p,cell:m.at(p),age:g.age});
      }
    }
    while(g.trail.length&&g.trail[0].age<g.age-10)g.trail.shift();
    conditions(g,dt);
    // A carrier pulse sends patrols to the listener's last position, even in silence.
    if(g.age>g.tick&&!g.hidden){
      g.tick=g.age+(g.index===0?22:15)+g.rand()*5;
      const e=g.enemies[Math.floor(g.rand()*g.enemies.length)];
      if(!g.lure)alert(g,e,m.at(p),6);
    }
    let panic=0,closest=null;
    for(const e of g.enemies){
      hunt(g,e,dt);
      const intensity=clamp(1-dist(e,p)/4,0,1);
      if(intensity>panic){panic=intensity;closest=e}
    }
    g.panic=panic;g.closest=closest;
    g.chasing=!g.hidden&&g.enemies.some(e=>e.stun<=0&&(e.wind>0||e.charge>0||e.lock>0&&!g.lure&&dist(e,p)<4));
  }
  function advance(g){
    if(!g.done||g.index===lines.length-1)return null;
    return {...g.save,index:g.index+1,step:0,time:0};
  }
  return {clamp,dist,angle,heading,random,floor,fresh,restore,begin,guide,target,near,hasVoice,ready,interact,decoy,update,advance,board,choices};
})();
if(typeof module!=='undefined')module.exports=Exchange;
