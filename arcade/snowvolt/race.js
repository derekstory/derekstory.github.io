// All race distances are in metres. Simulation is independent of rendering and input devices.
const Snow = (() => {
  const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
  const riders = [
    // Name, shell, trim, hair, skin
    ['Rin','#ff3822','#ffcf10','#172357','#ffb594'],
    ['Momo','#ff428d','#54ffff','#ff83b1','#ffd1b4'],
    ['Kai','#0d302f','#25ffbf','#00878c','#e19d76'],
    ['Jett','#ff7815','#fff9e3','#312334','#a25431'],
    ['Luna','#7938df','#d6afff','#e5e9ff','#ffd2bf'],
    ['Akuma','#231834','#ff1533','#c51026','#edb199']
  ];
  const boards = [
    ['Spark','All-rounder with quick recovery after a fall.','#ffda00'],
    ['Sugar Rush','Boosts last 35% longer.','#ff4c97'],
    ['Riptide','Wider rail catch and double grind boost.','#00fdd6'],
    ['Afterburn','Higher top speed and faster acceleration.','#ff8000'],
    ['Moonshot','Rotate 25% faster. Squeeze in extra tricks.','#b189ff'],
    ['Blackout','Stronger boost with every clean landing in a streak.','#ff2341']
  ];
  // Lateral positions are fractions of the new half-width. The wider piste
  // fits three separate lines through a section, even at a banked turn.
  const width=1.4, cruise=35;
  const airtime={snow:1.22,rail:1.96,ramp:3.08};
  const reach={ramp:.265,pad:.223,rail:.202,barrier:.166};
  const courses = [
    // R ramp, G grind rail, B boost pad. Digits are lines from left (0) to right (4).
    ['Bluebird Peak','summit',33.95,'R2 G1 R3 B2 G3 R1 R2 G3 B1 R2'],
    ['Petal Pass','sakura',37.6,'G2 R3 B1 R0 G2 R4 G3 R1 B3 R2 G1 R3'],
    ['Glacier Bay','harbor',39.6,'R1 G3 G2 R0 B2 G4 R3 G1 R2 G4 B1 R0 G2 R3'],
    ['Neon Heights','city',41.2,'B3 R1 G0 R2 R4 G2 B0 R2 G3 R1 G0 R3 B4 G2 R1'],
    ['Eclipse Ridge','eclipse',43.1,'R2 G4 R1 G0 B2 R4 G2 R0 R3 G1 B3 G4 R2 G0 R3 G1 R2']
  ].map(([name,art,pace,route],id)=>{
    const sections=[];
    let d=96;
    route.split(' ').forEach(([code,line],i)=>{
      const x=(+line-2)*.365;
      const type={R:'ramp',G:'rail',B:'pad'}[code];
      const sign=Math.sign(x)||(i%2?1:-1);
      const alternate=code==='R' ? (i%2?'rail':'ramp') : (code==='G'?'pad':'rail');
      const outside=-sign*.724;
      const third=x===0?sign*.72:Math.abs(x)>.5?.04*sign:-.156*sign;
      const section=[{d,x,type,span:type==='rail'?54+id:0},
        {d,x:outside,type:alternate,span:alternate==='rail'?49:0}];
      if(i<2 && id===0 || (i+id)%4===0) {
        section.push({d,x:third,type:'pad',span:0});
      } else {
        section.push({d,x:third,type:'barrier',span:0});
      }
      sections.push(section);
      // Leave room to land a boosted jump and set up for the next feature.
      d+=code==='R'?201-id*3:code==='G'?138-id*2:112-id*2;
    });
    return {id,name,art,pace,sections,items:sections.flat(),length:d+42,route:sections.map(row=>row[0])};
  });
  const tricks={
    back:['Backflip',.59],front:['Frontflip',.58],spin:['360 Spin',.46],
    rodeo:['Rodeo',.64],cork:['Cork 720',.64],misty:['Misty',.61]
  };
  function readProgress(data) {
    const num=(n,max)=>Number.isInteger(n)?clamp(n,0,max):0;
    const wins=num(data?.wins,courses.length);
    const records=rows=>courses.map((_,i)=>{
      const b=rows?.[i];
      return {time:Number.isFinite(b?.time)&&b.time>0?b.time:0,style:num(b?.style,1e9)};
    });
    // Keep original times on file separately as the new courses are longer.
    const best=records(data?.layout===2?data.best:null);
    const classic=records(data?.layout===2?data.classic:data?.best);
    return {layout:2,wins,best,classic,rider:num(data?.rider,wins),board:num(data?.board,wins),muted:!!data?.muted};
  }
  function complete(save,race) {
    if(!race.finished || race.recorded || race.course.id>save.wins)return false;
    race.recorded=true;
    const i=race.course.id, b=save.best[i];
    if(!b.time || race.time<b.time)b.time=race.time;
    b.style=Math.max(b.style,race.score);
    if(race.won && !race.solo && i===save.wins){save.wins++;return true}
    return false;
  }
  function lineup(player,index){
    return riders.map((_,i)=>(i+index+1)%riders.length).filter(id=>id!==player).slice(0,3);
  }
  function order(s){
    return [s,...s.rivals].sort((a,b)=>{
      if(a.finishTime || b.finishTime)return (a.finishTime??Infinity)-(b.finishTime??Infinity);
      return b.dist-a.dist;
    });
  }
  function create(save,index,solo=false) {
    if(!courses[index] || index>save.wins)throw Error('Course locked');
    const rivals=solo?[]:lineup(save.rider,index).map((rider,slot)=>({
      rider,slot,x:[.305,-.592,.757][slot],dist:0,speed:[16,18,15][slot],
      air:null,rail:null,lean:0,boost:0,next:0
    }));
    return {
      course:courses[index],solo,rider:save.rider,board:save.board,rivals,
      x:solo?0:-.14,vx:0,speed:14,dist:0,time:0,
      boost:0,charge:0,streak:0,score:0,landed:0,grinds:0,falls:0,air:null,rail:null,
      crash:0,cool:0,squash:0,finished:false,events:[],lastAction:'',next:0,pending:null,fx:null,contact:null
    };
  }
  function event(s,type,text='',sub='',power=1){
    const e={type,text,sub,power,start:s.time};
    s.events.push(e);
    if(type==='boost'||type==='crash'||type==='rail')s.fx=e;
  }
  function boost(s,t,power) {
    s.boost=Math.min(5,Math.max(0,s.boost)*.55+t*(s.board===1?1.35:1));
    s.charge=power*1.2+(s.board===5?Math.min(s.streak,6)*1.8:0);
    s.speed=Math.max(s.speed,cruise+s.charge*.83);
  }
  function crash(s,reason) {
    s.crash=s.board===0?.54:.84;
    s.streak=s.charge=s.boost=0;
    s.falls++;
    s.speed=13;
    s.rail=null;
    event(s,'crash','Wipeout!',reason);
  }
  function jump(s,source) {
    s.air={t:0,duration:airtime[source],source,
      trick:null,delay:0,moves:[]};
    s.rail=null;
    event(s,'jump');
  }
  function grindOut(s,pop) {
    const n=Math.floor(s.dist-s.rail.d);
    s.rail=null;
    if(n>5){
      s.streak++;s.grinds++;
      const points=10*n*(pop?2:1);
      s.score+=points;
      boost(s,(.45+.033*n)*(s.board===2?2:1),s.board===2?19:13);
      event(s,'boost',pop?'Rail pop!':'Rail shred!',n+' m   +'+points,2);
    }
    if(pop)jump(s,'rail');
  }
  function land(s) {
    const {trick,moves,source}=s.air;
    s.air=null;
    s.cool=.36;s.squash=.25;
    if(trick && trick.t<trick.len-.055){crash(s,'Start your trick earlier');return}
    if(trick)moves.push(trick.key);
    const n=moves.length;
    if(!n){event(s,'land');return}
    s.streak++;s.landed+=n;
    const mix=new Set(moves).size;
    const points=(n*100+50*(mix-1))*n*Math.min(s.streak,5);
    s.score+=points;
    const prefix=['','', 'Double ', 'Triple ', 'Quad ', 'Penta '][n]??n+'× ';
    const label=mix>1?n+'× Combo':prefix+tricks[moves[0]][0];
    boost(s,source==='snow'?.58:1.1+n*.53+.24*(mix-1),source==='snow'?6:9+n*2.7+mix);
    event(s,'boost',label,'+'+points+'   •   '+s.streak+' streak',n);
  }
  function moveFor(action,dir){
    return dir?{back:'rodeo',front:'cork',spin:'misty'}[action]:action;
  }
  function tickAir(s,dt,action,pressed,dir) {
    const a=s.air;
    a.t+=dt;
    a.delay-=dt;
    if(a.trick) {
      a.trick.t+=dt;
      if(a.trick.t>=a.trick.len){
        a.moves.push(a.trick.key);
        a.trick=null;a.delay=.08;
      }
    }
    if(action && !a.trick && (pressed||a.delay<=0)){
      const key=moveFor(action,dir),len=tricks[key][1]*(s.board===4?.8:1);
      // Holding chains whole rotations. A fresh tap commits even on the descent.
      if(pressed || a.duration-a.t>=len-.024){
        a.trick={key,t:0,len,dir:dir||1};event(s,'spin');
      }
    }
    if(a.t>=a.duration)land(s);
  }
  function updateRival(s,r,dt) {
    if(r.finishTime)return;
    const {course,time}=s, {slot,dist}=r;
    const row=course.sections[r.next];
    const lane=(r.next+slot)%3;
    const feature=row?.[lane];
    // Riders take turns on each line. Split around a blocked lane and
    // come back together at the next jump.
    let goal=feature?.x??[.28,-.54,.65][slot];
    if(feature?.type==='barrier'){
      goal=clamp(goal+(goal<0?1:-1)*.27,-.91,.91);
    }
    if(r.rail)goal=r.rail.x;
    else if(!feature||feature.d-dist>30){
      goal+=.078*Math.sin(dist*.054+slot*4);
      for(const other of s.rivals){
        if(other===r||Math.abs(other.dist-dist)>6||Math.abs(other.x-r.x)>.21)continue;
        goal+=.17*Math.sign(r.x-other.x);
      }
    }
    r.lean=clamp((goal-r.x)*4.6,-1,1);
    r.x=clamp(r.x+dt*r.lean*(r.air?.56:1.12),-.91,.91);
    r.boost=Math.max(0,r.boost-dt);
    if(r.air){
      const a=r.air;
      a.t+=dt;
      a.trick.t=(a.t%a.trick.len);
      if(a.t>=a.duration){r.air=null;r.boost=1.78}
    }
    if(r.rail && dist>=r.rail.d+r.rail.span){r.rail=null;r.boost=1.3}
    const surge=3.1*Math.sin(time*1.39+slot*2.4)+2.2*Math.sin(time*.64+slot);
    // Chase bursts keep the pack close early on. Fade them out before the
    // finishing stretch so a breakaway or a last-minute comeback can stick.
    const pack=clamp((.82-dist/course.length)*7,0,1);
    const chase=clamp((s.dist-dist)*.53,-5,16-slot*1.4);
    const target=course.pace-slot*.88+surge+(r.boost?10:r.rail?3.6:0)+pack*(chase+3.6);
    r.speed+=(target-r.speed)*dt*2.75;
    r.dist+=r.speed*dt;
    if(feature&&r.dist>=feature.d){
      r.next++;
      if(!r.air&&Math.abs(feature.x-r.x)<reach[feature.type]){
        if(feature.type==='ramp'){
          const duration=airtime.ramp-.16*slot;
          r.air={t:0,duration,source:'ramp',trick:{t:0,len:duration/(3-slot%2),
            key:['cork','rodeo','front'][slot],dir:slot===1?-1:1}};
        }else if(feature.type==='rail')r.rail=feature;
        else if(feature.type==='pad')r.boost=1.17;
        else r.speed=16;
      }
    }
    if(r.dist>=course.length){
      r.finishTime=time-(r.dist-course.length)/r.speed;
      r.dist=course.length;
    }
  }
  function contact(s,dt,previousX){
    if(s.rail||s.air||s.crash)return;
    const touch=side=>{
      if(s.contact&&s.time-s.contact.start<.8)return;
      s.contact={side,start:s.time};
      event(s,'bump');
    };
    if(Math.abs(previousX)<.95 && Math.abs(s.x)>=.95 && Math.abs(s.vx)>.8){
      touch(Math.sign(s.x));
      s.vx=0;
    }
    for(const r of s.rivals){
      if(r.air||r.rail||r.finishTime||Math.abs(s.dist-r.dist)>1.65)continue;
      const dx=r.x-s.x;
      if(Math.abs(dx)>=.136)continue;
      const side=Math.sign(dx)||1;
      // A brush with another board makes sparks, without breaking the
      // player's combo or forcing them off the upcoming jump.
      r.x=clamp(r.x+side*Math.min(dt*2,.136-Math.abs(dx)),-.95,.95);
      touch(side);
    }
  }
  function step(s,dt,dir=0,action='') {
    if(s.finished)return;
    let pressed=action && s.lastAction!==action;
    s.lastAction=action;
    s.time+=dt;
    for(const r of s.rivals)updateRival(s,r,dt);
    for(const k of ['crash','boost','cool','squash'])s[k]=Math.max(0,s[k]-dt);
    const target=(s.board===3?38:cruise)+(s.boost?s.charge:0);
    s.speed+=((s.crash?14:target)-s.speed)*dt*(s.boost?3.8:s.speed>target?1.15:s.board===3?3:2.2);
    s.vx+=((s.crash||s.rail?0:dir*(s.air?.96:1.38))-s.vx)*dt*11;
    const previousX=s.x;
    s.x=clamp(s.x+s.vx*dt,-.95,.95);
    const travel=s.speed*dt;
    s.dist+=travel;
    if(!s.crash){
      if(s.rail){
        s.x+=(s.rail.x-s.x)*dt*16;
        if(pressed || s.dist>=s.rail.d+s.rail.span)grindOut(s,pressed);
      }
      while(s.next<s.course.items.length && s.dist>=s.course.items[s.next].d){
        const it=s.course.items[s.next++];
        if(s.air||s.rail||s.crash)continue;
        const gap=Math.abs(s.x-it.x);
        switch(it.type){
          case 'ramp':
            if(gap<reach.ramp){
              jump(s,'ramp');
              if(s.pending?.ramp===it){action=action||s.pending.key;pressed=true}
            }
            if(s.pending?.ramp===it)s.pending=null;
            break;
          case 'pad': if(gap<reach.pad){boost(s,1.55,12);event(s,'boost','Turbo!','Speed pad')}break;
          case 'rail':
            if(gap<(s.board===2?.35:reach.rail)){s.rail=it;event(s,'rail')}break;
          case 'barrier': if(gap<reach.barrier)crash(s,'Jump or steer around barriers');break;
        }
      }
      if(pressed&&!s.crash&&!s.rail&&!s.air&&!s.cool){
        // Save the trick at the foot of the kicker instead of jumping over its lip.
        const ramp=s.course.items.find(i=>i.type==='ramp'&&i.d>s.dist&&i.d-s.dist<22&&Math.abs(i.x-s.x)<reach.ramp);
        if(ramp)s.pending={key:action,ramp};
        else jump(s,'snow');
      }
      if(s.air)tickAir(s,dt,action,pressed,dir);
    }
    contact(s,dt,previousX);
    if(s.dist>=s.course.length){
      s.time-=dt*(s.dist-s.course.length)/travel;
      s.finished=true;
      s.finishTime=s.time;
      s.dist=s.course.length;
      s.place=order(s).indexOf(s)+1;
      s.won=!s.solo&&s.place===1;
    }
  }
  return {width,reach,cruise,airtime,lineup,order,courses,riders,boards,tricks,create,step,readProgress,complete,clamp};
})();
if(typeof module!=='undefined')module.exports=Snow;
