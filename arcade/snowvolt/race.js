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
  const courses = [
    // R ramp, G grind rail, B boost pad. Digits are lines from left (0) to right (4).
    ['Bluebird Peak','summit',26.7,'R2 G1 R3 B2 G3 R1 R2 G3 B1 R2'],
    ['Petal Pass','sakura',28.1,'G2 R3 B1 R0 G2 R4 G3 R1 B3 R2 G1 R3'],
    ['Glacier Bay','harbor',29.7,'R1 G3 G2 R0 B2 G4 R3 G1 R2 G4 B1 R0 G2 R3'],
    ['Neon Heights','city',31.0,'B3 R1 G0 R2 R4 G2 B0 R2 G3 R1 G0 R3 B4 G2 R1'],
    ['Eclipse Ridge','eclipse',32.4,'R2 G4 R1 G0 B2 R4 G2 R0 R3 G1 B3 G4 R2 G0 R3 G1 R2']
  ].map(([name,art,pace,route],id)=>{
    const items=[];
    let d=72;
    route.split(' ').forEach(([code,line],i)=>{
      const x=(+line-2)*.364;
      const type={R:'ramp',G:'rail',B:'pad'}[code];
      items.push({d,x,type,span:type==='rail'?37+id:0});
      // A second line keeps missed jumps interesting. Obstacles never occupy the suggested line.
      if(i && (i+id)%3===1) items.push({d,x:x>0?-.68:.68,type:code==='R'?'rail':'pad',span:code==='R'?33:0});
      else if(i>=2-id/2) {
        const other = x<-.25 ? .2 : x>.25 ? -.2 : (i%2?-.66:.66);
        items.push({d,x:other,type:'barrier',span:0});
        if(id>=2 && Math.abs(x)>.25 && i%2) items.push({d,x:x>0?-.78:.78,type:'barrier',span:0});
      }
      d+=code==='R'?119-id*3:code==='G'?88-id:68;
    });
    return {id,name,art,pace,items,length:d+32,route:items.filter((it,i)=>!i||items[i-1].d!==it.d)};
  });
  const tricks={
    back:['Backflip',.59],front:['Frontflip',.58],spin:['360 Spin',.46],
    rodeo:['Rodeo',.64],cork:['Cork 720',.64],misty:['Misty',.61]
  };
  function readProgress(data) {
    const num=(n,max)=>Number.isInteger(n)?clamp(n,0,max):0;
    const wins=num(data?.wins,courses.length);
    const best=courses.map((_,i)=>{
      const b=data?.best?.[i];
      return {time:Number.isFinite(b?.time)&&b.time>0?b.time:0,style:num(b?.style,1e9)};
    });
    return {wins,best,rider:num(data?.rider,wins),board:num(data?.board,wins),muted:!!data?.muted};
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
  function create(save,index,solo=false) {
    if(!courses[index] || index>save.wins)throw Error('Course locked');
    return {
      course:courses[index],solo,rider:save.rider,board:save.board,
      x:-.02,vx:0,speed:9,dist:0,time:0,rival:{x:.44,dist:1,speed:11,air:0,rail:false,lean:0},
      boost:0,charge:0,streak:0,score:0,landed:0,grinds:0,falls:0,air:null,rail:null,
      crash:0,cool:0,squash:0,finished:false,events:[],lastAction:'',next:0,pending:null
    };
  }
  function event(s,type,text='',sub=''){s.events.push({type,text,sub})}
  function boost(s,t,power) {
    s.boost=Math.min(5,Math.max(0,s.boost)*.55+t*(s.board===1?1.35:1));
    s.charge=power+(s.board===5?Math.min(s.streak,6)*1.55:0);
    s.speed=Math.max(s.speed,26+s.charge*.77);
  }
  function crash(s,reason) {
    s.crash=s.board===0?.54:.84;
    s.streak=s.charge=s.boost=0;
    s.falls++;
    s.speed=10;
    s.rail=null;
    event(s,'crash','Wipeout!',reason);
  }
  function jump(s,source) {
    s.air={t:0,duration:source==='ramp'?2.22:source==='rail'?1.54:1.02,source,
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
      boost(s,(.45+.047*n)*(s.board===2?2:1),s.board===2?19:13);
      event(s,'boost',pop?'Rail pop!':'Rail shred!',n+' m   +'+points);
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
    event(s,'boost',label,'+'+points+'   •   '+s.streak+' streak');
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
  function updateRival(s,dt) {
    const r=s.rival, course=s.course;
    const d=r.dist;
    let target=course.pace+Math.sin(s.time*1.4)*1.65;
    const next=course.route.find(it=>it.d+it.span>d);
    const goal=next?next.x:.3;
    r.lean=clamp((goal-r.x)*4,-1,1);
    r.x+=r.lean*dt*.95;
    r.rail=false;r.air=Math.max(0,r.air-dt);
    for(const it of course.route){
      if(d>=it.d && d<it.d+it.span){r.rail=true;target+=2.8}
      if(d<it.d && d+r.speed*dt>=it.d && it.type==='ramp')r.air=1.88;
      if(d>it.d+it.span+(it.type==='ramp'?54:0) && d<it.d+it.span+(it.type==='ramp'?80:23))target+=3;
    }
    r.speed+=(target-r.speed)*dt*2;
    if(!r.time && r.dist+r.speed*dt>=course.length)r.time=s.time-dt+(course.length-r.dist)/r.speed;
    r.dist+=r.speed*dt;
  }
  function step(s,dt,dir=0,action='') {
    if(s.finished)return;
    let pressed=action && s.lastAction!==action;
    s.lastAction=action;
    s.time+=dt;
    if(!s.solo)updateRival(s,dt);
    for(const k of ['crash','boost','cool','squash'])s[k]=Math.max(0,s[k]-dt);
    const target=(s.board===3?28:26)+(s.boost?s.charge:0);
    s.speed+=((s.crash?11:target)-s.speed)*dt*(s.boost?3.8:s.speed>target?1.15:s.board===3?3:2.2);
    s.vx+=((s.crash||s.rail?0:dir*(s.air?1.04:1.52))-s.vx)*dt*11;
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
            if(gap<.32){
              jump(s,'ramp');
              if(s.pending?.ramp===it){action=action||s.pending.key;pressed=true}
            }
            s.pending=null;
            break;
          case 'pad': if(gap<.26){boost(s,1.55,12);event(s,'boost','Turbo!','Speed pad')}break;
          case 'rail':
            if(gap<(s.board===2?.36:.23)){s.rail=it;event(s,'rail')}break;
          case 'barrier': if(gap<.21)crash(s,'Jump or steer around barriers');break;
        }
      }
      if(pressed&&!s.crash&&!s.rail&&!s.air&&!s.cool){
        // Save the trick at the foot of the kicker instead of jumping over its lip.
        const ramp=s.course.items.find(i=>i.type==='ramp'&&i.d>s.dist&&i.d-s.dist<15&&Math.abs(i.x-s.x)<.32);
        if(ramp)s.pending={key:action,ramp};
        else jump(s,'snow');
      }
      if(s.air)tickAir(s,dt,action,pressed,dir);
    }
    if(s.dist>=s.course.length){
      s.time-=dt*(s.dist-s.course.length)/travel;
      s.finished=true;
      s.won=!s.solo&&(!s.rival.time||s.time<s.rival.time);
    }
  }
  return {courses,riders,boards,tricks,create,step,readProgress,complete,clamp};
})();
if(typeof module!=='undefined')module.exports=Snow;
