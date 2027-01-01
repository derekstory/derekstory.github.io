// Cross the horizon without fading out the hero. A frame of the old scenery
// stays behind the live articulated dragon while the new landscape fades in.
const Passage=(()=>{
  const {sin,cos,PI}=Math;
  function air(v,s){
    const {c,w,h}=v,{time:t,level:i,cam}=s;
    c.save();
    if(i===14&&!s.save.bloom[i]){
      c.fillStyle='rgba(20,39,79,'+(.12+.29*s.light)+')';c.fillRect(0,0,w,h);
      for(const [a,b,f] of v.dust){
        const x=(a*w+t*79)%w,y=(b*h+t*(158+f*97))%h;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+5,y+17);c.strokeStyle='#e0faff84';c.lineWidth=f+.5;c.stroke();
      }
    }
    if(i===15||i===16){
      for(const [a,b,f] of v.dust.slice(0,44)){
        const x=((a*w-cam.x*f*.1)%w+w)%w,y=h-((b*h+t*(14+f*18))%h);
        v.glow(x,y,f*17+5,'#75edff',.45);v.ring(x,y,2+f*5,'#e5fbff87',1);
      }
    }
    if(i>=17&&i<=20){
      for(const [a,b,f] of v.dust.slice(0,40)){
        const x=((a*w-cam.x*f*.29)%w+w)%w,y=(b*h+11*sin(t*f+b*72));
        c.globalAlpha=.56+.41*sin(t+a*30);v.star(x,y,2+f*4,'#fffbd8');
      }
      for(let j=0;j<3;j++){
        const u=(t*.12+j*.32)%1,x=(1-u)*w,y=h*(.02+.51*u+.19*j);
        c.globalAlpha=Math.max(0,sin(u*PI))**5;
        const g=c.createLinearGradient(x,y,x+135,y-49);
        g.addColorStop(0,'#fffbd6');g.addColorStop(1,'#e2faff00');
        c.beginPath();c.moveTo(x,y);c.lineTo(x+135,y-49);c.lineWidth=1.8;c.strokeStyle=g;c.stroke();v.star(x,y,5);
      }
    }
    if(i===22&&s.light>.54){
      const prop=clamp((s.light-.54)*2.8);c.globalAlpha=prop;
      const im=art.beacon;
      if(im.naturalWidth){
        const ah=Math.max(h,w*im.naturalHeight/im.naturalWidth)*1.12,aw=ah*im.naturalWidth/im.naturalHeight;
        const x=.946*aw+(w-aw)*(w<h?.2+.63*cam.x/s.world.width:cam.x/s.world.width);
        const y=.20*ah+(h-ah)*clamp(cam.y/2000);
        v.glow(x,y,w*.2,'#ffba60',prop);
        c.translate(x,y);c.rotate(.16*sin(t*.8));
        const g=c.createLinearGradient(0,0,-w,0);g.addColorStop(0,'#fff4afa8');g.addColorStop(1,'#ffd36500');
        c.beginPath();c.moveTo(0,0);c.lineTo(-w,-h*.24);c.lineTo(-w,h*.25);c.fillStyle=g;c.fill();
      }
    }
    c.restore();
  }
  function actor(c,i,x,y,size){
    const pic=art.friends;if(!pic.naturalWidth)return;
    const u=pic.naturalWidth/2;
    c.drawImage(pic,(i%2)*u,i<2?0:u*.976,u,i<2?u*.96:u*1.024,x-size/2,y-size,size,size);
  }
  function friend(v,s,g){
    const x=g.x+157,y=g.y+92,b=sin(s.time*1.9)*3;
    if(s.world.region.actor===3)Wonders.sprite(v.c,'boat',x,y,277,.035*sin(s.time));
    else v.isle({x,y,width:326,art:3},s,false,true);
    v.glow(x,g.y,158,'#ffc567',.5);
    actor(v.c,s.world.region.actor,x,y+7+b,182);
    if(s.mode!=='talk'){
      const c=v.c;
      c.fillStyle='#061b3ace';c.beginPath();c.roundRect(x-76,y-244+b,152,45,22);c.fill();
      c.font='26px Georgia';c.fillStyle='#ffecbc';c.textAlign='center';
      c.fillText(s.world.region.guest,x,y-213+b);v.star(x,y-189+b,7);
      v.ring(g.x,g.y,71,'#fff2b4',2);
    }
  }
  function coin(v,o,t){
    const c=v.c;
    c.save();c.translate(o.x,o.y+sin(t*2)*6);v.glow(0,0,119,'#7efffc',.94);
    c.fillStyle='#103862';c.beginPath();c.arc(0,0,49,0,2*PI);c.fill();
    v.ring(0,0,47,'#ffd893',4);v.ring(0,0,57+4*sin(t*2),'#baffff',1.5);
    c.translate(0,19);
    for(let j=-2;j<=2;j++){
      c.save();c.rotate(j*.62);
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-19,-25,0,-49);c.quadraticCurveTo(19,-25,0,0);
      c.fillStyle='#f1ffd784';c.fill();c.strokeStyle='#fff6b6';c.lineWidth=1.6;c.stroke();c.restore();
    }
    c.restore();
  }
  function flight(v,s){
    return {dragon:s.player,u:v.scale,x:v.w/2-s.cam.x*v.scale,y:v.h/2-s.cam.y*v.scale};
  }
  function capture(v,s,garden){
    const frame=document.createElement('canvas');
    frame.width=v.canvas.width;frame.height=v.canvas.height;
    if(!garden)v.frame({...s,hideDragon:true},0);
    frame.getContext('2d').drawImage(v.canvas,0,0);
    return {...(garden||flight(v,s)),frame,w:v.w,h:v.h,save:s.save,garden:!!garden,model:new Dragon(0,0),clock:s.time};
  }
  function glide(v,last,dest,f,t,tint,asleep=false,travel=false){
    const {c,w,h,d}=v;
    const mix=(a,b)=>a+(b-a)*f,arch=sin(PI*f);
    const old=last.dragon,target=dest.dragon,p=last.model;
    const src=old.joints[0],end=target.joints[0];
    c.save();c.setTransform(d,0,0,d,0,0);
    c.globalAlpha=1-f;
    const shift=travel?.16*f:0;
    c.drawImage(last.frame,-shift*w,-shift*h*.25,w*(1+shift),h*(1+shift));
    c.globalAlpha=1;
    const x=mix((last.x+last.u*src.x)*w/last.w,dest.x+dest.u*end.x);
    const y=mix((last.y+last.u*src.y)*h/last.h,dest.y+dest.u*end.y);
    v.glow(w*.72,h*.46,w*.8,'#fff3cb',arch*.27);
    c.translate(x+w*arch*(travel?.18:.04),y-arch*h*(travel?.17:.06));
    const unit=mix(last.u,dest.u);c.scale(unit,unit);
    p.face=f<.5?old.face:target.face;
    p.perch=mix(old.perch,target.perch);
    p.tuck=mix(old.tuck||0,target.tuck||0);
    p.swim=mix(old.swim||0,target.swim||0);
    p.wave=mix(old.wave,target.wave);
    for(let j=0;j<p.joints.length;j++){
      const q=p.joints[j],a=old.joints[j],b=target.joints[j];
      q.a=a.a+Math.atan2(sin(b.a-a.a),cos(b.a-a.a))*f+arch*.38*sin(j*.15-t*3);
      q.side=mix(a.side,b.side);
      if(j){const prev=p.joints[j-1];q.x=prev.x-6*cos(q.a);q.y=prev.y-6*sin(q.a)}
    }
    v.glow(0,0,151,'#ffeabe',.4*arch);
    for(let i=0;i<35;i++){
      const a=(i*.481+t*.3)%1;
      c.globalAlpha=arch*sin(PI*a);
      v.star(340-a*925,118*sin(i*71)+65*sin(i+a*7),3+i%6,i%3?'#ffedbe':'#bcfbff');
    }
    c.globalAlpha=1;
    p.draw(c,asleep&&f>.62?art.dreaming:art.head,target.tuck?t*mix(1,.12):t,tint);
    c.globalAlpha=asleep?1-f:last.garden?f:1;
    v.companions(p,last.save,t);
    c.restore();
  }
  return {air,actor,friend,coin,flight,capture,glide};
})();
