// Y is height above a continuous floor. The camera never affects collisions.
const Night=((H)=>{
  const {rooms,clamp,weapons}=H,dt=1/120, pi=Math.PI;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const approach=(a,b,d)=>a+clamp(b-a,-d,d);
  const toward=(a,b)=>Math.sign(b-a)||1;
  const fresh=()=>({room:0,weapon:0,owned:[],time:0,falls:0,finished:false});
  const body=p=>({x:p.x,y:p.y+(p.duck?15:37)});
  const at=(r,q)=>r.w*(r.side>0?q:1-q);
  const approachExit=(r,x)=>(r.exit-x)*r.side;
  const kinds={
    // size, health, pace, seconds of warning, rest after an attack
    tailor:[106,45,86,.61,1.24],horse:[76,36,106,.58,1.15],censer:[84,35,47,.75,2],
    cage:[114,61,60,.85,1.63],glass:[111,58,92,.63,1.2],moth:[85,31,96,.65,1.54],
    iron:[128,78,49,.91,1.71],wolf:[91,54,130,.51,1.1],widow:[126,65,57,.92,1.68]
  };
  function enter(save,send=()=>{},mercy=false){
    const r=rooms[save.room],{waves,traps}=H.layout(r),max=mercy?12:7;
    const p={x:r.entry,y:0,vx:0,vy:0,face:r.side,hp:max,max,ground:true,walk:0,duck:false,
      swing:0,cool:0,combo:0,reset:0,dash:0,recover:0,immune:.86,jump:0,air:r.chapter>0,
      plunge:false,bind:0,pull:0,stun:0,mend:0,after:[],trail:0,buffer:0};
    const g={save,r,room:r,p,send,mercy,waves,traps,time:0,foes:[],shots:[],fx:[],trace:[],hearts:[],
      wave:0,next:0,clear:false,exit:false,dead:false,echo:null,warning:[],freeze:0,shake:0,
      toast:'',toastTime:0,alarm:false,phrase:0,pulse:0,curse:3.25,verse:0};
    const offer=H.gifts[r.i]??(r.col===0?Object.entries(H.gifts)
      .find(([i,id])=>Number(i)<r.i&&!save.owned.includes(id))?.[1]:undefined);
    if(offer!==undefined&&!save.owned.includes(offer))g.gift={x:r.entry+110*r.side,y:27,id:offer};
    stage(g);
    return g;
  }
  function stage(g){
    const {r}=g;
    if(r.type==='z'){
      const hp=686+61*r.chapter;
      g.boss={kind:'keeper',hp,max:hp,x:at(r,.71),y:110,size:192,face:-r.side,flash:0,
        beat:1.25,phase:0,action:0,charge:0,part:0,guard:false,wind:0,vx:0,dest:0,stun:0};
    }
    if(r.type==='l')g.spirit={x:r.entry,y:42,stopped:true};
    if(r.type==='b'){
      g.casket={kind:'coffin',x:at(r,.62),y:31,hp:2,max:2,flash:0};
    }
    if('kcp'.includes(r.type)){
      const chase=r.type==='p', count=chase?1:r.type==='k'?2:3;
      for(let i=0;i<count;i++)heart(g,(i+1)/(count+1),i,chase);
    }
    if(r.type!=='n')spawnWave(g);
    if(r.hunter){
      const e=g.hunter=g.foes[0];
      e.hp=e.max=338+25*r.chapter;
      e.size*=1.22;e.crowned=true;
      if(!['censer','moth'].includes(e.kind))e.y=e.base=e.size*.46;
    }
  }
  function peel(g){
    const {r,p}=g,[script,msg]=r.memory;
    const scene={...r,memory:null,script,type:script[0],ruined:!r.ruined};
    if(!scene.chapter&&scene.art===1)scene.art=0;
    Object.assign(g,H.layout(scene),{r:scene,wave:0,next:0,foes:[],shots:[],warning:[],hearts:[],
      trace:[],echo:null,peel:1,verse:0,curse:3.25});
    p.hp=Math.min(p.max,p.hp+3);p.immune=1.56;
    stage(g);
    for(const f of g.foes)f.spawn=.67;
    g.send('veil');flash(g,msg);
  }
  function heart(g,x,j,chase=false){
    const hp=chase?54:21+2*g.r.chapter;
    const y=chase?137:120+(j+g.r.i)%2*58;
    g.hearts.push({kind:'lock',x:at(g.r,x),y,base:y,hp,max:hp,phase:j*2.4,flash:0,
      escape:0,chase,to:at(g.r,x),cool:2+j,home:at(g.r,x)});
  }
  function spawnWave(g,group=g.waves[g.wave]){
    if(!group)return;
    const {r}=g;
    g.wave++;g.next=0;
    group.forEach((symbol,j)=>{
      const kind=H.forms[symbol.toLowerCase()], [size,hp]=kinds[kind];
      const marked=j===0&&'hk'.includes(r.type);
      const elite=marked||symbol===symbol.toUpperCase();
      const max=r.i===0?17:Math.round(hp*(1+r.chapter*.055)*(elite?1.84:1));
      const q=group.length===1?.69:.35+.48*j/(group.length-1);
      let x=at(r,q);
      if(g.wave>1&&Math.abs(x-g.p.x)<95)x=clamp(x+(g.p.x<r.w/2?148:-148),65,r.w-65);
      const tall=size*(elite?1.2:1);
      const y=kind==='censer'?125:kind==='moth'?155:tall*.46;
      g.foes.push({kind,x,y,hp:max,max,base:y,size:tall,marked,elite,phase:g.wave*2+j*1.74,
        face:toward(x,g.p.x),vx:0,wind:0,stun:0,charge:0,flash:0,action:0,spawn:g.wave>1?.62:0,
        cool:r.i===0?1.7:1.1+j*.58,lock:r.i===0});
    });
    if(g.wave>1)g.send('veil');
  }
  function flash(g,msg){g.toast=msg;g.toastTime=2.7}
  function sparks(g,e,col='#fed9ab',n=10){
    for(let j=0;j<n;j++){
      const a=j/n*2*pi,v=55+Math.random()*165;
      g.fx.push({x:e.x,y:e.y,vx:v*Math.sin(a),vy:52+v*Math.cos(a),life:.16+.32*Math.random(),col});
    }
  }
  function hurt(g,x){
    const p=g.p;
    if(g.dead||g.clear||p.immune>0||p.dash>0||p.pull>0)return;
    if(p.hp===1&&g.r.chapter===6&&!p.rescued){
      p.rescued=true;p.hp+=3;flash(g,'Edwin opens his hand.');g.send('bell');
    }
    p.hp--;p.immune=g.mercy?2.55:1.35;p.stun=.11;p.plunge=false;
    p.vx=toward(x,p.x)*178;p.vy=163;g.shake=.16;
    sparks(g,body(p),'#ee233d',14);g.send('hurt',x);
    if(!p.hp){g.dead=true;g.save.falls++;g.send('death')}
  }
  function stagger(g,e,damage,mode){
    if(e.hp<=0||e.spawn>0)return;
    const {p,r}=g;
    if(e.crowned&&g.hearts.length||e.guard||e.marked&&r.type==='k'&&g.hearts.some(a=>a.hp>0))return;
    if(e.kind==='coffin'&&mode!=='plunge')return;
    const heavy=mode==='plunge'||mode==='parry'||mode==='finish'||mode==='hammer';
    // A raised axe turns frontal cuts. Dodge behind it, finish a combo or plunge.
    if(e.kind==='iron'&&e.wind>0&&!heavy&&(p.x-e.x)*e.face>0){
      sparks(g,e,'#e4cc89',4);g.send('parry',e.x);return;
    }
    if(e.chase&&e.escape>0)return;
    e.hp-=damage;e.flash=.105;
    if(e.chase&&e.hp>0){
      e.to=e.x<r.w*.5?r.w*.84:r.w*.16;
      e.escape=.72;e.base=e.base>115?95:168;
    }
    if(e.elite&&e.hp>0){
      e.pressure=(e.pressure||0)+damage;
      // A relentless frontal assault lets the elite read the next swing.
      // Plunges and timed counters still break its stance.
      if(mode==='plunge'||mode==='parry')e.pressure=0;
      if(e.pressure>=37&&!e.charge){
        e.pressure=0;e.stun=e.wind=0;e.cool=.25;e.retreat=.31;
        e.away=e.x<r.w*.28?1:e.x>r.w*.72?-1:toward(p.x,e.x);
        sparks(g,e,'#a6d6e7',9);
      }
    }
    if(heavy&&!e.retreat&&(!e.elite||mode!=='hammer'||!e.charge)
      &&e.kind!=='keeper'&&e.kind!=='lock'&&e.kind!=='coffin'){
      e.stun=.35;e.charge=0;e.wind=0;e.cool=Math.max(.46,e.cool);
      e.vx=toward(p.x,e.x)*205;
    }
    if(e===g.boss&&e.part<2&&e.hp<=e.max*(2-e.part)/3){
      e.hp=Math.ceil(e.max*(2-e.part)/3);e.part++;e.guard=true;e.wind=e.charge=0;
      g.shots=[];g.warning=[];g.send('veil');g.curse=3;
      if(e.part===1){
        if(r.chapter===1||r.chapter===6)heart(g,.57,0,true);
        else{
          heart(g,.26,0);heart(g,.74,1);
          if(r.chapter===2||r.chapter===4)heart(g,.5,2);
        }
      }else spawnWave(g,[...H.bodyguards[r.chapter]]);
    }
    if(e.crowned&&e.hp<e.max/2&&!e.enraged){
      e.enraged=true;g.curse=.36;
      warn(g,e.x,0,true);
      if(r.chapter%2===1)heart(g,.5,1);
      else spawnWave(g,[...['hn','','cc','','nw','','sg'][r.chapter]]);
      g.send('veil');
    }
    const kill=e.hp<=0;
    if(kill||heavy)g.shake=Math.max(g.shake,kill?.112:.055);
    if(mode!=='knife')g.freeze=Math.max(g.freeze,kill?.065:heavy?.043:.022);
    g.send(kill?'break':'hit',e.x);
    sparks(g,e,kill?'#e33347':'#fff1c0',kill?24:heavy?12:6);
    p.mend+=kill?3:mode==='parry'&&r.chapter>=3?5:1;
    if(p.mend>=14){
      p.mend=0;
      if(p.hp<p.max){p.hp++;sparks(g,body(p),'#a9e4e1',14);g.send('pick',p.x)}
    }
  }
  function targets(g){
    return [...g.foes,...g.hearts,g.boss,g.casket].filter(e=>e&&e.hp>0&&!e.spawn&&!e.guard&&!e.escape
      &&!(e.crowned&&g.hearts.length)&&!(e.marked&&g.r.type==='k'&&g.hearts.some(a=>a.hp>0)));
  }
  function aim(g,range,front){
    const {p}=g,b=body(p);
    return targets(g).filter(e=>e.kind!=='coffin'&&(!front||(e.x-p.x)*p.face>-22)&&dist(b,e)<=range)
      .sort((a,c)=>Number(c.kind==='lock')-Number(a.kind==='lock')||dist(a,b)-dist(c,b))[0];
  }
  function bolt(g,x,y,a,v,kind='needle',power=0){
    g.shots.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:power?.57:6,kind,power});
  }
  function attack(g){
    const {save,p}=g,id=save.weapon,w=weapons[id],a=body(p);
    if(!save.owned.length||p.cool>0||p.plunge||p.dash||p.pull)return;
    p.combo=p.reset>0?p.combo%3+1:1;p.reset=.74;
    const end=p.combo===3;
    p.cool=w.delay+(end?.085:0);p.swing=.195;p.strikeDir=p.face;p.buffer=0;
    g.send('attack',p.x);
    if(id===1){
      const e=aim(g,w.reach,true);
      const angle=e?Math.atan2(e.y-a.y,e.x-a.x):p.face>0?0:pi;
      bolt(g,a.x,a.y,angle,730,'knife',end?7:w.damage);
    }else{
      if(end&&p.ground)p.vx=370*p.face;
      for(const e of targets(g)){
        const dx=(e.x-p.x)*p.face, reach=w.reach+(e.size||30)*.25+(end?20:0);
        if((dx>-22||id===2)&&Math.abs(dx)<reach&&Math.abs(e.y-a.y)<56+(e.size||20)*.25){
          stagger(g,e,w.damage+(end?4:0),id===3?'hammer':end?'finish':'cut');
        }
      }
    }
  }
  function move(g,k){
    const {p,r}=g,dir=Number(!!k.right)-Number(!!k.left);
    for(const key of ['cool','swing','dash','recover','immune','jump','reset','bind','pull','stun','buffer'])
      p[key]=Math.max(0,p[key]-dt);
    if(k.pressJump)p.jump=.13;
    if(k.attack)p.buffer=.115;
    if(dir&&!p.dash&&!p.pull)p.face=dir;
    if(!p.stun){
      if(k.dash&&!p.recover&&!p.pull){
        p.dash=.168;p.recover=r.chapter>=4?.51:.66;p.plunge=false;p.vy=0;g.send('dash',p.x);
      }
      if(k.use&&!p.bind&&!p.dash){
        const e=aim(g,505,true)||aim(g,505,false);
        if(e){
          p.hook=e;p.face=toward(p.x,e.x);p.pull=.235;p.bind=r.chapter>=5?1.12:1.42;p.plunge=false;
          p.start={x:p.x,y:p.y};p.vy=0;g.send('thread',p.x);
        }
      }
      if(p.jump&&(p.ground||p.air)&&!p.dash&&!p.pull){
        if(!p.ground){p.air=false;sparks(g,p,'#bde8eb',6)}
        p.vy=691;p.jump=0;p.ground=false;p.plunge=false;g.send('jump',p.x);
      }
      if(k.dive&&!p.ground&&!p.dash&&!p.pull&&!p.plunge){
        p.plunge=true;p.vy=-980;p.swing=0;g.send('dash',p.x);
      }
    }
    p.duck=!!k.down&&p.ground&&!p.dash&&!p.pull;
    if(p.pull>0){
      const u=1-p.pull/.235;
      p.x=p.start.x+(p.hook.x-p.face*61-p.start.x)*u;
      p.y=Math.max(0,p.start.y+(p.hook.y-p.start.y-18)*u+Math.sin(u*pi)*35);
      p.ground=false;p.vx=0;
      if(p.pull<=dt){
        p.immune=Math.max(p.immune,.23);p.cool=0;p.vy=128;
        stagger(g,p.hook,7,'pull');p.air=r.chapter>0;
      }
    }else{
      if(!p.stun){
        if(p.dash){p.vx=950*p.face;p.vy=0}
        else{
          const speed=p.duck?125:p.plunge?148:276;
          p.vx=approach(clamp(p.vx,-310,310),dir*speed,(dir?3000:3540)*dt);
          p.vy=Math.max(-990,p.vy-(p.vy>0&&!k.jump?3650:1640)*dt);
        }
      }else p.vy-=1640*dt;
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      if(p.y>r.h-82){p.y=r.h-82;p.vy=0}
      if(p.plunge){
        const victims=targets(g).filter(e=>Math.abs(e.x-p.x)<54+(e.size||10)*.26&&Math.abs(p.y-e.y)<36+(.28*(e.size||0)));
        if(victims.length){
          // Impact carries through a guard standing on the lid.
          const lid=g.casket;
          if(lid?.hp>0&&!victims.includes(lid)&&Math.abs(p.x-lid.x)<55&&p.y<139)victims.push(lid);
          for(const e of victims)stagger(g,e,e.kind==='coffin'?1:15,'plunge');
          p.vy=570;p.plunge=false;p.air=r.chapter>0;p.recover=p.cool=0;
          p.immune=Math.max(.28,p.immune);g.send('parry',p.x);
        }
      }
      if(p.y<=0){
        if(!p.ground&&p.vy<-225){g.send('land',p.x);sparks(g,p,'#bcc6d0',p.plunge?13:4)}
        if(p.plunge)g.pulse=.26;
        p.y=p.vy=0;p.plunge=false;p.ground=true;p.air=r.chapter>0;
        const was=p.walk;
        p.walk+=Math.abs(p.vx)*dt*.043;
        if(!p.dash&&Math.floor(p.walk/pi)!==Math.floor(was/pi))g.send('step',p.x);
      }else p.ground=false;
    }
    p.x=clamp(p.x,16,r.w-16);
    if(p.dash||p.pull||p.plunge){
      if((p.trail++%3)===0)p.after.push({x:p.x,y:p.y,face:p.face,walk:p.walk,life:.18});
    }
    if(p.buffer&&!p.stun)attack(g);
  }
  function warn(g,x,y,vertical,duration=.94){
    g.warning.push({x,y,vertical,life:duration,duration});g.send('whisper',x);
  }
  const angleTo=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  function spray(g,e,angle,count,speed,spread){
    for(let i=0;i<count;i++)bolt(g,e.x,e.y,angle+(i-(count-1)/2)*spread,speed);
    g.send('spit',e.x);
  }
  function shock(g,x){
    for(const dir of [-1,1])bolt(g,x,15,dir>0?0:pi,286,'wave');
    g.send('thud',x);g.shake=.11;
  }
  function enemies(g){
    const {p,r,time:t}=g,b=body(p);
    for(const f of g.foes){
      const [_,__,pace,tell,rest]=kinds[f.kind],dx=p.x-f.x,d=Math.abs(dx),a=t+f.phase;
      const fly=['censer','moth','widow'].includes(f.kind);
      if(f.hp<=0)continue;
      if(f.spawn>0){f.spawn=Math.max(0,f.spawn-dt);continue}
      if(f.lock){if(!g.save.owned.length)continue;f.lock=false}
      f.flash=Math.max(0,f.flash-dt);
      if(f.retreat){
        f.retreat=Math.max(0,f.retreat-dt);
        f.x=clamp(f.x+f.away*dt*749,42,r.w-42);
        f.y=f.base+Math.sin(f.retreat/.31*pi)*39;
        continue;
      }
      if(f.stun>0){
        f.stun-=dt;f.y=approach(f.y,f.base,396*dt);f.x=clamp(f.x+f.vx*dt,40,r.w-40);f.vx*=.95;continue;
      }
      if(f.charge>0){
        f.charge=Math.max(0,f.charge-dt);
        const u=1-f.charge/f.span;
        f.x=f.from+(f.to-f.from)*u;
        if(f.kind==='horse'||f.kind==='wolf')f.y=f.base+Math.sin(u*pi)*(f.kind==='horse'?94:40);
        if(f.kind==='moth')f.y=f.base-119*Math.sin(u*pi);
        if(f.kind==='iron'||f.kind==='cage')f.y=f.base+70*Math.sin(u*pi);
        if(!f.charge){
          f.y=f.base;
          if(f.kind==='iron'||f.kind==='cage')shock(g,f.x);
          else if(f.kind==='glass')warn(g,f.from,27,true,.73);
        }
        if(Math.abs(f.x-b.x)<f.size*.36+13&&Math.abs(f.y-b.y)<f.size*.37+(p.duck?9:21)){
          if(p.swing>.13&&p.strikeDir===-f.face&&f.kind!=='iron'){
            stagger(g,f,11,'parry');g.send('parry',p.x);
          }else hurt(g,f.x);
        }
      }else if(f.wind>0){
        f.wind=Math.max(0,f.wind-dt);
        if(!f.wind){
          f.action++;
          if(f.kind==='censer')spray(g,f,angleTo(f,b),f.elite?5:3,209,.22);
          else if(f.kind==='widow'){
            warn(g,p.x,0,true);if(f.action%2===0)warn(g,f.x,b.y,false,1.12);
          }else{
            f.from=f.x;f.to=clamp(f.target+f.face*(fly?47:26),45,r.w-45);
            f.span=f.kind==='horse'||f.kind==='iron'?.54:f.kind==='moth'?.63:.37;
            f.charge=f.span;g.send('lunge',f.x);
          }
          f.cool=rest*(f.elite?.78:1)+.27*Math.sin(f.action*4+f.phase);
        }
      }else{
        f.cool-=dt;
        f.face=toward(f.x,p.x);
        const desired=fly?214:f.kind==='iron'?105:89;
        const stride=Math.sign(d-desired)*Math.min(Math.abs(d-desired)*2,pace);
        f.x=clamp(f.x+f.face*stride*dt,40,r.w-40);
        if(fly)f.y=f.base+Math.sin(a*2.2)*25;
        if(f.cool<=0&&(fly||d<412)){
          f.wind=tell;f.target=p.x;f.tell=tell;
          g.send('whisper',f.x);
        }
      }
    }
  }
  // The keepers conduct different patterns. A change of phase tears off
  // the armour and sends the player after its supports.
  const scores=[
    ['pounce','pins','pounce','rake'],['rain','pins','tide','rain'],
    ['strings','pins','strings','rain'],['tide','pounce','rake','tide'],
    ['rake','strings','pounce','pins'],['rain','tide','pounce','strings'],
    ['pounce','strings','rake','tide','pins','rain']
  ];
  function keeper(g){
    const e=g.boss,{p,r}=g;
    if(!e||e.hp<=0)return;
    e.flash=Math.max(0,e.flash-dt);
    if(e.guard){
      e.y=approach(e.y,r.h*.61,145*dt);
      if(!g.hearts.length&&!g.foes.length){
        e.guard=false;e.beat=1.34;g.send('veil');
      }
      return;
    }
    const b=body(p);
    if(e.charge>0){
      e.charge=Math.max(0,e.charge-dt);
      const u=1-e.charge/.68;
      e.x=e.from+(e.to-e.from)*u;
      e.y=99+102*Math.sin(u*pi);
      if(Math.abs(e.x-p.x)<66&&Math.abs(e.y-b.y)<90)hurt(g,e.x);
      if(!e.charge)shock(g,e.x);
    }else if(e.wind>0){
      e.wind=Math.max(0,e.wind-dt);
      if(e.wind>0)return;
      const n=e.part;
      switch(e.pattern){
        case 'pounce':
          e.from=e.x;e.to=clamp(e.target+e.face*89,76,r.w-76);
          e.charge=.68;g.send('lunge',e.x);break;
        case 'pins':spray(g,e,angleTo(e,b),5+n*2,209+n*20,.245);break;
        case 'tide':
          shock(g,e.x);warn(g,0,119,false,1.2);break;
        case 'rake':
          for(let i=-1;i<2;i++)warn(g,p.x+i*154,0,true,.78+Math.abs(i)*.34);
          break;
        case 'strings':
          for(let i=0;i<=n+1;i++)warn(g,0,25+i*94,false,1+i*.15);
          break;
        case 'rain':
          for(let i=-3;i<4;i++)bolt(g,p.x+i*116,r.h,-pi/2,195+27*(i+3));
          g.send('spit',e.x);break;
      }
      e.beat=1.62-.27*n;
    }else{
      e.face=toward(e.x,p.x);
      e.x=approach(e.x,at(r,.5+Math.cos(e.action*2.3)*.28),94*dt);
      e.y=approach(e.y,116+44*Math.sin(2*g.time),138*dt);
      e.beat-=dt;
      if(e.beat<=0){
        const list=scores[r.chapter];
        e.pattern=list[e.action++%list.length];e.tell=e.wind=.73;e.target=p.x;
        g.send('whisper',e.x);
      }
    }
  }
  function projectiles(g){
    const p=g.p,b=body(p);
    for(const a of g.warning){
      a.life-=dt;
      if(a.life<=0&&a.life>-dt){g.send('lunge',a.x);g.shake=.08}
      if(a.life<=0&&(a.vertical?Math.abs(a.x-b.x)<26:Math.abs(a.y-b.y)<(p.duck?19:37)))hurt(g,a.x);
    }
    g.warning=g.warning.filter(a=>a.life>-.155);
    for(const s of g.shots){
      s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
      if(s.power){
        for(const e of targets(g)){
          if(e.kind==='coffin'||dist(e,s)>10+(e.size||25)*.39)continue;
          stagger(g,e,s.power,'knife');s.life=0;break;
        }
      }else if(p.swing>0&&s.kind!=='wave'&&dist(b,s)<86&&(s.x-p.x)*p.strikeDir>-11){
        const e=aim(g,1000,true)||aim(g,1000,false),a=e?angleTo(s,e):Math.atan2(-s.vy,-s.vx);
        s.vx=Math.cos(a)*538;s.vy=Math.sin(a)*538;s.power=g.r.chapter>=2?22:12;s.life=1.65;
        sparks(g,s);g.send('parry',s.x);
      }else if(Math.abs(b.x-s.x)<19&&Math.abs(b.y-s.y)<(p.duck?21:37)){
        hurt(g,s.x);s.life=0;
      }
    }
    g.shots=g.shots.filter(a=>a.life>0&&a.x>=0&&a.x<=g.r.w&&a.y>0&&a.y<=g.r.h);
  }
  // Rendering reads the same continuously moving silhouettes as collision.
  function trapPose(a,r,time){
    const t=time+a.phase, beat=t%3;
    const z={x:a.x,y:0,high:0,soon:beat>1.24&&beat<1.9};
    switch(a.kind){
      case 'thorns':z.high=35;break;
      case 'teeth':z.high=clamp(Math.min(beat-1.9,3-beat)*11,0,1)*64;break;
      case 'furnace':z.high=clamp(Math.min(beat-1.9,3-beat)*8,0,1)*187;break;
      case 'hooks':z.high=clamp(Math.min(beat-1.9,3-beat)*(beat<2.3?4:1.6),0,1)*(r.h-12);break;
      case 'razor':z.y=53;break;
      case 'pendulum':{
        const angle=.45*Math.sin(t*2.52);
        z.x+=Math.sin(angle)*(r.h-46);z.y=r.h-Math.cos(angle)*(r.h-46);break;
      }
      case 'mill':z.x+=Math.sin(t*1.96)*r.w*.255;z.y=31;break;
    }
    return z;
  }
  function hazards(g,old){
    const {p,r}=g;
    for(const a of g.traps){
      const z=trapPose(a,r,g.time),d=Math.abs(z.x-p.x),b=body(p);
      if(a.kind==='curtain'){
        if(d<=16&&!p.dash&&!p.pull){p.x=z.x+17*toward(z.x,old);hurt(g,z.x)}
      }else if(a.kind==='razor'){
        if(d<63&&Math.abs(b.y-z.y)<(p.duck?20:38))hurt(g,z.x);
      }else if(a.kind==='hooks'){
        if(d<39&&p.y+(p.duck?27:70)>r.h-54-z.high)hurt(g,z.x);
      }else if(a.kind==='pendulum'||a.kind==='mill'){
        if(dist(z,b)<(p.duck?43:54))hurt(g,z.x);
      }else if(d<49&&p.y<z.high)hurt(g,z.x);
    }
    if(r.type==='m'){
      g.trace.push({x:p.x,y:p.y,face:p.face,vx:p.vx,walk:p.walk,ground:p.ground,
        duck:p.duck,swing:p.swing,combo:p.combo,plunge:p.plunge,strikeDir:p.strikeDir});
      if(g.trace.length>180){
        const q=g.echo=g.trace.shift(),dx=(p.x-q.x)*q.strikeDir;
        if(q.swing>.06&&dx>=-18&&dx<124&&Math.abs(q.y-p.y)<65||q.plunge&&dist(q,p)<52)hurt(g,q.x);
      }
    }
  }
  function curse(g){
    const {r,p}=g;
    const e=g.boss||g.hunter;
    if(!e||e.hp<=0||e.guard||g.boss&&e.part<2)return;
    g.curse-=dt;
    if(g.curse>0)return;
    g.curse=e.enraged?3.1:4.38;
    const turn=g.verse++%2;
    switch(r.chapter){
      case 0: // a loose seam sews up the floor, one stitch after another
        for(let i=-2;i<3;i++)warn(g,p.x+i*80,0,true,1.23+i*(turn?.19:-.19));
        break;
      case 1: // broadsides fired from opposite ends of the library
        for(let i=0;i<6;i++)bolt(g,i%2?r.w:0,29+33*i,i%2?pi:0,165+i*15);
        g.send('spit',e.x);break;
      case 2: // two staves, a safe interval in the middle
        warn(g,0,turn?38:115,false,.88);warn(g,0,turn?198:275,false,.88);break;
      case 3: // the hammer of the clock
        shock(g,e.x);warn(g,p.x,0,true,1.38);break;
      case 4: // brambles grow in the player's wake
        for(let i=0;i<4;i++)warn(g,p.x-p.face*i*89,0,true,.87+i*.14);
        break;
      case 5: // a barrage of falling antlers
        for(let i=0;i<10;i++)bolt(g,r.w*(i+.5)/10,r.h,-pi/2,164+(i%3)*60);
        g.send('spit',e.x);break;
      case 6:
        warn(g,p.x,0,true);warn(g,0,p.y+37,false,1.24);
        spray(g,e,angleTo(e,body(p)),3,180,.49);break;
    }
  }
  function unseal(g,symbol,x){
    const {r}=g;
    spawnWave(g,[symbol]);
    const e=g.foes.at(-1);
    e.x=x;e.marked=true;e.hp=e.max=164+13*r.chapter;
    g.released=e;
    if(r.type==='m'){e.twin=true;e.size=97;e.y=e.base=44}
    g.send('veil');
  }
  function threads(g){
    for(const a of g.hearts){
      a.flash=Math.max(0,a.flash-dt);
      if(a.escape>0){
        a.x+=(a.to-a.x)*Math.min(1,dt/a.escape);
        a.escape=Math.max(0,a.escape-dt);
      }
      a.y=a.base+Math.sin(g.time*2.75+a.phase)*16+Math.sin(a.escape/.72*pi)*85;
      if(g.r.type==='c'&&(a.cool-=dt)<=0){
        warn(g,a.x,0,true);a.cool=3.46;
      }
    }
  }
  function canExit(g){
    return g.clear||'rq'.includes(g.r.type)||g.r.type==='n'&&!g.alarm;
  }
  function encounter(g){
    const {r,p}=g;
    g.foes=g.foes.filter(e=>e.hp>0);
    g.hearts=g.hearts.filter(e=>e.hp>0);
    let done=false;
    switch(r.type){
      case 'r':case 'q':return;
      case 'n':
        if(!g.alarm){
          g.phrase=clamp(g.phrase+dt*(!p.duck&&(Math.abs(p.vx)>30||!p.ground||p.swing>0)?1:-.48),0,.6);
          if(g.phrase<.599)return;
          g.alarm=true;g.send('veil');spawnWave(g);
        }
        done=!g.foes.length;break;
      case 'l':{
        const e=g.spirit;
        e.stopped=g.foes.length>0||Math.abs(p.x-e.x)>263;
        if(!e.stopped){
          e.x=approach(e.x,r.exit,135*dt);
          if(approachExit(r,e.x)<(1-g.wave/g.waves.length)*(r.w-90))spawnWave(g);
        }
        done=e.x===r.exit;break;
      }
      case 'h':case 'k':
        if(!g.foes.some(f=>f.marked)){
          // In a blood hunt the curse jumps into a surviving body.
          if(r.type==='h'&&r.script[1]===r.script[1].toUpperCase()&&g.foes.length){
            const f=g.foes.at(-1);
            f.marked=true;f.hp=f.max=Math.max(92,f.hp);
            g.send('whisper',f.x);
          }else done=true;
        }
        break;
      case 'p':case 'c':done=!g.hearts.length;break;
      case 'b':
        g.casket.flash=Math.max(0,g.casket.flash-dt);
        if(g.casket.hp<=0){
          if(!g.released)unseal(g,'TGMBWSB'[r.chapter],g.casket.x);
          done=g.released.hp<=0;
        }
        break;
      case 'm':
        if(!g.foes.length){
          if(!g.released)unseal(g,'S',at(r,.52));
          else done=true;
        }
        break;
      case 'z':done=g.boss.hp<=0;break;
      default:
        if(!g.foes.length){
          if(g.wave>=g.waves.length)done=true;
          else if((g.next+=dt)>.45)spawnWave(g);
        }
    }
    if(done&&!g.dead&&r.memory){peel(g);return}
    if(done){
      g.clear=true;g.foes=[];g.traps=[];g.warning=[];g.shots=[];g.echo=null;
      g.send('open',r.exit);
    }
  }
  function step(g,k={}){
    if(g.dead||g.exit)return;
    const {save,r,p}=g;
    save.time+=dt;
    if(g.freeze>0){
      g.freeze-=dt;
      if(!k.pressJump&&!k.dash&&!k.dive&&!k.use&&!k.swap)return;
    }
    g.time+=dt;
    if(g.peel)g.peel=Math.max(0,g.peel-dt);
    for(const key of ['shake','toastTime','pulse'])g[key]=Math.max(0,g[key]-dt);
    for(const e of g.fx){
      e.x+=dt*e.vx;e.y+=dt*e.vy;e.vy-=dt*480;e.life-=dt;
    }
    g.fx=g.fx.filter(e=>e.life>0);
    p.after=p.after.filter(e=>(e.life-=dt)>0);
    if(k.swap&&save.owned.length>1){
      save.weapon=save.owned[(save.owned.indexOf(save.weapon)+1)%save.owned.length];
      flash(g,weapons[save.weapon].tip);g.send('swap',p.x);
    }
    const old=p.x;
    move(g,k);
    if(g.gift&&Math.abs(p.x-g.gift.x)<36){
      const id=g.gift.id;
      save.owned.push(id);save.weapon=id;g.gift=null;
      flash(g,weapons[id].tip);sparks(g,p);g.send('pick',p.x);
    }
    if(!g.clear){
      hazards(g,old);threads(g);enemies(g);keeper(g);curse(g);projectiles(g);encounter(g);
    }
    if(!g.dead&&canExit(g)&&approachExit(r,p.x)<32&&p.y<83){g.exit=true;g.send('door',r.exit)}
  }
  function objective(g){
    const r=g.r;
    if(g.clear)return r.type==='z'?'Follow the freed thread':r.col===5?'Climb to the next floor':'Through the open door';
    if(g.hunter?.hp>0)return g.hearts.length?'Sever the hunter’s bond':r.hunter;
    if(g.released)return r.type==='b'?'Kill what crawled out':'Break your double';
    if(g.gift)return 'Take the '+weapons[g.gift.id].name.toLowerCase();
    switch(r.type){
      case 'd':return r.i?'Silence the room':'Strike down the dress form';
      case 'r':return 'Reach the far door';
      case 'q':return 'Run the gauntlet';
      case 'a':return 'Survive the ambush  ·  '+g.wave+' / '+g.waves.length;
      case 'n':return g.alarm?'Silence what woke':'Creep beneath its gaze';
      case 'm':return 'Fight clear  ·  Evade your echo';
      case 'l':return g.foes.length?'Defend '+H.escortNames[r.chapter]+'’s shadow':'Stay close to the shadow';
      case 'h':case 'k':return g.hearts.length?'Cut the red lifelines':r.type==='h'&&r.script[1]===r.script[1].toUpperCase()?'Follow the moving mark':'Kill the marked one';
      case 'p':return 'Catch the fleeing heart';
      case 'c':return 'Sever the hanging hearts';
      case 'b':return 'Plunge onto the coffin  ·  '+g.casket.hp+' left';
      case 'z':return g.boss.guard?(g.boss.part===1?'Sever the heartstrings':'Destroy the guards'):r.act.boss;
    }
  }
  return {enter,step,dt,objective,fresh,canExit,trapPose};
})(typeof module!=='undefined'?require('./house.js'):House);
if(typeof module!=='undefined')module.exports=Night;
