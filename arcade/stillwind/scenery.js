const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const TAU=2*Math.PI;
const art={};
for(const name of ['gifts','friends','bloom','ember','bloomRest','emberRest','cover','head','isles',...Journey.skies.map(s=>s.art),'relics','peaks','farewell',
  'sunrise','moonrise','haven','sakura','nestlings','dreaming','voyage','horizon','storm','den']){
  const pic=new Image();
  pic.src=window.paintings?.[name]||('art/'+name+'.webp');
  art[name]=pic;
}
const ginkgo=document.querySelector('.crest img');
class Scenery{
  constructor(canvas){
    this.canvas=canvas;
    this.c=canvas.getContext('2d');
    this.dust=Array.from({length:135},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
    this.sparks=[];this.ripples=[];this.trail=[];
    this.orbs={};
    this.resize();
  }
  resize(){
    const d=Math.min(2,devicePixelRatio||1);
    this.w=innerWidth;this.h=innerHeight;
    this.canvas.width=Math.round(this.w*d);this.canvas.height=Math.round(this.h*d);
    this.d=d;
    this.scale=Math.min(this.h/695,this.w/850,Math.max(this.w/1480,this.h/900));
    this.W=this.w/this.scale;this.H=this.h/this.scale;
  }
  reset(){this.sparks.length=this.ripples.length=this.trail.length=0}
  glow(x,y,r,col='#ffbb57',opacity=1){
    const c=this.c;
    if(!this.orbs[col]){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=160;
      const ctx=canvas.getContext('2d'),gr=ctx.createRadialGradient(80,80,0,80,80,80);
      gr.addColorStop(0,col);gr.addColorStop(.28,col+'80');gr.addColorStop(1,col+'00');
      ctx.fillStyle=gr;ctx.fillRect(0,0,160,160);
      this.orbs[col]=canvas;
    }
    const a=c.globalAlpha;c.globalAlpha*=clamp(opacity);
    c.drawImage(this.orbs[col],x-r,y-r,r*2,r*2);c.globalAlpha=a;
  }
  star(x,y,r,col='#fff6c2'){
    const c=this.c;c.fillStyle=col;c.beginPath();
    c.moveTo(x,y-r*1.5);c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+r*1.5);
    c.quadraticCurveTo(x,y,x-r,y);c.quadraticCurveTo(x,y,x,y-r*1.5);c.fill();
  }
  ring(x,y,r,col,width=1,portion=1,start=-Math.PI/2){
    const c=this.c;c.beginPath();c.strokeStyle=col;c.lineWidth=width;
    c.arc(x,y,r,start,start+TAU*portion);c.stroke();
  }
  burst(x,y,col='#ffe396',n=20){
    for(let i=0;i<n;i++){
      const a=Math.random()*TAU,speed=35+Math.random()*140;
      this.sparks.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r:2+Math.random()*5,col,life:1});
    }
    this.ripples.push({x,y,col,life:1});
  }
  particles(time,cover,level=0,cam={x:0,y:0}){
    const {w,h,c}=this;
    c.save();
    c.globalCompositeOperation='lighter';
    for(let i=0;i<this.dust.length;i++){
      const [a,b,z,q]=this.dust[i];
      let x=(a*w-time*(5+z*13)-cam.x*(.05+z*.3))%(w+50);
      let y=(b*h+time*(z>.65?-6:3)-cam.y*(.08+z*.15))%(h+50);
      if(x<0)x+=w+50;if(y<0)y+=h+50;
      x+=Math.sin(time*z+q*19)*18-25;y-=25;
      const pulse=.5+.5*Math.sin(time*(.6+q)+i);
      c.globalAlpha=(.15+pulse*.74)*(level>2?.58:1);
      if(z>.68){
        this.glow(x,y,11*q+4,'#ed9d42',.5);
        this.star(x,y,1+q*2.2,'#ffd792');
      }else{
        this.star(x,y,.65+z*2,'#b2eaff');
      }
    }
    c.restore();
    if(cover)return;
    if([6,9,10,11,14,18,23].includes(level)){
      for(const [a,b,z,q] of this.dust.slice(0,35)){
        const x=((a*w-time*(18+z*26)-cam.x*q)%(w+80)+(w+80))%(w+80)-30;
        const y=((b*h+time*23-cam.y*z+Math.sin(time+q*12)*12)%(h+80)+(h+80))%(h+80)-30;
        c.save();c.translate(x,y);c.rotate(q*16+time*z*2);c.scale(1,Math.sin(q+time*1.8));
        c.fillStyle=level===14?'#ffffffe5':'#ffd2e6ee';c.beginPath();c.ellipse(0,0,2+z*5,1+z*2,0,0,TAU);c.fill();c.restore();
      }
    }
  }
  title(t,end){
    const {c,w,h,d}=this;c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
    this.particles(t,true);
    if(w>h&&!end){
      const ph=Math.max(h,w/2),pos=w/h<=1.4?.30:.26;
      const x=(w-2*ph)*pos+.746*ph,y=(h-ph)/2+.574*ph;
      c.save();c.globalCompositeOperation='lighter';
      this.glow(x,y,ph*.11,'#ec932c',.18+.1*Math.sin(t*1.7));
      for(let i=0;i<26;i++){
        const u=(t*.11+i/26)%1;
        c.globalAlpha=Math.sin(Math.PI*u)*.85;
        this.star(x-ph*u*.26,y+ph*(Math.sin(u*7)*.055+Math.cos(i*15+t)*u*.05),i%4?1.5:3);
      }
      c.restore();
    }
  }
  sky(s){
    const {c,w,h}=this,{cam,level,world,light}=s;
    const pan=clamp(cam.x/world.width);
    const im=art[world.region.art];
    if(im.naturalWidth){
      const ratio=im.naturalWidth/im.naturalHeight;
      const ah=Math.max(w/ratio,h)*1.12,aw=ratio*ah;
      // On narrow screens center the first frame on the moon rather than empty sky.
      const shift=w<h ? (level===0?.77-.63*pan:level===9?.74-.63*pan:.2+.63*pan) :
        (level===0?.48+.52*pan:level===9?.93-.87*pan:pan);
      c.drawImage(im,(w-aw)*shift,(h-ah)*clamp(cam.y/2000),aw,ah);
    }
    if([0,3,6,7,8,9].includes(level) && art.peaks.naturalWidth){
      const spread=world.width*.38;
      for(let i=0;i<4;i++){
        const off=(i%2?.84:.71)+(i%3)*.08+level*.014;
        const height=h*(1.3+i%3*.26), top=h*(off-.00019*cam.y);
        const x=(i*spread*.36-cam.x*.38)*this.scale+w*(i%2?.33:.08);
        if(x+height*.26<0||x-height*.26>w)continue;
        c.save();c.globalAlpha=({0:.87,3:.45,6:.56,7:.22,8:.3,9:.22})[level];
        c.translate(x,top);if(i%2)c.scale(-1,1);
        c.drawImage(art.peaks,-height*.25,0,height*.5,height);
        c.restore();
      }
    }
    const shade=Math.max(.07,.49-.029*level)*(1-light*.84);
    c.fillStyle='rgba(3,9,42,'+shade+')';c.fillRect(0,0,w,h);
    // Warmth returns from the horizon with every collected leaf.
    c.save();c.globalCompositeOperation='screen';
    this.glow(w*(.68-pan*.33),h*.6,w*.72,'#ff9f61',light*.19);
    c.restore();
    const v=c.createRadialGradient(w*.5,h*.46,h*.22,w*.5,h*.5,Math.hypot(w,h)*.58);
    v.addColorStop(0,'#03143600');v.addColorStop(1,level<2?'#04112b8a':'#12224d55');
    c.fillStyle=v;c.fillRect(0,0,w,h);
    this.particles(s.time,false,level,cam);
    Passage.air(this,s);
    if(!s.save.bloom[level])Encounters.weather(this,s);
    else Sanctuary.petals(this,s.time,1);
  }
  isle(obj,s,active=false,quiet=false){
    const {c}=this,{x,y,art:id}=obj,w=obj.width||(id===1?465:335);
    const base=y+(obj.kind==='rest'?33:0);
    const srcX=(id%2)*627,srcY=id>=2?620:0;
    const sy=([378,375,950,960][id]-srcY)/627;
    if(art.isles.naturalWidth)c.drawImage(art.isles,srcX,srcY,627,id>=2?634:620,x-w*.5,base-w*sy,w,w*(id>=2?634:620)/627);
    if(s.save.bloom[s.level]&&obj.kind==='rest'){
      Sanctuary.item(c,'flowers',x-w*.31,y+30,w*.29);
      Sanctuary.item(c,'flowers',x+w*.34,y+24,w*.22);
    }
    if(active){
      c.save();c.translate(x,y+12);
      this.glow(0,0,130,'#ffd271',.67);
      c.scale(1,.26);
      for(const r of [108,123])this.ring(0,0,r+4*Math.sin(s.time*2),'#fff5c2',3);
      c.restore();
      this.star(x,y-48+Math.sin(s.time*2)*8,13);
      if(s.hold>0){
        this.ring(x,y-58,32,'#101d4daa',6);
        this.ring(x,y-58,32,'#fff2ae',4,s.hold);
      }
    }else if(!quiet){
      this.glow(x,y+7,78,'#ffbd53',.35);
    }
  }
  leaf(x,y,t,active){
    const c=this.c;
    c.save();c.translate(x,y+Math.sin(t*2+x)*7);
    this.glow(0,0,active?62:49,'#723511',.8);
    this.glow(0,0,active?84:60,'#ffad22',active?.91:.63);
    this.glow(0,-3,38,'#fffacf',.65);
    c.rotate(Math.sin(t*1.9+y)*.27+.25);
    if(active){
      this.ring(0,0,34+3*Math.sin(t*2),'#9c5a29a6',3);
      this.ring(0,0,34+3*Math.sin(t*2),'#fff8bbdc',1.8);
      this.star(0,-35,5);
    }
    const r=active?28:24;
    c.shadowColor='#bd6015';c.shadowBlur=5;
    if(ginkgo.naturalWidth)c.drawImage(ginkgo,-r,-r*.86,r*2,r*1.72);
    c.restore();
  }
  crane(x,y,time,size=1,face=1){
    const c=this.c;
    c.save();c.translate(x,y);c.scale(size*face,size);
    this.glow(0,0,65,'#9ffaff',.74);
    const flap=Math.cos(time*4)*18;
    const pieces=[
      ['#83b1ff',[-8,4],[-4,-29+flap],[12,2]],
      ['#e1feff',[-41,-17],[14,0],[-5,13]],
      ['#fffde5',[-8,6],[22,-21],[19,-9],[11,5]],
      ['#ffe599',[21,-21],[34,-14],[19,-13]],
      ['#fdfdff',[4,4],[-33,-29+flap],[-14,3],[-5,13]],
      ['#91dce6',[-30,-24+flap],[4,4],[-6,9]]
    ];
    for(const [fill,...pts] of pieces){
      c.fillStyle=fill;c.beginPath();for(const p of pts)c.lineTo(...p);c.fill();
    }
    c.restore();
  }
  breeze(s){
    const {player:p,world,time}=s;
    const crane=world.crane,reach=dist(crane,p);
    const strength=clamp((s.still-1.2)*.8);
    if(!strength||reach<95)return;
    const a=Math.atan2(crane.y-p.y,crane.x-p.x),c=this.c;
    const span=Math.min(530,reach);
    c.save();
    c.translate(p.x,p.y);c.rotate(a);
    for(let i=0;i<23;i++){
      const u=(time*.39+i/23)%1;
      c.globalAlpha=strength*Math.sin(u*Math.PI);
      const x=48+u*span,y=Math.sin(u*9-time*2)*20;
      this.glow(x,y,19,'#68fbff',.75);
      this.star(x,y,i%4?4:7,'#c7ffff');
    }
    c.restore();
  }
  compass(g,cam){
    const c=this.c,{W,H}=this;
    const x=g.x-cam.x,y=g.y-cam.y;
    const limX=W*.445,limY=H*.32;
    const f=Math.max(Math.abs(x)/limX,Math.abs(y)/limY);
    if(f<1)return;
    c.save();c.translate(cam.x+x/f,cam.y+y/f);
    c.scale(Math.max(1,1/this.scale*.78),Math.max(1,1/this.scale*.78));
    this.glow(0,0,46,'#132647',.95);
    c.rotate(Math.atan2(y,x));
    c.fillStyle='#fff2b4';c.beginPath();c.moveTo(18,0);c.lineTo(-7,-10);c.lineTo(-2,0);c.lineTo(-7,10);c.fill();
    this.star(-14,0,5);c.restore();
  }
  companions(p,save,t){
    const count=Math.min(5,save.cranes.filter(Boolean).length);
    for(let i=0;i<count;i++){
      const a=p.joints[24+5*i];
      this.crane(a.x-26*p.face,a.y-72-i*20+Math.sin(3*t+i)*14,t+i,.53,p.face);
    }
  }
  frame(s,dt){
    const {c,d,scale,W,H}=this,{world,cam,player:p,time:t,idx,free,level}=s;
    c.setTransform(d,0,0,d,0,0);
    this.sky(s);
    c.save();c.scale(scale,scale);c.translate(W/2-cam.x,H/2-cam.y);
    const visible=(item,m)=>Math.abs(item.x-cam.x)<W*.5+m&&Math.abs(item.y-cam.y)<H*.5+m;
    const goal=free?null:world.targets[idx];
    // Pale brush strokes in the air and miniature flocks crossing the valley
    c.lineWidth=1.4;
    for(let i=0;i<14;i++){
      const x=cam.x+((i*366+cam.x*.1-t*58)%(W+520)+(W+520))%(W+520)-W/2-360;
      const y=cam.y+((i*233+cam.y*.55)%(H+250))-H/2-125;
      c.strokeStyle='#eeffff4a';c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+135,y-34,x+175,y+25,x+300,y-9);c.stroke();
    }
    for(const obj of world.scenery)if(visible(obj,400))this.isle(obj,s,false,true);
    for(const obj of world.islands)if(visible(obj,420))this.isle(obj,s,obj===goal);
    for(const obj of world.targets){
      if(obj.kind==='jump'&&visible(obj,800))Encounters.pad(this,s,obj,obj===goal);
    }
    const crane=world.crane;
    if(s.free&&!s.save.cranes[level])this.breeze(s);
    if(!s.save.cranes[level]&&visible(crane,120))this.crane(crane.x,crane.y+Math.sin(t*2)*10,t,1.24);
    if(!free){
      for(let i=idx;i<world.targets.length;i++){
        const obj=world.targets[i];
        if(obj.kind==='rest')break;
        if(obj.kind!=='leaf'){
          if(Journey.moves[obj.kind]&&!s.trick?.gate&&visible(obj,730))Rings.gate(this,obj,t,i===idx);
          break;
        }
        if(obj!==s.coin&&visible(obj,105))this.leaf(obj.x,obj.y,t,i===idx);
      }
    }
    if(goal?.kind==='visit')Passage.friend(this,s,goal);
    if(s.coin)Passage.coin(this,s.coin,t);
    const inFront=Challenges.locked(s.event)&&s.event.g.kind!=='jump';
    if(!inFront)Encounters.draw(this,s);
    if(s.flourish)Rings.wake(this,s.flourish,t);
    const tint=Challenges.palettes[s.save.trail][1];
    this.trail=this.trail.filter(a=>t-a.t<2.2);
    if(!this.trail.length||dist(p,this.trail.at(-1))>8)this.trail.push({x:p.x,y:p.y,t});
    c.save();c.lineCap='round';c.globalCompositeOperation='lighter';
    for(let i=1;i<this.trail.length;i++){
      const pt=this.trail[i],prev=this.trail[i-1];
      c.globalAlpha=clamp(1-(t-pt.t)/2.2)*.65;
      c.beginPath();c.moveTo(prev.x,prev.y);c.lineTo(pt.x,pt.y);
      if(s.save.trail){
        c.globalCompositeOperation='source-over';
        c.strokeStyle=tint;c.lineWidth=6;c.stroke();
        c.globalCompositeOperation='lighter';
      }
      c.lineWidth=2.5;c.strokeStyle=tint;c.stroke();
      if(i%4===0)this.star(pt.x,pt.y+Math.sin(pt.x*.06+t*3)*12,4,tint);
    }
    c.restore();
    if(!s.hideDragon){
      const tail=p.joints.at(-1);
      this.glow(tail.x,tail.y,92,tint,.5);
      this.glow(p.x,p.y,115,'#b8eaff',.25);
      p.draw(c,art.head,t,s.save.trail?tint:null);
      this.companions(p,s.save,t);
    }
    for(const a of this.sparks){
      a.life-=dt*.85;a.vx*=Math.exp(-dt*2);a.vy-=dt*45;
      a.x+=a.vx*dt;a.y+=a.vy*dt;
      c.globalAlpha=clamp(a.life);
      this.glow(a.x,a.y,a.r*3,a.col,.48);this.star(a.x,a.y,a.r,a.col);
    }
    for(const a of this.ripples){
      a.life-=dt*1.2;c.globalAlpha=clamp(a.life*.82);
      this.ring(a.x,a.y,15+(1-a.life*a.life)*100,a.col,2);
    }
    c.globalAlpha=1;
    this.sparks=this.sparks.filter(a=>a.life>0);
    this.ripples=this.ripples.filter(a=>a.life>0);
    if(inFront)Encounters.draw(this,s);
    if(s.event?.g.kind==='koi'){
      const a=s.event.aim;
      Encounters.sprite(c,'fish',a.x,a.y-45+9*Math.sin(t*3),157,.15*Math.cos(t*3));
    }
    if(goal&&!s.trick&&!Challenges.locked(s.event))this.compass(s.event?.aim||goal,cam);
    c.restore();
  }
}
