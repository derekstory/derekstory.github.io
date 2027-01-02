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
    ['Akuma','#231834','#ff1533','#c51026','#edb199'],
    ['Sora','#13dcfc','#182c58','#f8feff','#e9b185'],
    ['Koa','#b7fb20','#202232','#3a2020','#c58659'],
    ['Nova','#e51285','#a185ff','#672297','#784225'],
    ['Ash','#1868ff','#ff7900','#ffbd4a','#edbd87']
  ];
  const boards = [
    ['Spark','All-rounder with quick recovery after a fall.','#ffda00'],
    ['Sugar Rush','Boosts last 35% longer.','#ff4c97'],
    ['Riptide','Wider rail catch and double grind boost.','#00fdd6'],
    ['Afterburn','Higher top speed and faster acceleration.','#ff8000'],
    ['Moonshot','Rotate 25% faster. Squeeze in extra tricks.','#b189ff'],
    ['Blackout','Stronger boost with every clean landing in a streak.','#ff2341'],
    ['Polaris','Pull pickups in from twice as far away.','#23efd3'],
    ['Ignition','Double the boost time from orange pads.','#ff6625'],
    ['Zephyr','Launch with 20% more airtime on ramps.','#89dafa'],
    ['Firefly','Start with a shield. Recover faster after a wipeout.','#ffae31'],
    ['Supernova','Faster cruising and bigger boosts on every trick.','#cf79ff']
  ];
  // Lateral positions are fractions of the new half-width. The wider piste
  // fits three separate lines through a section, even at a banked turn.
  const width=1.42, cruise=42;
  const color=id=>id===0||id>5?riders[id][1]:boards[id][2];
  const riderLimit=save=>save.legacyChamp?riders.length-1:Math.min(save.wins,riders.length-1);
  const airtime={snow:1.22,rail:1.96,ramp:3.08};
  const reach={ramp:.265,pad:.223,rail:.202,barrier:.166};
  const courses = [
    // R ramp, G grind rail, B boost pad, M mega ramp, L long rail. Digits are lines from left (0) to right (4).
    ['Bluebird Peak','summit',40.5,'R2 G1 R3 B2 G3 R1 R2 G3 B1 R2 G1 B3 R2 R0 G2 R4 B2 R1 G3 R2'],
    ['Petal Pass','sakura',44.4,'G2 R3 B1 R0 G2 R4 G3 R1 B3 R2 G1 R3 G4 R2 B0 G2 R4 R1 G3 B2 R3 G1 R2'],
    ['Glacier Bay','harbor',46.5,'R1 G3 G2 R0 B2 G4 R3 G1 R2 G4 B1 R0 G2 R3 B4 G2 R0 G1 B3 R4 R2 G0 R3 G2 R1'],
    ['Neon Heights','city',48.4,'B3 R1 G0 R2 R4 G2 B0 R2 G3 R1 G0 R3 B4 G2 R1 G3 R2 B0 R3 G4 R2 G1 B2 R4 G3 R0 R2'],
    ['Eclipse Ridge','eclipse',50.3,'R2 G4 R1 G0 B2 R4 G2 R0 R3 G1 B3 R1 G2 R4 G3 B1 R2 B4 G1 R0 G3 R2 G4 B2 R0 G1 R3 R1 G4 R2'],
    ['Aurora Run','aurora',50.6,'B2 B1 R0 G2 R4 B3 B2 M1 G2 R3 B4 B3 R2 G0 R1 B2 B3 R4 G2 R0 B1 B2 M3 G1 R0 B2 B3 R4 L2 R1 B2 R2'],
    ['Cinder Rift','caldera',51,'M2 G1 B2 R3 G4 R2 M0 B2 G3 R4 B2 M1 G2 R3 B4 M2 G0 R1 B3 R4 G2 M0 R2 B3 G4 R2 M1 B2 R3 G4 M2'],
    ['Skyport','skyport',51.4,'L2 R3 B2 L0 R1 G2 M3 L4 G2 B1 R0 L2 M4 B2 G1 L0 R2 G3 L4 B2 M1 G2 R4 L3 R1 B0 L2 R3 G4 M2 L1 R2'],
    ['Lantern Vale','lantern',51.9,'R1 G2 R3 B4 R3 G2 R1 B0 M2 R4 L3 B2 R0 G1 B2 R4 G3 R2 L0 M1 G3 R4 B2 R0 G1 R2 M4 B3 G2 R1 G0 B1 R2'],
    ['Starfall Crown','starfall',52.6,'M2 L0 B2 M4 R3 G2 B1 R0 L2 M3 B4 G2 R1 M0 L2 B3 R4 G2 M1 B0 R2 L4 R3 B2 M0 G1 R2 B4 L3 M2 G0 R1 B2 M4 L2 M2']
  ].map(([name,art,pace,route],id)=>{
    const sections=[],cliffs=[],pickups=[];
    let d=118;
    const gates=route.split(' ');
    gates.forEach(([code,line],i)=>{
      const x=(+line-2)*.365;
      const type={R:'ramp',M:'ramp',G:'rail',L:'rail',B:'pad'}[code];
      const sign=Math.sign(x)||(i%2?1:-1);
      const alternate=type==='ramp' ? (i%2?'rail':'ramp') : (type==='rail'?'pad':'rail');
      const outside=-sign*.724;
      const third=x===0?sign*.72:Math.abs(x)>.5?.04*sign:-.156*sign;
      const section=[{d,x,type,mega:code==='M',span:code==='L'?112:type==='rail'?54+id:0},
        {d,x:outside,type:alternate,span:alternate==='rail'?49:0}];
      if(i<2 && id===0 || (i+id)%4===0) {
        section.push({d,x:third,type:'pad',span:0});
      } else {
        section.push({d,x:third,type:'barrier',span:0});
      }
      sections.push(section);
      // Leave room to land a boosted jump and set up for the next feature.
      const gap=code==='M'?312:code==='L'?224:code==='R'?249-Math.min(id,4)*3:code==='G'?169-id*2:138-id*2;
      // Insert the cutaways between gates. At least 74% of the half-width on
      // the exposed side is always safe, including the outermost racing line.
      if((i%4===2&&i<gates.length-1)||i===gates.length-2){
        const side=(cliffs.length+id)%2?-1:1;
        cliffs.push({side,start:d+(type==='rail'?section[0].span+8:28),end:d+gap-24});
      }
      if(i%2===0){
        const type=pickups.length%2?'shield':'pulse';
        pickups.push({type,d:d+gap*.58,x:i===0?0:clamp(x*.67,-.54,.54)});
      }
      d+=gap;
    });
    const music=id===0?'day':id===3?'night':art;
    return {id,name,art,music,pace,sections,cliffs,pickups,items:sections.flat(),length:d+54,route:sections.map(row=>row[0])};
  });
  function edge(cliff,d){
    return 1.02-.245*clamp(Math.min(d-cliff.start,cliff.end-d)/17,0,1);
  }
  // A family advances once per take, including across jumps. Each button
  // has its own rhythm so switching buttons never resets the other queues.
  const cycles={
    back:['back','indy','wildcat','method'],
    front:['front','nose','lincoln','tail'],
    spin:['spin','shifty','stalefish','seven'],
    rodeo:['rodeo','melon','wildcat','indy'],
    cork:['cork','tail','lincoln','nose'],
    misty:['misty','stalefish','seven','shifty']
  };
  const tricks={
    back:['Backflip',.59],front:['Frontflip',.58],spin:['360 Spin',.46],
    rodeo:['Rodeo',.64],cork:['Cork 720',.64],misty:['Misty',.61],
    // A grab target specifies which hand and the board-local X/Z coordinates.
    indy:['Indy Grab',.67,[-1,-.064,-.137]],method:['Method',.72,[1,.12,.14]],
    nose:['Nose Grab',.69,[1,.865,0]],tail:['Tail Grab',.69,[-1,-.865,0]],
    melon:['Melon',.65,[1,.045,.14]],stalefish:['Stalefish',.68,[-1,-.04,.14]],
    wildcat:['Wildcat',.66],lincoln:['Lincoln Loop',.69],shifty:['Shifty',.56],seven:['720 Spin',.63]
  };
  // One letter per 120 Hz tick uses about 7 KB/minute. Replay the actual
  // controls through the same physics to preserve tricks and board perks.
  // Bump the version when controls, course geometry or physics change.
  const replayVersion=1,actions=['','back','front','spin'];
  function validReplay(ghost,time){
    return ghost?.version===replayVersion&&Number.isInteger(ghost.rider)&&!!riders[ghost.rider]&&
      Number.isInteger(ghost.board)&&!!boards[ghost.board]&&typeof ghost.keys==='string'&&
      ghost.keys.length===Math.ceil(time*120)&&/^[a-l]+$/.test(ghost.keys);
  }
  function readProgress(data) {
    const num=(n,max)=>Number.isInteger(n)?clamp(n,0,max):0;
    const wins=num(data?.wins,courses.length);
    // wins keeps permanent unlocks. Older saves used it for the current story too.
    const storyWins=num(data?.storyWins??wins,wins);
    const records=rows=>courses.map((_,i)=>{
      const b=rows?.[i];
      return {time:Number.isFinite(b?.time)&&b.time>0?b.time:0,style:num(b?.style,1e9)};
    });
    // Never pit a record from one course length against another.
    const best=records(data?.layout===3?data.best:null);
    best.forEach((record,i)=>{
      const ghost=data?.best?.[i]?.ghost;
      if(record.time&&validReplay(ghost,record.time))record.ghost=ghost;
    });
    const sprint=records(data?.layout===2?data.best:data?.sprint);
    const classic=records(data?.layout>=2?data.classic:data?.best);
    // A five-win legacy champion already owns the four former bonus riders.
    const legacyChamp=wins>=5&&(data?.legacyChamp===true||(data?.layout===3&&!data?.storyVersion&&wins===5));
    return {layout:3,storyVersion:1,wins,storyWins,legacyChamp,best,sprint,classic,
      rider:num(data?.rider,riderLimit({wins,legacyChamp})),board:num(data?.board,wins),muted:!!data?.muted};
  }
  function restartStory(save){
    save.storyWins=0;
  }
  function progress(save,story){
    return story?(save.storyWins??save.wins):save.wins;
  }
  function complete(save,race) {
    if(!race.finished || race.recorded || race.course.id>progress(save,race.story))return false;
    race.recorded=true;
    const i=race.course.id, b=save.best[i];
    // Compare the two displayed clocks, but keep the exact crossing time on file.
    race.previousBest=b.time;
    race.bestDelta=b.time?(Math.round(race.time*100)-Math.round(b.time*100))/100:null;
    if(!b.time || race.time<b.time || (race.time===b.time&&!b.ghost)){
      b.time=race.time;
      const ghost={version:replayVersion,rider:race.rider,board:race.board,keys:race.keys};
      if(validReplay(ghost,b.time))b.ghost=ghost;
      else delete b.ghost;
    }
    b.style=Math.max(b.style,race.score);
    if(race.won && race.story && i===progress(save,true)){
      save.storyWins=i+1;
      if(i===save.wins){save.wins++;return true}
    }
    return false;
  }
  function lineup(player,index){
    const lead=index===courses.length-1?5:index+1;
    return riders.map((_,i)=>(i+lead)%riders.length).filter(id=>id!==player);
  }
  function order(s){
    return [s,...s.rivals].sort((a,b)=>{
      if(a.finishTime || b.finishTime)return (a.finishTime??Infinity)-(b.finishTime??Infinity);
      return b.dist-a.dist;
    });
  }
  function create(save,index,mode='story') {
    const story=mode==='story',solo=mode==='solo'||mode==='ghost',rider=story?0:save.rider;
    if(!courses[index] || index>progress(save,story))throw Error('Course locked');
    let ghost=null;
    if(mode==='ghost'){
      const record=save.best[index];
      if(!validReplay(record.ghost,record.time))throw Error('No ghost for this course');
      ghost=create({...save,rider:record.ghost.rider,board:record.ghost.board},index,'solo');
      ghost.keys=record.ghost.keys;
    }
    const grid=[[-.68,0],[.68,0],[-.87,6.6],[-.303,6.6],[.303,6.6],[.87,6.6],[-.64,16],[.02,16],[.64,16]];
    const rivals=solo?[]:lineup(rider,index).map((rider,slot)=>({
      rider,slot,x:grid[slot][0],dist:grid[slot][1],speed:19+(slot*7%9)*.85,
      air:null,rail:null,lean:0,boost:0,next:0
    }));
    return {
      course:courses[index],solo,story,rider,board:save.board,rivals,ghost,keys:'',
      x:0,vx:0,speed:18,dist:0,time:0,
      boost:0,charge:0,streak:0,score:0,landed:0,grinds:0,falls:0,air:null,rail:null,
      crash:0,cool:0,squash:0,finished:false,events:[],lastAction:'',next:0,pending:null,fx:null,contact:null,
      cursors:{},pickup:0,shield:save.board===9,power:null,rescue:null,drops:0,invincible:0
    };
  }
  function event(s,type,text='',sub='',power=1){
    const e={type,text,sub,power,start:s.time};
    s.events.push(e);
    if(type==='boost'||type==='crash'||type==='rail')s.fx=e;
  }
  function boost(s,t,power) {
    s.boost=Math.min(5,Math.max(0,s.boost)*.55+t*(s.board===1?1.35:1));
    s.charge=power*1.25+(s.board===5?Math.min(s.streak,6)*1.8:0);
    s.speed=Math.max(s.speed,cruise+s.charge*.83);
  }
  function power(s,type,label){
    s.power={type,label,start:s.time};
    event(s,type);
  }
  function collect(s,it){
    if(it.type==='shield'){
      s.shield=true;
      power(s,'shield','Shield armed');
    }else{
      boost(s,2.4,Math.max(18,s.charge/1.25));
      power(s,'pulse','Pulse boost');
    }
  }
  function guard(s){
    if(!s.shield)return false;
    s.shield=false;
    power(s,'block','Shield save!');
    s.invincible=1.2;
    return true;
  }
  const rescueTime=2;
  function plunge(s,side) {
    s.pending=null;
    if(guard(s)){
      s.x=side*.66;s.vx=-side*1.46;return;
    }
    s.rescue={side,start:s.time,x:s.x};
    s.fx=s.contact=s.power=null;
    s.streak=s.charge=s.boost=0;
    s.falls++;s.drops++;s.speed=9;
    s.vx=0;
    event(s,'plunge','Over the edge!','Rescue line deployed');
  }
  function recover(s,dt){
    const f=s.rescue,age=s.time-f.start;
    // Keep the pack moving and always return to a feature-free portion of
    // the same ledge. Re-entry costs time without skipping a gate.
    s.speed=age<1?6:6+(age-1)*21;
    s.dist+=dt*s.speed;
    if(age>=1.04&&!f.hooked){
      f.hooked=true;s.x=0;event(s,'hook');
    }
    if(age>=rescueTime){
      s.rescue=null;s.invincible=1.15;s.squash=.25;
      s.speed=cruise*.74;event(s,'return','Back in!','Ride the center line');
    }
  }
  function crash(s,reason) {
    if(guard(s))return;
    s.crash=s.board===0||s.board===9?.54:.84;
    s.streak=s.charge=s.boost=0;
    s.falls++;
    s.speed=13;
    s.rail=null;
    event(s,'crash','Wipeout!',reason);
  }
  function jump(s,source,mega=false) {
    const duration=source==='ramp'?(mega?4.14:airtime.ramp)*(s.board===8?1.2:1):airtime[source];
    s.air={t:0,duration,source,mega,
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
    const label=n>1?n+'× Combo':tricks[moves[0]][0];
    const highlight=moves.findLast(k=>tricks[k][2])||moves.at(-1);
    boost(s,source==='snow'?.58:1.1+n*.53+.24*(mix-1),source==='snow'?6:(s.board===10?13:9)+n*2.7+mix);
    event(s,'boost',label,(n>1?tricks[highlight][0]+'  •  ':'')+'+'+points+'  •  '+s.streak+' streak',n);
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
      const family=moveFor(action,dir),moves=cycles[family],cursor=s.cursors[family]||0;
      const key=moves[cursor],len=tricks[key][1]*(s.board===4?.8:1);
      // Holding chains whole rotations. A fresh tap commits even on the descent.
      if(pressed || a.duration-a.t>=len-.024){
        s.cursors[family]=(cursor+1)%moves.length;
        a.trick={key,t:0,len,dir:dir||1};event(s,tricks[key][2]?'grab':'spin');
      }
    }
    if(a.t>=a.duration)land(s);
  }
  function updateRival(s,r,dt) {
    if(r.finishTime)return;
    const {course,time}=s, {slot,dist}=r;
    const row=course.sections[r.next];
    const lane=(r.next*(1+slot%2)+slot)%3;
    const feature=row?.[lane];
    // Riders take turns on each line. Split around a blocked lane and
    // come back together at the next jump.
    let goal=feature?.x??(slot%5-2)*.33;
    if(feature?.type==='ramp'||feature?.type==='pad')goal+=(Math.floor(slot/3)-1)*.114;
    if(feature?.type==='barrier'){
      goal=clamp(goal+(goal<0?1:-1)*.27,-.91,.91);
    }
    if(r.rail)goal=r.rail.x;
    else if(!feature||feature.d-dist>30){
      goal+=.078*Math.sin(dist*.054+slot*4);
      goal+=.037*(Math.floor(slot/3)-1);
    }
    const cut=course.cliffs.find(c=>dist+16>c.start&&dist<c.end);
    if(cut&&cut.side*goal>.7)goal=cut.side*.68;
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
    // Independent lines and clocks. No collision response, drafting or
    // catch-up tied to any other rider, even on a shared rail.
    const target=course.pace-slot*.43+surge+(r.boost?11:r.rail?4:0);
    r.speed+=(target-r.speed)*dt*2.75;
    r.dist+=r.speed*dt;
    if(feature&&r.dist>=feature.d){
      r.next++;
      if(!r.air&&Math.abs(feature.x-r.x)<reach[feature.type]){
        if(feature.type==='ramp'){
          const duration=(feature.mega?4.14:airtime.ramp)-.12*(slot%3);
          r.air={t:0,duration,mega:feature.mega,source:'ramp',trick:{t:0,len:duration/(3-slot%2),
            key:['cork','rodeo','front','indy','wildcat','shifty','misty','seven','method'][slot],dir:slot===1?-1:1}};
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
  function wallContact(s,previousX){
    if(s.rail||s.air||s.crash||s.rescue)return;
    if(Math.abs(previousX)<.95 && Math.abs(s.x)>=.95 && Math.abs(s.vx)>.8){
      s.vx=0;
      if(s.contact&&s.time-s.contact.start<.8)return;
      s.contact={side:Math.sign(s.x),start:s.time};
      event(s,'bump');
    }
  }
  function step(s,dt,dir=0,action='') {
    if(s.finished)return;
    const ghost=s.ghost;
    if(ghost&&!ghost.finished&&s.keys.length<ghost.keys.length){
      const input=ghost.keys.charCodeAt(s.keys.length)-97;
      simulate(ghost,dt,input%3-1,actions[Math.floor(input/3)]);
      ghost.events.length=0;
    }
    s.keys+=String.fromCharCode(97+actions.indexOf(action)*3+dir+1);
    simulate(s,dt,dir,action);
  }
  function simulate(s,dt,dir,action){
    let pressed=action && s.lastAction!==action;
    s.lastAction=action;
    s.time+=dt;
    for(const r of s.rivals)updateRival(s,r,dt);
    for(const k of ['crash','boost','cool','squash','invincible'])s[k]=Math.max(0,s[k]-dt);
    if(s.rescue){recover(s,dt);return}
    const target=(s.board===10?46:s.board===3?45:cruise)+(s.boost?s.charge:0);
    s.speed+=((s.crash?14:target)-s.speed)*dt*(s.boost?3.8:s.speed>target?1.15:s.board===3?3:2.2);
    s.vx+=((s.crash||s.rail?0:dir*(s.air?.96:1.38))-s.vx)*dt*11;
    const previousX=s.x;
    s.x=clamp(s.x+s.vx*dt,-.95,.95);
    const travel=s.speed*dt;
    s.dist+=travel;
    while(s.pickup<s.course.pickups.length&&s.dist>=s.course.pickups[s.pickup].d){
      const it=s.course.pickups[s.pickup++];
      if(it.d>=s.dist-travel&&!s.crash&&Math.abs(it.x-s.x)<(s.board===6?.45:.225))collect(s,it);
    }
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
              jump(s,'ramp',it.mega);
              if(s.pending?.ramp===it){action=action||s.pending.key;pressed=true}
            }
            if(s.pending?.ramp===it)s.pending=null;
            break;
          case 'pad': if(gap<reach.pad){boost(s,s.board===7?3.1:1.55,12);event(s,'boost','Turbo!','Speed pad')}break;
          case 'rail':
            if(gap<(s.board===2?.35:reach.rail)){s.rail=it;event(s,'rail')}break;
          case 'barrier': if(gap<reach.barrier)crash(s,'Jump or steer around barriers');break;
        }
      }
      if(pressed&&!s.crash&&!s.rail&&!s.air&&!s.cool){
        // Save the trick at the foot of the kicker instead of jumping over its lip.
        const approach=Math.max(28,s.speed*airtime.snow);
        const ramp=s.course.items.find(i=>i.type==='ramp'&&i.d>s.dist&&i.d-s.dist<approach&&Math.abs(i.x-s.x)<reach.ramp);
        if(ramp)s.pending={key:action,ramp};
        else jump(s,'snow');
      }
      if(s.air)tickAir(s,dt,action,pressed,dir);
    }
    if(!s.air&&!s.crash&&!s.rail&&!s.invincible){
      const cut=s.course.cliffs.find(c=>s.dist>=c.start&&s.dist<=c.end);
      if(cut&&s.x*cut.side>edge(cut,s.dist))plunge(s,cut.side);
    }
    wallContact(s,previousX);
    if(s.dist>=s.course.length){
      s.time-=dt*(s.dist-s.course.length)/travel;
      s.finished=true;
      s.finishTime=s.time;
      s.dist=s.course.length;
      s.place=order(s).indexOf(s)+1;
      s.won=!s.solo&&s.place===1;
    }
  }
  // Only the presentation coasts past the gate. Keep the photo finish,
  // result, save and simulation clock fixed at the actual crossing.
  const finishDuration=4.45;
  function coast(s,elapsed){
    const t=clamp(elapsed,0,finishDuration);
    const slide=clamp((t-.32)/1.95,0,1);
    const cut=slide*slide*(3-2*slide);
    const seconds=(1-Math.exp(-t*1.55))*.54;
    function glide(r){
      let air=null;
      if(r.air){
        const a=r.air,j=a.trick,forward=t*1.9;
        if(a.t+forward<a.duration){
          air={...a,t:a.t+forward,trick:j&&j.t+forward<j.len?{...j,t:j.t+forward}:null};
        }
      }
      return {...r,dist:r.dist+r.speed*seconds,time:s.time+t,air,rail:null,
        speed:r.speed*(1-cut),boost:0,finishTime:null};
    }
    return {...glide(s),finishAge:t,glideTime:s.time+seconds,cut,fx:null,power:null,shield:false,contact:null,
      crash:0,vx:Math.sin(slide*Math.PI),squash:0,x:s.x*(1-cut),
      rivals:s.rivals.map(r=>r.finishTime?r:glide(r))};
  }
  return {width,reach,cruise,airtime,lineup,order,courses,riders,boards,tricks,cycles,edge,rescueTime,color,riderLimit,create,step,readProgress,restartStory,progress,complete,coast,finishDuration,clamp};
})();
if(typeof module!=='undefined')module.exports=Snow;
