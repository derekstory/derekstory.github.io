function Mountain(canvas) {
  const c=canvas.getContext('2d',{alpha:false}),rider=makeRider();
  const rivalModel=makeRider(244),fx=AnimeEffects(c);
  const {sin,cos,min,max,floor,PI,abs}=Math,{clamp}=Snow;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const picture=name=>{const img=new Image();img.src='art/'+name+'.webp';return img};
  const art=Snow.courses.map(level=>picture(level.id?level.art:'valley')),alpine=picture('alpine');
  // Sunlit powder, sky bounce, shaded snow, rock, track dye, pole reflector.
  const palettes=[
    ['#fffefa','#dbedff','#84aad6','#243c63','#145eaa','#7dffff'],
    ['#fff2e3','#f4dae2','#b694bd','#4e345c','#e63952','#ffde80'],
    ['#fcffff','#caf0f9','#6cacc5','#143757','#0086ad','#95ffef'],
    ['#d9e4ff','#a6afe9','#5c63a5','#242348','#9135bb','#74ffff'],
    ['#ffdecd','#e0b6d0','#975f92','#331d42','#bf183e','#ffbc42']
  ];
  let w,h,base,H,radius,follow,ground,stage,pal,s,grid,particles=[],last;
  let eye,origin,heading,altitude,scaleY,grade,texture,sprites,shadow,marks;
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
  function sheet(w,h){
    const a=document.createElement('canvas');a.width=w;a.height=h;
    return a.getContext('2d');
  }
  function wash(y1,y2,...colors){
    const g=c.createLinearGradient(0,y1,0,y2);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
  }
  // Bake granular snow, wind ripples, groomer grooves and older carving
  // lines once. A pair of metres of snow has its own slice of the tile.
  function snow(){
    const g=sheet(1024,2048),pic=g.createImageData(1024,2048),data=pic.data;
    let n=327;
    for(let y=0,i=0;y<2048;y++){
      const band=cos(y*.01534)*4,wind=.72*sin(y*.00614);
      for(let x=0;x<1024;x++){
        n=(n*1664525+1013904223)>>>0;
        const noise=n/4294967296-.5;
        const u=abs(x-512)/512;
        const grain=noise*35+band+5*cos(x*.025+wind)+4*sin(x*.061-wind)
          +4.5*cos(x*1.54+wind)+2*sin(y*.1+x*.13)+2.5*cos(x*.003+y*.031);
        const k=grain-27*u**6;
        data[i++]=225+k;data[i++]=237+k*.83;data[i++]=251+k*.55;data[i++]=255;
      }
    }
    g.putImageData(pic,0,0);
    for(let i=0;i<26;i++){
      const centre=18+rng(i)*988,amp=5+rng(i+66)*156,freq=(1+i%2)*PI/1024;
      for(const t of [0,1]){
        g.beginPath();
        for(let y=0;y<=2048;y+=8){
          const x=centre+cos(y*freq+i*14)*amp+sin(y*freq*2+i)*14+t*2.4;
          g.lineTo(x,y);
        }
        g.strokeStyle=t?'#ffffffa3':'#6782af3b';g.lineWidth=rng(i)*3+.8;g.stroke();
      }
    }
    for(let i=0;i<4300;i++){
      const x=rng(i*3)*1024,y=rng(i*3+1)*2048,r=rng(i*3+2);
      path(g,i%2?'#ffffff52':'#56729a19',x,y,x+1.3+r*1.8,y-3,x+1,y+1+r*14);
    }
    g.fillStyle=pal[1];g.globalCompositeOperation='multiply';g.globalAlpha=stage?.66:.18;
    g.fillRect(0,0,1024,2048);
    return g.canvas;
  }
  function scenery(){
    // Each cutout is lit for this course before drawing the forest.
    const out=[];
    for(const [x,y,W,L] of [[12,0,444,780],[464,0,579,780],[1045,0,490,780],[0,783,762,241],[770,780,766,244]]){
      const g=sheet(W,L);
      g.drawImage(alpine,x,y,W,L,0,0,W,L);
      g.globalCompositeOperation='source-atop';
      g.fillStyle=pal[3];g.globalAlpha=[.025,.12,.05,.42,.29][stage];g.fillRect(0,0,W,L);
      g.fillStyle=pal[4];g.globalAlpha=[.018,.13,.07,.17,.18][stage];g.fillRect(0,0,W,L);
      out.push(g.canvas);
    }
    const g=sheet(155,312);
    g.drawImage(out[0],0,0,155,312);g.globalCompositeOperation='source-in';
    g.fillStyle=pal[3];g.fillRect(0,0,155,312);shadow=g.canvas;
    for(const kind of ['gate','tower','sakura','ice'])out.push(landmark(kind));
    return out;
  }
  function landmark(kind){
    const g=sheet(340,520),p=(...v)=>path(g,...v),[snow,,blue,shade,pop,hi]=pal;
    g.translate(170,516);
    if(kind==='sakura'){
      for(let i=0;i<25;i++){
        const x=rng(i)*238-119,y=-293-rng(i*36)*110+abs(x)*.48;
        p('#462b45',-8,0,-4,-166,x,y,2,-173,14,0);
        for(let j=0;j<132;j++){
          const X=x+rng(i*75+j)*84-42,Y=y+rng(j*i+35)*79-39;
          oval(g,['#ad355d','#ee7697','#ffb8bf','#ffe4dc'][j%4],X,Y-6*(j%4),3+rng(j)*9,5);
        }
      }
    }else if(kind==='ice'){
      for(let i=-4;i<=4;i++){
        const x=i*26,t=i*34,y=-445+abs(i)*60+rng(i)*91;
        p('#156697',x-38,0,t-35,y+98,t,y,t+29,y+70,x+32,0);
        p('#5db4cf',x-38,0,t-35,y+98,t+8,y+80);
        p('#cafaf9',t-35,y+98,t,y,t+8,y+81);
        p(snow,t,y,t+29,y+70,t+8,y+81);
        p('#68d4ef',x-19,0,t+29,y+70,x+29,0);
      }
    }else if(kind==='tower'){
      g.fillStyle='#161634';g.fillRect(-91,-463,182,463);
      g.fillStyle='#352560';g.fillRect(-91,-463,54,463);
      for(let i=0;i<36;i++)for(let j=0;j<11;j++){
        const a=rng(i*13+j);
        g.fillStyle=a>.87?hi:a>.64?pop:a>.5?blue:shade;
        g.fillRect(-84+j*15,-451+i*12,8,4);
      }
      g.fillStyle=hi;g.fillRect(-91,-457,3,457);
      g.fillStyle=pop;g.fillRect(68,-472,5,416);
      g.fillStyle='#fff';g.fillRect(70,-472,2,414);
    }else{
      for(const i of [-1,1]){
        p('#ad1235',98*i,0,78*i,-394,107*i,-394,124*i,0);
        p('#ff713a',98*i,0,78*i,-394,86*i,-394,105*i,0);
      }
      p('#df3227',-140,-338,140,-338,140,-316,-140,-316);
      p('#aa1328',-148,-404,148,-404,142,-370,-142,-370);
      p('#211537',-168,-445,-121,-427,121,-427,168,-445,146,-400,-146,-400);
      p(snow,-168,-445,-121,-434,121,-434,168,-445,137,-425,-137,-425);
      g.fillStyle='#ffcd21';g.fillRect(-18,-387,36,61);
      g.fillStyle=shade;g.fillRect(-14,-383,28,53);
    }
    return g.canvas;
  }
  function init() {
    if(stage!==s.course.id){
      stage=s.course.id;pal=palettes[stage];
      texture=snow();sprites=null;
    }
    particles=[];last=s;marks=[[],[],[],[]];
  }
  function curve(d){
    return (sin(d*.021+stage)*.87+sin(d*.037)*.26+sin(d*.006)*1.4)*(1+stage*.079);
  }
  // In a coordinate frame aligned to a 38 degree descent, integrate the
  // changes in grade. The chase camera looks ahead over convex rolls.
  function drop(d){
    return -4.7*cos(d*.029+stage*.86+.75)-1.18*cos(d*.057+stage)+3.9*sin(d*.014);
  }
  function point(d){
    const z=d-s.dist,f=eye/max(3,eye+z),r=radius*f;
    const bend=(curve(d)-ground-z*heading)/Snow.width;
    const plunge=clamp((z-61)/105,0,1);
    const y=H+(base-H)*f+(drop(d)-origin)*f*scaleY+plunge*plunge*h*.11;
    return {x:w*.5+(bend-follow)*r,y,r,f,z};
  }
  function strip(a,b,x1,x2,color,dy=0){
    poly(color,a.x+x1*a.r,a.y-dy*a.r,a.x+x2*a.r,a.y-dy*a.r,b.x+x2*b.r,b.y-dy*b.r,b.x+x1*b.r,b.y-dy*b.r);
  }
  function sky(){
    c.fillStyle=pal[2];c.fillRect(-w*.2,-h*.2,w*1.4,h*1.4);
    const bg=art[stage];
    const end=h*(.527-.26*grade+.028*grid)-altitude*.26;
    if(bg.naturalWidth){
      const bw=max(w*1.24,h*1.81),bh=stage?max(h*.63,bw*bg.naturalHeight/bg.naturalWidth):.61*h;
      const px=(w-bw)*.5-sin(s.dist*.021+stage)*min(.083*w,(bw-w)*.37)-follow*w*.021;
      // Valley floor below the vanishing point. Crop the high sky as the camera dives.
      c.drawImage(bg,px,end-bh,bw,bh);
    }
    c.fillStyle=wash(end-h*.149,end,pal[1]+'00',pal[1]+'38',pal[1]);
    c.fillRect(-.2*w,end-.149*h,w*1.4,h);
  }
  function bank(p,k,j){
    // Independent ridges and cuttings on either shoulder of the piste.
    const height=.12+.095*sin(j*.095+k*2+stage)+.054*sin(j*.182+k*4);
    const snowline=.989+.046*sin(j*.31+k)+.029*rng(j+k);
    const crest=1.46+.19*cos(j*.22)+.096*rng(j*4+k);
    const y=p.y-p.r*height;
    return {x:p.x+p.r*k*snowline,b:p.y,l:p.x+p.r*k*crest,y,
      far:p.x+p.r*k*3.58,Y:p.y-p.r*(height+.032+.051*sin(j*.051+k)),k};
  }
  function shoulder(q,p,i){
    const [snow,,shade]=pal;
    const sun=p.k===1;
    poly(sun?snow:pal[1],p.l,p.y-1,q.l,q.y-1,q.far,q.Y-2,p.far,p.Y-2,p.far,p.b+1,p.x,p.b+1,q.x,q.b);
    poly(p.k===1?pal[1]:shade,p.x,p.b+2,q.x,q.b+2,q.l,q.y-1,p.l,p.y-1);
    const n=.52+.15*sin(i*.32)+rng(i)*.19;
    poly(p.k===1?snow:pal[1],q.l,q.y-1,p.l,p.y-1,p.x+(p.l-p.x)*n,p.b+(p.y-p.b)*n);
    poly(shade+'40',q.x,q.b,p.x,p.b,p.l+(p.x-p.l)*n,p.y+(p.b-p.y)*n);
  }
  function snowStrip(a,b,j){
    if(b.y<=a.y)return;
    if(a.z>85){
      poly(pal[1],a.x-a.r,a.y-1,a.x+a.r,a.y-1,b.x+b.r,b.y+1,b.x-b.r,b.y+1);
      return;
    }
    // Map short horizontal sections of the tiling terrain to the projected
    // snow plane. Subdivide more densely under the camera to hide shear.
    const n=b.z<6?12:b.z<19?6:b.z<48?3:1;
    const row=31-((j%32+32)%32);
    for(let i=0;i<n;i++){
      const t=i/n;
      const x=a.x+t*(b.x-a.x),r=a.r+t*(b.r-a.r);
      const y=a.y+t*(b.y-a.y),dy=(b.y-a.y)/n;
      c.drawImage(texture,0,(row+t)*64,1024,64/n,x-r*1.042,y-.45,r*2.084,dy+1.48);
    }
  }
  function trees(a,j,k){
    if(!sprites)return;
    const seed=abs(j*31+k*311),u=rng(seed),v=rng(seed*9);
    const out=a.x+k*a.r*(1.22+v*1.64);
    const hill=bank(a,k,j);
    const clearing=clamp(.64+.48*sin(j*.059+stage+k*1.6),.24,1);
    const height=a.r*(.65+.97*u)*clearing;
    // Plant an uneven treeline on the crest plus isolated outcrops close to the course.
    const draw=(kind,x,y,ht,opacity=1)=>{
      const sprite=sprites[kind],W=ht*sprite.width/sprite.height;
      if(x+W*.5<-.08*w||x-W*.5>w*1.08)return;
      c.globalAlpha=clamp(1.27-a.z/145,.07,1)*opacity;
      c.drawImage(sprite,x-W*.5,y-ht,W,ht);
    };
    if(v>.51&&a.z>9&&a.z<118){
      const x=a.x+k*a.r*(2.07+v*1.51);
      draw(seed%2,x,hill.y+.139*a.r,a.r*(.33+.51*u),.83);
    }
    if(u>.46||a.z>93){
      draw(seed%3,out,hill.y+.06*a.r,height*.71,.79);
    }
    if(u>.32 && j%2===0){
      const kind=stage>0 && v>.65?[0,7,8,6,5][stage]:seed%3;
      draw(kind,hill.l+k*a.r*v*.32,hill.y+.083*a.r,height*(kind===6?1.67:.85));
    }
    if(v>.735&&u>.33){
      const ht=a.r*(.121+.198*u);
      draw(3+seed%2,a.x+k*a.r*(1.18+ht/a.r*1.37),a.y-.026*a.r,ht);
    }
    c.globalAlpha=1;
  }
  function pole(a,k,j){
    const x=a.x+k*a.r*.99,y=a.y,r=a.r;
    if(x<-.28*w||x>w*1.28)return;
    const accent=stage===3?pal[5]:j%24?'#fc512c':'#1883d9';
    const top=y-r*(j%24?.172:.364);
    line('#192742',r*.008,x,y,x,top);
    line(accent,r*.007,x,y-r*.042,x,top);
    line('#f4fbff',r*.009,x,top+.029*r,x,top+.071*r);
    if(j%24===0){
      c.save();c.translate(x,top);c.scale(k*r,r);
      poly('#132846',0,0,.088,.015,.094,.25,0,.214);
      poly(pal[4],0,0,.088,.015,.087,.16,0,.114);
      poly(white,0,.019,.087,.037,.088,.046,0,.029);
      for(const u of [0,.053,.106]){
        poly('#ebfaff',.016,.07+u,.069,.102+u,.069,.124+u,.016,.092+u);
      }
      c.restore();
    }
  }
  const white='#f5fbff';
  function shadowBands(b,j){
    if(b.z>=75||b.z< -7||!shadow||j%2)return;
    const a=rng(j+66),r=b.r;
    if(a<.22)return;
    c.save();
    c.translate(b.x-1.09*r,b.y-r*.034);
    c.transform(.36*r,.07*r,-r*(.72+1.37*a),.14*r,0,0);
    c.globalAlpha=.12+a*.107;
    c.drawImage(shadow,-.5,-1,1,1);
    c.restore();
  }
  function trail(r,n){
    const path=marks[n];
    if(!path.length||r.dist-path[path.length-1].d>.51){
      path.push({x:r.x,d:r.dist,off:!!r.air||!!r.rail});
    }
    while(path.length&&path[0].d<max(s.dist-7,r.dist-58))path.shift();
    if(r.dist-s.dist>64||r.dist<s.dist-7)return;
    let last;
    for(const pos of path){
      if(pos.off){last=null;continue}
      const p=point(pos.d),x=p.x+pos.x*p.r;
      if(last&&p.z-last.z<2){
        const edge=.008*p.r;
        line(pal[3]+'58',p.r*.011,last.x,last.y,x,p.y);
        line('#ffffffce',p.r*.012,last.x+edge,last.y,x+edge,p.y);
      }
      last={x,y:p.y,z:p.z};
    }
  }
  function course() {
    if(!sprites&&alpine.naturalWidth)sprites=scenery();
    sky();
    const end=floor(s.dist/2),far=end+87,near=end-4;
    let a=point((far+1)*2),left=bank(a,-1,far+1),right=bank(a,1,far+1);
    const rows=[];
    for(let j=far;j>=near;j--){
      const b=point(j*2);
      const l=bank(b,-1,j),r=bank(b,1,j);
      rows.push([b,j]);
      c.globalAlpha=clamp((163-b.z)/59,0,1);
      snowStrip(a,b,j);
      shoulder(left,l,j);shoulder(right,r,j);
      a=b;left=l;right=r;
    }
    c.globalAlpha=1;
    for(const [p,j] of rows)shadowBands(p,j);
    trail(s,0);s.rivals.forEach((r,i)=>trail(r,i+1));
    for(const [p,j] of rows){
      for(const k of [-1,1]){
        trees(p,j,k);
        if(j%6===0&&p.z<126)pole(p,k,j);
      }
    }
    // Air between the mountain and the rider lifts contrast in the distance.
    const y=point(s.dist+78).y;
    c.fillStyle=wash(y-.07*h,y+.076*h,pal[1]+'00',pal[1]+'69',pal[1]+'00');
    c.fillRect(-.1*w,y-.07*h,1.2*w,.146*h);
  }

  const runup=19,lipHeight=.162;
  const profile=u=>u*u*(.73+.27*u);
  function kicker(it){
    const top=point(it.d),z=top.z,fade=c.globalAlpha;
    const section=u=>{
      const p=point(it.d-(1-u)*runup),r=p.r;
      return {...p,x:p.x+r*it.x,y:p.y-lipHeight*r*profile(u),floor:p.y,r:r*(.224+.045*(1-u))};
    };
    const near=max(0,1-(z+6)/runup);
    const a=section(1),b=section(near);
    poly(pal[3]+'56',a.x-a.r,a.floor,a.x+a.r*1.41,a.floor-.024*top.r,b.x+b.r*1.17,b.floor,b.x-b.r,b.floor);
    const dye=stage===3?'#74faff':'#056ccd';
    const fill=wash(a.y,b.y,pal[0],pal[1],pal[1]+'11');
    // Sloped berms taper into the surrounding snow at the foot.
    for(const k of [-1,1]){
      let prev=a;
      for(let i=1;i<=14;i++){
        const u=1-i/14*(1-near),next=section(u);
        const x=prev.x+k*prev.r,X=next.x+k*next.r;
        const edge=x+k*(prev.floor-prev.y)*.63;
        const toe=X+k*(next.floor-next.y)*(.5+rng(i)*.19);
        poly(pal[2],x,prev.y-1,edge,prev.floor-1,toe,next.floor+1,X,next.y+1);
        poly(k<0?pal[3]+'42':pal[1]+'95',x,prev.y,edge,prev.floor,toe,next.floor,X,next.y);
        poly(pal[1]+'7b',x,prev.y,X,next.y,toe,next.floor);
        prev=next;
      }
    }
    let head=a;
    for(let j=23;j>=0;j--){
      const u=near+(1-near)*j/24,foot=section(u);
      const x1=head.x-head.r,x2=head.x+head.r;
      const v=1-(1-near)*(j+1)/24;
      const across=foot.r*1.01;
      c.globalAlpha=fade*clamp(u*2,0,1);
      c.drawImage(texture,284,1024*v,456,1024*(1-near)/24,
        foot.x-across,head.y-.54,across*2,foot.y-head.y+1.4);
      c.globalAlpha=fade*clamp(u*1.65,0,1)*.64;
      poly(fill,x1,head.y-.8,x2,head.y-.8,foot.x+foot.r,foot.y+.8,foot.x-foot.r,foot.y+.8);
      c.globalAlpha=fade*clamp(u*5,0,1);
      for(const side of [-1,1]){
        strip(head,foot,side*.959,side,dye);
        strip(head,foot,side*.912,side*.929,pal[2]);
      }
      for(let i=0;i<8;i++){
        const x=rng(i*21)*1.75-.875;
        strip(head,foot,x,x+.006+rng(i)*.015,i%2?'#ffffff87':pal[2]+'41');
      }
      if(u>.96)strip(head,foot,-1,1,dye);
      head=foot;
    }
    c.globalAlpha=fade;
    // Blue snow dye follows the curve of the takeoff.
    for(const u of [.41,.62,.79]){
      if(u-.11<near)continue;
      const q=section(u),b=section(u-.109),c=section(u-.055),d=section(u-.161);
      for(const k of [-1,1]){
        poly(dye,q.x,q.y,b.x+b.r*.55*k,b.y,d.x+d.r*.55*k,d.y,c.x,c.y);
      }
    }
    for(const k of [-1,1]){
      const x=a.x+k*a.r;
      line('#243960',top.r*.005,x,a.y,x,a.y-.095*top.r);
      line(dye,top.r*.014,x,a.y-.04*top.r,x,a.y-.101*top.r);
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

    }else if(it.type==='ramp'){
      c.save();kicker(it);c.restore();
    }else{
      const b=point(it.d-8),W=.199,X=b.x+it.x*b.r;
      const coord=(u,v)=>[x*(1-v)+v*X+(r*(1-v)+v*b.r)*W*u,y*(1-v)+v*b.y];
      poly('#ed6922',...coord(-1,0),...coord(1,0),...coord(1,1),...coord(-1,1));
      for(const side of [-1,1])poly('#ffb530',...coord(side,0),...coord(side*.8,0),...coord(side*.8,1),...coord(side,1));
      for(let i=0;i<3;i++){
        const v=.032+i*.293;
        poly('#fff3c9',...coord(0,v),...coord(.68,v+.136),...coord(.68,v+.26),...coord(0,v+.129),...coord(-.68,v+.26),...coord(-.68,v+.136));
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
    const strength=s.rail?5:2+abs(s.vx)*5+s.squash*31+(s.crash?7:0);
    for(let i=0;dt>0&&!s.air&&i<strength;i++){
      const side=Math.random()>.5?1:-1,f=s.rail||s.boost&&Math.random()>.66;
      const power=.34+abs(s.vx)*.49+s.squash*2.2;
      particles.push({x:x+side*h*.053,y:y+(.021-side*.034)*h,
        dx:h*(side*(.12+Math.random()*.62)-s.vx*.41),dy:-h*Math.random()*power,age:0,
        len:.125+Math.random()*.29,sz:(.002+Math.random()*.013)*h,
        spark:f,color:f?(Math.random()>.5?'#ffe786':'#ff681e'):(Math.random()<.85?'white':pal[1])});
    }
    particles=particles.filter(p=>p.age<p.len);
    for(const p of particles){
      p.age+=dt;p.x+=dt*p.dx;p.dy+=dt*h*2.9;p.y+=dt*p.dy;
      const scale=1-p.age/p.len;
      if(scale<=0)continue;
      c.globalAlpha=clamp(scale*1.5,0,1);
      if(p.spark)line(p.color,max(.5,h*.004*scale),p.x,p.y,p.x+p.dx*.086,p.y+p.dy*.086);
      else{
        oval(c,p.color,p.x,p.y,p.sz*scale,p.sz*.54*scale);
        c.globalAlpha*=.16;oval(c,p.color,p.x,p.y,p.sz*2.7,p.sz*1.9);
      }
    }
    c.globalAlpha=1;
  }
  function takeoff(r){
    if(r.air)return r.air.source==='ramp'?max(0,1-r.air.t*3):0;
    if(r.rail)return 0;
    const ramp=s.course.items.find(i=>i.type==='ramp'&&i.d>r.dist&&i.d-r.dist<runup&&abs(r.x-i.x)<Snow.reach.ramp);
    return ramp?1-(ramp.d-r.dist)/runup:0;
  }
  function lift(r,p) {
    if(r.air){
      const t=r.air.t/r.air.duration;
      const ramp=r.air.source==='ramp',rail=r.air.source==='rail';
      const peak=ramp?.325:rail?.249:.226;
      return (ramp?lipHeight*p.r:rail?.117*p.r:0)*(1-t)+4*t*(1-t)*h*peak*p.f;
    }
    return r.rail?.117*p.r:profile(takeoff(r))*p.r*lipHeight;
  }
  function size(){
    return min(h*(w<h?.204:.308),w*.379)*(1-grid*.234);
  }
  function cast(x,y,r,air,lean){
    c.save();c.translate(x,y);c.scale(r,r);
    c.globalAlpha=air?.18:.29;
    const col=pal[3];
    c.rotate(-.32+lean*.065);
    oval(c,col,0,0,.48,.064);
    if(!air){
      // Long shadows lie across the fall line while the boards carve into the snow.
      poly(col,-.18,-.016,.15,-.054,.43,-.033,.81,.021,.633,.101,.19,.06);
      oval(c,col,.82,.064,.098,.046);
      c.globalAlpha=.26;oval(c,col,0,.003,.45,.02);
    }
    c.restore();
  }
  function rival(r,labels) {
    const p=point(r.dist);
    if(r.finishTime||p.z< -4.6||p.z>139)return;
    const x=p.x+r.x*p.r,y=p.y,hgt=size()*p.f;
    if(x< -hgt||x>w+hgt)return;
    const Y=y-lift(r,p),color=r.rider===0?'#ff3822':Snow.boards[r.rider][2];
    c.save();
    c.globalAlpha=clamp((p.z+4.6)*.6,0,1);
    cast(x,r.air||r.rail?y:Y,hgt,r.air,r.lean);
    if(!r.air && r.boost>0) {
      for(const k of [-1,1]){
        const ax=x+k*hgt*.12;
        poly(color+'ba',ax,Y,ax+k*hgt*.21,Y+hgt*.48,ax+hgt*k*.1,Y);
      }
    }
    rivalModel(c,x,Y,hgt,r.rider,r.rider,{t:s.time,lean:r.lean,air:r.air,rail:r.rail,speed:r.speed,lip:takeoff(r),night:stage>=3});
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
    const velocity=clamp((s.speed-29)/32,0,1);
    const dive=motion.matches?0:velocity;
    // Open the lens at speed. The view banks gently into the carve, then
    // looks down over the board to pick up the landing on big airs.
    origin=drop(s.dist);
    grade=(drop(s.dist+19)-origin)/19;
    H=h*((w<h?.333:.308)-grade*.121+.012*grid-.124*jump);
    eye=13.7-2.9*dive+.6*grid+3*jump;
    const track=min(w*.67,h*1.045)*Snow.width;
    radius=(track*(1-grid)+grid*min(w*.54,h*.95))*(1-jump*.17-dive*.075);
    scaleY=h*.054;
    altitude=lift(s,{r:radius,f:1})*.299;
    base=h*(w<h?.758:.829)+altitude;
    follow=s.x*.87*(1-grid)+.075*grid;
    ground=curve(s.dist);
    heading=.012*cos(s.dist*.021+stage)+.005*cos(s.dist*.037)+.008*cos(s.dist*.006);
    const shake=fx.shake(s);
    c.translate(shake,shake*.38);
    c.save();
    const tilt=motion.matches?0:-s.vx*.051+.008*sin(s.dist*.021)*dive;
    c.translate(w*.5,h*.55);c.rotate(tilt);c.translate(-w*.5,-h*.55);
    course();
    if(s.course.length-s.dist<146)gate(s.course.length);
    for(let i=s.course.items.length-1;i>=0;i--){
      const it=s.course.items[i],z=it.d-s.dist;
      if(z+it.span>=0 && z<146){
        c.globalAlpha=clamp((146-z)/37,.04,1);
        obstacle(it);
        c.globalAlpha=1;
      }
    }
    const labels=[];
    for(const r of [...s.rivals].sort((a,b)=>b.dist-a.dist))rival(r,labels);
    const x=w*.5+(s.x-follow)*radius;
    const y=base-lift(s,{r:radius,f:1});
    const ht=size()*(1+.105*jump-.045*dive);
    if(s.boost&&!s.air){
      const color=Snow.boards[s.board][2];
      for(const side of [-1,1]){
        const a=x+side*h*.034,b=x+side*h*.104-s.vx*h*.18;
        poly(color+'73',a,y,b,h*1.2,b+side*50,h*1.2);
        poly('#fffec8',a,y,b,h*1.2,b+side*13,h*1.2);
      }
    }
    cast(x,s.air||s.rail?base:y,ht,s.air,s.vx);
    fx.before(s,w,h,x,y,ht);
    rider(c,x,y,ht,s.rider,s.board,{t:s.time,lean:s.vx*.6,air:s.air,rail:s.rail,
      crash:min(1,s.crash*3),squash:s.squash*4,lip:takeoff(s),speed:s.speed,night:stage>=3});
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
    c.restore();
    // Long sun flare and a subtle cool vignette against the snow.
    const shade=c.createRadialGradient(w*.5,h*.42,h*.24,w*.5,h*.42,max(w,h)*.68);
    shade.addColorStop(0,'#0a255000');shade.addColorStop(1,pal[3]+'91');
    c.fillStyle=shade;c.fillRect(-14,-14,w+28,h+28);
    const sun=stage===0||stage===2?w*.15:w*.64;
    const glow=c.createRadialGradient(sun,0,0,sun,0,h*.65);
    glow.addColorStop(0,stage===3?'#85bfff55':'#fff4cd8b');glow.addColorStop(1,'#ffdfad00');
    c.fillStyle=glow;c.fillRect(0,0,w,h*.65);
    fx.after();
    for(let i=0;i<93;i++){
      const z=(rng(i*598)+s.dist*.006)%1;
      const X=(rng(i)*1.5-.75)*(1+z*z)+.5;
      const Y=(rng(i*516)-.38)*(1+z*z)+.45;
      line(stage===1?'#ffb1d6':'#ffffffc7',h*.0036*z+.35,X*w,Y*h,
        X*w+z*(X-.5)*w*(.012+.058*dive),Y*h+z*(Y-.36)*h*(.023+.078*dive));
    }
  }
  return draw;
}
