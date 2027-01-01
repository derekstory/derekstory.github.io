// World-space effects and input-independent cues for the seven sky challenges.
const Encounters=(()=>{
  const clips={lamp:[88,0,428,606],fish:[521,0,730,545],bell:[65,608,480,646],wings:[580,639,674,566]};
  function sprite(c,id,x,y,w,angle=0){
    if(!art.relics.naturalWidth)return;
    const [sx,sy,sw,sh]=clips[id],h=w*sh/sw;
    c.save();c.translate(x,y);c.rotate(angle);
    c.drawImage(art.relics,sx,sy,sw,sh,-w/2,-h/2,w,h);c.restore();
  }
  function line(c,start,end,col,width=2){
    c.beginPath();c.moveTo(...start);c.lineTo(...end);c.strokeStyle=col;c.lineWidth=width;c.stroke();
  }
  function disc(c,x,y,r,col){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  function weather(v,s){
    const {w,h,c}=v,{time:t,level,cam}=s;
    c.save();
    if(level===5||level===8){
      const rain=level===8;
      for(const [u,b,z] of v.dust){
        const x=((w*u-cam.x*z*.35-t*(rain?98:30))%(w+40)+w+40)%(w+40)-20;
        const y=((h*b+t*(rain?630:38)*(z+.6)-cam.y*.24)%(h+40)+h+40)%(h+40)-20;
        if(rain)line(c,[x,y],[x-4,y+21],'#f1fbffa0',z*1.4+.5);
        else disc(c,x+10*Math.sin(t+60*z),y,1+z*3,'#ffffffcc');
      }
    }
    if([2,9,11].includes(level)){
      for(const [u,b,z] of v.dust.slice(0,11)){
        const x=((w*u-cam.x*z*.2)%(w+90)+w+90)%(w+90)-45;
        const y=h+70-((h*b+t*(8+z*8))%(h+140));
        c.globalAlpha=.28+z*.32;
        v.glow(x,y,42,'#ff9750',.6);
        sprite(c,'lamp',x,y,9+z*17,.08*Math.sin(t+z*20));
      }
    }
    if(level===1||level===4){
      for(const [u,b,z] of v.dust.slice(0,48)){
        const x=(w*u+t*13+12*Math.sin(b*30+t))%w,y=h*b+14*Math.sin(t*1.5+z*40);
        c.globalAlpha=.44+.41*Math.sin(t*2+z*40);
        const col=level===1?'#eaff90':'#90eaff';
        v.glow(x,y,20,col,.68);disc(c,x,y,z*3,col);
      }
    }
    c.restore();
  }
  function pad(v,s,g,active){
    const {x,y}=g;
    v.isle({art:2,x,y:y+36,width:300},s,false,true);
    v.isle({art:2,x:x+510,y:g.end+36,width:250},s,false,true);
    if(!active||!s.event?.age)return;
    const c=v.c,e=s.event;
    const col='#ffde70';
    v.glow(x+510,g.end,112,'#ffcd65',.85);
    line(c,[x+510-e.zone,g.end],[x+510+e.zone,g.end],'#61421c',10);
    line(c,[x+510-e.zone,g.end],[x+510+e.zone,g.end],'#ffde70',6);
    if(e.phase==='seek'){
      v.star(x,y-28+6*Math.sin(e.age*2),20);
      v.ring(x,y-24,53,'#fff8bd',3);
    }else{
      c.save();c.beginPath();
      for(let i=0;i<=55;i++){
        const a=i/55;
        c.lineTo(x+a*(510),y+(g.end-y)*a-194*Math.sin(a*Math.PI));
      }
      c.setLineDash([8,8]);c.lineWidth=6;c.strokeStyle='#1121479c';c.stroke();
      c.lineWidth=3;c.strokeStyle=col;c.stroke();c.restore();
      v.glow(x+510,g.end,70,col);
      v.star(x+510,g.end,18,col);
      v.ring(x+510,g.end,25,col,3);
    }
  }
  function draw(v,s){
    const c=v.c,e=s.event;
    if(!e?.age)return;
    const {g,phase,age:t}=e,{x,y,kind}=g;
    c.save();c.lineCap='round';
    if(Wonders.kinds.includes(kind))Wonders.draw(v,s,e);
    if(kind==='grove'){
      for(const [i,b] of e.wings.entries()){
        if(b.caught)continue;
        v.glow(b.x,b.y,77,'#063453',.85);v.glow(b.x,b.y,66,'#91ffea',.9);
        sprite(c,'wings',b.x,b.y,68+12*Math.sin(6*t+i),.25*Math.cos(i+t*2));
        if(e.aim===b)v.ring(b.x,b.y,51+4*Math.cos(t*3),'#fff5bd',2);
        for(let j=0;j<4;j++)v.star(b.x-22-j*9,b.y+24+18*Math.sin(i+t*3+j),4,'#caffee');
      }
    }
    if(kind==='koi'){
      const a=e.aim;
      const col=e.close?'#98ffff':'#fff7a4';
      disc(c,a.x,a.y,e.radius,'#0968a32a');
      v.ring(a.x,a.y,e.radius,'#153c6388',6);
      v.ring(a.x,a.y,e.radius,col,2.2);
      v.ring(a.x,a.y,e.radius-9,'#ffcf65',5,e.n);
      v.glow(a.x,a.y,140,'#94ffff',.7);
      for(let i=0;i<12;i++){
        const u=i/12*TAU+t*.4;
        v.star(a.x+e.radius*Math.cos(u),a.y+e.radius*Math.sin(u),6,col);
      }
      for(let j=0;j<11;j++){
        const f=Math.min(1,e.n+(j+1)*.018),dy=Math.sin(f*TAU*g.waves)*g.amplitude;
        v.star(g.x+f*g.span,g.y+dy,4,'#ecffff');
      }

    }
    if(kind==='echo'){
      if(phase==='seek'){
        v.glow(x,y,123,'#ffda60',.77);sprite(c,'bell',x,y,100,Math.sin(t)*.1);
        v.ring(x,y,95,'#fff3b9',2);
      }else{
        const off=y-100;
        c.save();c.translate(x,off);
        for(let n=1;n<=3;n++){
          const lit=e.lit===n&&e.flash>0;
          const xx=(n-2)*210,yy=n===2?-36:0;
          const shade=['','#a8ffff','#ffdf79','#ffc6d8'][n];
          v.glow(xx,yy,145,'#0b193a',.8);
          if(lit){
            v.glow(xx,yy,146,shade);v.ring(xx,yy,93+8*Math.cos(t*8),shade,6);
            for(let j=0;j<10;j++)v.star(xx+107*Math.sin(j*TAU/10),yy+107*Math.cos(j*TAU/10),7);
          }
          sprite(c,'bell',xx,yy,lit?115:92,lit?.22*Math.sin(t*20):0);
          disc(c,xx,yy+54,23,'#071d3cf5');v.ring(xx,yy+54,23,shade,2);
          c.textAlign='center';c.fillStyle=shade;c.font='bold 26px Georgia';c.fillText(n,xx,yy+63);
        }
        c.restore();
      }
    }
    if(kind==='gate'){
      const gy=e.aim.y;
      for(const sign of [-1,1]){
        const end=gy+sign*e.gap;
        const grad=c.createLinearGradient(x-70,0,x+70,0);
        for(const [at,col] of [[0,'#3068b600'],[.5,'#305d9dca'],[1,'#366cc900']])grad.addColorStop(at,col);
        c.fillStyle=grad;c.fillRect(x-70,end,140,sign*2200);
        for(let j=-2;j<=2;j++){
          c.beginPath();
          for(let i=0;i<=64;i++)c.lineTo(x+j*14+8*Math.sin(i*.25+j+t*2),end+sign*i*18);
          c.lineWidth=j===0?4:1.5;c.strokeStyle='#e3ffffba';c.stroke();
        }
        for(let j=0;j<19;j++){
          const f=(j*55+t*140)%1045;
          v.star(x+24*Math.sin(j+t),end+sign*f,4+j%5,'#edffff');
        }
        v.glow(x,end,78,'#fff293',1);v.star(x,end,23);v.ring(x,end,19,'#fffbd4',2);
      }
      for(let i=0;i<3;i++){
        const dx=x+((t*60+i*30)%90)-45;
        for(const sign of [-1,1])line(c,[dx-9,gy+sign*11],[dx+4,gy],'#fff4a7',4);
      }
    }
    if(kind==='glow'||kind==='dash'){
      const flame=kind==='glow';
      for(let i=0;i<g.nodes.length;i++){
        const a=g.nodes[i],b=g.nodes[i+1],current=e.n===i;
        if(Math.abs(a.x-s.cam.x)>v.W/2+600)continue;
        if(b){
          c.setLineDash([5,13]);line(c,[a.x,a.y],[b.x,b.y],'#fff4bea6',2.5);c.setLineDash([]);
        }
        c.save();c.translate(a.x,a.y);
        if(i>e.n)c.globalAlpha=.54;
        if(flame){
          v.glow(0,0,i<=e.n?122:86,i<=e.n?'#ffb140':'#152c5e',.85);
          if(i>e.n)c.globalAlpha=.6;
          sprite(c,'lamp',0,0,current?88:66,.1*Math.sin(t*2+i));
          if(current){
            v.ring(0,0,81,'#1c23458c',6);v.ring(0,0,81,'#fff9ab',2);
            v.ring(0,0,81,'#ffcc4a',7,clamp(e.hold*2));
          }
        }else if(i>=e.n){
          v.glow(0,0,102,'#0b498a',.65);
          v.ring(0,0,69,'#314165',8);
          v.ring(0,0,69,current?'#ffdf73':'#aeffff',5);
          v.ring(0,0,60,'#ffffec',1.8);
          v.star(0,0,current?19:10);
          for(let j=0;j<8;j++)v.star(69*Math.cos(j*TAU/8+t),69*Math.sin(j*TAU/8+t),6);
        }else{v.ring(0,0,66,'#ffedac',2);v.star(0,0,7)}
        c.restore();
      }
      if(e.n&&flame){
        const a=s.player;v.glow(a.x,a.y-61,55,'#ffba3a');v.star(a.x,a.y-61,12);
      }
    }
    c.restore();
  }
  return {draw,weather,pad,sprite};
})();
