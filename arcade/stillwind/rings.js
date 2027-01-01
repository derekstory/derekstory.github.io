// Gilded emblems, silk and the three shapes left in the sky after a flight.
const Rings=(()=>{
  const {sin,cos,PI}=Math,tau=2*PI;
  const colors={
    loop:['#92faff','#af8aff','#297dce'],
    rise:['#ffea92','#ff9659','#ef712c'],
    dive:['#ffbbe4','#69fff5','#23aad3']
  };
  const ease=n=>Breath.ease(clamp(n));
  function jewel(v,x,y,r,tone){
    const c=v.c;
    v.glow(x,y,3.4*r,tone,.8);
    v.star(x,y,r*1.3,tone);v.star(x,y,r*.8,'#fffef1');
    c.fillStyle='#fffbee';c.beginPath();c.arc(x,y,r*.24,0,tau);c.fill();
  }
  function petal(c,x,y,w,h,angle,fill,edge){
    c.save();c.translate(x,y);c.rotate(angle);
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(-w,-h*.27,-w*.46,-h*.86,0,-h);
    c.bezierCurveTo(w*.46,-h*.86,w,-h*.27,0,0);
    c.fillStyle=fill;c.fill();
    c.strokeStyle=edge;c.lineWidth=1.5;c.stroke();c.restore();
  }
  function moon(v,x,y,mirror,r){
    const c=v.c;
    c.save();c.translate(x,y);c.scale(mirror*r/40,r/40);c.rotate(-.42);
    v.glow(0,0,86,'#8feaff',.66);
    c.beginPath();c.arc(0,0,40,-PI*.5,PI*.5,true);
    c.bezierCurveTo(-25,28,-25,-28,0,-40);
    c.fillStyle='#fff2b8';c.fill();c.lineWidth=2;c.strokeStyle='#ffffe8';c.stroke();
    jewel(v,11,-3,12,'#cbfaff');c.restore();
  }
  function sun(v,r,t){
    const c=v.c;
    v.glow(0,0,r*2.6,'#ffb034',.82);
    c.save();c.rotate(t);
    for(let i=0;i<16;i++){
      c.rotate(PI/8);
      petal(c,0,-r*.41,r*.129,r*(i%2?.36:.65),0,'#ffbf5eab','#fff2a9');
    }
    v.ring(0,0,r*.38,'#fff7b8',2);
    v.glow(0,0,r*.72,'#ffea6b');jewel(v,0,0,r*.21,'#fffb91');c.restore();
  }
  function lotus(v,r,open){
    const c=v.c;
    v.glow(0,0,r*1.45,'#ffb4f5',.6);
    for(let j=4;j>=0;j--)for(const k of (j?[-1,1]:[1])){
      const angle=j*k*(.13+.245*open);
      petal(c,0,0,r*.32,r*(.93-.046*j),angle,j%2?'#efa0cde0':'#ffd6e9db','#fff4df');
    }
    for(let j=-2;j<=2;j++)petal(c,0,0,r*.26,r*.54,j*.56,'#fff9cbbe','#fffdf2');
    jewel(v,0,-r*.24,r*.13,'#fff1a4');
  }
  function crest(v,kind,t,tone){
    const c=v.c;
    v.glow(0,0,150,colors[kind][2],.76);
    c.beginPath();c.arc(0,0,57,0,tau);c.fillStyle='#071b42cf';c.fill();
    v.ring(0,0,49,tone+'b8',1.6);v.ring(0,0,57,'#fff1bd',3);
    v.ring(0,0,63,tone,1.2);
    for(let i=0;i<24;i++){
      const a=i*tau/24+.15*t;
      if(i%6===0)jewel(v,66*cos(a),66*sin(a),7,tone);
      else if(i%3===0)v.ring(0,0,71,'#fcefc9',2,.15,a-.46);
      else v.star(67*cos(a),67*sin(a),2.2,tone);
    }
    for(let i=0;i<4;i++){
      const a=i*PI/2;
      petal(c,57*sin(a),-57*cos(a),8,35,a,'#ffd28ca1','#fff6b9');
    }
    if(kind==='loop')moon(v,4,0,1,32);
    if(kind==='rise')sun(v,36,t*.16);
    if(kind==='dive'){c.save();c.translate(0,16);lotus(v,39,1);c.restore()}
    c.save();c.translate(0,91);c.rotate(.08*sin(t*2));
    v.ring(0,0,5,'#ffedb7',2);
    c.beginPath();c.moveTo(0,5);c.lineTo(0,26);
    c.strokeStyle='#ffe699';c.lineWidth=1.5;c.stroke();
    jewel(v,0,29,6,tone);c.restore();
  }
  function guide(v,path,t,tone,opacity){
    const c=v.c;
    c.save();c.globalAlpha*=opacity;
    c.lineCap='round';c.setLineDash([1,12]);c.lineDashOffset=-t*13;
    c.beginPath();for(const p of path.dots)c.lineTo(p.x,p.y);
    c.lineWidth=3;c.strokeStyle=tone;c.stroke();
    for(let i=0;i<7;i++){
      const p=path.point((i/7+t*.08)%1);
      jewel(v,p.x,p.y,5.5,tone);
    }
    c.restore();
  }
  function gate(v,g,t,active){
    const c=v.c,[tone]=colors[g.kind];
    c.save();c.translate(g.x,g.y);
    if(active)guide(v,Figures.paths[g.kind],t,tone,.55);
    else c.globalAlpha=.45;
    crest(v,g.kind,t,tone);c.restore();
  }
  function reveal(v,f,t){
    const c=v.c,u=f.progress,[a,b]=colors[f.kind];
    if(f.kind==='loop'){
      for(let i=0;i<2;i++){
        const bloom=ease((u-(i?.64:.17))/.21);
        if(!bloom)continue;
        c.save();c.translate(i?425:163,i?-192:-166);c.scale(bloom,bloom);
        v.glow(0,0,121,'#3f67c7',.65);
        for(let j=0;j<12;j++){
          const angle=j*PI/6+.31*t;
          v.ring(0,0,78,'#fff1b5ba',1.5,1/17,angle+.07);
          v.star(78*cos(angle),78*sin(angle),j%3?3:6,j%3?a:'#ffed9b');
        }
        v.ring(0,0,64,a+'a5',1.5);
        moon(v,0,0,i?-1:1,44);
        c.restore();
      }
    }else if(f.kind==='rise'){
      const open=ease((u-.33)/.35);
      if(!open)return;
      c.save();c.translate(310,-246);c.scale(open,open);
      for(const dir of [-1,1]){
        c.save();c.scale(dir,1);
        for(let i=0;i<9;i++){
          const tilt=1.25+i*.136-.42*open+.06*sin(3*t+i*.28);
          petal(c,61,-9+i*4,14,215-i*16,tilt,i%2?'#ffd89082':'#fff6ca80','#fff5c595');
        }
        c.restore();
      }
      sun(v,79,t*.2);c.restore();
    }else{
      const open=ease((u-.25)/.35);
      if(!open)return;
      c.save();c.translate(324,230);c.scale(open,open);
      for(let i=0;i<3;i++){
        const phase=(t*.46+i/3)%1;
        c.beginPath();c.ellipse(0,0,54+phase*226,11+phase*30,0,0,tau);
        c.strokeStyle=b;c.lineWidth=2.3;c.save();c.globalAlpha*=1-phase;c.stroke();c.restore();
      }
      lotus(v,95,open);c.restore();
    }
  }
  function wake(v,f,now){
    const c=v.c,path=Figures.paths[f.kind],dots=path.dots;
    const [a,b,deep]=colors[f.kind],t=f.reduced?0:now;
    const last=Math.floor((dots.length-1)*f.progress);
    const alpha=f.finished?1-ease((now-f.finished)/1.8):1;
    c.save();c.translate(f.x,f.y);c.lineJoin=c.lineCap='round';
    c.globalAlpha=alpha;
    guide(v,path,t,a,.47*(1-f.progress));
    const pulse=ease(f.elapsed/1.12);
    if(pulse<1){
      c.save();c.globalAlpha*=1-pulse;
      c.scale(1+pulse*.55,1+pulse*.55);crest(v,f.kind,t,a);
      v.ring(0,0,59+pulse*107,a,2);c.restore();
    }
    reveal(v,f,t);
    // Two strands of silk wind around a thin gold thread. The normal is
    // precomputed from the arc so both strands turn with the dragon.
    for(const strand of [0,-1,1]){
      c.beginPath();
      for(let i=0;i<=last;i++){
        const p=dots[i],width=strand*(8+9*sin(.088*i-t*2.6));
        c.lineTo(p.x+width*p.nx,p.y+width*p.ny);
      }
      if(!strand){
        for(const [w,color] of [[24,deep+'30'],[12,a+'59'],[5,b+'a8'],[2.5,'#fff7ce']]){
          c.lineWidth=w;c.strokeStyle=color;c.stroke();
        }
      }else{
        c.lineWidth=1.6;c.strokeStyle=(strand<0?b:a)+'ca';c.stroke();
      }
    }
    for(let i=4;i<last;i+=9){
      const p=dots[i],phase=sin(i*15+t*1.7);
      if(i%27===4)jewel(v,p.x,p.y,5+phase*1.6,a);
      if(f.reduced)continue;
      const shift=(i%2?1:-1)*(20+phase*14+Math.min(64,(last-i)*.34));
      const x=p.x+p.nx*shift,y=p.y+p.ny*shift;
      if(f.kind==='dive')v.ring(x,y,4+phase*2,'#b8f9ffbc',1.5);
      else if(f.kind==='rise')petal(c,x,y,4,16,i+t*.8,'#ffe69990','#fffbd5a9');
      else v.star(x,y,3+phase*1.6,i%2?'#ffeed2':a);
    }
    c.restore();
  }
  return {gate,wake,colors};
})();
