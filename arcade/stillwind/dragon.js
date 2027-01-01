// The spine is a chain of fixed length links. At speed each follows its
// predecessor. At rest the traveling wave gradually takes over from inertia.
class Dragon {
  constructor(x,y) {
    Object.assign(this,{x,y,vx:0,vy:0,face:1,pitch:0,wave:0,perch:0});
    this.joints=Array.from({length:57},(_,i)=>({x:x-6*i,y:y+22*Math.sin(i*.14),a:0,side:1}));
  }
  pose(dt,t,angle,landing) {
    const {sin,cos,atan2,PI,hypot}=Math;
    const wrap=a=>atan2(sin(a),cos(a));
    const speed=hypot(this.vx,this.vy), fast=Math.min(speed/345,1);
    this.perch+=(+landing-this.perch)*(1-Math.exp(-dt*5));
    this.wave+=dt*(2.15+fast*1.8);
    this.swim=((this.swim||0)+(fast-(this.swim||0))*(1-Math.exp(-dt*6)));
    if(angle==null){
      if(this.vx*this.face < -24)this.face*=-1;
      angle=(this.face<0?PI:0)+this.face*(atan2(this.vy,Math.abs(this.vx)+100)*.94 + .08*sin(this.wave));
    }
    this.pitch+=wrap(angle-this.pitch)*(1-Math.exp(-dt*17));
    let root=this.joints[0];
    root.x=this.x;
    root.y=this.y+(1-fast)*(1-this.perch)*6*sin(this.wave)+this.perch*2*sin(t*1.8);
    root.a=this.pitch;
    root.side=this.face;
    let prev=root;
    for(let i=1;i<this.joints.length;i++){
      const p=this.joints[i],u=i/56;
      const drift=sin(i*.153-this.wave)*(.68+.22*u)*(1-this.perch*.88);
      const natural=(this.face===1?0:PI)+this.face*(drift-.12*cos(u*10+this.wave*.52));
      const follow=atan2(prev.y-p.y,prev.x-p.x);
      const slack=1-Math.exp(-dt*(1.3+7.5*(1-fast)));
      let a=follow+wrap(natural-follow)*slack;
      // Limit curvature through tight reversals to keep the neck supple.
      const bend=.094+u*.047;
      a=prev.a+Math.max(-bend,Math.min(bend,wrap(a-prev.a)));
      p.a=a;
      p.side+=(prev.side-p.side)*(1-Math.exp(-dt*45));
      p.x=prev.x-6*cos(a);
      p.y=prev.y-6*sin(a);
      prev=p;
    }
  }
  // The feet settle against the terrace as the neck lifts. Bend each link
  // from the head down, keeping the spine length constant during a breath.
  rest(time,amount,lift){
    this.breath=amount;
    this.wave=time*1.3;
    let p=this.joints[0];
    p.x=this.x;p.y=this.y-46*lift-12*amount+2*Math.sin(this.wave);
    p.a=.12-.33*amount;
    for(let i=1;i<this.joints.length;i++){
      const a=-.74*Math.sin(i*.142)*Math.exp(-i*.037)
        -.22*amount*Math.sin(i*.095)+.25*Math.sin(i*.126-this.wave)*lift
        +.37*Math.max(0,(i-38)/18);
      const next=this.joints[i];
      next.x=p.x-6*Math.cos(a);next.y=p.y-6*Math.sin(a);next.a=a;
      p=next;
    }
  }
  // A held, side-on pose for comparing details. The small sway depends on
  // elapsed time, not the number of frames the browser has rendered.
  preview(time){
    this.wave=.6+.17*Math.sin(time*.61);
    const root=this.joints[0];
    root.x=167;root.y=-26+2.7*Math.sin(time*.82);root.a=-.12+.018*Math.sin(time*.82);
    for(let i=1;i<this.joints.length;i++){
      const p=this.joints[i],prev=this.joints[i-1];
      p.a=-.83*Math.sin(i*.158+.25)+.023*Math.sin(i*.14-time*.76)+.16*Math.max(0,(i-48)/7);
      p.x=prev.x-6*Math.cos(p.a);p.y=prev.y-6*Math.sin(p.a);
    }
  }
  static radiance=0;
  static motifs=[];
  static portraits=new Map();
  static portrait(profile,resting=false){
    const {type=0,color=0}=profile||{};
    const spec=DragonLooks.types[type],key=spec[resting?2:1];
    const src=art[key];
    if(!src.naturalWidth)return resting?Dragon.portrait(profile):src;
    if(!color)return src;
    const id=key+color;
    if(Dragon.portraits.has(id))return Dragon.portraits.get(id);
    // Retain the painted detail using the sprite's luminosity and silhouette.
    // Compositing also works in browsers that restrict pixel reads on file: URLs.
    const canvas=document.createElement('canvas');
    canvas.width=640;canvas.height=320;
    const c=canvas.getContext('2d');
    const [scale,,,mane,crest]=DragonLooks.palette(profile);
    const g=c.createLinearGradient(0,20,0,300);
    g.addColorStop(0,'#ffbf5c');g.addColorStop(.18,'#ffda88');
    g.addColorStop(.35,mane);g.addColorStop(.73,scale);g.addColorStop(1,crest);
    c.fillStyle=g;c.fillRect(0,0,640,320);
    c.globalCompositeOperation='luminosity';c.drawImage(src,0,0,640,320);
    c.globalCompositeOperation='destination-in';c.drawImage(src,0,0,640,320);
    c.globalCompositeOperation='source-atop';c.globalAlpha=.16;c.drawImage(src,0,0,640,320);
    Dragon.portraits.set(id,canvas);
    return canvas;
  }
  static paintPortrait(canvas,profile){
    const head=Dragon.portrait(profile);
    if(head.complete===false){
      head.addEventListener('load',()=>Dragon.paintPortrait(canvas,profile),{once:true});
    }else if(head.width){
      canvas.getContext('2d').drawImage(head,0,0,canvas.width,canvas.height);
    }
  }
  draw(c,head,time,tint,profile=Dragon.profile,light=Dragon.radiance) {
    const {type=0,silk=0,mark=0,tail=0}=profile||{};
    head=Dragon.portrait(profile,head===art.dreaming);
    const [scale,shade,bright,mane,crest,ink,gold]=DragonLooks.palette(profile||{});
    const silkColor=DragonLooks.ribbons[silk];
    tint=tint||crest;
    const {sin,cos}=Math;
    // Add lateral muscle action to the articulated chain without stretching it.
    const joints=[this.joints[0]];
    for(let i=1;i<this.joints.length;i++){
      const p=this.joints[i],prev=joints[i-1];
      const a=p.a+(this.swim||0)*p.side*(.36+.13*i/56)*sin(i*.15-this.wave);
      joints.push({x:prev.x-6*cos(a),y:prev.y-6*sin(a),a,side:p.side});
    }
    if(this.perch>0){
      for(let i=1;i<joints.length;i++){
        const p=joints[i];
        const lift=Math.max(0,i-36);
        const bend=Math.sin(time*1.85-.17*i);
        const y=joints[0].y-7+4*bend-lift*lift*.095;
        p.y+=(y-p.y)*this.perch;
        p.a+=(Math.atan(lift*.03)-p.a)*this.perch;
      }
    }
    const at=(p,along,offset)=>[p.x+along*cos(p.a)-offset*sin(p.a),p.y+along*sin(p.a)+offset*cos(p.a)];
    const thickness=i=> 3.8+13.4*(1-(i/56)**1.8)+(3+5*(this.breath||0))*Math.exp(-((i-12)**2)/90);
    const edge=(i,h)=>at(joints[i],0,h*thickness(i)*(joints[i].side>=0?1:-1));
    function path(fill,stroke,width=1){
      if(fill){c.fillStyle=fill;c.fill()}
      if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
    }
    const limb=(i,rear,far)=>{
      const p=joints[i];
      c.save();c.translate(p.x,p.y);c.rotate(p.a);
      c.scale(rear?-.88:1,p.side);
      if(this.tuck)c.rotate(-.45*this.tuck);
      c.translate(far?8:0,7);
      c.rotate((rear?-.18:.18)+sin(time*3+i)*.16+(this.swim||0)*(rear?-.27:.42));
      if(far)c.globalAlpha=.85;
      c.beginPath();
      c.moveTo(-8,-6);c.quadraticCurveTo(-13,9,-15,17);
      c.quadraticCurveTo(-16,24,3,29);c.lineTo(11,34);
      c.lineTo(17,26);c.lineTo(-2,16);c.quadraticCurveTo(12,-9,7,-10);
      path(far?shade:scale,ink,1.3);
      c.beginPath();c.moveTo(-1,2);c.quadraticCurveTo(-1,11,-8,17);
      c.lineTo(12,26);c.lineTo(-2,16);c.quadraticCurveTo(7,6,7,-2);
      path(far?shade:bright);
      c.beginPath();c.moveTo(-8,4);c.quadraticCurveTo(-16,17,-33,12);
      c.quadraticCurveTo(-27,19,-18,19);c.lineTo(-25,22);c.quadraticCurveTo(-14,25,-8,19);
      path(mane,ink,.9);
      c.translate(13,29);c.rotate(sin(i+time*2)*.23);
      for(let j=0;j<3;j++){
        c.save();c.rotate(j*.55-.23);c.beginPath();c.moveTo(-5,1);
        c.quadraticCurveTo(8,-9,13,6);c.quadraticCurveTo(7,1,-3,6);
        path('#fff4cd','#84624a',.85);c.restore();
      }
      c.beginPath();c.moveTo(-8,-7);c.lineTo(-4,-5);c.lineTo(-8,4);c.lineTo(-12,3);c.closePath();
      path('#ffc666','#93502c',.95);c.restore();
    }
    c.save();
    c.lineJoin='round';c.lineCap='round';
    Radiance.behind(c,joints,time,light,crest,tint,this.tuck);
    // Tail plumage
    const tip=joints[55];
    c.save();c.translate(tip.x,tip.y);c.rotate(tip.a);
    // Strands share a root and fan out in a second, slower wave.
    if(tail===3){
      for(const i of [-2,2,-1,1,0]){
        c.save();c.rotate(i*.42+sin(time*1.7+i)*.055);
        const r=120-Math.abs(i)*17;
        const petal=c.createLinearGradient(0,0,-r,.2);
        petal.addColorStop(0,shade);petal.addColorStop(.57,i%2?mane:scale);
        petal.addColorStop(1,i%2?tint:bright);
        c.beginPath();c.moveTo(13,0);
        c.bezierCurveTo(-.33*r,-18,-.52*r,-30,-r,0);
        c.bezierCurveTo(-.65*r,31,-.35*r,16,13,0);
        path(petal,gold,1.7);
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-r*.58,7,-r+6,0);
        path(null,bright,1.1);
        c.beginPath();c.ellipse(-r*.81,1,6,3,0,0,Math.PI*2);path('#ffe8a0',ink,.8);
        c.restore();
      }
    }else for(let i=-6;i<=6;i++){
      const length=(tail===1?155:tail===2?128:105)-Math.abs(i)*(tail===2?13:7)+8*sin(i*6.6);
      const spread=i*(tail===1?2:tail===2?8:5)+sin(time*3+i*.5)*11,mid=15*cos(time*3.1+i*.2);
      const grad=c.createLinearGradient(5,0,-length,spread);
      grad.addColorStop(0,scale);
      grad.addColorStop(.54,[mane,scale,bright,crest][(i+6)%4]);
      grad.addColorStop(1,tint||'#dbffff');
      c.beginPath();c.moveTo(20,2);
      c.bezierCurveTo(-23,9+mid,-length*.61,spread+25,-length,spread);
      c.bezierCurveTo(-length*.64,spread+14,-26,mid-17,24,-4);
      path(grad,ink,.8);
      c.beginPath();c.moveTo(7,0);
      c.bezierCurveTo(-22,mid,-length*.65,spread+20,-length+8,spread+4);
      path(null,'#ffffffbc',1.25);
    }
    c.restore();
    limb(10,false,true);limb(38,true,true);
    // Far edge of the mane
    for(let i=53;i>4;i-=2){
      const p=joints[i],side=p.side,r=thickness(i)*side;
      const w=(1-i/100)*(1+.24*sin(time*5-i*.45))*(1+.48*light);
      c.beginPath();c.moveTo(...at(p,7,-r*.68));
      c.bezierCurveTo(...at(p,-5,-r*2.2),...at(p,-37*w,-r*.92),...at(p,-49*w,-r*(2.05+.43*light)));
      c.quadraticCurveTo(...at(p,-32*w,-r*.65),...at(p,-9,-r*.5));
      path(i%4===1?mane:crest,ink,1);
      if(light>0){
        c.save();c.globalAlpha*=Math.min(1,light*2.5);
        path(null,'#fff0aa',1.2);c.restore();
      }
      c.beginPath();c.moveTo(...at(p,3,-r*.8));
      c.bezierCurveTo(...at(p,-2,-r*1.63),...at(p,-24*w,-r),...at(p,-39*w,-r*1.65));
      path(null,bright,1.45);
    }
    const band=(top,bottom,fill,stroke,width)=>{
      c.beginPath();c.moveTo(...edge(0,top));
      for(let i=1;i<=56;i++)c.lineTo(...edge(i,top));
      for(let i=56;i>=0;i--)c.lineTo(...edge(i,bottom));
      c.closePath();path(fill,stroke,width);
    };
    band(-1,1,shade,ink,2.5);
    band(-.97,.34,scale);
    band(-.97,-.79,mane);
    band(.04,.34,scale);
    band(.28,.51,shade);
    band(-.85,-.42,bright);
    band(.45,.98,gold,'#a28e82',.85);
    band(.62,.94,type===1?'#ffd589':'#fff4d6');
    for(let i=54;i>=2;i-=2) {
      const p=joints[i],r=thickness(i)*p.side;
      c.beginPath();c.moveTo(...at(p,-4,.46*r));c.quadraticCurveTo(...at(p,-1,.65*r),...at(p,4,r));
      path(null,'#b49a85',.9);
      for(let j=-1;j<=1;j++){
        const y=j*.4-.17,x=j===0?-3:3;
        c.beginPath();c.moveTo(...at(p,x,(y-.21)*r));
        c.quadraticCurveTo(...at(p,x-10,y*r),...at(p,x,(y+.21)*r));
        path(i%6===0?'#fffefa80':null,'#8097bdad',.8);
        if(light>0){
          c.save();c.globalAlpha*=Math.min(.93,light*2)*(.5+.5*cos(time*1.9-i*.23+j*.49))**4;
          path(crest,'#fff7cc',1.1);c.restore();
        }
      }
    }
    // Filigree on the scales follows each link as the dragon turns.
    if(mark)for(let i=7;i<45;i+=5){
      const p=joints[i],r=thickness(i)*.057;
      c.save();c.translate(p.x,p.y);c.rotate(p.a);c.scale(r,r*p.side);c.translate(0,-3);
      c.fillStyle=mark===3||mark===4?silkColor:'#ffe596';
      c.strokeStyle=ink;c.lineWidth=1.05;
      const motif=Dragon.motifs[mark]??=new Path2D(DragonLooks.motifs[mark]);
      c.fill(motif);c.stroke(motif);
      if(mark===3){
        c.beginPath();c.arc(0,0,2.5,0,Math.PI*2);path('#fff3a8',ink,.65);
      }
      c.restore();
    }
    // Gold and turquoise bands where the tail narrows.
    for(const i of [45,46,48]){
      c.beginPath();c.moveTo(...edge(i,-1.12));c.lineTo(...edge(i+1,-1.12));
      c.lineTo(...edge(i+1,1.12));c.lineTo(...edge(i,1.12));c.closePath();
      path(i===46?(tint||'#13a5b8'):'#ffda88','#895c38',.75);
    }
    limb(34,true,false);limb(13,false,false);
    // Two silk streamers threaded through the earring.
    for(let k=0;k<2;k++){
      const ribbon=(i,w)=>at(joints[i],0,joints[i].side*(14+sin(this.wave-i*.18+k*.95)*17*i/18+w*(1-i/(k?26:34))**.42));
      c.beginPath();c.moveTo(...ribbon(0,0));
      const length=k?25:33;
      for(let i=1;i<=length;i++)c.lineTo(...ribbon(i,3));
      for(let i=length;i>=0;i--)c.lineTo(...ribbon(i,-3));
      path(silkColor,ink,.9);
      c.beginPath();c.moveTo(...ribbon(0,0));
      for(let i=1;i<=length;i++)c.lineTo(...ribbon(i,1.6));
      path(null,'#ffce78',.9);
    }
    c.save();
    const skull=joints[0];
    c.translate(skull.x,skull.y);c.rotate(skull.a);c.scale(1,this.face);
    if(head.width)c.drawImage(head,-76,-52,154,77);
    for(const j of [-1,1]){
      const w=sin(this.wave*1.35)*12;
      c.beginPath();c.moveTo(64,-3);
      c.bezierCurveTo(98,10,-5,39+j*9,-39,25+j*14);
      c.bezierCurveTo(-82,10+j*15+w,-111,55+w,-150,26+j*14+w);
      path(null,'#7790be',2);path(null,'#fff4cc',1.3);
    }
    c.restore();
    const pulse=(time-this.sparkTime)/1.35;
    Radiance.shine(c,joints,time,light,crest,tint,pulse>0&&pulse<1?pulse:0);
    c.restore();
  }
}
