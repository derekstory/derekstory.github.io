function Mountain(canvas) {
  const c=canvas.getContext('2d',{alpha:false}),rider=makeRider();
  const rivalModel=makeRider(196),fx=AnimeEffects(c);
  const {sin,cos,min,max,floor,PI,abs}=Math,{clamp}=Snow;
  const art=Snow.courses.map(level=>{
    const i=new Image(); i.src='art/'+level.art+'.webp';return i;
  });

  const palettes=[
    ['#f6fcff','#cfe8ff','#88b9ed','#184983','#077ddf','#0fe5ff'],
    ['#fff5f4','#f6dce6','#ba95c3','#7e3b70','#dc386a','#ffae36'],
    ['#f7ffff','#baf9ff','#77cfec','#156196','#008bae','#00f1b2'],
    ['#d6dcff','#a6a7f6','#726dc5','#38207e','#c414a5','#09ffff'],
    ['#ffe9e5','#efbad2','#aa659a','#532257','#eb2042','#ffca09']
  ];
  let w,h,base,H,radius,follow,ground,stage,pal,sprites,s,grid,particles=[],last;
  function rng(i){const k=sin(i*132.61+37)*6745.881;return k-floor(k)}
  function path(g,color,...xy){
    g.fillStyle=color;g.beginPath();g.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);g.closePath();g.fill();
  }
  function poly(col,...xy){path(c,col,...xy)}
  function line(col,sz,x,y,X,Y){
    c.strokeStyle=col;c.lineWidth=sz;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function oval(g,color,x,y,rx,ry){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*PI);g.fill();
  }
  function sprite(kind,seed){
    const skip=document.createElement('canvas');
    skip.width=340;skip.height=520;
    const g=skip.getContext('2d'),p=(...v)=>path(g,...v);
    const random=()=>rng(seed++),[snow,shadow,blue,shade,pop,hi]=pal;
    g.translate(170,516);
    if(kind==='pine'){
      p(shade,-12,0,0,-458,18,0);
      for(let i=0;i<9;i++){
        const y=i*43-496,r=34+i*13;
        for(let j=0;j<10;j++){
          const x=(random()-.5)*2*r,b=y+89+random()*54;
          p(shade,0,y,x-19,b-3,x,b-12,x+19,b);
          p(blue,0,y-6,x-27,b-18,x,b-24,x+28,b-13);
          p(x>14?shadow:snow,0,y-16,x-25,b-33,x+3,b-26,x+23,b-27);
        }
      }
    }else if(kind==='sakura'){
      p(shade,-20,0,-6,-240,-85,-303,7,-251,105,-322,25,-226,20,0);
      for(let i=0;i<76;i++){
        const x=(random()-.5)*239,y=-287-random()*125+abs(x)*.38,r=23+random()*34;
        oval(g,'#a63571',x,y,r,r*.72);
        oval(g,'#ff81ab',x,y-12,r,r*.67);
        oval(g,'#ffcbc9',x-3,y-23,r*.9,r*.54);
        for(let j=0;j<4;j++)oval(g,snow,x+random()*28,y-34,8,5);
      }
    }else if(kind==='ice'){
      for(let i=-2;i<=2;i++){
        const x=i*31,t=i*49,y=-486+abs(i)*94+random()*60;
        p('#087ab7',x-44,0,t-45,y+100,t,y,t+44,y+77,x+29,0);
        p('#00dafa',x-44,0,t-45,y+100,t+17,y+110);
        p('#8effff',t-45,y+100,t,y,t+17,y+110);
        p('#faffff',t,y,t+44,y+77,t+17,y+110);
        p('#5ccaff',x-36,0,t+44,y+77,x+29,0);
      }
    }else if(kind==='tower'){
      g.fillStyle='#181449';g.fillRect(-108,-472,216,472);
      g.fillStyle='#572592';g.fillRect(-105,-472,49,472);
      for(let i=0;i<18;i++)for(let j=0;j<7;j++){
        g.fillStyle=random()>.68?hi:random()>.5?pop:blue;
        g.fillRect(-89+j*27,-453+i*24,17,5);
      }
      g.fillStyle=hi;g.fillRect(-109,-470,5,470);
      g.fillStyle=pop;g.fillRect(74,-488,13,416);
      g.fillStyle='#fff';g.fillRect(81,-488,4,414);
    }else if(kind==='gate'){
      for(const i of [-1,1]){
        p('#b11136',98*i,0,78*i,-394,107*i,-394,124*i,0);
        p('#ff5226',98*i,0,78*i,-394,86*i,-394,105*i,0);
      }
      p('#ef3629',-140,-338,140,-338,140,-316,-140,-316);
      p('#cf1431',-148,-404,148,-404,142,-370,-142,-370);
      p('#211537',-168,-445,-121,-427,121,-427,168,-445,146,-400,-146,-400);
      p(snow,-168,-445,-121,-434,121,-434,168,-445,137,-425,-137,-425);
      g.fillStyle='#ffcd21';g.fillRect(-18,-387,36,61);
      g.fillStyle=shade;g.fillRect(-14,-383,28,53);
    }
    return skip;
  }
  function init() {
    stage=s.course.id;pal=palettes[stage];
    sprites=Array.from({length:6},(_,i)=>sprite(i%3===1?'pine':['pine','sakura','ice','tower','gate'][stage],i*67));
    particles=[];last=s;
  }
  function curve(d){
    return (sin(d*.021+stage)*.85+sin(d*.037)*.27)*(1+stage*.095);
  }
  function point(d){
    const z=d-s.dist,f=11/max(3,11+z),r=radius*f;
    const bend=(curve(d)-ground-z*.009*cos(s.dist*.021+stage))/Snow.width;
    const y=H+(base-H)*f+clamp(z/32,0,1)*sin(z*.036+s.dist*.033)*h*.024*min(1,43/max(1,z));
    return {x:w*.5+(bend-follow)*r,y,r,f,z};
  }
  function strip(a,b,x1,x2,color,dy=0){
    poly(color,a.x+x1*a.r,a.y-dy*a.r,a.x+x2*a.r,a.y-dy*a.r,b.x+x2*b.r,b.y-dy*b.r,b.x+x1*b.r,b.y-dy*b.r);
  }
  function course() {
    const bg=art[stage];
    c.fillStyle=pal[2];c.fillRect(-12,-12,w+24,h+24);
    if(bg.naturalWidth){
      const bw=max(w*1.18,h*1.45),bh=max(H+h*.117,min(bw*.36,h*.515));
      const px=(w-bw)*.5-sin(s.dist*.021+stage)*min(.08*w,(bw-w)*.45);
      c.drawImage(bg,px,H+h*.11-bh,bw,bh);
    }
    const end=floor(s.dist/3);
    let a=point(end*3+174);
    const gradient=c.createLinearGradient(0,H,0,h);
    gradient.addColorStop(0,pal[1]);gradient.addColorStop(.46,pal[0]);gradient.addColorStop(1,pal[1]);
    const haze=c.createLinearGradient(0,H-.03*h,0,H+.16*h);
    haze.addColorStop(0,pal[1]+'00');haze.addColorStop(.42,pal[1]);haze.addColorStop(1,pal[2]);
    c.fillStyle=haze;c.fillRect(0,H-.03*h,w,h);
    for(let j=end+57;j>=end-2;j--){
      const b=point(j*3);
      if(b.y>a.y-.1){
        poly(gradient,a.x-a.r,a.y-1,a.x+a.r,a.y-1,b.x+b.r,b.y+1,b.x-b.r,b.y+1);
        for(const k of [-1,1]){
          strip(a,b,k*.97,k*1.06,pal[2]);
          strip(a,b,k*.927,k*.947,pal[4]);
          strip(a,b,k*.851,k*.872,j%4?'#ffffff90':pal[2]);
          const t=rng(j*k)*.18;
          poly(pal[2]+'59',b.x+k*b.r,b.y,b.x+k*b.r*(.93-t),b.y,a.x+k*a.r,a.y);
        }
        for(let k=0;k<7;k++){
          const x=rng(9*j+k)*1.8-.9;
          strip(a,b,x,x+.001+rng(j+k)*.009,k%2?'#ffffffad':pal[2]+'45');
        }
        if(j%7===2)strip(a,b,-1,1,pal[2]+'27');
      }
      a=b;
    }
    // Painted foreground layers are sorted from the horizon toward the camera.
    for(let j=end+54;j>=end-2;j--){
      const a=point(j*3),b=point(j*3+3);
      for(const k of [-1,1]){
        const hash=abs(j*31+k*317),u=rng(hash),v=rng(hash*5);
        if(u>.27){
          const x=a.x+k*a.r*(1.35+v*1.25),ht=a.r*(.49+u*(stage===3?1.35:.75));
          if(x+ht*.34>0&&x-ht*.34<w){
            c.globalAlpha=clamp(1.3-a.z/146,.22,1);
            oval(c,pal[3]+'48',x+.045*ht,a.y,.24*ht,.036*ht);
            c.drawImage(sprites[hash%6],x-ht*.33,a.y-ht,ht*.66,ht);
            c.globalAlpha=1;
          }
        }
        const tx=a.x+k*a.r,ex=b.x+k*b.r;
        if(tx<-.38*w||tx>w*1.38)continue;
        const high=a.y-.116*a.r,far=b.y-.116*b.r;
        poly(j%4<2?pal[3]:pal[4],tx,a.y,tx,high,ex,far,ex,b.y);
        line(pal[5],max(1,a.r*.013),tx,high,ex,far);
        if(j%6===0){
          const top=a.y-.535*a.r,r=a.r*k;
          line('#1f2b4a',.012*a.r,tx,a.y,tx,top);
          poly(j%12?'#ff3550':'#ffcd00',tx,top,tx+r*.133,top+a.r*.032,tx+r*.133,high-a.r*.075,tx,high);
          for(let i=0;i<3;i++){
            const y=top+a.r*(.09+i*.07);
            poly(j%12?'#fff':'#101b40',tx,y,tx+.133*r,y+.054*a.r,tx+.133*r,y+.088*a.r,tx,y+.034*a.r);
          }
        }
      }
    }
  }
  function obstacle(it){
    const a=point(it.d),x=a.x+a.r*it.x,y=a.y,r=a.r;
    if(it.type==='rail'){
      const L=max(it.d,s.dist-5);
      for(let k=it.d+it.span;k>L;k-=2){
        const p=point(k),q=point(max(k-2,L));
        const X=p.x+p.r*it.x,Z=q.x+q.r*it.x;
        strip(p,q,it.x-.076,it.x+.076,'#20376655');
        if((it.d+it.span-k)%6===0)line('#351948',.044*p.r,X,p.y,X,p.y-.107*p.r);
        line('#291046',.064*q.r,X,p.y-.091*p.r,Z,q.y-.091*q.r);
        line('#ff008c',.048*q.r,X,p.y-.11*p.r,Z,q.y-.11*q.r);
        line('#fffbd3',.017*q.r,X,p.y-.13*p.r,Z,q.y-.13*q.r);
      }
      if(a.z>0){
        const b=point(it.d-4);
        strip(a,b,it.x-.187,it.x+.187,'#fc168c');
        strip(a,b,it.x-.17,it.x+.17,'#6c185f');
        for(let i=-1;i<=1;i++)strip(a,b,it.x+i*.067-.018,it.x+i*.067+.018,'#ff7ac4');
      }
    }else if(it.type==='barrier'){
      c.save();c.translate(x,y);c.scale(r*.79,r*.79);
      poly('#192049',-.185,0,-.16,-.177,.16,-.177,.185,0);
      poly('#ee1737',-.175,-.014,-.154,-.164,.154,-.164,.175,-.014);
      for(let i=-2;i<=2;i++)poly('#560d32',i*.055-.032,-.02,i*.055+.013,-.157,i*.055+.044,-.157,i*.055,-.02);
      line('#fff',.025,-.048,-.136,.048,-.042);
      line('#fff',.025,.048,-.136,-.048,-.042);c.restore();
    }else{
      const jump=it.type==='ramp',span=jump?13:8;
      const b=point(it.d-span),W=jump?.246:.198,T=y-(jump?r*.148:0),X=b.x+it.x*b.r;
      if(jump){
        poly('#0b3596',x-W*r,y,x+W*r,y,x+W*r,T,x-W*r,T);
        poly('#3668ce',x+W*r,T,X+W*b.r,b.y,x+W*r,y);
        poly('#3668ce',x-W*r,T,X-W*b.r,b.y,x-W*r,y);
      }
      const coord=(u,v)=>[x*(1-v)+v*X+(r*(1-v)+v*b.r)*W*u,T*(1-v)+v*b.y];
      poly(jump?'#0067ed':'#ff8100',...coord(-1,0),...coord(1,0),...coord(1,1),...coord(-1,1));
      for(const side of [-1,1])poly(jump?'#01edff':'#ffdf00',...coord(side,0),...coord(side*.84,0),...coord(side*.84,1),...coord(side,1));
      for(let i=0;i<3;i++){
        const v=.032+i*.293;
        poly(i===0?'#ffeb28':'white',...coord(0,v),...coord(.68,v+.136),...coord(.68,v+.26),...coord(0,v+.129),...coord(-.68,v+.26),...coord(-.68,v+.136));
      }
    }
  }
  function gate(d) {
    const p=point(d),r=p.r;
    c.save();c.translate(p.x,p.y);c.scale(r/600,r/600);
    c.fillStyle='#11193e';
    for(const x of [-633,568])c.fillRect(x,-538,65,539);
    c.fillRect(-635,-555,1270,170);
    c.fillStyle='#ffdb00';c.fillRect(-647,-548,1294,148);
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      c.fillStyle=(i+j)%2?'#0a1342':'white';
      c.fillRect(-638+i*37,-548+j*37,37,37);c.fillRect(416+i*37,-548+j*37,37,37);
    }
    c.fillStyle='#0a1342';c.textAlign='center';c.font='italic 1000 142px Arial Black, sans-serif';c.fillText('FINISH',0,-421);
    c.restore();
  }
  function spray(x,y,dt) {
    const strength=s.rail?4:1+abs(s.vx)*2+(s.boost?2:0);
    for(let i=0;dt>0&&!s.air&&i<strength;i++){
      const side=Math.random()>.5?1:-1;
      particles.push({x:x+side*h*.034,y:y-4,dx:h*(side*(.09+Math.random()*.48)-s.vx*.21),
        dy:-h*Math.random()*.45,age:0,len:.14+Math.random()*.33,
        color:s.rail||s.boost?Math.random()>.5?'#fff920':'#ff7b00':'white'});
    }
    particles=particles.filter(p=>p.age<p.len);
    for(const p of particles){
      p.age+=dt;p.x+=dt*p.dx;p.dy+=dt*h*2.7;p.y+=dt*p.dy;
      const scale=1-p.age/p.len;
      c.globalAlpha=clamp(scale*2,0,1);
      line(p.color,max(.5,h*.008*scale),p.x,p.y,p.x+p.dx*.046,p.y+p.dy*.046);
    }
    c.globalAlpha=1;
  }
  function lift(r,p) {
    if(r.air){
      const t=r.air.t/r.air.duration;
      const ramp=r.air.source==='ramp',rail=r.air.source==='rail';
      const peak=ramp?.332:rail?.246:.222;
      return (ramp?.148*p.r:rail?.117*p.r:0)*(1-t)+4*t*(1-t)*h*peak*p.f;
    }
    if(r.rail)return .117*p.r;
    const ramp=s.course.items.find(i=>i.type==='ramp'&&i.d>r.dist&&i.d-r.dist<13&&abs(r.x-i.x)<Snow.reach.ramp);
    return ramp?(1-(ramp.d-r.dist)/13)*p.r*.148:0;
  }
  function size(){
    return min(h*(w<h?.195:.271),w*.34)*(1-grid*.23);
  }
  function rival(r,labels) {
    const p=point(r.dist);
    if(r.finishTime||p.z< -4.6||p.z>139)return;
    const x=p.x+r.x*p.r,y=p.y,hgt=size()*p.f;
    if(x< -hgt||x>w+hgt)return;
    const Y=y-lift(r,p),color=r.rider===0?'#ff3822':Snow.boards[r.rider][2];
    c.save();
    c.globalAlpha=clamp((p.z+4.6)*.6,0,1);
    oval(c,'#192f7e55',x,y,hgt*.38,hgt*.077);
    if(!r.air && r.boost>0) {
      for(const k of [-1,1]){
        const ax=x+k*hgt*.12;
        poly(color+'ba',ax,Y,ax+k*hgt*.21,Y+hgt*.48,ax+hgt*k*.1,Y);
      }
    }
    rivalModel(c,x,Y,hgt,r.rider,r.rider,{t:s.time,lean:r.lean,air:r.air,rail:r.rail});
    if(p.z<70){
      const tag=clamp(hgt*.15,9,min(18,w*.035));
      let B=Y-hgt*1.1;
      // Stagger close nameplates so pack racing stays legible.
      for(let i=0;i<2;i++){
        if(labels.some(a=>abs(a.x-x)<tag*4.8&&abs(a.y-B)<tag*1.9))B-=tag*1.92;
      }
      labels.push({x,y:B});
      c.fillStyle='#091633';c.fillRect(x-tag*2.38,B-tag*1.49,tag*4.76,tag*1.47);
      c.fillStyle=color;c.fillRect(x-tag*2.38,B-tag*.12,tag*4.76,tag*.17);
      poly(color,x-tag*.4,B,x+tag*.4,B,x,B+tag*.5);
      c.fillStyle='white';c.textAlign='center';c.font='italic 900 '+tag+'px Arial, sans-serif';
      c.fillText(Snow.riders[r.rider][0].toUpperCase(),x,B-tag*.42);
    }
    c.restore();
  }
  function draw(state,dt) {
    s=state;
    if(s!==last)init();
    w=canvas.clientWidth;h=canvas.clientHeight;
    const ratio=min(2,devicePixelRatio,2000/max(w,h));
    if(canvas.width!==floor(w*ratio)||canvas.height!==floor(h*ratio)){
      canvas.width=floor(w*ratio);canvas.height=floor(h*ratio);
    }
    c.setTransform(ratio,0,0,ratio,0,0);
    const jump=s.air?4*s.air.t*(s.air.duration-s.air.t)/(s.air.duration**2):0;
    grid=s.solo?0:1-clamp(s.time/1.66,0,1);
    grid=grid*grid*(3-2*grid);
    H=h*(.356+.075*jump);
    const track=min(w*.68,h*1.04)*Snow.width;
    radius=(track*(1-grid)+grid*min(w*.55,h*.97))*(1-jump*.195);
    base=h*(w<h?.765:.843)+jump*h*.014;
    follow=s.x*.866*(1-grid)+.075*grid;ground=curve(s.dist);
    const shake=fx.shake(s);
    c.translate(shake,shake*.38);
    course();
    if(s.course.length-s.dist<146)gate(s.course.length);
    for(let i=s.course.items.length-1;i>=0;i--){
      const it=s.course.items[i],z=it.d-s.dist;
      if(z+it.span>=0 && z<146)obstacle(it);
    }
    const labels=[];
    for(const r of [...s.rivals].sort((a,b)=>b.dist-a.dist))rival(r,labels);
    const x=w*.5+(s.x-follow)*radius;
    const y=base-lift(s,{r:radius,f:1});
    const ht=size()*(1+.045*jump);
    if(s.boost&&!s.air){
      const color=Snow.boards[s.board][2];
      for(const side of [-1,1]){
        const a=x+side*h*.034,b=x+side*h*.104-s.vx*h*.18;
        poly(color+'b0',a,y,b,h,b+side*50,h);
        poly('#fffec8',a,y,b,h,b+side*16,h);
      }
    }
    oval(c,'#213d8a44',x,s.air||s.rail?base:y,ht*(.42-.15*jump),ht*.081);
    fx.before(s,w,h,x,y,ht);
    rider(c,x,y,ht,s.rider,s.board,{t:s.time,lean:s.vx*.6,air:s.air,rail:s.rail,
      crash:min(1,s.crash*3),squash:s.squash*4});
    if(grid>.63&&!s.air){
      const tag=clamp(ht*.15,10,18),top=y-ht*1.1;
      c.save();c.translate(x,top);c.scale(tag,tag);
      c.globalAlpha=clamp((grid-.63)*5,0,1);
      poly('#071632',-2.08,-1.62,2.08,-1.62,2.08,.04,.57,.04,0,.68,-.57,.04,-2.08,.04);
      poly('#ffdf00',-1.96,-1.5,1.96,-1.5,1.96,-.09,.5,-.09,0,.48,-.5,-.09,-1.96,-.09);
      c.fillStyle='#071632';c.font='italic 900 1px Arial Black, sans-serif';c.textAlign='center';
      c.fillText('YOU',0,-.44);c.restore();
    }
    spray(x,y,dt);
    fx.after();
    for(let i=0;i<63;i++){
      const z=(rng(i*598)+s.dist*.004)%1;
      const X=(rng(i)*1.5-.75)*(1+z*z)+.5;
      const Y=(rng(i*516)-.42)*(1+z*z)+.45;
      line(stage===1?'#ffb1d6':'#ffffffa8',h*.005*z+.4,X*w,Y*h,X*w+z*6,Y*h-z*4);
    }
  }
  return draw;
}
