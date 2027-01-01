// Decorations follow the same articulated spine as the scales. Each one
// grows over a stretch of the journey, even between two neighboring leaves.
const Radiance=(()=>{
  const {sin,cos,PI}=Math;
  function rise(x,lo,hi){
    const a=Math.min(1,Math.max(0,(x-lo)/(hi-lo)));
    return a*a*(3-2*a);
  }
  function place(c,p){
    c.translate(p.x,p.y);c.rotate(p.a);c.scale(1,p.side);
  }
  function glint(c,x,y,r,hue){
    const g=c.createRadialGradient(x,y,0,x,y,4*r);
    g.addColorStop(0,hue);g.addColorStop(.34,hue+'60');g.addColorStop(1,hue+'00');
    c.fillStyle=g;c.fillRect(x-4*r,y-4*r,8*r,8*r);
    c.beginPath();c.moveTo(x,y-1.6*r);
    c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+1.6*r);
    c.quadraticCurveTo(x,y,x-r,y);c.quadraticCurveTo(x,y,x,y-1.6*r);
    c.fillStyle='#ffffed';c.fill();
  }
  function behind(c,joints,t,light,crest,tint,tuck=0){
    if(light<=0)return;
    c.save();
    // The first leaves kindle a colored glow at the head. It spreads
    // down the spine before the longer feathers and streamers appear.
    for(let i=0;i<7;i++){
      const a=rise(light,i*.034,i*.034+.065);
      if(!a)break;
      const p=joints[3+i*8],r=58+light*26;
      const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
      g.addColorStop(0,crest+'cc');g.addColorStop(.5,tint+'4d');g.addColorStop(1,tint+'00');
      c.save();c.globalAlpha*=a*(.78+.12*sin(i-t*1.6));
      c.fillStyle=g;c.fillRect(p.x-r,p.y-r,r*2,r*2);c.restore();
    }
    // Floating strands trail the tail in loose arcs.
    const train=rise(light,.065,.62);
    if(train){
      c.save();place(c,joints[54]);
      c.globalAlpha*=Math.min(1,.28+train);
      for(let i=0;i<3;i++){
        const col=[tint,'#ffda83',crest][i];
        const len=(148+i*16)*Math.sqrt(train);
        const y=(i-1)*43+sin(t*1.25+i)*21;
        const y1=sin(t*1.2+i)*34,y2=y+cos(t+i)*54;
        const g=c.createLinearGradient(0,0,-len,y);
        g.addColorStop(0,col+'00');g.addColorStop(.56,col+'ad');g.addColorStop(1,'#fff7d0');
        c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-len*.32,y1,-len*.63,y2,-len,y);
        c.bezierCurveTo(-len*.62,y2+9,-len*.33,y1-12,0,0);
        c.fillStyle=g;c.fill();c.strokeStyle=col;c.lineWidth=.85;c.stroke();
        glint(c,-len,y,2.6+train*1.7,col);
      }
      c.restore();
    }
    // A pair of translucent, gold-veined fins unfurls behind the shoulders.
    const fins=rise(light,.22,.75);
    if(fins){
      c.save();place(c,joints[15]);c.translate(0,-12);
      c.rotate(-.19+.045*sin(t*1.35)-.77*tuck);
      c.scale(.22+.78*fins,(.15+.85*fins)*(1-.25*tuck));c.globalAlpha*=Math.min(1,2*fins);
      for(let i=0;i<6;i++){
        c.save();c.rotate(-.56+i*.208+.025*sin(t*1.4+i*.7));
        const length=[96,137,162,143,116,90][i]*(1+.1*rise(light,.78,1));
        const col=i%2?crest:tint;
        const g=c.createLinearGradient(0,0,0,-length);
        g.addColorStop(0,col+'00');g.addColorStop(.38,col+'9c');
        g.addColorStop(.72,'#baf6ff55');g.addColorStop(1,'#fff5bcdb');
        c.beginPath();c.moveTo(3,0);
        c.bezierCurveTo(-7,-length*.48,-66,-length*.53,-52,-length);
        c.bezierCurveTo(-40,-length*.69,38,-length*.33,3,0);
        c.fillStyle=g;c.fill();c.lineWidth=1.25;c.strokeStyle='#ffe3a7c9';c.stroke();
        c.beginPath();c.moveTo(1,0);
        c.bezierCurveTo(6,-length*.41,-47,-length*.69,-52,-length);
        c.strokeStyle='#e4ffffb3';c.stroke();
        glint(c,-52,-length,2.5+.9*cos(t*1.8+i),'#ffe49a');
        c.restore();
      }
      c.restore();
    }
    c.restore();
  }
  function shine(c,joints,t,light,crest,tint,pulse){
    const lit=rise(light,0,.056);
    if(!lit&&!pulse)return;
    c.save();
    if(lit){
      c.save();place(c,joints[0]);c.globalAlpha*=lit;
      // A pendant bright enough to see on a small screen.
      c.beginPath();c.moveTo(-19,6);c.quadraticCurveTo(-24,14,-18,23);
      c.strokeStyle='#ffdf87';c.lineWidth=2;c.stroke();
      c.beginPath();c.moveTo(-18,15);c.lineTo(-11,23);c.lineTo(-18,34);c.lineTo(-25,23);c.closePath();
      c.fillStyle=tint;c.fill();c.strokeStyle='#fff0a9';c.stroke();
      glint(c,-18,23,5.3+sin(t*2)*1.2,'#ffda65');
      c.restore();
    }
    // Little settings of gold appear along the mane one after another.
    for(let i=0;i<11;i++){
      const strength=rise(light,.034*i,.034*i+.049);
      const j=9+i*4,p=joints[j];
      const flash=pulse?Math.max(0,1-Math.abs(j/54-pulse)*5):0;
      if(!strength&&!flash)continue;
      const wave=.5+.5*sin(i*1.7-t*1.95);
      c.save();place(c,p);c.translate(0,-(22-i*1.15));
      const r=(4.7-i*.2)*strength;
      if(r){
        c.beginPath();c.moveTo(-r*1.5,0);c.lineTo(0,-r);c.lineTo(r*1.5,0);c.lineTo(0,r);c.closePath();
        c.fillStyle=i%2?crest:tint;c.fill();c.strokeStyle='#ffdf81';c.lineWidth=1.1;c.stroke();
      }
      glint(c,0,0,Math.max(.01,r*(.36+.5*wave)+flash*6),'#ffdd79');
      c.restore();
    }
    // Pinpricks of starlight collect around the body, never across the face.
    const dust=rise(light,.06,.87);
    for(let i=0;i<16*dust;i++){
      const p=joints[14+(i*17)%42],a=i*2.4;
      const pulse=.5+.5*sin(t*1.35+i*1.7);
      const r=(1.2+2.3*pulse)*Math.min(1,16*dust-i);
      glint(c,p.x+cos(a+t*.31)*33,p.y+sin(a)*48+sin(t*.76+i)*15,r,i%2?tint:'#ffde90');
    }
    const crown=rise(light,.46,.82);
    if(crown){
      c.save();place(c,joints[0]);c.translate(6,-58+sin(t*1.2)*2);
      c.scale(.52+crown*.48,.52+crown*.48);c.globalAlpha*=crown;
      const g=c.createLinearGradient(0,-50,0,8);
      g.addColorStop(0,'#ffffe2');g.addColorStop(.7,'#ffc33e');g.addColorStop(1,'#fff1ce');
      c.beginPath();c.moveTo(-35,-21);
      c.quadraticCurveTo(-13,-2,0,-38);c.quadraticCurveTo(11,-2,31,-21);
      c.lineTo(20,-3);c.quadraticCurveTo(0,5,-22,-3);c.closePath();
      c.fillStyle='#553765ba';c.fill();c.strokeStyle=g;c.lineWidth=2.6;c.stroke();
      c.beginPath();c.moveTo(0,-29);c.lineTo(7,-12);c.lineTo(0,2);c.lineTo(-8,-12);c.closePath();
      c.fillStyle=crest;c.fill();c.strokeStyle='#fff5bb';c.lineWidth=1.8;c.stroke();
      glint(c,0,-13,4.6,'#ffffff');
      for(const [x,y] of [[-35,-21],[0,-38],[31,-21]])glint(c,x,y,x?3.5:5.5,'#ffcf54');
      const aura=rise(light,.66,1);
      if(aura){
        c.globalAlpha*=aura;
        for(let i=-3;i<=3;i++){
          const a=i*PI/7;
          glint(c,57*sin(a),-62*cos(a),i?3:5,crest);
        }
      }
      c.restore();
    }
    c.restore();
  }
  return {behind,shine};
})();
