// Fixed-step combat. All positions are in the 1280 x 720 playfield.
const Rift = (() => {
  const W = 1280, H = 720, STEP = 1/60, TAU = Math.PI*2, HEALTH = 6;
  const scale=.86;
  const clamp = (n,a,b) => Math.min(b,Math.max(n,a));
  const powers = {
    spread: ['Scatter', '#59ffff','Split each burst into five shots.',14,'S'],
    rapid: ['Overdrive','#ffc04b','Double the fire rate.',13,'R'],
    shield: ['Aegis','#66aaff','Absorb the next two hits.',0,'A'],
    seekers: ['Seekers','#ff915c','Launch a pair of tracking missiles.',16,'M'],
    nova: ['Nova','#fff180','Blast every enemy and clear incoming shots.',0,'N'],
    wing: ['Wingmates','#76ffba','Two escorts add covering fire.',18,'W'],
    freeze: ['Time slip','#94eaff','Slow enemy flight and incoming fire.',8,'T'],
    lance: ['Railgun','#e499ff','Pierce entire formations with heavy bolts.',14,'L'],
    repair: ['Heal','#66ffa6','Restore two health points. Full health earns 500.',0,'+'],
    arc: ['Arc relay','#73baff','Chain hits to a second target.',16,'Z'],
    double: ['Gold rush','#ffdc61','Double all points, including boss bonuses.',15,'2'],
    turbo: ['Slipstream','#60ffff','Recharge boost four times faster.',15,'B'],
    plasma: ['Plasma','#ff75c4','Detonate shots on impact for area damage.',15,'P'],
    magnet: ['Tractor','#be9eff','Draw in power-ups from across the screen.',20,'U']
  };
  const drops = Object.keys(powers);
  const heroes = [
    {name:'Solara', color:'#ff7869', perk:'25% shorter boost cooldown', cooldown:.75},
    {name:'Riptide', color:'#5dfbff', perk:'12% faster flight', speed:1.12},
    {name:'Bastion', color:'#ffcc52', perk:'1 shield per stage', shield:1},
    {name:'Vesper', color:'#ec92ff', perk:'10% faster fire', rate:1.1}
  ];
  const specials = [
    {name:'Starburst',color:'#ff9761',desc:'Fire three rings of piercing bolts.'},
    {name:'Swarm',color:'#73ffbd',desc:'Launch twelve homing missiles.'},
    {name:'Quake',color:'#ffcc52',desc:'Blast nearby enemies, clear bullets and gain a shield.'},
    {name:'Sunbeam',color:'#ff83de',desc:'Sweep a piercing beam as you turn.'}
  ];
  const recharge=12;
  const directions = {left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
  const opposite = {left:'right',right:'left',up:'down',down:'up'};

  // Track physical keys and touch points separately. A reversal retires every
  // source of the old direction, even if the browser lost its release event.
  function controls(){
    const held=new Map(), tapped=new Set(), keys={};
    const active=key=>[...held.values()].includes(key);
    function release(code){
      const key=held.get(code);
      if(!held.delete(code))return;
      if(!tapped.has(key) && !active(key))keys[key]=false;
    }
    function down(code,key){
      if(held.get(code)===key)return false;
      release(code);
      const other=opposite[key];
      if(other){
        for(const [source,action] of held)if(action===other)held.delete(source);
        tapped.delete(other);
        keys[other]=false;
      }
      const first=!active(key);
      held.set(code,key);
      tapped.add(key);
      keys[key]=true;
      return first;
    }
    // Keep taps that begin and end between simulation steps for just one tick.
    function afterStep(){
      for(const key of tapped)if(!active(key))keys[key]=false;
      tapped.clear();
    }
    function clear(){
      held.clear();tapped.clear();
      for(const key in keys)keys[key]=false;
    }
    return {keys,active,down,release,afterStep,clear};
  }
  const enemies = { wasp:[1,21,120], dart:[1,20,140], eye:[2,23,210], tank:[5,32,360],
    moth:[3,27,240], mine:[2,21,180], sniper:[3,25,280] };
  const waves = {
    v:[7,'wasp'], s:[8,'dart'], c:[8,'wasp'], w:[8,'eye'], l:[7,'wasp'],
    d:[6,'moth'], h:[10,'dart'], o:[8,'eye'], r:[5,'tank'], m:[9,'mine'], f:[10,'wasp']
  };
  // Fast squadrons fly in between the main formations. Their first half
  // second is a visible approach, before they can fire, collide or be hit.
  const wings = {
    flank: [10, 'dart'], wheel: [11, 'wasp'], sweep: [12, 'moth'],
    blitz: [16, 'dart'], escort: [6, 'wasp']
  };
  const rotations = [
    ['flank','sweep','wheel','flank','sweep','blitz'],
    ['sweep','wheel','blitz','flank','wheel','sweep'],
    ['wheel','flank','sweep','blitz','flank','wheel']
  ];
  const entrance = .48;
  // Raiders cross the scroll direction. Each route starts on a visible edge,
  // with its own inward angle and a second of warning before the lead arrives.
  const routes=[
    [0,487,-.24],[445,74,1.39],[14,661,-.65],[847,665,-2.04],
    [1260,76,2.64],[0,205,.19],[337,665,-1.27],[16,76,.67],
    [779,74,2.14],[1260,660,-2.72]
  ];
  function raid(g){
    const route=routes[(g.wave+3*g.stage)%routes.length];
    for(let i=0;i<4;i++){
      g.foes.push({form:'raid',route,i,age:-1.8-i*.24,type:i?'dart':'eye',
        x:1500,y:360,r:19,hp:i?1:2,value:i?135:230,speed:scale*(259+g.stage*6),
        fire:i?Infinity:1.1,flash:0});
    }
  }
  function wingPosition(e) {
    const {form,i,side,age,base,speed}=e;
    const t=Math.max(0,age-entrance), row=i>>1;
    const approach=clamp(1-age/entrance,0,1);
    let x,y;
    switch(form){
      case 'flank': {
        // Two lines bank in from opposite corners and trade lanes.
        const turn=Math.max(0,t-row*.14);
        x=788+row*99-speed*turn;
        y=363+side*(231-14*row-344*Math.sin(turn*1.36)**2);
        break;
      }
      case 'sweep': {
        const lane=i%4, rank=Math.floor(i/4);
        x=798+rank*130+lane*35-speed*t;
        y=360+base*((lane-1.5)*103+79*Math.sin(t*3+rank*.8));
        break;
      }
      case 'wheel': {
        const angle=i*TAU/10+base*t*2.2;
        const radius=e.ace?0:158+24*Math.sin(t*4);
        x=939-99*t-speed*Math.max(0,t-2.05)+Math.cos(angle)*radius;
        y=363+base*59*Math.sin(t*2.6)+Math.sin(angle)*radius;
        break;
      }
      case 'blitz': {
        const col=i%4, rank=Math.floor(i/4);
        x=789+col*109+47*(rank%2)-speed*t*1.17;
        y=362+(rank-1.5)*121+56*Math.sin(t*4+col*.86);
        break;
      }
      case 'escort':
        x=744+row*99-speed*t;
        y=360+side*(197+41*Math.cos(row+t*3)-129*Math.sin(t*1.47)**2);
        break;
    }
    e.x=x+(W+80-x)*approach**2;
    e.y=y+((side>0?665:55)-y)*approach**2;
  }
  const inPlay = e => e.isBoss ? e.x<W+18 :
    e.age>=0 && e.x>=0 && e.x<=W-e.r && (!e.wing || e.age>=entrance) &&
    (e.form!=='relay' || e.age>=1) &&
    (e.form!=='raid' || (e.age>.24 && e.y>78 && e.y<660));
  // Coordinates are sampled from each alien's age, independent of frame rate.
  function position(e,boss) {
    if(e.form==='raid'){
      const [x,y,a]=e.route,c=Math.cos(a),s=Math.sin(a);
      const d=e.age*e.speed,offset=39*Math.sin(e.age*3);
      e.x=x+d*c-offset*s;e.y=y+d*s+offset*c;
      e.angle=a+Math.atan2(117*Math.cos(e.age*3),e.speed);
      return;
    }
    if(e.form==='relay'){
      const approach=clamp(1-e.age/.85,0,1)**2;
      const lane=360+(boss.y-360)*.41+e.side*(132+44*Math.cos(e.age*1.75));
      e.x=boss.x-188+48*Math.sin(e.age*2.4)*e.side+600*approach;
      e.y=lane+(360+e.side*303-lane)*approach;
      return;
    }
    if(e.wing){wingPosition(e);return;}
    const {form:f,age:t,i,side:k,base:b,speed:s} = e;
    const p=t*s, a=i>>1;
    let x=W+38-p, y=b;
    switch(f) {
      case 'v': y=b+k*(a+1)*64*(i===6?0:1)+Math.sin(p/160)*25; break;
      case 's': y=365+193*Math.sin(p/139); break;
      case 'c': y=360+k*(224-p*.34); break;
      case 'w': y=365+k*(70+120*Math.cos(p/115)); break;
      case 'l': x+=170*Math.sin(p/99); y=355+156*Math.cos(p/99); break;
      case 'd': y=360+k*(222-215*Math.pow(Math.sin(p/260),4)); break;
      case 'h': y=b+155*k*Math.sin(p/130); break;
      case 'f': {
        // Assemble two flights, hover in ranks, then peel off in pairs.
        const approach=Math.max(0,1-t/1.34), dive=Math.max(0,t-2.36-a*.23);
        const slot=807+a*89;
        x=slot+(W+45-slot)*approach**2-dive*s*1.32;
        y=b+k*(94+27*Math.sin(t*3)+115*approach-166*Math.sin(dive*2));
        break;
      }
      case 'o': {
        const angle=t*1.95+i*Math.PI/4;
        x+=148*Math.cos(angle)+118; y=363+156*Math.sin(angle); break;
      }
      case 'r': y=146+108*i+Math.sin(t*2)*31; break;
      case 'm': y=144+((i*143)%438)+Math.sin(t*3)*39; break;
    }
    e.x=x; e.y=clamp(y,94,641);
  }
  function create(stage, spec, score=0, best=0, heroName) {
    const hero=heroes.find(j=>j.name===heroName) || heroes[0];
    return {
      stage, spec, hero, score, best, target:best, record:score>0 && score>=best, time:0, world:0,
      state:'flight', wave:0, next:.18, kills:0, chain:0, multiplier:1, timer:0,
      nextDrop:3, drops:0, pulses:[],
      player:{x:174,y:360,angle:0,moving:false,hp:HEALTH,shield:hero.shield||0,immune:0,boost:0,cool:0,recharge:1,
        special:heroes.indexOf(hero),charge:0,beam:0,rings:0,
        fire:0,missile:0,taps:{},buffs:{}},
      foes:[], bullets:[], shots:[], pickups:[], rays:[], events:[], boss:null
    };
  }
  function squadron(g,form,delay=0) {
    const [count,kind]=wings[form];
    const base=(g.stage+g.wave)%2 ? -1 : 1;
    for(let i=0;i<count;i++){
      const ace=form==='wheel' && i===10;
      const type=ace?'tank':kind;
      const side=i%2===0?1:-1;
      const stagger=form==='wheel'?0:(i>>1)*.052;
      // Most of the small aliens are rammers. Only the leads fire a volley.
      const gunner=ace || (form!=='escort' && (i===1 || (i===6 && g.wave>0)));
      const hp=ace?14+g.stage:form==='sweep'?2:1;
      g.foes.push({form,i,side,base,wing:true,ace,type,x:1500,y:360,
        age:-delay-stagger,speed:scale*(295+g.stage*6),r:ace?39:17,
        hp,max:hp,value:ace?650:90,
        fire:gunner?entrance+(i===1?0:.29):Infinity,flash:0});
    }
  }
  function event(g,type,x,y,props={}) { g.events.push({type,x,y,...props}); }
  function boost(g,vector){
    const p=g.player;
    if(g.state!=='flight'||p.cool>0)return;
    p.boost=.15;
    p.recharge=(g.hero.cooldown||1)*(p.buffs.turbo ? .25 : 1);
    p.cool=p.recharge;
    p.immune=Math.max(p.immune,.34);
    p.vector=vector || [Math.cos(p.angle),Math.sin(p.angle)];
    event(g,'boost',p.x,p.y);
  }
  function press(g,dir) {
    const p=g.player;
    if (!directions[dir] || g.state!=='flight') return;
    delete p.taps[opposite[dir]];
    if (g.time-p.taps[dir]<.27 && p.cool<=0) {
      p.taps[dir]=-1;
      boost(g,directions[dir]);
    } else p.taps[dir]=g.time;
  }
  function addScore(g,points) {
    const gain=points*(g.player.buffs.double?2:1);
    g.score+=gain;
    if(g.score>g.best){
      if(!g.record){ g.record=true; event(g,'record',224,36); }
      g.best=g.score;
    }
    return gain;
  }
  function spawn(g) {
    const form=g.spec.plan[g.wave], [count,kind]=waves[form];
    const base=360+Math.sin(g.wave*2)*56;
    for(let i=0;i<count;i++){
      const side=i%2===0?1:-1;
      let delay=i*.26;
      if(form==='v') delay=i===6?0:((i>>1)+1)*.31;
      if('wcdh'.includes(form)) delay=(i>>1)*.48;
      if(form==='o' || form==='f') delay=0;
      if(form==='r') delay=i%2*.52;
      const type=(g.stage>1 && i===count-1 && 'rmw'.includes(form))?'sniper':kind;
      const [hp,r,value]=enemies[type];
      const speed=scale*((form==='r'?151:form==='m'?186:form==='o'?205:form==='l'?242:270)+g.stage*7);
      g.foes.push({form,i,side,base,speed,type,x:1500,y:base,age:-delay,r,value,
        hp,fire:.87+((i*7+g.wave*3)%11)*.135,flash:0});
    }
    const interval=4.02-g.stage*.055;
    const cycle=rotations[g.stage%rotations.length];
    const finale=g.wave===g.spec.plan.length-1;
    squadron(g,finale?'wheel':cycle[g.wave*2%cycle.length]);
    squadron(g,finale?'blitz':cycle[(g.wave*2+1)%cycle.length],interval*.5);
    raid(g);
    g.wave++;
    g.next=g.time+interval+(finale ? .55 : 0);
  }
  function bullet(g,x,y,angle,speed,r=7,color='#ff4766') {
    g.bullets.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r,color});
  }
  function fan(g,e,n,angle,gap,speed,color,r) {
    for(let i=0;i<n;i++) bullet(g,e.x,e.y,angle+(i-(n-1)/2)*gap,speed,r,color);
  }
  function fireEnemy(g,e) {
    if(!inPlay(e) || e.type==='mine')return;
    if(e.form==='raid'){
      if(Math.hypot(e.x-g.player.x,e.y-g.player.y)<220)return;
    }else if(e.x<g.player.x+147)return;
    const angle=Math.atan2(g.player.y-e.y,g.player.x-e.x);
    const speed=197+g.stage*10;
    if(e.wing)fan(g,e,e.ace?5:1,angle,.25,speed+79,'#ff644f',8);
    else if(e.type==='sniper') ray(g,e.y,18);
    else if(e.type==='tank')fan(g,e,3,angle,.25,speed,'#ff7046',8);
    else if(e.type==='moth')fan(g,e,2,angle,.15,speed,'#ff63a9');
    else if(e.type==='eye' || (e.i+g.wave)%(g.stage<3?3:2)===0)
      bullet(g,e.x,e.y,angle,speed);
  }
  function ray(g,y,width) {
    g.rays.push({y,width,time:0}); event(g,'charge',W,y);
  }
  function enterBoss(g) {
    const hp=190+g.stage*16+(g.stage===9?50:0);
    g.boss={isBoss:true,x:1450,y:360,r:98,age:0,hp,max:hp,flash:0,fire:1.85,cycle:0,step:0,
      angle:0,barrier:0,phase:0,burst:0,recover:0,escort:2.7,sorties:0,escortsDown:0};
    deployRelays(g);
    event(g,'alarm',640,330);
  }
  function deployRelays(g){
    const b=g.boss;
    // One pair per phase. A surviving relay withdraws when the core changes phase.
    for(const e of g.foes)if(e.form==='relay')e.hp=0;
    for(const side of [-1,1]){
      const hp=10+Math.floor(g.stage/3)+b.phase;
      g.foes.push({form:'relay',side,type:side<0?'eye':'moth',x:1480,y:360,age:0,
        r:29,hp,max:hp,value:480,fire:Infinity,flash:0});
    }
    b.link=g.spec.links[b.phase];
    b.normal=0;
  }
  function attack(g,b) {
    const angle=Math.atan2(g.player.y-b.y,g.player.x-b.x);
    const phase=b.phase>0?1:0, s=213+g.stage*10+b.phase*19;
    const relays=g.foes.filter(e=>e.form==='relay' && e.hp>0);
    const pattern=b.link || g.spec.attacks[b.cycle%g.spec.attacks.length];
    const i=b.step, k=i%2?1:-1;
    const color=i%2?'#ff7945':'#ff3e8d';
    let duration=1, wait=.21;
    if(b.link && !i)event(g,'link',b.x,b.y,{pattern});
    switch(pattern){
      case 'Pincer':
        // Lock onto one point, then sweep the two streams across each other.
        duration=7;wait=.19;
        if(!i){b.lock={x:g.player.x,y:g.player.y};fan(g,b,4,angle,.32,s,color,9);}
        for(const e of relays){
          const aim=Math.atan2(b.lock.y-e.y,b.lock.x-e.x);
          bullet(g,e.x,e.y,aim+e.side*(i-3)*.105,s+58,9,color);
        }
        break;
      case 'Braid':
        duration=13;wait=.13;
        if(i%6===0)fan(g,b,3,angle,.26,s-30,'#ff7945',10);
        for(const e of relays)
          bullet(g,e.x,e.y,Math.PI+e.side*(.18+.48*Math.sin(i*.58)),s+25,8,e.side<0?'#ff4f8d':'#ffa131');
        break;
      case 'Crossbeam':
        duration=5;wait=.34;
        if(i%3===0)for(const e of relays)ray(g,e.y,26);
        if(i%2===0)fan(g,b,4,Math.PI+(i-2)*.14,.18,s+20,color,9);
        break;
      case 'Pinwheel':
        duration=9;wait=.18;
        if(!i)for(let j=0;j<14;j++)bullet(g,b.x,b.y,j*TAU/14,s,9,color);
        for(const e of relays)for(let j=0;j<3;j++)
          bullet(g,e.x,e.y,e.side*i*.26+j*TAU/3,s*.82,7,color);
        break;
      case 'fan':
        duration=2;wait=.58;fan(g,b,5+phase*2,angle,.24,s,color,9);break;
      case 'twins':
        duration=5;wait=.23;
        for(const sign of [-1,1]) bullet(g,b.x-48,b.y+sign*54,angle,s+72,8,color);
        break;
      case 'wall': {
        const gap=140+((b.cycle*107)%414);
        for(let y=78;y<679;y+=40) if(Math.abs(gap-y)>75)
          bullet(g,W+10,y,Math.PI,s-18,11,'#ff8354');
        break;
      }
      case 'spiral':
        duration=15; wait=.105;
        for(let j=0;j<3+phase;j++) bullet(g,b.x,b.y,i*.184+j*TAU/(3+phase),s*.84,8,color);
        break;
      case 'feathers':
        duration=6;wait=.29;
        fan(g,b,4,Math.PI+.7*Math.sin(i*1.2),.14,s+30,color); break;
      case 'beam':
        ray(g,g.player.y,32);
        if(phase) ray(g,g.player.y>360?g.player.y-185:g.player.y+185,23);
        break;
      case 'cannon':
        duration=4;wait=.43;
        fan(g,b,3,angle,.11,s+115,'#ff6244',12);break;
      case 'crossfire':
        duration=6;wait=.24;
        for(const side of [-1,1])fan(g,{x:b.x,y:360-side*257},2,Math.PI-side*(.21+i*.11),.24,s,color);
        break;
      case 'mines':
        for(let j=0;j<5;j++)g.foes.push({i:j,form:'m',age:-j*.22,x:1400,y:300,type:'mine',
          speed:195,r:21,value:0,hp:2,fire:Infinity,flash:0});
        break;
      case 'sun':
        duration=3;wait=.5;
        for(let j=0;j<20;j++)bullet(g,b.x,b.y,i*.16+j*TAU/20,s,9,color);
        break;
      case 'snake':
        duration=16;wait=.12;
        fan(g,b,2,Math.PI+Math.sin(i*.46)*.56,.36,s+32,k===1?'#ff4766':'#ffd059');break;
    }
    b.step++;
    if(b.step>=duration){
      b.step=0;
      if(b.link)b.link=null;
      else {
        b.cycle++;
        if(++b.normal===2 && relays.length){
          b.link=g.spec.links[b.phase];b.normal=0;
        }
      }
      b.fire=b.link?1.28:1.52-g.stage*.055-phase*.23;
    } else b.fire=wait;
  }
  function moveBoss(g,dt){
    const b=g.boss; b.age+=dt; b.flash-=dt;
    b.escort-=dt;
    // Finite reserves keep delaying a kill from yielding unlimited points.
    if(b.escort<=0 && b.sorties<5){
      squadron(g,'escort');
      b.sorties++;
      b.escort=b.phase?4.8:6.4;
    }
    const t=b.age;
    b.barrier-=dt;
    b.recover-=dt;
    if(b.recover<=0)b.burst=0;
    b.angle+=dt*(.71+g.stage*.036+b.phase*.08);
    b.x=Math.max(1050+52*Math.sin(t*1.6),1450-t*305);
    b.y=357+(165+g.stage*4)*Math.sin(b.angle);
    if([1,5,8,9].includes(g.stage)) b.x-=260*Math.pow(Math.max(0,Math.sin(t*1.2-2)),5);
    b.fire-=dt;
    if(b.fire<=0)attack(g,b);
  }
  function hurt(g) {
    const p=g.player;
    if(p.immune>0 || g.state!=='flight')return;
    p.immune=1.85;
    if(p.shield>0){p.shield--; event(g,'block',p.x,p.y); return;}
    g.chain=0;g.multiplier=1;
    p.hp--;event(g,'damage',p.x,p.y);
    if(!p.hp){g.state='lost';p.boost=0;event(g,'fallen',p.x,p.y,{color:g.hero.color});}
  }
  function hit(g,e,damage) {
    if(!e || e.hp<=0 || !inPlay(e) || g.state!=='flight')return;
    if(e.form==='relay' && damage<10){
      if(e.flash>0)return;
      damage=Math.min(1,damage);
    }
    if(e.ace){
      if(e.flash>0)return;
      damage=Math.min(3,damage);
    }
    if(e.isBoss){
      // The core can absorb a whole volley at once. Nova bypasses this armor.
      if(e.barrier>0)return;
      if(damage<16){
        damage=Math.min(damage,3-e.burst);
        if(!damage)return;
        if(!e.burst)e.recover=.18;
        e.burst+=damage;
      }
      if(e.phase<2 && e.hp-damage<=e.max*(2-e.phase)/3){
        e.phase++;e.barrier=1.15;e.fire=1.3;
        if(e.step && !e.link)e.cycle++;
        e.step=0;
        g.bullets=[];g.rays=[];
        deployRelays(g);
        // The broken armor releases a railgun for the next phase.
        g.pickups.push({key:'lance',x:e.x-105,y:e.y,age:0,homing:true});
        if(g.player.hp<=3)g.pickups.push({key:'repair',x:e.x-176,y:e.y,age:0,homing:true});
        event(g,'phase',e.x,e.y);
      }
    }
    e.hp-=damage;e.flash=.075;
    if(e.hp>0)return;
    if(e.isBoss){
      g.state='clear';g.timer=0;
      g.bonus=addScore(g,3000+1000*g.stage+g.player.hp*250);
      g.bullets=[]; g.rays=[];g.foes=[];g.shots=[];g.pickups=[];g.pulses=[];
      g.player.boost=0;
      event(g,'victory',e.x,e.y);return;
    }
    event(g,'explode',e.x,e.y);
    if(e.ace){
      g.pulses.push({x:e.x,y:e.y,age:0});
      event(g,'detonate',e.x,e.y);
    }
    if(!e.value)return;
    g.kills++;g.chain++;
    g.multiplier=Math.min(5,1+Math.floor(g.chain/6));
    const gain=addScore(g,e.value*g.multiplier);
    event(g,'points',e.x,e.y,{text:'+'+gain});
    if(e.form==='relay'){
      const key=g.player.hp<=3?'repair':e.side<0?'rapid':'seekers';
      g.pickups.push({key,x:e.x,y:e.y,age:0,homing:true});
      event(g,'unlink',e.x,e.y);
      if(g.boss.link && !g.foes.some(r=>r.form==='relay' && r.hp>0)){
        g.boss.link=null;g.boss.step=0;g.boss.fire=1;
      }
    }else if(e.form==='escort'){
      // Reward taking on the boss's escorts, even after the stage buffs expire.
      const count=++g.boss.escortsDown;
      if(count%8===0){
        const key=g.player.hp<=3?'repair':count%16===0?'seekers':'spread';
        g.pickups.push({key,x:e.x,y:e.y,age:0});
      }
    }else if(g.kills===g.nextDrop){
      let key=drops[(g.drops+g.stage*3)%drops.length];
      if(g.player.hp<=2 && g.drops%2===1)key='repair';
      g.pickups.push({key,x:e.x,y:e.y,age:0});
      g.drops++;
      g.nextDrop+=g.drops===1?7:18;
    }
  }
  function collect(g,key) {
    const p=g.player, [name,color,,seconds]=powers[key];
    if(seconds)p.buffs[key]=seconds;
    if(key==='shield')p.shield=2;
    if(key==='repair'){
      if(p.hp===HEALTH)addScore(g,500);
      p.hp=Math.min(HEALTH,p.hp+2);
    }
    if(key==='nova'){
      g.bullets=[];g.rays=[];
      for(const e of g.foes)if(e.x<W)hit(g,e,12);
      hit(g,g.boss,16);
    }
    event(g,'pickup',p.x,p.y,{name,key,color});
  }
  // Emit every weapon in the hero's local coordinates, including wingmates.
  function projectile(g,angle,x,y,vx,vy,kind,damage=1){
    const p=g.player,c=Math.cos(angle),s=Math.sin(angle);
    g.shots.push({x:p.x+x*c-y*s,y:p.y+x*s+y*c,vx:vx*c-vy*s,vy:vx*s+vy*c,
      kind,damage,passed:kind==='lance'||kind==='star'?new Set():null});
  }
  function shoot(g) {
    const p=g.player,b=p.buffs;
    const shot=(x,y,vy,kind,damage)=>projectile(g,p.angle,x,y,kind==='seeker'?470:970,vy,kind,damage);
    const cannon=b.lance?'lance':b.plasma?'plasma':'pulse';
    shot(33,0,0,cannon,b.lance?3:b.plasma?2:1);
    if(b.spread)for(const vy of [-280,-139,139,280])shot(22,0,vy,cannon);
    if(b.wing)for(const k of [-1,1])shot(-8,k*46,0,'wing');
    if(b.seekers && p.missile<=0){
      for(const k of [-1,1])shot(0,0,k*205,'seeker',4);
      p.missile=.68;
    }
    p.fire+=(b.rapid ? .064 : .128)/(g.hero.rate||1);
    event(g,'shoot',p.x+39*Math.cos(p.angle),p.y+39*Math.sin(p.angle),{kind:cannon});
  }
  function cycle(g){
    const p=g.player;
    if(g.state==='flight')p.special=(p.special+1)%specials.length;
  }
  function special(g){
    const p=g.player;
    if(g.state!=='flight'||p.charge>0)return false;
    p.charge=p.special===heroes.indexOf(g.hero)?recharge*.75:recharge;
    p.immune=Math.max(p.immune,.7);
    p.specialTime=p.charge;
    const {name,color}=specials[p.special];
    event(g,'special',p.x,p.y,{name,color});
    switch(name){
      case 'Starburst':p.rings=3;p.nextRing=0;break;
      case 'Swarm':
        for(let i=0;i<12;i++)projectile(g,p.angle+i*TAU/12,30,0,860,0,'seeker',5);
        break;
      case 'Quake':
        p.shield=Math.min(2,p.shield+1);
        g.pulses.push({x:p.x,y:p.y,age:0,emp:true});
        break;
      case 'Sunbeam':p.beam=1.8;p.nextBeam=0;break;
    }
    return true;
  }
  function specialFire(g,dt,targets){
    const p=g.player;
    p.charge=Math.max(0,p.charge-dt);
    if(p.rings && (p.nextRing-=dt)<=0){
      for(let i=0;i<32;i++)projectile(g,(i+p.rings/3)*TAU/32,23,0,810,0,'star',3);
      p.rings--;p.nextRing=.16;
    }
    if(p.beam>0){
      p.beam-=dt;
      if((p.nextBeam-=dt)>0)return;
      p.nextBeam=.095;
      const c=Math.cos(p.angle),s=Math.sin(p.angle);
      for(const e of targets){
        const x=e.x-p.x,y=e.y-p.y;
        if(x*c+y*s>=0 && Math.abs(x*s-y*c)<e.r*scale+20)hit(g,e,3);
      }
    }
  }
  function movePlayer(g,dt,keys) {
    const p=g.player;
    for(const key of Object.keys(p.buffs)){
      p.buffs[key]-=dt;
      if(p.buffs[key]<=0)delete p.buffs[key];
    }
    p.immune-=dt;p.cool-=dt;p.fire=Math.max(-dt,p.fire-dt);p.missile-=dt;
    let dx=Number(!!keys.right)-Number(!!keys.left),dy=Number(!!keys.down)-Number(!!keys.up);
    if(keys.stick){[dx,dy]=keys.stick;}
    let speed=369*(g.hero.speed||1);
    const boosting=p.boost>0;
    if(p.boost>0){[dx,dy]=p.vector;speed=1150;p.boost=p.boost<=dt+.00001?0:p.boost-dt;}
    if(dx || dy){
      const aim=Math.atan2(dy,dx);
      const turn=Math.atan2(Math.sin(aim-p.angle),Math.cos(aim-p.angle));
      // Steer through intermediate headings. Starting, reversing and boosting
      // respond immediately. Letting go holds the last heading without drift.
      const smooth=p.moving && !boosting && !keys.stick && Math.abs(turn)<Math.PI/2;
      p.angle=smooth?p.angle+clamp(turn,-dt*TAU*2,dt*TAU*2):aim;
      p.angle=Math.atan2(Math.sin(p.angle),Math.cos(p.angle));
      p.x=clamp(p.x+Math.cos(p.angle)*dt*speed,43,g.boss?1140:W-45);
      p.y=clamp(p.y+Math.sin(p.angle)*dt*speed,100,639);
    }
    p.moving=!!(dx || dy);
    if(keys.fire && p.fire<=0)shoot(g);
  }
  function near(o,e,rx,ry) {
    return ((o.x-e.x)/rx)**2+((o.y-e.y)/ry)**2<=1;
  }
  function closest(s,targets,max,skip){
    let result;
    for(const e of targets){
      if(e===skip || e.hp<=0 || !inPlay(e))continue;
      const d=(s.x-e.x)**2+(s.y-e.y)**2;
      if(d<max*max){max=Math.sqrt(d);result=e;}
    }
    return result;
  }
  function resolveShots(g,dt,targets) {
    const b=g.player.buffs;
    for(const s of g.shots){
      if(s.kind==='seeker'){
        const e=closest(s,targets,1200);
        if(e){
          const a=Math.atan2(e.y-s.y,e.x-s.x);
          s.vx+=(725*Math.cos(a)-s.vx)*.23; s.vy+=(725*Math.sin(a)-s.vy)*.23;
        }
      }
      s.x+=dt*s.vx;s.y+=dt*s.vy;
      for(const e of targets){
        if(e.hp<=0 || !inPlay(e) || s.passed?.has(e) || !near(s,e,e.r*scale+10,e.r*scale*.83+6))continue;
        hit(g,e,s.damage);event(g,'impact',s.x,s.y);
        if(b.arc){
          const other=closest(e,targets,320,e);
          if(other){hit(g,other,2);event(g,'arc',e.x,e.y,{tx:other.x,ty:other.y});}
        }
        if(b.plasma){
          for(const other of targets)if(e!==other && near(s,other,98,98))hit(g,other,2);
          event(g,'plasma',s.x,s.y);
        }
        if(!s.passed){s.done=true;break;}
        s.passed.add(e);
      }
    }
    g.shots=g.shots.filter(s=>!s.done && s.x<W+28 && s.x>-10 && s.y>0 && s.y<H);
  }
  function shockwaves(g,dt){
    for(const pulse of g.pulses){
      pulse.age+=dt;
      pulse.r=(pulse.emp?680:359)*(1-(1-clamp(pulse.age/.46,0,1))**2);
      for(const e of g.foes){
        if((pulse.emp||!e.ace) && near(pulse,e,pulse.r,pulse.r))hit(g,e,12);
      }
      if(pulse.emp && !pulse.hit && g.boss && near(pulse,g.boss,pulse.r+98,pulse.r+98)){
        hit(g,g.boss,12);pulse.hit=true;
      }
      g.bullets=g.bullets.filter(b=>!near(pulse,b,pulse.r,pulse.r));
    }
    g.pulses=g.pulses.filter(p=>p.age<.46);
  }
  function step(g,keys={}) {
    const dt=STEP;
    if(g.state==='lost'){g.timer+=dt;return;}
    g.time+=dt;
    const p=g.player;
    if(g.state==='clear'){
      g.timer+=dt;
      if(g.timer>=exit.jump && g.timer-dt<exit.jump)event(g,'jump');
      return;
    }
    movePlayer(g,dt,keys);
    const delta=p.buffs.freeze ? dt*.48 : dt;
    g.world+=delta;
    if(g.time>=g.next && !g.boss){
      if(g.wave<g.spec.plan.length)spawn(g);
      else enterBoss(g);
    }
    if(g.boss)moveBoss(g,delta);
    for(const e of g.foes){
      const before=e.age;
      // Time Slip slows enemies on the field without delaying later waves.
      e.age+=e.age<0 ? dt : delta;
      if(e.age<0)continue;
      if(e.wing && e.i===0 && before<=0 && e.age>0)event(g,'arrival',W,360,{form:e.form});
      position(e,g.boss); e.flash-=dt;e.fire-=delta;
      if(e.fire<=0){fireEnemy(g,e);e.fire=e.wing||e.form==='raid'?Infinity:2.75-g.stage*.075;}
    }
    const targets=g.boss?[...g.foes,g.boss]:g.foes;
    specialFire(g,dt,targets);
    resolveShots(g,dt,targets);
    if(g.state!=='flight')return;
    if(g.pulses.length)shockwaves(g,dt);
    if(g.state!=='flight')return;
    for(const e of targets){
      if(e.hp<=0 || !inPlay(e) || !near(p,e,(e.r+13)*scale,(e.r*.78+7)*scale))continue;
      if(!e.isBoss && p.boost>0)hit(g,e,10);
      else if(!e.isBoss && p.immune<=0){hurt(g);e.hp=0;event(g,'explode',e.x,e.y);}
      else if(e.isBoss)hurt(g);
    }
    g.foes=g.foes.filter(e=>e.hp>0 && e.x>-60 &&
      (e.form!=='raid' || e.age<0 || (e.x<W+60 && e.y>25 && e.y<710)));
    g.bullets=g.bullets.filter(s=>{
      s.x+=s.vx*delta;s.y+=s.vy*delta;
      if(near(p,s,(s.r+12)*scale,(s.r+7)*scale)){hurt(g);return false;}
      return s.x>-16 && s.x<W+30 && s.y>48 && s.y<687;
    });
    g.rays=g.rays.filter(r=>{
      r.time+=delta;
      if(r.time>.96 && Math.abs(p.y-r.y)<r.width/2+6)hurt(g);
      return r.time<1.31;
    });
    if(g.state!=='flight')return;
    // A nova can release more capsules. Process those on the next tick.
    const active=g.pickups;g.pickups=[];
    for(const item of active){
      item.age+=dt;
      const d=Math.hypot(p.x-item.x,p.y-item.y);
      if(d<43){collect(g,item.key);if(g.state!=='flight')return;continue;}
      if(item.homing || p.buffs.magnet || d<145){
        item.x+=(p.x-item.x)/d*612*dt;item.y+=(p.y-item.y)/d*612*dt;
      } else {item.x-=dt*172;item.y+=dt*40*Math.cos(item.age*3);}
      if(item.x>-25)g.pickups.push(item);
    }
  }
  const exit={jump:1.8, arrival:2.45, end:3.2};
  return {create,step,press,boost,controls,cycle,special,specials,recharge,collect,addScore,position,powers,heroes,exit,scale,HEALTH,W,H,STEP,clamp,entrance};
})();
if(typeof module!=='undefined')module.exports=Rift;
