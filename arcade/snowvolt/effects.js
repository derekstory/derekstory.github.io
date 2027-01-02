// Track the animation against race time, so the action and effects pause together.
function AnimeEffects(c) {
  const {cos,sin,PI,min,max,abs}=Math,turn=2*PI;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const ink='#081333';
  const tones={
    back:['#09edff','#0075ff'],front:['#ffec32','#ff4700'],
    spin:['#87ffef','#00a38e'],cork:['#ff78fc','#7906ed'],
    rodeo:['#ffdc2c','#ff1662'],misty:['#e3feff','#6b6cff']
  };
  const random=n=>{const x=sin(n*69.41)*4477.67;return x-Math.floor(x)};
  const clamp=t=>max(0,min(1,t));
  let race,w,h,x,y,unit,t,j,age,hit,boost,power,colors;
  function poly(color,...points){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function star(x,y,r,color){
    poly(color,x-r,y,x-r*.15,y-r*.16,x,y-r*1.4,x+r*.15,y-r*.16,x+r,y,
      x+r*.15,y+r*.16,x,y+r*1.4,x-r*.15,y+r*.16);
  }
  function arc(color,r,start,length,thickness){
    // A tapered brush mark with a sharp tip.
    c.beginPath();c.arc(0,0,r,start,start+length);
    for(let i=16;i>=0;i--){
      const a=start+length*i/16,R=r-thickness*sin(PI*i/16);
      c.lineTo(cos(a)*R,sin(a)*R);
    }
    c.closePath();c.fillStyle=color;c.fill();
  }
  function bolt(x0,y0,x1,y1,seed,width,color){
    const dx=x1-x0,dy=y1-y0;
    c.beginPath();c.moveTo(x0,y0);
    for(let i=1;i<9;i++){
      const z=i/9,q=(random(seed+i)-.5)*.18;
      c.lineTo(x0+z*dx+q*dy,y0+z*dy-q*dx);
    }
    c.lineTo(x1,y1);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
    c.strokeStyle='#fff';c.lineWidth=width*.3;c.stroke();
  }
  function edges(amount,color){
    c.save();c.translate(w/2,h*.46);c.scale(w,h);
    const g=c.createRadialGradient(0,0,.22,0,0,.68);
    g.addColorStop(0,color+'00');g.addColorStop(.54,color+'26');g.addColorStop(1,color+'ed');
    c.fillStyle=g;c.globalAlpha=amount;c.fillRect(-.5,-.46,1,1);
    c.restore();
  }
  function rays(intensity,accent,originX,originY){
    c.save();c.translate(originX,originY);
    // Converging manga lines frame the action without hiding the landing zone.
    for(let i=0;i<113;i++){
      const a=random(i+2)*turn,dx=cos(a)*w,dy=sin(a)*h;
      const off=(random(i+235)+t*(hit?1.1:1.92))%1;
      const start=.44-intensity*(.1+random(i+48)*.139)+off*.48;
      const end=start+.12+random(i)*.51;
      const k=(i%5?.0013:.006)*intensity;
      c.globalAlpha=(.14+random(i+18)*.62)*intensity;
      poly(i%5===0?ink:i%3?'white':accent,dx*start,dy*start,
        dx*end+dy*k,dy*end-dx*k,dx*end-dy*k,dy*end+dx*k);
    }
    c.restore();
  }
  function spin(){
    const u=j.t/j.len,tilt=['spin','misty'].includes(j.key);
    const dir=j.key==='back'||j.key==='rodeo'?-1:j.dir;
    c.save();c.translate(x,y-unit*.51);c.scale(unit,unit);
    c.globalAlpha=.42+.58*sin(PI*u);
    c.rotate((tilt?-.29:.21)*dir);
    c.scale(dir,tilt?.46:.94);
    const a=turn*u;
    for(let i=0;i<2;i++){
      const p=a+i*PI;
      arc(colors[1]+'bf',.875,p,2.48,.102);
      arc(colors[0],.848,p+.21,2.34,.071);
      arc('#fff',.829,p+.26,2.1,.037);
      arc(colors[0],.943,p-.62,1.9,.025);
      arc('white',.678,p+.5,2.06,.026);
      star(.807*cos(p+2.15),.807*sin(p+2.15),.069,'white');
    }
    for(let i=0;i<17;i++){
      const p=a*.42+random(i)*turn,r=.91+random(i+4)*.3;
      star(cos(p)*r,sin(p)*r,.012+random(i+17)*.033,i%2?'white':colors[0]);
    }
    c.restore();
  }
  function wings(){
    // Two banks of swept, articulated lightning feathers for big combos.
    c.save();c.translate(x,y-unit*.46);
    const scale=min(unit*.93,w*.224)*clamp((age+.02)*7)*clamp((1.64-age)*2);
    c.scale(scale,scale);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      c.rotate(.085*sin(age*7)-.036);
      const light=c.createLinearGradient(0,0,2,0);
      light.addColorStop(0,'#e4fcff');light.addColorStop(.34,'#49f5ffc4');light.addColorStop(1,'#117dfc00');
      for(let i=5;i>=0;i--){
        const l=2.12-i*.227,tip=-.94+i*.273+.12*sin(age*9-i*.64);
        const mid=l*.64,edge=tip*.72+.15;
        poly('#1171e082',.08,0,mid,edge-.24,l,tip,mid+.17,edge+.08,mid+.32,edge+.04,.14,.32);
        poly(light,.08,0,mid,edge-.224,l,tip,mid,edge+.066,.15,.29);
        poly('#ffffffea',.08,0,mid,edge-.18,l,tip,mid,edge-.116,.17,.16);
        bolt(mid,edge-.127,l,tip,i+Math.floor(age*7),.008,'#6ffcff');
        if(i<3)star(l,tip,.058,'#fff');
      }
      c.restore();
    }
    c.restore();
  }
  function impact(){
    const u=clamp(age/(hit?.68:.59)),a=clamp(1-u);
    c.save();c.translate(x,y-(hit?.4:0)*unit);c.globalAlpha=a;
    c.scale(unit,unit);
    if(hit){
      // Layer the impact flash under the rider and the fracture lines.
      for(const [r,color] of [[1.27,'#bf112080'],[1.16,'#ff3d2788'],[.92,'#ffe6dacc'],[.66,'#fff']]){
        c.beginPath();
        for(let i=0;i<44;i++){
          const angle=i*turn/44,size=(.72+u*.63)*r*(i%2?.42:.77+random(i)*.69);
          c.lineTo(size*cos(angle),size*sin(angle)*.86);
        }
        c.closePath();c.fillStyle=color;c.fill();
      }
    }else{
      c.save();c.scale(1,.24);
      arc('white',.44+2.8*u,-.9,turn,.205*(1-u));
      arc('#09faff',.49+3*u,-2.5,5.7,.086);
      c.restore();
    }
    for(let i=0;i<37;i++){
      const angle=hit?turn*random(i+88):-PI*random(i+88);
      const dx=cos(angle),dy=sin(angle);
      const r=.23+(u+.18)*(1+random(i+22)*2.13);
      const b=.017+random(i)*.065,l=r+.103+random(i+16)*.37;
      poly(i%3?'white':hit?'#ff4814':'#ffdf00',dx*r-dy*b,dy*r+dx*b,dx*l,dy*l,dx*r+dy*b,dy*r-dx*b);
      if(i%4===0)star(dx*l,dy*l,.12*a,'#fff');
    }
    c.restore();
  }
  function cracks(){
    c.save();
    c.globalAlpha=clamp((.84-age)*1.8);
    for(let i=0;i<9;i++){
      const a=i*turn/9+.23;
      const X=x+cos(a)*h*.3,Y=y+sin(a)*h*.3;
      const X2=x+cos(a)*w*.96,Y2=y+sin(a)*h;
      bolt(X,Y,X2,Y2,i*13,max(3,h*.008),ink);
      bolt((X+X2)*.5,(Y+Y2)*.5,(X+X2)*.5+h*.11,(Y+Y2)*.5+h*.15,i+9,2,'#e3242d');
    }
    c.restore();
  }
  function before(s,W,H,X,Y,height){
    race=s;w=W;h=H;x=X;y=Y;unit=height;t=s.time;j=s.air?.trick;
    age=t-(s.fx?.start??-10);power=s.fx?.power||0;
    hit=s.fx?.type==='crash'&&age<.84;
    boost=s.fx?.type==='boost'&&age<1.64;
    colors=j?tones[j.key]:['#ffdf00','#02bdff'];
    if(motion.matches)return;
    if(hit||boost||j||s.rail){
      const intensity=hit?clamp(1-age):j?.68:boost?clamp(1.3-age*.8):.44;
      edges(intensity,hit?'#ff1228':s.rail?'#fc087d':colors[1]);
    }
    if(j)spin();
    if(boost&&power>=3&&!s.air)wings();
    if((hit||boost)&&age<.68)impact();
    if(s.rail || (s.boost&&!s.air)){
      const k=Math.floor(t*20);
      for(const side of [-1,1]){
        const X=x+unit*.12*side;
        bolt(X,y,x+unit*side*(s.rail?.93:1.19),h*1.03,k+side,unit*.027,s.rail?'#ff1a92':'#00d4ff');
      }
    }
  }
  function after(){
    if(motion.matches)return;
    if(hit)cracks();
    if(!hit&&race.contact&&t-race.contact.start<.39){
      const u=(t-race.contact.start)/.39,dir=race.contact.side;
      c.save();
      c.translate(x+unit*.52*dir,y-unit*.24);
      c.scale(unit,unit);c.globalAlpha=1-u;
      for(let i=0;i<19;i++){
        const a=random(i)*turn,r=.04+u*(.32+random(i+11));
        const X=cos(a),Y=sin(a);
        poly(i%2?'#ff6d00':'#fff000',X*r+Y*.036,Y*r-X*.036,X*(r+.36),Y*(r+.36),X*r-Y*.036,Y*r+X*.036);
      }
      star(0,0,.34,'white');c.restore();
    }
    if(race.speed>28||hit||j){
      const intensity=hit?1:clamp((race.speed-28)/38+(j?.56:race.boost?.26:.04));
      rays(intensity,hit?'#ff2920':colors[0],w*.5,h*(hit?.63:.44));
    }
  }
  return {before,after,shake(s){
    if(motion.matches||!s.fx)return 0;
    const age=s.time-s.fx.start;
    return (s.fx.type==='crash'?11:s.fx.power>=3?4:0)*sin(age*110)*clamp(1-age*3.6);
  }};
}
