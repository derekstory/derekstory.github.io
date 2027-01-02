const View = (() => {
  const {W,H,STEP,clamp,powers}=Rift;
  const canvas=document.querySelector('#space'), c=canvas.getContext('2d',{alpha:false});
  const TAU=Math.PI*2, ice='#65faff', gold='#ffda64', red='#ff4b61', dark='#050921';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const portrait=matchMedia('(orientation:portrait) and (any-pointer:coarse)');
  const images={},sprites={},glows={};
  function art(name){
    if(!images[name]){
      const image=new Image();
      image.src='art/'+name+'.webp?v=3';
      images[name]=image;
    }
    return images[name];
  }
  const atlas=art('fleet'), drones=art('drones'), roster=art('heroes');
  art('orbit');
  function buffer(w,h=w){
    const a=document.createElement('canvas');a.width=w;a.height=h;
    return a;
  }
  function sprite(id,sheet,sx,sy,sw,sh,width,height){
    const a=buffer(width*2,height*2),ctx=a.getContext('2d');
    // A preloaded image can report its size before drawImage can read pixels.
    if(sheet.complete && sheet.naturalWidth){
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(sheet,sx,sy,sw,sh,0,0,a.width,a.height);
      a.flash=buffer(a.width,a.height);
      const light=a.flash.getContext('2d');
      light.drawImage(a,0,0);light.globalCompositeOperation='source-in';
      light.fillStyle='#fff';light.fillRect(0,0,a.width,a.height);
      sprites[id]=a;
    } else sheet.addEventListener('load',()=>sprite(id,sheet,sx,sy,sw,sh,width,height),{once:true});
  }
  Rift.heroes.forEach((hero,i)=>sprite(hero.name,roster,i%2*768,Math.floor(i/2)*512,768,512,93,62));
  sprite('wasp',atlas,1088,744,360,318,62,54);
  for(const [i,type] of ['dart','eye','tank','moth','mine','sniper'].entries()){
    const size=[63,63,91,68,52,81][i];
    sprite(type,drones,i%3*512,i<3?0:512,512,512,size,size);
  }
  const bosses=[
    [0,0,354,344],[375,0,336,360],[718,0,368,351],[1088,0,360,346],
    [0,353,355,369],[364,362,348,354],[718,355,375,369],[1096,353,352,361],
    [0,727,350,337],[357,726,367,360]
  ];
  bosses.forEach((box,i)=>sprite(i,atlas,...box,Math.round(236*box[2]/box[3]),236));
  function ready(spec){
    return Promise.all([atlas,drones,roster,art(spec.art)].map(image=>{
      if(image.complete && !image.naturalWidth){
        const source=image.src;
        image.removeAttribute('src');
        image.src=source;
      }
      return image.decode();
    }));
  }
  const particles=[];
  let notice,alarm,record,shake,flash,travel,chainPop,impact,portraitFX;
  const stars=Array.from({length:196},(_,i)=>({
    x:Math.random()*W,y:Math.random()*H,depth:1+Math.random()*3,phase:i*2.4
  }));
  function reset(g){
    art(g.spec.art);
    particles.length=0;portraitFX=impact=notice=null;alarm=record=shake=flash=travel=chainPop=0;
  }
  function rect(x,y,w,h,color){
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function dot(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  function line(x,y,tx,ty,color,width=2){
    c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function circle(x,y,r,color,width=2,start=0,end=TAU){
    c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function glow(x,y,size,color,ratio=1){
    if(!glows[color]){
      const a=buffer(96), ctx=a.getContext('2d');
      const gradient=ctx.createRadialGradient(48,48,0,48,48,48);
      gradient.addColorStop(0,color);gradient.addColorStop(.28,color+'85');gradient.addColorStop(1,color+'00');
      ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);glows[color]=a;
    }
    c.globalCompositeOperation='lighter';
    c.drawImage(glows[color],x-size/2,y-size*ratio/2,size,size*ratio);
    c.globalCompositeOperation='source-over';
  }
  function label(text,x,y,size,color='#fff',align='center',pixel=false){
    c.textAlign=align;c.textBaseline='middle';
    c.font=pixel?size+'px Press, monospace':'800 '+size+'px Oxanium, sans-serif';
    c.lineJoin='round';c.lineWidth=pixel?4:3;c.strokeStyle='#050720da';
    c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);
  }
  function ship(type,x,y,angle=0,flash=0,scale=1){
    const a=sprites[type];
    if(!a){dot(x,y,18,red);return;}
    const zoom=scale*Rift.scale/2;
    c.save();c.translate(Math.round(x),Math.round(y));c.rotate(angle);c.scale(zoom,zoom);
    c.drawImage(a,-a.width/2,-a.height/2);
    if(flash>0){
      c.globalAlpha=Math.min(typeof type==='number' ? .31 : .65,flash*8);
      c.drawImage(a.flash,-a.width/2,-a.height/2);
    }
    c.restore();
  }
  function fx(type,x,y,color,life,data={}){
    particles.push({type,x,y,color,life,total:life,vx:0,vy:0,...data});
  }
  function burst(x,y,color,n=18,range=1){
    for(let i=0;i<(reduced?n/3:n);i++){
      const a=Math.random()*TAU,v=(55+Math.random()*340)*range;
      fx('spark',x,y,i%3===0?'#fffadd':color,Math.random()*.42+.12,
        {vx:v*Math.cos(a),vy:v*Math.sin(a),size:1+Math.random()*4});
    }
  }
  function blast(x,y,scale=1){
    fx('ring',x,y,'#ffc155',.4,{r:84*scale});
    fx('flare',x,y,'#ff590f',.34,{r:169*scale});
    burst(x,y,'#ff8a26',22*scale,scale);
    for(let i=0;i<10*scale;i++){
      const a=i*2.4,v=(60+Math.random()*89)*scale;
      fx('fire',x,y,'#ff5a19',.16+Math.random()*.32,
        {vx:v*Math.cos(a)-50,vy:v*Math.sin(a),size:(8+Math.random()*13)*scale});
    }
  }
  function punch(color,zoom,duration,priority=1){
    // Several capsules can arrive on the same frame. Keep a single camera move.
    if(reduced || (impact && impact.priority>=priority && impact.age<impact.duration*.65))return;
    impact={color,zoom,duration,age:0,priority};
  }
  function handle(e,g){
    const {x,y,type,color}=e;
    switch(type){
      case 'record':
        record=2.6;
        burst(x-156,y+46,gold,54,1.3);burst(x+156,y+46,gold,54,1.3);
        break;
      case 'boost':burst(x,y,ice,24);fx('ring',x,y,ice,.3,{r:85});break;
      case 'block':burst(x,y,ice);fx('ring',x,y,ice,.45,{r:91});break;
      case 'explode':blast(x,y,e.large?2:1);break;
      case 'points':
        chainPop=.18;
        fx('text',Math.min(x,W-43),y,gold,.53,{text:e.text,vy:-90,vx:-40});
        break;
      case 'detonate':
        punch(gold,.04,.42);
        blast(x,y,1.55);shake=.3;
        fx('text',x,y-42,gold,1.15,{text:'ACE DOWN',vy:-65,size:28});
        break;
      case 'shoot':fx('flare',x,y,ice,.085,{r:62});break;
      case 'damage':
        burst(x,y,red,32);flash=.28;shake=.25;break;
      case 'fallen':
        alarm=record=0;portraitFX=impact=notice=null;
        fx('ring',x,y,color,.48,{r:178});break;
      case 'impact':burst(x,y,'#ffcd7e',6,.6);break;
      case 'plasma':fx('ring',x,y,'#ff73bd',.23,{r:92});fx('flare',x,y,'#ed2e8c',.18,{r:133});break;
      case 'arc':fx('arc',x,y,ice,.18,{tx:e.tx,ty:e.ty});break;
      case 'alarm':alarm=1.85;portraitFX=null;punch(g.spec.color,.085,1.55,3);break;
      case 'unlink':burst(x,y,ice,26);fx('ring',x,y,ice,.38,{r:82});break;
      case 'special':
        punch(g.hero.color,.078,.56,2);
        burst(x,y,color,36);fx('ring',x,y,color,.54,{r:165});
        if(!reduced && alarm<=.84)portraitFX={name:e.name,age:0,top:y>380};
        else fx('text',clamp(x,105,W-105),clamp(y-50,170,612),color,.85,{text:e.name.toUpperCase(),vy:-60,size:25});
        break;
      case 'phase':
        punch(g.spec.color,.055,.56,2);
        burst(x,y,red,44,1.7);fx('ring',x,y,red,.7,{r:315});shake=.22;break;
      case 'pickup':
        punch(color,e.key==='nova'?.068:.035,.36);
        notice={...e,life:1.72,top:y>540};
        burst(x,y,color,18);fx('ring',x,y,color,e.key==='nova'?.74:.36,{r:e.key==='nova'?1400:86});
        break;
      case 'victory':
        alarm=0;portraitFX=impact=notice=null;
        punch(gold,.08,.82);
        blast(x,y,2.2);shake=.69;fx('ring',x,y,gold,1.1,{r:900});break;
    }
  }
  function update(g){
    shake-=STEP;flash-=STEP;record-=STEP;alarm-=STEP;chainPop-=STEP;
    if(notice)notice.life-=STEP;
    if(portraitFX && (portraitFX.age+=STEP)>.85)portraitFX=null;
    if(impact && (impact.age+=STEP)>=impact.duration)impact=null;
    const p=g.player;
    travel+=STEP*(1+(p.boost>0?5:0)+(reduced?0:Math.max(0,g.timer-.6)*10));
    if(p.boost>0 && !reduced)fx('trail',p.x,p.y,ice,.24,{hero:g.hero.name,angle:p.angle});
    if(g.state==='clear' && g.timer<.84 && Math.round(g.timer*60)%6===0)
      blast(g.boss.x+Math.random()*170-85,g.boss.y+Math.random()*148-74,1.22);
    for(let i=particles.length-1;i>=0;i--){
      const q=particles[i];q.life-=STEP;
      if(q.life<=0){particles[i]=particles[particles.length-1];particles.pop();continue;}
      q.x+=q.vx*STEP;q.y+=q.vy*STEP;
    }
    if(particles.length>780)particles.splice(0,particles.length-780);
  }
  function background(g){
    const img=art(g.spec.art);
    rect(-15,-15,W+30,H+30,dark);
    if(img.naturalWidth){
      const offset=clamp(g.world/75,0,1);
      c.drawImage(img,-10-offset*199,-65+(g.player.y-360)*-.054,W+220,H+130);
    }
    rect(-15,-15,W+30,H+30,'#02051c67');
    for(const s of stars){
      const x=((s.x-travel*s.depth**2*19)%W+W)%W;
      c.globalAlpha=.44+Math.sin(g.time*2+s.phase)*.24;
      const z=s.depth;
      rect(x,s.y,(z*z*.37)*(g.player.boost>0?6:1+g.timer*4),z*.57,z>3?'#beecff':'#fdd6ef');
    }
    c.globalAlpha=1;
    if(g.player.buffs.freeze)rect(0,0,W,H,'#338aff20');
  }
  function effects(){
    for(const q of particles){
      const {x,y,color,size}=q, a=q.life/q.total;
      c.globalAlpha=Math.min(1,a*2);
      switch(q.type){
        case 'spark':
          line(x,y,x+q.vx*.043*a,y+q.vy*.043*a,color,size*a);break;
        case 'fire':{
          const r=size*a;rect(x-r,y-r,r*2,r*2,a>.75?'#fffbd2':a>.48?'#ffb62e':color);
          rect(x-r*.6,y-r*.6,r*1.2,r*1.2,a>.5?'#fffed1':'#ffc13e');break;
        }
        case 'flare':glow(x,y,q.r*a,color);break;
        case 'text':label(q.text,x,y,size||16,color);break;
        case 'ring':circle(x,y,q.r*(1-a**2),color,a*4);break;
        case 'trail':c.globalAlpha=a*.52;ship(q.hero,x,y,q.angle);break;
        case 'arc':{
          for(const w of [7,2]){
            c.beginPath();c.moveTo(x,y);
            for(let i=1;i<=12;i++)c.lineTo(x+(q.tx-x)*i/12,y+(q.ty-y)*i/12+Math.sin(i*4.7)*11);
            c.lineWidth=w;c.strokeStyle=w===7?'#297fff':'white';c.stroke();
          }
        }
      }
    }
    c.globalAlpha=1;
  }
  function drawBoss(g){
    const b=g.boss;
    if(!b || (g.state==='clear' && g.timer>.52))return;
    const color=g.spec.color;
    c.save();c.translate(b.x,b.y);
    c.globalAlpha=.42;
    glow(0,0,395,color);
    const t=b.age*.5;
    for(let i=0;i<6;i++){
      const a=i*TAU/6+t;
      circle(0,0,128+Math.sin(t)*5,color,b.phase?5:2,a,a+.68);
    }
    c.globalAlpha=1;
    ship(g.stage,0,0,g.stage===7?t:Math.sin(b.age*2)*.06,b.flash);
    if(b.barrier>0){circle(0,0,134,'#fff',4);dot(0,0,131,'#fd668844');}
    if(b.fire<.38)glow(-46,0,124*(1-b.fire/.38),red);
    c.restore();
  }
  function aceEffects(g){
    for(const pulse of g.pulses){
      const {x,y,r}=pulse;
      if(!r)continue;
      c.save();c.globalAlpha=1-pulse.age/.46;
      circle(x,y,r,'#fff9c4',6);
      circle(x,y,r*.9,pulse.emp?ice:'#ff982c',3);
      for(let i=0;i<20;i++){
        const a=i*TAU/20+pulse.age;
        circle(x,y,r*.96,pulse.emp?ice:gold,12,a,a+.19);
      }
      if(!reduced)glow(x,y,r*2,'#ff650f',.12);
      c.restore();
    }
  }
  function ace(e){
    const {x,y,age}=e;
    glow(x,y,152,'#ff8d18');
    for(let i=0;i<4;i++){
      const angle=i*TAU/4+age*2;
      circle(x,y,57,gold,3,angle,angle+.92);
      circle(x,y,62,'#ff9332',2,angle,angle+.35);
    }
    label('ACE',x,y-77,18,gold);
    rect(x-37,y-67,74,6,dark);rect(x-36,y-66,72*e.hp/e.max,4,gold);
  }
  function drawRelays(g){
    const b=g.boss;
    if(!b)return;
    for(const e of g.foes){
      if(e.form!=='relay' || e.x>W+50)continue;
      // A pulse travels down each live connection before a joint attack.
      const color=b.link?gold:g.spec.color;
      line(b.x,b.y,e.x,e.y,'#110827',6);
      line(b.x,b.y,e.x,e.y,color,b.link?3:1);
      if(b.link && !reduced){
        const a=(b.age*2)%1;
        glow(b.x+(e.x-b.x)*a,b.y+(e.y-b.y)*a,44,gold);
      }
      glow(e.x+e.r,e.y,49,color,.45);
      ship(e.type,e.x,e.y,Math.sin(e.age*5)*.11,e.flash);
      if(e.age<1)dot(e.x,e.y,38,'#a3eaff75');
      circle(e.x,e.y,38,e.age<1?'white':color,3);
      rect(e.x-30,e.y-50,60,8,dark);
      rect(e.x-28,e.y-48,56*e.hp/e.max,4,color);
      if(b.link && b.fire<.42)glow(e.x-29,e.y,60,gold);
    }
  }
  function drawFoes(g){
    aceEffects(g);
    for(const e of g.foes){
      if(e.form==='relay')continue;
      if(e.form==='raid'){
        if(e.age<0)continue;
        c.save();c.translate(e.x,e.y);c.rotate(e.angle);
        glow(-25,0,76,'#ff3856',.36);
        line(-58,0,-14,0,'#ff915f',4);
        ship(e.type,0,0,Math.PI,e.flash);
        c.restore();continue;
      }
      if(e.x>W+50)continue;
      const t=e.age;
      const angle=e.type==='mine'?t*.84:Math.sin(t*5)*.11;
      const color=e.type==='moth'?'#a6ff42':e.type==='dart'?'#ff9238':'#fc4377';
      const entry=e.wing?clamp(1-t/Rift.entrance,0,1):0;
      if(e.ace)ace(e);
      if(e.wing && !reduced){
        const x=e.x+e.r, y=e.y, length=25+entry*190;
        const ty=y+entry*e.side*107;
        const trail=c.createLinearGradient(x,y,x+length,ty);
        trail.addColorStop(0,entry?'#fff3ff':color);
        trail.addColorStop(1,color+'00');
        line(x,y,x+length,ty,trail,entry?6:3);
      }
      if(e.type!=='mine')glow(e.x+e.r,e.y,49,color,.45);
      c.globalAlpha=1-entry*.73;
      ship(e.type,e.x,e.y,angle,e.flash,e.ace ? 1.21 : e.wing ? .82 : 1);
      c.globalAlpha=1;
      if(e.fire<.25 && e.x>g.player.x+100)glow(e.x-e.r,e.y,38,'#ffa341');
    }
    drawBoss(g);
  }
  function aura(hero,length){
    glow(-14,0,117,hero.color,.58);
    const trail=c.createLinearGradient(-length-32,0,0,0);
    trail.addColorStop(0,hero.color+'00');trail.addColorStop(1,hero.color);
    for(let i=-2;i<=2;i++){
      const span=length*(1-Math.abs(i)*.18);
      line(-27-span,i*6,-10,i*8,trail,3);
      dot(-32-span*.71,i*7,1.5,hero.color);
    }
  }
  function pilot(g){
    const p=g.player;
    if(!p.hp)return;
    const {x,y,buffs}=p;
    c.save();c.translate(x,y);c.rotate(p.angle);
    if(p.beam>0){
      const w=31+4*Math.sin(g.time*64);
      rect(35,-w,1500,w*2,'#ff44cb66');
      rect(35,-w*.54,1500,w*1.08,'#ff77ee');
      rect(35,-6,1500,12,'white');
      glow(43,0,192,'#ff7cfa');
    }
    const hot=p.boost>0;
    if(Math.cos(p.angle)<0)c.scale(1,-1);
    aura(g.hero,hot?176:59+Math.sin(g.time*51)*14);
    if(buffs.wing)for(const k of [-1,1]){
      glow(-38,k*46,48,ice,.33);
      ship(g.hero.name,-17,k*46,0,0,.43);
    }
    if(p.immune>0 && !hot && Math.floor(g.time*10)%2===0)c.globalAlpha=.45;
    ship(g.hero.name,0,0);c.globalAlpha=1;
    glow(43,-7,24,g.hero.color);
    if(hot || p.shield || p.immune>0){
      circle(0,0,54,hot?'white':ice,hot?5:2);
      dot(0,0,53,'#29cbff27');
      if(p.shield===2)circle(0,0,58,'#419cff',2);
    }
    c.restore();
  }
  // Freeze the battle, then scatter the hero's light into a fading constellation.
  function fallen(g){
    const t=g.timer,{x,y,angle}=g.player,{name,color}=g.hero;
    const gather=clamp(t/.53,0,1),burst=clamp((t-.53)/1.21,0,1);
    c.save();
    rect(0,73,W,592,'rgba(2,4,27,'+gather*.76+')');
    c.translate(x,y);
    if(reduced){
      c.globalAlpha=1-burst;
      ship(name,0,0,angle);glow(0,0,125,color);c.restore();return;
    }
    if(!burst){
      glow(0,0,180*gather,color);
      ship(name,0,0,angle,gather*.14,1+gather*.48);
      circle(0,0,148*(1-gather),color,4);
    }
    c.globalAlpha=1-burst;
    for(let i=0;i<72;i++){
      const a=i*2.4,length=110+(i*77)%305;
      const r=length*(1-gather+(1-(1-burst)**3));
      const dx=Math.cos(a),dy=Math.sin(a);
      const tint=i%3?color:'white';
      line(dx*r,dy*r,dx*r*(.89+.11*burst),dy*r*(.89+.11*burst),tint,2);
      const size=(i%5+2)*(1-burst);
      rect(dx*r-size/2,dy*r-size/2,size,size,tint);
    }
    if(burst){
      circle(0,0,410*Math.sqrt(burst),color,5*(1-burst));
      glow(0,0,730*(1-burst),color,.17);
      glow(0,0,335*(1-burst),'#ffffff');
      glow(0,0,595*(1-burst),ice,2.4);
    }
    c.restore();
  }
  // The gate and hero share the simulation clock on slower screens.
  function departure(g){
    const {player:p,hero,timer:t}=g;
    const {jump,arrival}=Rift.exit;
    const phase=(a,b)=>clamp((t-a)/(b-a),0,1);
    const ease=u=>u*u*(3-2*u);
    const open=ease(phase(.56,1.42))*(1-ease(phase(arrival,arrival+.35)));
    const align=ease(phase(.12,1.46)), charge=ease(phase(1.28,jump));
    const fly=phase(jump,arrival), vanish=ease(phase(arrival-.14,arrival));
    const x=1000,y=415, hue=g.spec.color;
    c.save();
    rect(0,74,W,591,'rgba(2,5,27,'+align*.42+')');
    if(open>0){
      c.save();c.translate(x,y);
      c.scale(.5*open,open);
      glow(0,0,655,hue);
      dot(0,0,177,'#040c33');
      glow(0,0,380,'#3237cb');
      // Receding hoops and starlines give the aperture depth.
      for(let i=0;i<7;i++){
        const a=(i/7+(reduced?0:t*.88))%1;
        c.globalAlpha=.8*a;
        circle(56*(1-a),0,176*a,ice,1+3*a);
      }
      c.globalAlpha=1;
      glow(53,0,153,ice);
      circle(0,0,177,ice,12);
      circle(0,0,177,'white',5);
      for(let i=0;i<18;i++){
        const a=i*TAU/18+(reduced?0:t*1.6);
        circle(0,0,195,i%3?ice:gold,i%3?4:9,a,a+.23);
        circle(0,0,211,hue,3,-a,-a+.14);
        dot(187*Math.cos(a),187*Math.sin(a),3,'white');
      }
      c.restore();
      if(!reduced)for(let i=0;i<90;i++){
        const a=i*2.4, v=1-(t*(.7+i%6*.1)+i*.41)%1;
        const r=(210+480*v*v)*open, dx=Math.cos(a),dy=Math.sin(a)*.61;
        c.globalAlpha=(1-v)*open;
        line(x+r*dx,y+r*dy,x+(r+12+fly*90)*dx,y+(r+12+fly*90)*dy,i%4?ice:gold,1+i%3);
      }
      c.globalAlpha=1;
    }
    if(t<arrival){
      const launch=fly*fly;
      const px=p.x+(355-p.x)*align+(x-355)*launch;
      const py=p.y+(y-p.y)*align+(reduced?0:Math.sin(align*Math.PI)*47);
      const zoom=(Rift.scale+align*(reduced?0:1.59))*(1-vanish);
      c.save();
      c.translate(px,py);c.scale(zoom,zoom);
      c.rotate((1-align)*p.angle+(reduced?0:.17*Math.sin(align*TAU)));
      if(charge>0){
        c.globalAlpha=charge*.65;
        glow(-42,0,155,hero.color,.9);
        c.globalAlpha=1;
      }
      aura(hero,60+10*Math.sin(48*t)+charge*45+fly*450);
      const i=Rift.heroes.indexOf(hero);
      c.drawImage(roster,i%2*768,Math.floor(i/2)*512,768,512,-46.5,-31,93,62);
      c.restore();
    }
    if(t>=jump && !reduced){
      const hit=phase(arrival-.1,arrival+.48);
      c.globalAlpha=(1-fly)**2;
      circle(268,y,18+fly*284,hero.color,6);
      c.globalAlpha=Math.sin(hit*Math.PI);
      glow(x,y,1100,ice,.07);
      glow(x,y,430,'#ffffff');
      circle(x,y,hit*440,'white',4*(1-hit));
    }
    c.restore();
  }
  function projectiles(g){
    for(const s of g.shots){
      const color={pulse:g.hero.color,wing:'#4cff9c',plasma:'#ff439b',lance:'#b76aff',seeker:'#ff9939',star:'#ffae52'}[s.kind];
      const w=s.kind==='lance'?69:s.kind==='wing'?20:33;
      c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(s.vy,s.vx));
      glow(0,0,w*2.3,color,g.player.buffs.rapid ? .32 : .47);
      rect(-w+10,-4,w,8,color);rect(-w+14,-2,w-2,4,'#fff');
      c.restore();
    }
    for(const ray of g.rays){
      if(ray.time<.96){
        c.globalAlpha=.55+.28*Math.cos(ray.time*21);
        rect(0,ray.y-1,W,2,'#ff4673');
        for(let x=0;x<W;x+=50)rect(x,ray.y-4,22,8,red);
        c.globalAlpha=1;label('!!',50,ray.y-20,22,red);
      }else{
        const r=ray.width;
        rect(0,ray.y-r,W,r*2,'#ff284d66');rect(0,ray.y-r/2,W,r,red);rect(0,ray.y-r/4,W,r/2,'white');
      }
    }
    for(const s of g.bullets){
      glow(s.x,s.y,s.r*6,s.color);dot(s.x,s.y,s.r+2,'#610927');
      dot(s.x,s.y,s.r+1,s.color);dot(s.x,s.y,s.r*.55,'#fff9da');
    }
    for(const item of g.pickups){
      const [name,color,,,letter]=powers[item.key], {x,y}=item;
      glow(x,y,91,color);
      c.save();c.translate(x,y);c.rotate(Math.PI/4);
      rect(-18,-18,36,36,color);rect(-15,-15,30,30,dark);
      c.restore();
      label(letter,x,y+1,17,color,'center',true);label(name.toUpperCase(),x,y+38,15,color);
    }
  }
  // Strike lines converge at the same point as the camera. Keep them behind
  // combat so the color of a pickup never changes the color of incoming fire.
  function camera(g){
    if(!impact){background(g);return;}
    const {age,duration,zoom,color}=impact;
    const t=age/duration;
    const weight=t<.2?1-(1-5*t)**3:Math.cos((t-.2)*Math.PI/.8)*.5+.5;
    const scale=1+weight*zoom;
    const p=g.player;
    const x=alarm>0 || g.state==='clear'?clamp(1010,p.x-340,p.x+340):p.x;
    const y=alarm>0 || g.state==='clear'?clamp(360,p.y-160,p.y+160):p.y;
    c.translate(x,y);c.scale(scale,scale);c.translate(-x,-y);
    background(g);
    c.save();c.translate(x,y);
    // Use the distance to the frame on each axis, even near a corner.
    for(let i=0;i<88;i++){
      const angle=i*TAU/88+.015*Math.sin(37*i);
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const edge=Math.min((dx>0?W-x:x)/Math.abs(dx),(dy>0?H-y:y)/Math.abs(dy));
      if(edge<118)continue;
      const start=edge*(.54+.32*((i*.617+t*1.8)%1));
      const width=i%5?2:7;
      c.globalAlpha=weight*(i%5?.68:.33);
      c.fillStyle=i%6?color:'#fff';
      c.beginPath();c.moveTo(dx*start,dy*start);
      c.lineTo(dx*edge-dy*width,dy*edge+dx*width);
      c.lineTo(dx*edge+dy*width,dy*edge-dx*width);c.fill();
    }
    c.restore();
  }
  function guardian(g){
    if(reduced || alarm<=.84)return;
    const age=1.85-alarm, color=g.spec.color;
    const slide=Math.max(0,1-age/.18)**3+Math.max(0,1-(alarm-.84)/.22)**3;
    c.save();c.translate(425+slide*900,193);
    c.transform(1,-.065,-.32,1,0,0);
    rect(-28,-8,1000,215,dark);
    rect(-44,0,9,199,color);rect(-62,33,5,166,'white');
    rect(-19,0,990,199,color);
    rect(-19,192,990,4,'white');
    c.beginPath();c.rect(-13,6,980,180);c.clip();
    const gradient=c.createLinearGradient(130,160,825,10);
    gradient.addColorStop(0,'#120e2d');gradient.addColorStop(.53,'#26183b');gradient.addColorStop(1,color);
    rect(-13,6,980,180,gradient);
    c.save();c.translate(679,92);c.rotate(age*.28);
    for(let i=0;i<28;i++){
      c.rotate(TAU/28);c.beginPath();c.moveTo(0,0);c.lineTo(720,0);c.lineTo(720,55);
      c.fillStyle=color+'50';c.fill();
    }
    c.restore();
    for(let j=0;j<13;j++)for(let i=0;i<16;i++)
      dot(6+i*14+j%2*7,10+j*14,3.2-i*.19,color+'76');
    for(let i=0;i<18;i++){
      const start=476+(i*183-age*535+900)%430;
      line(start,11+i*10,start+64+i%5*25,11+i*10,i%3?'#ffffffad':color,i%3?1:4);
    }
    c.transform(1,.065,.32,1,0,0);
    const scale=1.66+Math.max(0,.42-age)*1.45+age*.09;
    glow(670,101,594,color);
    ship(g.stage,686-age*17,95,-.13+age*.07,Math.max(0,.3-age),scale);
    c.translate(42,20);c.rotate(-.055);c.transform(1,0,-.15,1,0,0);
    rect(0,0,328,37,color);
    c.textAlign='left';c.textBaseline='middle';c.fillStyle=dark;
    c.font='16px Press, monospace';c.fillText('!!  GUARDIAN '+num(g.stage+1),14,20);
    for(let i=0;i<3;i++)rect(264+18*i,0,9,37,dark);
    const title=g.spec.boss.toUpperCase();
    c.font='800 80px Oxanium, sans-serif';c.lineJoin='round';
    c.strokeStyle='#070520';c.lineWidth=14;c.strokeText(title,0,95,488);
    c.fillStyle=color;c.fillText(title,0,97,488);
    c.fillStyle='white';c.fillText(title,0,92,488);
    c.restore();
  }
  function specialBanner(hero){
    const {age,name,top}=portraitFX;
    const i=Rift.heroes.indexOf(hero),color=hero.color;
    const slide=Math.max(0,1-age/.13)**3+Math.max(0,(age-.66)/.19)**3;
    c.save();c.translate(-530*slide,top?185:516);
    c.transform(1,-.06,-.33,1,0,0);
    rect(-15,-6,470,128,dark);
    rect(-15,0,465,116,color);
    rect(461,0,10,116,color);rect(477,0,4,116,'white');
    c.beginPath();c.rect(-15,5,458,106);c.clip();
    const ink=c.createLinearGradient(50,0,370,0);
    ink.addColorStop(0,color);ink.addColorStop(.55,dark);ink.addColorStop(1,'#172044');
    rect(-15,5,458,106,ink);
    for(let j=0;j<15;j++){
      const x=(351*j+age*520)%485;
      line(x-110,j*8,x,j*8,j%3?color+'65':'#ffffff70',j%4?1:4);
    }
    c.transform(1,.06,.33,1,0,0);
    // Crop the full-resolution illustration separately from the flight sprite.
    const offset=[-75,-84,-51,-68][i];
    c.drawImage(roster,i%2*768,Math.floor(i/2)*512,768,512,-314+age*40,offset,590,393);
    c.transform(1,-.06,-.21,1,0,0);
    rect(219,25,154,27,color);
    c.textAlign='center';c.textBaseline='middle';c.font='14px Press, monospace';c.fillStyle=dark;
    c.fillText(hero.name.toUpperCase(),296,40);
    c.font='800 43px Oxanium, sans-serif';c.lineJoin='round';
    c.lineWidth=8;c.strokeStyle=dark;c.strokeText(name.toUpperCase(),326,81,207);
    c.fillStyle='white';c.fillText(name.toUpperCase(),326,81,207);
    c.restore();
  }
  function capsuleBanner(){
    const {life,name,color,key}=notice;
    const enter=reduced?1:clamp((1.72-life)*8,0,1);
    c.save();c.globalAlpha=Math.min(1,life*4);
    // Stay clear of a hero hugging the bottom of the field.
    c.translate(640,notice.top?158:625);
    c.scale(1+.28*Math.sin(Math.PI*enter),1);c.transform(1,-.04,-.2,1,0,0);
    rect(-130,-22,260,45,dark);rect(-130,20,260,4,color);
    rect(-130,-22,48,42,color);
    for(let i=0;i<3;i++)rect(136+i*10,-22,5,46,color);
    c.font='21px Press, monospace';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=dark;c.fillText(powers[key][4],-106,1);
    label(name.toUpperCase(),23,1,27,color);
    c.restore();
  }
  const format=n=>String(n).padStart(7,'0');
  const num=n=>String(n).padStart(2,'0');
  function hud(g){
    // Warnings stay anchored to the edge during a zoom.
    for(const e of g.foes){
      if(e.form!=='raid' || e.i || e.age>=0 || e.age<=-1.12)continue;
      const [x,y,a]=e.route;
      c.save();c.translate(x,y);c.rotate(a);
      const ahead=reduced?0:(e.age*42+64)%16;
      glow(31,0,107,'#ff3248');
      for(let i=0;i<3;i++){
        const dx=12+ahead+14*i;
        for(const sign of [-1,1])line(dx,sign*12,dx+9,0,i===2?'white':gold,5);
      }
      c.restore();
    }
    const {player:p,boss:b}=g;
    const ratio=g.target?g.score/g.target:0;
    const close=ratio>=.75&&!g.record, urgent=close && ratio>=.92;
    const pulse=close&&!reduced?(1+Math.sin(g.time*(urgent?17:8)))*1.9:0;
    const scoreColor=g.record?gold:urgent?'#ff8561':close?gold:ice;
    const tall=portrait.matches;
    const mode=g.ranked?'RANKED':'CHECKPOINTS';
    if(tall){
      rect(0,-107,W,180,'#070e2e');
      rect(0,665,W,188,'#070e2e');
      label(mode+'   /   '+num(g.stage+1)+'   /   '+g.spec.name.toUpperCase(),640,31,37,ice);
      rect(0,71,W,3,'#5077ba');
      rect(0,665,W,3,'#5077ba');
    } else {
      rect(0,0,W,73,'#040925e0');rect(0,72,W,2,'#597bb68a');
      label(mode+'   ·   STAGE '+num(g.stage+1)+' / 10',640,20,16,g.ranked?gold:ice);
      label(g.spec.name.toUpperCase(),640,46,24);
    }
    c.save();
    if(tall){c.translate(24,-99);c.scale(2.23,1.64);}
    label('SCORE',30,18,16,scoreColor,'left');
    if(close || record>0){
      c.globalAlpha=.43;glow(123,46,260,scoreColor,.35);c.globalAlpha=1;
    }
    label(format(g.score),30,47,24+pulse,scoreColor,'left',true);
    label('BEST',277,18,16,gold,'left');label(format(g.best),277,47,24,gold,'left',true);
    if(!g.record && g.target){
      rect(30,65,168*ratio,3,scoreColor);
      if(close){
        const gap=urgent?5:9;
        for(let i=0;i<3;i++){
          const x=29+((reduced?i/3:(g.time*(urgent?1.9:1.1)+i/3)%1)*ratio)*161;
          line(x,65,x+gap,65,'#fffbe1',5);
        }
      }
    }
    c.restore();
    c.save();
    if(tall){c.translate(-1138,661);c.scale(1.95,1.62);}
    label('HEALTH',824,20,16,p.hp<3?red:ice,'left');
    for(let i=0;i<6;i++)rect(825+i*29,35,24,19,i>=p.hp?'#303855':p.hp<3?red:ice);
    label('BOOST',1040,20,16,p.cool>0?'#bfbfdd':gold,'left');
    rect(1040,35,136,19,'#363450');rect(1040,35,136*clamp(1-p.cool/p.recharge,0,1),19,gold);
    c.restore();
    if(b && b.hp>0){
      rect(389,79,502,41,'#0c0825cf');
      const title=g.spec.boss.toUpperCase()+'  '+['I','II','III'][b.phase];
      label(title+(b.link?'   /   '+b.link.toUpperCase():''),640,92,18,b.link?gold:g.spec.color);
      rect(402,105,476,8,'#302039');rect(402,105,476*b.hp/b.max,8,b.barrier>0?'#fff':red);
      for(const n of [1,2])rect(400+476*n/3,104,4,10,dark);
    }
    if(!tall)rect(0,665,W,55,'#040920d1');
    label(b?'BOSS':'WAVE '+num(Math.max(1,g.wave))+' / '+g.spec.plan.length,27,tall?701:694,tall?34:19,ice,'left');
    const pop=reduced?0:Math.max(0,chainPop)*16;
    const streak=g.chain>0?g.chain+' CHAIN  ×'+g.multiplier:'×1  COMBO';
    label(streak,tall?27:187,tall?748:694,(tall?32:18)+pop,g.multiplier>1?gold:'#dddfff','left');
    const special=Rift.specials[p.special];
    const status=p.charge>0?Math.ceil(p.charge)+'s':'READY';
    const sx=tall?27:382, sy=tall?791:688;
    label(special.name.toUpperCase()+'  '+status,sx,sy,tall?32:18,special.color,'left');
    rect(sx,sy+(tall?22:14),tall?356:180,5,'#353455');
    rect(sx,sy+(tall?22:14),(tall?356:180)*(1-p.charge/(p.specialTime||Rift.recharge)),5,special.color);
    let x=1255;
    const active=Object.keys(p.buffs);
    if(p.shield)active.unshift('shield');
    for(const k of active){
      const [name,color,,seconds]=powers[k];
      const w=tall?Math.min(210,850/active.length):Math.min(122,670/active.length);
      const y=tall?797:688;
      label(k==='shield'?name+' ×'+p.shield:name,x-w/2,y,tall?Math.min(33,w*.18):Math.min(18,w*.16),color);
      rect(x-w+8,y+14+(tall?11:0),w-16,tall?8:4,'#38365d');
      rect(x-w+8,y+14+(tall?11:0),(w-16)*(seconds?p.buffs[k]/seconds:1),tall?8:4,color);
      x-=w;
    }
    if(!active.length && !b)label(g.kills+' DOWN',1250,tall?802:694,tall?33:18,'#ccdcfa','right');
    if(record>0){
      const a=Math.min(1,record*3,(2.6-record)*5);
      c.globalAlpha=a;
      c.save();c.translate(224,111);c.scale(.72+.28*a,1);
      rect(-178,-23,356,46,'#261731e6');
      rect(-178,-24,356,3,gold);rect(-178,21,356,3,gold);
      label('NEW BEST!',0,1,23,gold,'center',true);
      for(const side of [-1,1])for(let i=0;i<3;i++){
        const dx=side*(124+i*12+Math.sin(record*9)*4);
        line(dx,-8,dx+side*7,0,gold,3);line(dx,8,dx+side*7,0,gold,3);
      }
      c.restore();c.globalAlpha=1;
    }
    if(g.time<1.3 && g.state==='flight'){
      c.globalAlpha=clamp((1.3-g.time)*2,0,1);
      label('STAGE '+num(g.stage+1),640,279,18,ice,'center',true);
      label(g.spec.name.toUpperCase(),640,333,55);c.globalAlpha=1;
    }
    if(alarm>0 && reduced){
      c.globalAlpha=Math.min(1,alarm*2);
      label('!  WARNING  !',640,281,23,red,'center',true);
      label(g.spec.boss.toUpperCase(),640,337,54);c.globalAlpha=1;
    }
    if(g.state==='clear' && g.timer>.32){
      const reveal=clamp((g.timer-.32)*3,0,1);
      c.globalAlpha=reveal;
      for(const sign of [-1,1]){
        line(640+sign*265,175,640+sign*(265+145*reveal),175,gold,3);
        dot(640+sign*265,175,5,gold);
      }
      label('STAGE '+num(g.stage+1)+' CLEAR',640,175,34,gold,'center',true);
      label('+'+g.bonus+'   /   '+g.kills+' DOWN',640,230,29);
      c.globalAlpha=1;
      const fade=clamp(1-(Rift.exit.end-g.timer)/.32,0,1);
      if(fade){c.globalAlpha=fade;rect(0,-107,W,960,dark);c.globalAlpha=1;}
    }
  }
  function draw(g){
    const height=portrait.matches?960:H;
    const ratio=clamp(Math.ceil(canvas.clientWidth*devicePixelRatio/W*4)/4,1,1.5);
    if(canvas.width!==W*ratio || canvas.height!==height*ratio){
      canvas.width=W*ratio;canvas.height=height*ratio;
    }
    c.setTransform(ratio,0,0,ratio,0,portrait.matches?107*ratio:0);
    c.save();
    if(shake>0 && !reduced)c.translate((Math.random()-.5)*shake*29,(Math.random()-.5)*shake*29);
    camera(g);
    // Reveal the linked helpers as their entry shields drop at one second.
    drawRelays(g);guardian(g);
    if((portraitFX || notice?.life>0) && g.state==='flight'){
      c.save();c.setTransform(ratio,0,0,ratio,0,portrait.matches?107*ratio:0);
      if(portraitFX)specialBanner(g.hero);
      if(notice?.life>0)capsuleBanner();
      c.restore();
    }
    drawFoes(g);effects();
    if(g.state==='clear')departure(g);
    else if(g.state==='lost'){projectiles(g);fallen(g);}
    else {pilot(g);projectiles(g);}
    c.restore();
    if(flash>0 && !reduced){c.globalAlpha=flash;rect(0,0,W,H,red);c.globalAlpha=1;}
    hud(g);
  }
  return {handle,draw,update,reset,art,ready,num,format};
})();
