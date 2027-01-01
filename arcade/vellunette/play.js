// Fixed-step simulation. Y measures height above a room's floor.
const Night = ((H)=>{
  const {rooms,weapons,clamp}=H, dt=1/120, tau=2*Math.PI;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const approach=(v,t,d)=>v<t?Math.min(t,v+d):Math.max(t,v-d);
  const fresh=()=>({room:0,weapon:0,owned:[],time:0,falls:0,finished:false});
  function enter(save,send=()=>{},mercy=false){
    const r=rooms[save.room],{platforms,targets,traps,enemies,code}=H.layout(r);
    const p={x:r.entry,y:0,vx:0,vy:0,face:r.side,ground:-1,coyote:.1,jump:0,
      cool:0,swing:0,dash:0,recover:0,immune:1.15,walk:0,hp:mercy?12:7,max:mercy?12:7};
    const game={save,r,p,send,mercy,platforms,targets,traps,code,time:0,completed:0,
      foes:[],shots:[],fx:[],trace:[],lit:false,wave:0,next:1,clear:false,exit:false,dead:false,
      toast:'',toastTime:0,shake:0,freeze:0,beat:0,part:0,warning:[],pulses:[],echo:null};
    // Leave missed weapons on later landings so a jump past one isn't permanent.
    const offer=H.gifts[r.i]??(r.col===0?Object.entries(H.gifts)
      .find(([at,id])=>Number(at)<r.i&&!save.owned.includes(id))?.[1]:undefined);
    if(offer!==undefined&&!save.owned.includes(offer))
      game.gift={x:r.entry+115*r.side,y:24,id:offer};
    enemies.forEach(([j,k])=>spawn(game,j,k));
    if(r.type==='z'){
      const max=92+r.chapter*15;
      game.boss={x:r.w*.5,y:212,max,hp:max,flash:0,part:0,veil:0,cycle:0};
    }
    positionItems(game);
    return game;
  }
  function spawn(g,j,k){
    const b=g.platforms[j], hp=[5,4,6,4,7][k]+Math.floor(g.r.chapter/3);
    g.foes.push({board:j,kind:k,x:b.x,y:b.y+21,phase:j*2+g.wave,hp,max:hp,
      cool:2+(j%4)*.48,flash:0,wake:.85,dir:1});
  }
  function positionItems(g){
    for(const t of g.targets){
      if(t.platform<0){t.y=25;continue}
      const b=g.platforms[t.platform];
      t.x=b.x;t.y=b.y+24;
    }
  }
  function flash(g,msg){g.toast=msg;g.toastTime=2.6}
  function burst(g,obj,color='#ffce89',n=12){
    for(let j=0;j<n;j++){
      const a=j/n*tau,s=40+Math.random()*128;
      g.fx.push({x:obj.x,y:obj.y,vx:s*Math.sin(a),vy:s*Math.cos(a)+38,color,life:.23+Math.random()*.28});
    }
  }
  function hit(g,x){
    const p=g.p;
    if(g.clear||p.immune>0||p.dash>0||g.dead)return;
    p.hp--;p.immune=g.mercy?2.6:1.55;g.shake=.17;
    burst(g,{x:p.x,y:p.y+27},'#fa3348',16);g.send('hurt',x);
    if(p.hp<=0){g.dead=true;g.save.falls++;g.send('death')}
  }
  function strike(g,e,damage){
    if(e.veil>0||e.hp<=0)return;
    if(e.kind==='knot'){
      e.done=true;g.completed++;
    }
    e.hp-=damage;e.flash=.13;
    burst(g,e,'#ff6259',e.hp<=0?23:6);
    g.send(e.hp<=0?'break':'hit',e.x);
    if(e===g.boss){
      const limit=Math.ceil(e.max*(2-e.part)/3);
      if(e.hp<=limit&&e.part<2){
        e.hp=limit;e.part++;e.veil=6;
        g.shots=[];g.warning=[];g.beat=g.time+.5;
        flash(g,'Dodge until the veil breaks');
        g.send('veil');
      }
    }
  }
  function attack(g){
    const {p,save}=g;
    const w=weapons[save.weapon];
    if(!save.owned.length||p.cool>0)return;
    p.cool=w.delay;p.swing=.205;p.strikeDir=p.face;
    const from={x:p.x,y:p.y+26};
    g.send('attack',p.x);
    const all=g.foes.concat(g.targets.filter(t=>t.kind==='knot'&&!t.done));
    if(g.boss)all.push(g.boss);
    const inFront=e=>(e.x-p.x)*p.face>-18||save.weapon===2;
    if(save.weapon===1){
      const aim=all.filter(e=>inFront(e)&&dist(from,e)<w.reach&&!e.wake)
        .sort((a,b)=>dist(from,a)-dist(from,b))[0];
      const a=aim?Math.atan2(aim.y-from.y,aim.x-from.x):p.face>0?0:Math.PI;
      g.shots.push({...from,vx:Math.cos(a)*670,vy:Math.sin(a)*670,life:.6,friendly:true});
    }else{
      for(const e of all){
        const large=e===g.boss;
        if(!e.wake&&inFront(e)&&Math.abs(e.x-p.x)<w.reach+(large?44:0)
          &&Math.abs(e.y-from.y)<(large?87:save.weapon===3?62:50))strike(g,e,w.damage);
      }
    }
    // Every weapon can parry a flying needle at close range.
    for(const s of g.shots)if(!s.friendly&&dist(from,s)<104){
      s.life=0;burst(g,s,'#bbefff',6);g.send('parry',s.x);
    }
  }
  function move(g,k){
    const {p,r,platforms}=g;
    let direction=Number(!!k.right)-Number(!!k.left);
    for(const key of ['jump','cool','swing','recover','immune','dash','coyote'])p[key]=Math.max(0,p[key]-dt);
    if(k.pressJump){
      if(k.down&&p.ground>=0){p.ground=null;p.coyote=0;p.y-=4;p.vy=-90}
      else if(!k.down)p.jump=.135;
    }
    if(direction && !p.dash)p.face=direction;
    if(k.dash && p.recover<=0){p.dash=.145;p.recover=.84;p.vy=0;g.send('dash',p.x)}
    if(p.ground!==null){p.coyote=.105;p.airJump=r.chapter>0}
    if(p.jump>0&&(p.coyote>0||p.airJump)&&!p.dash){
      if(!p.coyote){p.airJump=false;burst(g,p,'#bfdce9',7)}
      p.vy=602;p.jump=p.coyote=0;p.ground=null;g.send('jump',p.x);
    }
    const prev=p.y,wasOn=p.ground;
    if(p.dash){
      p.vx=620*p.face;p.vy=0;
      if(Math.floor(g.time*120)%3===0)burst(g,p,'#cbeefa',2);
    }else{
      p.vx=approach(clamp(p.vx,-255,255),direction*242,(direction?2480:3070)*dt);
      p.vy=Math.max(-865,p.vy-(p.vy>0&&!k.jump?3180:1460)*dt);
    }
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    if(p.y>r.h-58){p.y=r.h-58;p.vy=Math.min(0,p.vy)}
    p.ground=null;
    if(p.vy<=0){
      platforms.forEach((b,j)=>{
        if(!b.gone&&Math.abs(p.x-b.x)<b.width/2+8 && prev>=b.y-.01 && p.y<=b.y){
          p.ground=j;p.y=b.y;
          if(b.kind==='fray'&&!b.fray)b.fray=.68;
        }
      });
      if(p.y<=0){p.y=0;p.ground=-1}
      if(p.ground!==null){
        if(wasOn===null&&p.vy<-210){g.send('land',p.x);burst(g,p,'#dde4f4',4)}
        p.vy=0;
        const old=p.walk;
        p.walk+=Math.abs(p.vx)*dt*.058;
        if(Math.floor(p.walk/Math.PI)!==Math.floor(old/Math.PI))g.send('step',p.x);
      }
    }
    p.x=clamp(p.x,14,r.w-14);
    if(k.attack)attack(g);
  }
  function collect(g,k){
    const {gift,p,save}=g, here={x:p.x,y:p.y+24};
    if(gift&&dist(gift,here)<44){
      save.owned.push(gift.id);save.weapon=gift.id;g.gift=null;
      burst(g,gift);g.send('pick',p.x);flash(g,weapons[gift.id].name+'  ·  '+weapons[gift.id].tip);
    }
    if(k.swap&&save.owned.length>1){
      save.weapon=save.owned[(save.owned.indexOf(save.weapon)+1)%save.owned.length];
      flash(g,weapons[save.weapon].name+'  ·  '+weapons[save.weapon].tip);g.send('swap');
    }
    for(const t of g.targets){
      if(t.done||dist(t,here)>34)continue;
      if(t.kind==='source'){
        if(!g.lit){g.lit=true;g.send('pick',t.x);burst(g,t)}
        continue;
      }
      if(t.kind==='chime'&&k.use){
        if(t.number===g.code[g.completed]){
          g.completed++;burst(g,t);g.send('chime',t.x,t.number);
        }else{g.send('wrong');flash(g,'Next bell  ·  '+g.code[g.completed])}
        continue;
      }
      if(t.kind==='wick'&&g.lit)g.lit=false;
      else if(t.kind!=='star'&&!(t.kind==='bell'&&t.number===g.completed+1))continue;
      t.done=true;g.completed++;burst(g,t);g.send('chime',t.x,g.completed);
      if('aw'.includes(g.r.type))p.hp=Math.min(p.max,p.hp+1);
    }
    if(g.heart&&dist(g.heart,here)<38){
      p.hp=Math.min(p.max,p.hp+2);burst(g,g.heart);g.heart=null;g.send('pick',p.x);
    }
  }
  function bolt(g,e,angle,speed=152){
    g.shots.push({x:e.x,y:e.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:7});
  }
  function updateFoes(g){
    const {r,p,platforms,time:t}=g, here={x:p.x,y:p.y+26};
    for(const f of g.foes){
      if(f.hp<=0)continue;
      f.flash=Math.max(0,f.flash-dt);
      f.wake=Math.max(0,f.wake-dt);
      if(f.wake)continue;
      const b=platforms[f.board], a=t*1.95+f.phase, ox=f.x;
      if(f.kind===0){ // walking teapot
        f.x=b.x+Math.sin(a)*b.width*.38;
      }else if(f.kind===1){ // hungry book
        f.x=clamp(b.x+Math.sin(a*.67)*108,32,r.w-32);
        f.y=b.y+26+28*Math.sin(a*1.3);
      }else if(f.kind===2){ // chair
        f.x=b.x+Math.sin(a*.78)*b.width*.39;f.y=b.y+23+Math.max(0,Math.sin(a*1.8))*54;
      }else if(f.kind===3){ // candle
        f.x=b.x;f.y=b.y+22;
      }else{ // scissors pursue
        const d=Math.max(1,dist(f,here));
        f.x+=(p.x-f.x)/d*64*dt;f.y+=(here.y-f.y)/d*64*dt;
      }
      f.dir=f.x>ox?1:-1;
      if(f.kind===0||f.kind===3){
        f.cool-=dt;
        if(f.cool<=0){
          bolt(g,f,Math.atan2(here.y-f.y,p.x-f.x),135+r.chapter*7);
          f.cool=3.55-r.chapter*.12;g.send('spit',f.x);
        }
      }
      if(dist(f,here)<32&&!f.flash)hit(g,f.x);
    }
    for(const s of g.shots){
      s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;
      if(s.life<=0)continue;
      if(!s.friendly){if(dist(s,here)<21){hit(g,s.x);s.life=0}}
      else{
        const all=g.foes.concat(g.targets.filter(t=>t.kind==='knot'&&!t.done));
        if(g.boss)all.push(g.boss);
        const victim=all.find(e=>!e.wake&&e.hp>0&&dist(s,e)<(e===g.boss?59:26));
        if(victim){strike(g,victim,weapons[1].damage);s.life=0}
      }
    }
    g.foes=g.foes.filter(f=>f.hp>0);
    g.shots=g.shots.filter(s=>s.life>0&&s.x>-10&&s.x<r.w+10&&s.y>-10&&s.y<r.h+10);
  }
  function hazards(g){
    const {p,r,time:t}=g;
    for(const h of g.traps){
      if(h.kind==='pins'&&Math.abs(p.x-h.x)<42&&p.y<17)hit(g,h.x);
      if(h.kind==='steam'){
        h.phase=(t+1)%3.7;
        if(h.phase>2.86&&Math.abs(p.x-h.x)<26&&p.y<130)hit(g,h.x);
      }
      if(h.kind==='weight'){
        const a=Math.sin(t*1.74)*.69;
        h.cx=h.x+Math.sin(a)*(r.h-58);h.y=r.h-Math.cos(a)*(r.h-58);
        if(Math.hypot(p.x-h.cx,p.y+25-h.y)<38)hit(g,h.cx);
      }
    }
    if(r.type==='m'){
      g.trace.push({x:p.x,y:p.y,face:p.face});
      if(g.trace.length>260)g.echo=g.trace.shift();
      if(g.echo&&dist(g.echo,p)<29)hit(g,g.echo.x);
    }
    if(r.type==='g'){
      g.gaze={x:r.w*(.5+.42*Math.sin(t*.87)),on:t%3.9>1.38};
      if(g.gaze.on&&Math.abs(p.x-g.gaze.x)<31)hit(g,g.gaze.x);
    }
    for(const a of g.warning){
      a.life-=dt;
      if(a.life<=0&&(a.vertical?Math.abs(p.x-a.pos)<22:Math.abs(p.y+24-a.pos)<30))hit(g,p.x);
    }
    g.warning=g.warning.filter(a=>a.life>-.25);
  }
  function warn(g,vertical,pos){
    g.warning.push({vertical,pos,life:1.04});
  }
  function heal(g){
    const b=g.platforms[(g.part*3+g.r.i)%g.platforms.length];
    g.heart={x:b.x,y:b.y+23};
    g.part++;
  }
  function arena(g){
    const {r,p,time:t}=g, c=r.chapter;
    if(r.type==='h'){
      if(!g.foes.length&&g.wave<3&&t>=g.next){
        g.wave++;g.next=t+3;
        if(g.wave===2)heal(g);
        for(let j=0;j<3+(c>2);j++)spawn(g,(g.wave+j)%g.platforms.length,(j+g.wave+c)%5);
        g.send('veil');
      }
      return g.wave===3&&!g.foes.length;
    }
    if(r.type==='z'){
      const e=g.boss;
      if(e.hp<=0)return true;
      const period=[1.25,.87,.99,1.35,1.42,.76,1.19][c], a=t*period;
      e.x=r.w*(.5+.31*Math.sin(a*.61));
      e.y=155+92*Math.cos(a*.91+c);
      e.flash=Math.max(0,e.flash-dt);
      e.veil=Math.max(0,e.veil-dt);
      if(Math.hypot(e.x-p.x,e.y-p.y-28)<54&&!e.flash)hit(g,e.x);
      if(t>=g.beat){
        const cycle=e.cycle++, pattern=c===6?cycle%6:c;
        const angle=Math.atan2(p.y+26-e.y,p.x-e.x);
        if(pattern===0||pattern===4){
          for(let j=-1;j<=1;j++)bolt(g,e,angle+.32*j,171);
        }
        if(pattern===1||pattern===4){
          for(let j=0;j<4;j++)bolt(g,{x:(.5+j)*r.w/4,y:r.h-2},-Math.PI/2+.13*Math.sin(cycle),190);
        }
        if(pattern===2||pattern===5){
          for(let j=0;j<10;j++)bolt(g,e,tau*j/10+cycle*.45,135);
        }
        if(pattern===3||pattern===5)warn(g,false,p.y+25);
        if(pattern===3||cycle%3===2)warn(g,true,p.x);
        if(e.veil>0&&cycle%2===0)warn(g,true,r.w-p.x);
        g.beat=t+(e.veil?1.2:2.25-e.part*.3);g.send('spit',e.x);
        if(cycle%6===5)heal(g);
      }
      return false;
    }
    // During each of six attack patterns a new star appears. Claiming it
    // heals one wound. The tide changes which boards are safe.
    const tide=r.type==='w', length=tide?9:10;
    const phase=Math.min(5,Math.floor(t/length));
    if(tide){
      g.water=Math.max(0,Math.sin(t*.67-1))*(100+Math.min(74,t*1.7));
      if(p.y+8<g.water)hit(g,p.x);
    }
    if(g.wave<=phase){
      const sequence=r.row%4===0?[1,3,0,4,2,5]:tide?[2,0,3,5,1,4]:[3,1,5,0,4,2];
      const b=g.platforms[(sequence[phase]+c)%g.platforms.length];
      g.targets.push({kind:'star',x:b.x,y:b.y+24,platform:g.platforms.indexOf(b)});
      g.wave++;g.send('chime',b.x,g.wave);
      if(g.wave%2===0)heal(g);
      if(g.foes.length<3)spawn(g,(phase+c)%g.platforms.length,(phase+c)%5);
    }
    if(t>g.beat){
      const pattern=(c+phase+r.row%4)%6;
      if(pattern===0||pattern===2)warn(g,true,p.x);
      if(pattern===1||pattern===4)warn(g,false,p.y+24);
      if(pattern===5||pattern===3){
        const left=g.part%2===1;
        for(let j=0;j<4;j++)bolt(g,{x:left?0:r.w,y:24+j*92},left?0:Math.PI,152);
      }
      if(pattern===2||pattern===4||pattern===5){
        const from={x:r.w*.5,y:r.h-5};
        bolt(g,from,Math.atan2(p.y+24-from.y,p.x-from.x),175);
      }
      g.beat=t+2.45-c*.1;
    }
    return t>=length*6&&g.completed===6;
  }
  function objective(g,touch=false){
    const {r,p,completed:n}=g;
    if(g.dead)return 'The thread snapped';
    if(g.clear)return (r.col===5?'Take the stairs':'Through the open door')+(r.side>0?'  →':'  ←');
    if(r.i===0&&!g.save.owned.length)return 'Walk right to take the fire iron';
    const left=g.targets.length, count='   '+n+' / '+left;
    switch(r.type){
      case 'p':return (touch?'Hold the blade':'Hold J')+' to cut the red knot above';
      case 'k':return 'Cut the red knots'+count;
      case 'b':return 'Touch bell '+(n+1)+' next'+count;
      case 'c':return (touch?'Hand':'E')+' at bell   '+g.code.map((v,i)=>i<n?'·':i===n?'['+v+']':v).join('  ');
      case 's':return 'Gather the stars'+count;
      case 'f':return 'Gather stars on crumbling shelves'+count;
      case 'l':return (g.lit?'Carry fire to an unlit candle':'Take fire from the blue flame')+'   '+n+' / '+(left-1);
      case 'm':return 'Gather stars • outrun your echo'+count;
      case 'g':return 'Gather stars • evade the red eye'+count;
      case 'h':return 'Break the toys   ·   wave '+Math.max(1,g.wave)+' / 3';
      case 'a':case 'w':return (r.type==='a'?'Survive':'Evade the tide')+'   '+Math.max(0,Math.ceil((r.type==='a'?60:54)-g.time))+'s   ·   stars '+n+' / 6';
      case 'z':return r.act.boss+(g.boss.veil?'   ·   DODGE':'');
    }
  }
  function step(g,k){
    if(g.dead||g.exit)return;
    const {r,p,save}=g;
    g.time+=dt;save.time+=dt;
    g.shake=Math.max(0,g.shake-dt);g.toastTime-=dt;
    for(const e of g.fx){e.life-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.vy-=360*dt}
    g.fx=g.fx.filter(e=>e.life>0);
    g.platforms.forEach((b,j)=>{
      if(b.kind==='slide'){
        const x=b.home+Math.sin(g.time*1.6+b.phase)*24;
        if(p.ground===j)p.x+=x-b.x;
        b.x=x;
      }
      if(b.fray>0&&(b.fray-=dt)<=0)b.gone=1.65;
      if(b.gone>0&&(b.gone-=dt)<=0)b.gone=b.fray=0;
    });
    positionItems(g);
    move(g,k);collect(g,k);
    if(!g.clear){
      hazards(g);updateFoes(g);
      const done='hazw'.includes(r.type)?arena(g):g.completed===(r.type==='c'?g.code.length:g.targets.length-Number(r.type==='l'));
      if(done&&!g.dead){
        g.clear=true;g.shots=[];g.foes=[];g.warning=[];g.echo=null;g.water=0;g.gaze=null;
        g.send('open',r.exit);burst(g,{x:r.exit,y:52},'#ffe8a1',28);
      }
    }
    if(g.clear&&Math.abs(p.x-r.exit)<41&&p.y<65&&(k.use||k.right&&r.side>0||k.left&&r.side<0)){
      g.exit=true;g.send('door');
    }
  }
  return {enter,step,dt,objective,fresh};
})(typeof module!=='undefined'?require('./house.js'):House);
if(typeof module!=='undefined')module.exports=Night;
