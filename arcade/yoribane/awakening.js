// A single presentation clock drives the eclipse, four seals, cut and reveal.
// All radii are proportional to the shorter screen edge.
(() => {
  'use strict';
  const tau=Math.PI*2;
  const clip=v=>Math.min(1,Math.max(0,v));
  const smooth=v=>clip(v)**2*(3-2*clip(v));
  const fract=n=>n-Math.floor(n);
  const random=i=>fract(Math.sin(i*72.123+48)*47834.35);
  function arc(x,r,start,end,color,width){
    x.beginPath();x.arc(0,0,r,start,end);x.lineWidth=width;x.strokeStyle=color;x.stroke();
  }
  function star(x,px,py,r,col){
    x.beginPath();x.moveTo(px,py-r);
    x.lineTo(px+r*.15,py-r*.16);x.lineTo(px+r*.77,py);
    x.lineTo(px+r*.15,py+r*.17);x.lineTo(px,py+r);
    x.lineTo(px-r*.14,py+r*.17);x.lineTo(px-r*.77,py);
    x.lineTo(px-r*.14,py-r*.16);x.closePath();x.fillStyle=col;x.fill();
  }
  function glow(x,r,col){
    const g=x.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,col+'ff');g.addColorStop(.18,col+'77');g.addColorStop(1,col+'00');
    x.fillStyle=g;x.fillRect(-r,-r,r*2,r*2);
  }
  function dial(x,r,t){
    x.save();x.rotate(t*.4);
    arc(x,r,0,tau,'#ffd57d',1.5);
    arc(x,r*.975,0,tau,'#ffecbb77',1);
    arc(x,r*.74,0,tau,'#66fffbd9',1);
    for(let i=0;i<96;i++){
      x.rotate(tau/96);
      const major=i%8===0;
      if(major){
        arc(x,r*.84,.028,.49,'#ffd383ba',3);
        star(x,0,-r*.84,r*.052,'#fff1af');
        x.beginPath();x.moveTo(0,-r*.8);x.lineTo(r*.5,r*.31);x.lineTo(-r*.5,r*.31);
        x.closePath();x.strokeStyle='#ffcc591e';x.lineWidth=1;x.stroke();
      }
      x.fillStyle=major?'#fffdea':'#f5d693af';
      x.fillRect(-.75,-r*.965,major?2:1,r*(major?.073:.024));
    }
    x.restore();
  }
  function bolts(x,t,r,opacity){
    x.save();x.lineJoin='round';
    const index=Math.floor(t*12);
    for(let i=0;i<6;i++){
      x.rotate(tau/6+.04*Math.sin(i+t*5));
      const len=r*(.86+.54*random(i+index));
      x.beginPath();x.moveTo(0,0);
      for(let j=1;j<20;j++){
        const a=j/20;
        x.lineTo(len*a,(random(j+i*70+index*97)-.5)*r*.13+Math.sin(a*9)*r*.042);
      }
      for(const [k,col] of [[8,'#00a6fc42'],[3,'#49eafa'],[1,'#ffffff']]){
        x.globalAlpha=opacity;x.strokeStyle=col;x.lineWidth=k;x.stroke();
      }
    }
    x.restore();
  }
  class Awakening{
    constructor(root,canvas,quiet){
      this.root=root;this.canvas=canvas;this.x=canvas.getContext('2d');
      this.quiet=quiet;this.skipped=false;
      this.origin=document.querySelector('#summon');
      this.card=document.querySelector('#storm-card');
      this.button=document.querySelector('[data-act="claim"]');
      this.skipButton=document.querySelector('[data-act="skip-event"]');
      this.phase('seals');
      if(quiet)this.skip();
    }
    phase(name){
      if(name===this.root.dataset.phase)return;
      this.root.dataset.phase=name;
    }
    skip(){
      this.skipped=true;
      this.phase('open');
      this.root.classList.add('settled');
      this.button.hidden=false;this.skipButton.hidden=true;
      this.button.focus({preventScroll:true});
    }
    // Keep both anchors in layout. A resize or rotation during flight changes
    // the destination immediately, including the lifted selected-card offset.
    fly(time){
      const p=clip((time-this.departure)/1230);
      const from=this.origin.getBoundingClientRect(),to=this.target.getBoundingClientRect();
      const travel=smooth(p),shrink=smooth(p*1.12);
      const dx=to.left+to.width/2-from.left-from.width/2;
      const dy=to.top+to.height/2-from.top-from.height/2;
      const lift=Math.sin(travel*Math.PI)*from.height*.086;
      const x=dx*travel,y=dy*travel-lift;
      const width=from.width+(to.width-from.width)*shrink;
      const height=from.height+(to.height-from.height)*shrink;
      const style=this.card.style;
      style.width=width+'px';style.height=height+'px';
      style.transform='translate(-50%,-50%) translate3d('+x+'px,'+y+'px,0)';
      this.flight={p,x,y,width,height};
      return p>=1;
    }
    tick(time){
      if(this.start==null)this.start=time;
      const elapsed=(time-this.start)/1000;
      const t=this.skipped?Math.max(elapsed,8):elapsed;
      if(this.target){
        if(this.fly(time))return 'land';
      }else if(!this.skipped){
        if(t>=8.45){
          this.departure=time;
          this.phase('flight');
          return 'depart';
        }
        this.phase(t<2.65?'seals':t<4.05?'blades':t<5.1?'warrior':t<6.25?'name':'open');
      }
      const c=this.canvas,x=this.x,w=c.clientWidth,h=c.clientHeight;
      if(!w||!h)return;
      const d=Math.min(devicePixelRatio||1,1.6,Math.sqrt(2300000/(w*h)));
      const cw=Math.round(w*d),ch=Math.round(h*d);
      if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}
      else if(this.quiet||this.skipped&&time-this.last<32)return;
      this.last=time;
      x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);
      const r=Math.min(w,h),cx=w/2,cy=h/2,spread=Math.max(w,h);
      x.save();x.translate(cx,cy);
      x.globalCompositeOperation='lighter';
      if(t<4.7){
        const arrival=smooth(t/.7),collapse=smooth((t-2.02)/.84);
        const radius=r*(.28+.103*arrival-.34*collapse);
        x.globalAlpha=.92*arrival*(1-smooth((t-2.7)/.6));
        dial(x,radius,t+.45*t*t);
        dial(x,radius*1.34,-t*.64);
        x.globalAlpha=.76*collapse;
        glow(x,r*(.28+.3*collapse),'#5197ff');
        if(t>2.56&&t<4.18)bolts(x,t,spread*.66,.68*Math.sin(Math.PI*(t-2.56)/1.62));
        if(t>3.78){
          const a=clip((t-3.78)/.9);
          x.save();x.rotate(-.37);
          x.globalAlpha=Math.sin(Math.PI*a);
          x.scale(1,.025+a*.27);
          glow(x,spread,'#ffffff');x.restore();
          x.globalAlpha=.95*(1-a);
          arc(x,spread*.76*a,0,tau,'#fae8ae',8*(1-a));
        }
      }
      if(t>=4.05){
        const a=smooth((t-4.05)/1.6),f=this.flight;
        x.save();
        if(f)x.translate(f.x,f.y);
        const radius=f?Math.min(r*.48,Math.hypot(f.width,f.height)*.66):r*(.26+.22*a);
        x.globalAlpha=(.79-.42*a)*(1-smooth(f?.p||0));
        dial(x,radius,-t*.34);
        dial(x,radius*.88,t*.17);
        if(f){
          x.globalAlpha=.68*Math.sin(f.p*Math.PI);
          glow(x,radius*1.32,'#36bcff');
        }
        x.restore();
      }
      const release=smooth((t-3.72)/.36)*(1-smooth((t-4.45)/1.6));
      for(let i=0;i<(w<600?85:148);i++){
        const a=i*2.4,z=random(i),p=fract(z+t*(.058+.08*z));
        const distance=spread*(t<2.65?.62*(1-p):.72*p+release*.16);
        const px=Math.cos(a)*distance,py=Math.sin(a)*distance;
        x.globalAlpha=(this.quiet?.27:.34+release*.52)*Math.sin(p*Math.PI)*(1-smooth(this.flight?.p||0));
        const col=i%3?'#ffdf8d':'#68ffff';
        if(release>.01){
          x.strokeStyle=col;x.lineWidth=z*2.7;x.beginPath();x.moveTo(px,py);
          x.lineTo(px*(1+release*.27),py*(1+release*.27));x.stroke();
        }
        star(x,px,py,1+z*z*6,col);
      }
      x.restore();
    }
  }
  window.Awakening=Awakening;
})();
