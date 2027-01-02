function Mountain(canvas) {
  const c=canvas.getContext('2d',{alpha:false}),rider=makeRider();
  const rivalModel=makeRider(244),fx=AnimeEffects(c),poses=new Map();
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
    ['#ffdecd','#e0b6d0','#975f92','#331d42','#bf183e','#ffbc42'],
    ['#e3fff8','#9ce1f4','#5392bb','#0c244e','#0263ab','#5bffcf'],
    ['#fff1df','#ecbfbd','#b27288','#321c36','#c03724','#ffbd49'],
    ['#fffffa','#ffe9d5','#91b5dc','#343c63','#167aad','#ffda6b'],
    ['#ffe7ce','#c1bce5','#7a6fae','#251f49','#db223c','#ffbd63'],
    ['#fff9ff','#b8c4ff','#797ad5','#201341','#9332da','#68fcff']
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
      g.fillStyle=pal[3];g.globalAlpha=[.025,.12,.05,.42,.29,.31,.41,.06,.38,.35][stage];g.fillRect(0,0,W,L);
      g.fillStyle=pal[4];g.globalAlpha=[.018,.13,.07,.17,.18,.12,.22,.045,.16,.17][stage];g.fillRect(0,0,W,L);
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
    particles=[];last=s;poses.clear();marks=Array.from({length:s.rivals.length+1},()=>[]);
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
    const plunge=clamp((z-54)/114,0,1);
    const y=H+(base-H)*f+(drop(d)-origin)*f*scaleY+plunge*plunge*h*.143;
    return {x:w*.5+(bend-follow)*r,y,r,f,z};
  }
  function strip(a,b,x1,x2,color,dy=0){
    poly(color,a.x+x1*a.r,a.y-dy*a.r,a.x+x2*a.r,a.y-dy*a.r,b.x+x2*b.r,b.y-dy*b.r,b.x+x1*b.r,b.y-dy*b.r);
  }
  function sky(){
    c.fillStyle=pal[2];c.fillRect(-w*.2,-h*.2,w*1.4,h*1.4);
    const bg=art[stage];
    const end=h*(stage>=5?.505-.15*grade+.02*grid:.492-.32*grade+.023*grid)-altitude*.29;
    if(bg.naturalWidth){
      const bw=stage>=5?max(w*1.12,h*1.4):max(w*1.24,h*1.81);
      const bh=stage>=5?h*.54:stage?max(h*.63,bw*bg.naturalHeight/bg.naturalWidth):.61*h;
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
      const kind=stage>0 && v>.65?[0,7,8,6,5,8,4,6,5,8][stage]:seed%3;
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
    const accent=stage===3||stage>=5?pal[5]:j%24?'#fc512c':'#1883d9';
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
  // Repeated landmarks are anchored in world space. Pass through the
  // lights at full speed without occupying a lane or hiding a landing.
  function festival(p,j){
    const spacing=[11,9,25,18,12][stage-5];
    if(j%spacing)return;
    const n=j/spacing,t=motion.matches?0:s.time,glow=pal[5];
    c.save();c.translate(p.x,p.y);c.scale(p.r,p.r);
    c.globalAlpha=clamp((141-p.z)/38,0,1);
    if(stage===5||stage===9){
      // Arches of polar light and segmented orbital rings.
      if(n%11>5){c.restore();return}
      c.translate(0,-.08);
      const cosmic=stage===9;
      if(cosmic)c.rotate(.13*sin(n*.61));
      for(const [color,width] of [[pal[3],.089],[glow+'59',.132],[n%2?glow:'#e5fcff',.033],[white,.008]]){
        c.lineWidth=width;c.strokeStyle=color;
        c.beginPath();c.ellipse(0,0,1.116,cosmic?1.21:.97,0,PI,2*PI);c.stroke();
      }
      if(cosmic){
        for(let i=0;i<10;i++){
          const a=PI+(i*.1+(t*.095)%.1)*PI;
          oval(c,i%2?'#f991ff':white,cos(a)*1.116,sin(a)*1.21,.037,.037);
        }
      }
    }else if(stage===6){
      for(const k of [-1,1]){
        c.save();c.scale(k,1);c.translate(1.29+.21*rng(j*k),0);
        const v=.43+.94*rng(n+22*k);
        poly('#28172c',-.27,0,-.11,-v*.76,.14,-v,.26,-.25,.37,0);
        poly('#613443',-.27,0,-.11,-v*.76,.14,-v,-.02,0);
        poly('#ff4422',-.19,0,.08,-.64*v,.007,-.51*v,.1,-.89*v,-.05,-.49*v,-.001,-.55*v);
        poly('#ffdd82',-.16,0,.02,-.53*v,-.085,-.28*v);
        for(let i=0;i<7;i++){
          const life=(t*.7+rng(i+j))%1,x=rng(i*n+k)*.45-.33;
          line(i%2?glow:'#ff593b',.014,x,-v-life,x+.015,-v-life+.054);
        }
        c.restore();
      }
    }else if(stage===7){
      const k=n%2?-1:1;
      c.translate(k*1.34,-1.12);
      poly('#223155',-.1,1.13,-.04,0,.04,0,.12,1.13);
      poly('#fff5cc',-.06,1.1,-.03,0,.013,0,.044,1.1);
      c.rotate(n+t*.98);
      for(let i=0;i<3;i++){
        c.rotate(PI*2/3);
        poly('#415888',-.05,0,-.1,-.32,-.025,-.94,.04,-.85,.066,-.12);
        poly('#fffbeb',-.04,-.08,-.077,-.31,-.023,-.92,.028,-.87,.04,-.13);
        poly('#f68d2f',-.039,-.74,-.029,-.85,.028,-.82,.03,-.71);
      }
      oval(c,'#183065',0,0,.102,.102);oval(c,glow,0,0,.074,.074);
    }else{
      for(const k of [-1,1]){
        line('#311d38',.096,k*1.078,0,k*1.078,-1.18);
        line('#d62e20',.064,k*1.078,0,k*1.078,-1.18);
      }
      poly('#2a1833',-1.34,-1.32,0,-1.21,1.34,-1.32,1.25,-1.18,0,-1.11,-1.25,-1.18);
      line('#e13321',.055,-1.21,-1.034,1.21,-1.034);
      for(let i=-4;i<=4;i++){
        const x=i*.222,y=-.82-.057*cos(i+t*1.42);
        line('#381635',.011,x,-1.03,x,y);
        oval(c,'#ff902e3b',x,y,.123,.144);
        oval(c,'#f24623',x,y,.061,.083);
        oval(c,'#ffd371',x,y,.048,.067);
        line('#fff9c4',.014,x-.024,y-.032,x-.024,y+.019);
      }
    }
    c.restore();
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
    const cuts=s.course.cliffs.filter(v=>v.end>s.dist-7&&v.start<s.dist+155);
    for(const [p,j] of rows){
      if(stage>=5&&p.z>0&&p.z<141)festival(p,j);
      for(const k of [-1,1]){
        if(cuts.some(c=>k===c.side&&j*2>=c.start&&j*2<=c.end))continue;
        trees(p,j,k);
        if(j%6===0&&p.z<126)pole(p,k,j);
      }
    }
    for(const cut of cuts)gorge(cut);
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
      return {...p,x:p.x+r*it.x,y:p.y-lipHeight*(it.mega?1.28:1)*r*profile(u),floor:p.y,r:r*(.224+.045*(1-u))};
    };
    const near=max(0,1-(z+6)/runup);
    const a=section(1),b=section(near);
    poly(pal[3]+'56',a.x-a.r,a.floor,a.x+a.r*1.41,a.floor-.024*top.r,b.x+b.r*1.17,b.floor,b.x-b.r,b.floor);
    const dye=it.mega?'#fa9800':stage===3?'#74faff':'#056ccd';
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
  // A shelf of cracked ice replaces the outer snow bank at a marked drop.
  // Physics and drawing both read the same tapered lip in Snow.edge.
  function gorge(cliff){
    const k=cliff.side,lo=max(s.dist-6,cliff.start),hi=min(s.dist+154,cliff.end);
    if(hi<=lo)return;
    const lip=d=>{
      const p=point(d),x=p.x+k*p.r*Snow.edge(cliff,d);
      return {x,y:p.y,r:p.r,z:p.z};
    };
    const rows=[lip(hi)];
    for(let d=floor(hi/2)*2;d>lo;d-=2)rows.push(lip(d));
    rows.push(lip(lo));
    const a=rows[0],b=rows.at(-1);
    const outer=k>0?w*1.5:-w*.5;
    c.save();
    const back=a.y-.26*(b.y-a.y),front=b.y+.08*(b.y-a.y);
    c.beginPath();c.moveTo(outer,back);
    for(const p of rows)c.lineTo(p.x,p.y);
    c.lineTo(outer,front);c.closePath();c.clip();
    c.fillStyle=wash(a.y,max(a.y+1,b.y),pal[2],pal[3],'#071132');
    c.fillRect(-w,-h,3*w,h*4);
    const bg=art[stage];
    if(bg.naturalWidth){
      c.globalAlpha=.54;
      c.drawImage(bg,-.48*w,a.y-.21*h,2*w,.8*h);
    }
    c.globalAlpha=1;
    poly('#355185',a.x,a.y,outer,back,outer,back+a.r*.295,a.x,a.y+a.r*.14);
    line('#acddff',a.r*.049,a.x,a.y,outer,back);
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i],n=rng(floor((s.dist+b.z)*.5));
      const dx=k*b.r*(.061+n*.109);
      poly('#122449',a.x,a.y-1,b.x,b.y-1,b.x+dx*.54,b.y+b.r*.55,a.x+dx,a.y+a.r*.54);
      poly('#437aaf',a.x,a.y,b.x,b.y,b.x+dx*.51,b.y+.31*b.r);
      poly('#a4eaff',a.x,a.y-1,b.x,b.y-1,b.x+dx*.43,b.y+.069*b.r,a.x+.026*k*a.r,a.y+.056*a.r);
      poly(white,a.x,a.y,b.x,b.y,b.x+dx*.26,b.y+b.r*.022);
    }
    c.restore();
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i];
      line('#632430',.023*b.r,a.x,a.y,b.x,b.y);
      line((floor((a.z+s.dist)/4)%2)?'#ff3e24':'#ffde8b',.016*b.r,a.x,a.y,b.x,b.y);
    }
    for(let d=cliff.end;d>=lo-12;d-=16){
      if(d-s.dist>146||d-s.dist< -5)continue;
      const p=lip(d),r=p.r;
      line('#ff5536',r*.011,p.x,p.y,p.x,p.y-r*.24);
      c.save();c.translate(p.x,p.y-r*.183);c.scale(r*k,r);
      poly('#ff381e',-.04,0,.048,-.084,.134,0,.048,.084);
      poly('#fff',-.02,0,.056,-.052,.088,-.052,.016,0,.088,.052,.056,.052);
      c.restore();
    }
  }
  function pickup(it){
    const p=point(it.d),x=p.x+it.x*p.r,shield=it.type==='shield';
    const color=shield?'#13f8e5':'#d261ff',dark=shield?'#00506a':'#581cf0';
    const R=min(p.r*.128,h*.115),T=s.time*4+it.d;
    const y=p.y-R*(1.47+.135*sin(T));
    c.save();c.globalAlpha=clamp((149-p.z)/35,0,1);
    oval(c,dark+'a2',x,p.y,R*1.14,R*.204);oval(c,color,x,p.y,R*.89,R*.125);
    c.translate(x,y);c.scale(R,R);
    const light=c.createRadialGradient(0,0,.22,0,0,1.79);
    light.addColorStop(0,color);light.addColorStop(1,color+'00');
    c.fillStyle=light;c.fillRect(-2,-2,4,4);
    for(const [r,col] of [[1.02,white],[.96,color],[.83,dark],[.69,'#0c1645']]){
      poly(col,0,-r,r*.866,-r*.5,r*.866,r*.5,0,r,-r*.866,r*.5,-r*.866,-r*.5);
    }
    if(shield){
      poly(color,0,-.52,.475,-.36,.388,.19,0,.59,-.388,.19,-.475,-.36);
      poly(white,0,-.52,.475,-.36,.388,.19,0,.59);
    }else poly(white,.31,-.64,-.43,.09,-.065,.09,-.31,.665,.43,-.115,.082,-.115);
    for(let i=0;i<3;i++){
      const a=T+i*2.094;
      oval(c,white,cos(a)*1.22,sin(a)*1.22,.065,.065);
    }
    c.restore();
  }
  function tow(x,y,ht,r=s){
    const {side,start}=r.rescue,age=r.time-start;
    if(motion.matches)return {x,y,ht,tumble:0};
    const t=age/Snow.rescueTime;
    const dive=clamp(t/.48,0,1),pull=clamp((t-.5)/.5,0,1);
    // Plunge into the valley, hook the board, vault back above the snow.
    const progress=dive*(1-pull);
    const X=x+side*w*.172*progress;
    const Y=y+h*(.122*progress-.476*sin(PI*pull));
    const scale=1-.59*progress;
    const anchor=w*.5-side*w*.17;
    if(t>.405){
      for(const [size,color] of [[.036,'#2474ff5c'],[.014,'#25ecff'],[.005,white]]){
        line(color,h*size,anchor,-.08*h,X,Y-ht*scale*.48);
      }
      for(let i=0;i<14;i++){
        const t=(age*2.2+i/14)%1;
        const px=X+(anchor-X)*t,py=Y-ht*scale*.4-(Y+h*.08-ht*scale*.4)*t;
        oval(c,white,px+sin(age*12+i)*12,py,2,5);
      }
    }
    return {x:X,y:Y,ht:ht*scale,tumble:side*(dive+pull)*PI*2};
  }
  function gate(d) {
    // The course opens into a chute of chequered panels and runway lights.
    for(let i=8;i>=-28;i--){
      const near=d+i*5;
      if(near<s.dist-6||near>s.dist+164)continue;
      const a=point(near),b=point(near+5);
      for(const k of [-1,1]){
        const x=a.x+k*.958*a.r,X=b.x+k*.958*b.r;
        const top=a.y-.158*a.r,T=b.y-.158*b.r;
        poly(i%2?'#0c1732':'#ffcd22',x,a.y,x,top,X,T,X,b.y);
        line('#e4fdff',.012*a.r,x,top,X,T);
        line('#184969',.015*a.r,x,a.y,x,top-a.r*.115);
        oval(c,'#19dbff89',x,top-a.r*.115,.043*a.r,.043*a.r);
        oval(c,'#fff',x,top-a.r*.115,.019*a.r,.019*a.r);
      }
    }
    if(d-s.dist<=-5)return;
    for(let j=0;j<4;j++){
      const a=point(d+j*.91),b=point(d+(j+1)*.91);
      for(let i=-12;i<12;i++)strip(a,b,i/12,(i+1)/12,(i+j)%2?'#11182c':'#ffffff');
    }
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
    const strength=s.rescue?0:s.rail?5:2+abs(s.vx)*5+s.squash*31+(s.crash?7:0);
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
      const peak=r.air.mega?.395:ramp?.325:rail?.249:.226;
      return (ramp?lipHeight*(r.air.mega?1.28:1)*p.r:rail?.117*p.r:0)*(1-t)+4*t*(1-t)*h*peak*p.f;
    }
    if(r.rail)return .117*p.r;
    const u=takeoff(r);
    if(!u)return 0;
    const mega=s.course.items.some(i=>i.mega&&i.d>r.dist&&i.d-r.dist<runup&&abs(r.x-i.x)<Snow.reach.ramp);
    return profile(u)*p.r*lipHeight*(mega?1.28:1);
  }
  function size(){
    return min(h*(w<h?.204:.308),w*.379)*(1-grid*.384);
  }
  function cast(x,y,r,air,lean){
    c.save();c.translate(x,y);c.scale(r,r);
    c.globalAlpha*=air?.18:.29;
    const col=pal[3];
    c.rotate(-.32+lean*.065);
    oval(c,col,0,0,.48,.064);
    if(!air){
      // Long shadows lie across the fall line while the boards carve into the snow.
      poly(col,-.18,-.016,.15,-.054,.43,-.033,.81,.021,.633,.101,.19,.06);
      oval(c,col,.82,.064,.098,.046);
      c.globalAlpha*=.9;oval(c,col,0,.003,.45,.02);
    }
    c.restore();
  }
  // The ghost has its own board, pose and clock. Render it behind the player
  // on a separate layer so a shared line never obscures the live rider.
  const ghostLayer=sheet(244,244);
  function drawGhost(r){
    const past=r.finished?s.time-r.time:0;
    const p=point(r.dist+r.speed*past);
    if(p.z< -4.6||p.z>135||past>=1)return;
    let x=p.x+r.x*p.r,y=p.y-lift(r,p),ht=size()*p.f,tumble=0;
    if(x< -ht||x>w+ht)return;
    c.save();
    c.globalAlpha=.56;
    if(r.rescue)({x,y,ht,tumble}=tow(x,y,ht,r));
    const dx=x-(w*.5+(s.x-follow)*radius),dy=y-(base-lift(s,{r:radius,f:1}));
    const separation=Math.hypot(dx/size(),dy/size(),p.z/9);
    const fade=clamp((p.z+4.6)*.55,0,1)*(1-past);
    c.globalAlpha=fade*clamp(.32+separation*.48,.32,.79);
    if(!r.rescue){
      oval(c,'#0669ac99',x,p.y,ht*.48,ht*.065);
      if(!r.air&&r.boost){
        for(const k of [-1,1])poly('#0ff5ffb0',x+ht*.18*k,y,x+ht*.49*k,y+ht*.61,x+ht*.31*k,y);
      }
    }
    const g=ghostLayer;
    g.clearRect(0,0,244,244);
    rivalModel(g,122,244*.78,244*209/360,r.rider,r.board,{t:r.time,lean:r.vx*.6,
      air:r.air,rail:r.rail,tumble,crash:min(1,r.crash*3),squash:r.squash*4,
      speed:r.speed,lip:takeoff(r),night:stage>=3&&stage!==7});
    g.save();g.globalCompositeOperation='source-atop';
    g.fillStyle='#00cfff95';g.fillRect(0,0,244,244);
    g.fillStyle='#bdffff77';
    for(let i=0;i<244;i+=6)g.fillRect(0,i,244,1);
    g.restore();
    const width=ht*360/209;
    c.shadowColor='#00deff';c.shadowBlur=clamp(ht*.08,3,16);
    c.drawImage(g.canvas,x-width*.5,y-width*.78,width,width);
    if(separation>.43&&p.z<95&&!r.rescue){
      const tag=clamp(ht*.14,10,min(18,w*.035));
      c.shadowBlur=0;c.globalAlpha=fade;
      c.translate(x,y-ht*1.1);c.scale(tag,tag);
      poly('#071632',-2.64,-1.68,2.64,-1.68,2.64,.05,.5,.05,0,.56,-.5,.05,-2.64,.05);
      poly('#26f5ff',-2.51,-1.56,2.51,-1.56,2.51,-.09,.44,-.09,0,.35,-.44,-.09,-2.51,-.09);
      c.fillStyle='#071632';c.font='italic 900 1px Arial Black, sans-serif';c.textAlign='center';
      c.fillText('GHOST',0,-.44);
    }
    c.restore();
  }
  function rival(r,labels) {
    // Keep earlier finishers moving through the chute, even while the
    // camera switches from the race to the player's finish sweep.
    const past=r.finishTime?max(0,(s.glideTime??s.time)-r.finishTime):0;
    if(past>=2)return;
    const p=point(r.dist+r.speed*past);
    if(p.z< -4.6||p.z>139)return;
    const x=p.x+r.x*p.r,y=p.y,hgt=size()*p.f;
    if(x< -hgt||x>w+hgt)return;
    const Y=y-lift(r,p),color=Snow.color(r.rider);
    // Fade through a pass, including shared jumps and rails. Use screen
    // distance so a rival up in the air remains visible above the player.
    const dx=x-(w*.5+(s.x-follow)*radius),dy=Y-(base-lift(s,{r:radius,f:1}));
    const separation=Math.hypot(dx/(size()*.97),dy/(size()*.83),p.z/9);
    let visibility=clamp((separation-.21)*1.42,.055,1);
    // Use a stable slot priority to soften overlapping silhouettes without
    // making either board jitter sideways when the race order changes.
    for(const other of s.rivals){
      if(other.slot>=r.slot||other.finishTime||past)continue;
      const dz=Math.abs(r.dist-other.dist);
      if(dz>3.2||abs(r.x-other.x)>.2)continue;
      const distance=Math.hypot((r.x-other.x)/.18,dz/3.2,(lift(other,p)-lift(r,p))/hgt);
      visibility*=clamp(.12+distance, .12,1);
    }
    c.save();
    c.globalAlpha=visibility*clamp((p.z+4.6)*.6,0,1)*(1-(s.cut||0))*min(1,2-past);
    cast(x,r.air||r.rail?y:Y,hgt,r.air,r.lean);
    if(!r.air && r.boost>0) {
      for(const k of [-1,1]){
        const ax=x+k*hgt*.12;
        poly(color+'ba',ax,Y,ax+k*hgt*.21,Y+hgt*.48,ax+hgt*k*.1,Y);
      }
    }
    // Refresh distant skeletons at a lower cadence. Project the cached pose
    // at the current position every frame, including during overtakes.
    const cached=poses.get(r.rider),interval=p.z<10?0:p.z<32?.043:.099;
    if(!cached||cached.time!==s.time&&s.time-cached.time>=interval){
      const g=cached?.g||sheet(244,244);
      g.clearRect(0,0,244,244);
      rivalModel(g,122,244*.78,244*209/360,r.rider,r.rider%Snow.boards.length,
        {t:s.time,lean:r.lean,air:r.air,rail:r.rail,speed:r.speed,lip:takeoff(r),night:stage>=3&&stage!==7});
      poses.set(r.rider,{g,time:s.time});
    }
    const width=hgt*360/209;
    c.drawImage(poses.get(r.rider).g.canvas,x-width*.5,Y-width*.78,width,width);
    if(visibility>.9&&!past&&p.z<42&&grid<.68&&labels.length<4&&(!s.cut||s.cut<.15)){
      const tag=clamp(hgt*.15,9,min(18,w*.035));
      let B=Y-hgt*1.1;
      // Stagger close nameplates so pack racing stays legible.
      for(let i=0;i<2;i++){
        if(labels.some(a=>abs(a.x-x)<tag*4.8&&abs(a.y-B)<tag*1.9))B-=tag*1.92;
      }
      if(labels.some(a=>abs(a.x-x)<tag*4.8&&abs(a.y-B)<tag*1.9)){c.restore();return}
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
    if(s!==last&&s.finishAge==null)init();
    w=canvas.clientWidth;h=canvas.clientHeight;
    const ratio=min(2,devicePixelRatio,2000/max(w,h));
    if(canvas.width!==floor(w*ratio)||canvas.height!==floor(h*ratio)){
      canvas.width=floor(w*ratio);canvas.height=floor(h*ratio);
    }
    c.setTransform(ratio,0,0,ratio,0,0);
    const jump=s.air?4*s.air.t*(s.air.duration-s.air.t)/(s.air.duration**2):0;
    grid=s.solo?0:1-clamp(s.time/1.66,0,1);
    grid=grid*grid*(3-2*grid);
    const velocity=clamp((s.speed-31)/35,0,1);
    const dive=motion.matches?0:velocity;
    // Open the lens at speed. The view banks gently into the carve, then
    // looks down over the board to pick up the landing on big airs.
    origin=drop(s.dist);
    grade=(drop(s.dist+19)-origin)/19;
    const cut=s.cut||0;
    H=h*((w<h?.307:.267)-grade*.193-.048*grid-.121*jump+.13*cut);
    eye=14.2-3.8*dive-1.5*grid+2.7*jump;
    const track=min(w*.67,h*1.045)*Snow.width;
    radius=(track*(1-grid)+grid*min(w*.552,h*.9))*(1-jump*.17-dive*.075);
    scaleY=h*.068;
    altitude=lift(s,{r:radius,f:1})*.299;
    base=h*((w<h?.758:.829)+.023*grid-.035*cut)+altitude;
    const rescue=s.rescue;
    const fall=rescue?clamp((s.time-rescue.start)/Snow.rescueTime,0,1):0;
    const side=rescue?rescue.side:0;
    follow=(rescue?rescue.x*(1-clamp((fall-.28)*2,0,1)):s.x)*.857*(1-grid);
    ground=curve(s.dist);
    heading=.012*cos(s.dist*.021+stage)+.005*cos(s.dist*.037)+.008*cos(s.dist*.006);
    const shake=fx.shake(s);
    c.translate(shake,shake*.38);
    c.save();
    const tilt=motion.matches?0:-s.vx*.058+.01*sin(s.dist*.021)*dive+side*sin(2*PI*fall)*.135;
    c.translate(w*.5,h*.55);c.rotate(tilt);c.translate(-w*.5,-h*.55);
    course();
    if(s.course.length-s.dist<244)gate(s.course.length);
    for(let i=s.course.items.length-1;i>=0;i--){
      const it=s.course.items[i],z=it.d-s.dist;
      if(z+it.span>=0 && z<146){
        c.globalAlpha=clamp((146-z)/37,.04,1);
        obstacle(it);
        c.globalAlpha=1;
      }
    }
    for(const it of s.course.pickups){
      if(it.d>=s.dist&&it.d-s.dist<148)pickup(it);
    }
    const labels=[];
    for(const r of [...s.rivals].sort((a,b)=>b.dist-a.dist))rival(r,labels);
    if(s.ghost&&s.finishAge==null)drawGhost(s.ghost);
    let x=w*.5+(rescue?side*.087*w*(1-fall):(s.x-follow)*radius);
    let y=base-lift(s,{r:radius,f:1}),tumble=0;
    let ht=size()*(1+.105*jump-.045*dive+cut*1.025);
    if(rescue)({x,y,ht,tumble}=tow(x,y,ht));
    if(cut){
      x-=cut*w*(w<h?.13:.181);
      ht=min(ht,w*.535);
    }
    if(s.boost&&!s.air){
      const color=Snow.boards[s.board][2];
      for(const side of [-1,1]){
        const a=x+side*h*.034,b=x+side*h*.104-s.vx*h*.18;
        poly(color+'73',a,y,b,h*1.2,b+side*50,h*1.2);
        poly('#fffec8',a,y,b,h*1.2,b+side*13,h*1.2);
      }
    }
    if(!rescue)cast(x,s.air||s.rail?base:y,ht,s.air,s.vx);
    fx.before(s,w,h,x,y,ht);
    rider(c,x,y,ht,s.rider,s.board,{t:s.time,lean:s.vx*.6,air:s.air,rail:s.rail,tumble,cut,
      celebrate:(s.ghost?s.bestDelta<0:s.won||s.solo)?clamp((cut-.58)*2.7,0,1):0,
      crash:min(1,s.crash*3),squash:s.squash*4,lip:takeoff(s),speed:s.speed,night:stage>=3&&stage!==7});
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
      line(stage===1?'#ffb1d6':stage>=5&&i%2?pal[5]:'#ffffffc7',h*.0036*z+.35,X*w,Y*h,
        X*w+z*(X-.5)*w*(.012+.058*dive),Y*h+z*(Y-.36)*h*(.023+.078*dive));
    }
  }
  return draw;
}
