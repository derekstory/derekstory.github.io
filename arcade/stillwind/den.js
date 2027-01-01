// Keep the player's articulated dragon in view all the way to the nest.
const Den=(()=>{
  const {sin,cos,PI}=Math;
  const ease=t=>Breath.ease(clamp(t));
  function begin(v,s,flight,reduced){
    let from=null,still=null;
    if(!reduced&&flight)from=Passage.capture(v,s);
    else if(!reduced&&s.quiet?.landing&&!s.quiet.program){
      s.quiet.hideDragon=true;
      Sanctuary.draw(v,s,s.quiet);
      from=Passage.capture(v,s,s.quiet.landing);
    }else{
      still=document.createElement('canvas');
      still.width=v.canvas.width;still.height=v.canvas.height;
      still.getContext('2d').drawImage(v.canvas,0,0);
    }
    return {from,still,reduced,time:0,dragon:new Dragon(0,0)};
  }
  // The chin comes to rest on the down. A slow breath lifts the shoulders
  // while the plume curls back toward the body, one link at a time.
  function settle(p,t,land){
    const breath=.5-.5*cos(t*PI/3.6);
    p.breath=.55*breath;p.wave=t*.32;p.tuck=land;
    let prev=p.joints[0];
    prev.y=-23-1.3*breath-48*(1-land);prev.a=.14-.03*breath;
    for(let i=1;i<p.joints.length;i++){
      const q=p.joints[i],u=clamp((i-41)/10);
      const neck=(.45*land-.42*(1-land)+.048*breath)*Math.exp(-((i-8)**2)/59);
      const arch=.96*sin(PI*land)*Math.exp(-((i-28)**2)/88);
      q.a=neck+arch-(.23+.052*breath)*Math.exp(-((i-23)**2)/29)
        +.10*Math.exp(-((i-33)**2)/16)-land*(PI-.11)*u;
      q.x=prev.x-6*cos(q.a);q.y=prev.y-6*sin(q.a);
      prev=q;
    }
  }
  function draw(v,q){
    const {w,h,c,d}=v,{dragon:p,reduced}=q;
    const t=reduced?0:q.time;
    const f=ease(q.time/(reduced?1.25:4.8));
    const land=reduced?1:ease((t-2.7)/3.5);
    const dark=ease((q.time-3)/7);
    const zoom=1+.035*(reduced?0:ease(t/9));
    const ph=h*.9*zoom,pw=Math.max(w*zoom,ph*2);
    const left=(w-pw)/2-Math.max(0,pw*.157-w*.292);
    const floor=ph*.705;
    const unit=Math.min(w/403,ph/387)*zoom;
    const x=w*.5+unit*94;
    c.save();c.setTransform(d,0,0,d,0,0);
    c.fillStyle='#06112a';c.fillRect(0,0,w,h);
    if(art.den.naturalWidth)c.drawImage(art.den,left,0,pw,ph);
    const shade=c.createLinearGradient(0,0,0,ph);
    shade.addColorStop(0,'#06163726');shade.addColorStop(.67,'#0d1a451c');
    shade.addColorStop(.8,'#10133469');shade.addColorStop(1,'#06112a');
    c.fillStyle=shade;c.fillRect(0,0,w,ph+1);
    for(const [a,b] of [[.13,.34],[.915,.392],[.65,.19]]){
      v.glow(left+pw*a,ph*b,ph*.23,'#ffcf77',.22+.05*sin(t*.87+a*20));
    }
    c.save();c.translate(x,floor);c.scale(unit,unit*.15);
    for(const [dx,r] of [[-172,107],[-94,118],[8,86]])v.glow(dx,0,r,'#351b39',.75*f);
    c.restore();
    settle(p,t,land);
    if(q.from&&f<1){
      Passage.glide(v,q.from,{dragon:p,x,y:floor,u:unit},f,t,Dragon.tint,true);
    }else{
      c.save();c.translate(x,floor);c.scale(unit,unit);
      p.draw(c,art.dreaming,t*.12,Dragon.tint);
      c.restore();
    }
    c.fillStyle='rgba(5,12,44,'+(.27*dark)+')';c.fillRect(0,0,w,h);
    for(const [a,b,z] of v.dust.slice(0,52)){
      const px=a*w+15*sin(t*.18+a*32),py=ph*(.22+b*.56)+10*cos(t*.37+z*60);
      c.globalAlpha=f*(.35+.32*sin(t*.8+b*95));
      v.glow(px,py,7+z*11,'#ffbb48',.68);v.star(px,py,.8+z*2,'#fff8c8');
    }
    if(q.still&&f<1){
      c.globalAlpha=1-f;c.drawImage(q.still,0,0,w,h);
    }
    if(f===1)q.still=q.from=null;
    c.restore();
  }
  return {begin,draw};
})();
