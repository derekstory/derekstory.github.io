// The back walls are paintings. The cutaway joinery, toys, player, light,
// weather and moving parts are drawn here in local room coordinates.
const View = (canvas=>{
  const c=canvas.getContext('2d',{alpha:false}), pi=Math.PI, tau=pi*2;
  const {sin,cos}=Math, {clamp}=House, bg='#070911', dark='#111421', ivory='#fff1d6', gold='#e6b574', red='#ff3c4d';
  const art={};
  function load(id){
    if(!art[id]){const img=new Image();img.src='art/'+id+'.webp';art[id]=img}
    return art[id];
  }
  const ok=img=>img.complete&&img.naturalWidth;
  let W,H,dpr;
  function resize(){
    W=innerWidth;H=innerHeight;dpr=Math.min(2,devicePixelRatio,2460/W);
    canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
  }
  resize();
  addEventListener('resize',resize);
  function start(){
    c.setTransform(dpr,0,0,dpr,0,0);
    rect(0,0,W,H,bg);
  }
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function box(x,y,w,h,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.strokeRect(x,y,w,h)}
  function dot(x,y,r,color,h=r){
    c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fillStyle=color;c.fill();
  }
  function ring(x,y,r,color,width=1){
    c.beginPath();c.arc(x,y,r,0,tau);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function path(list){
    c.beginPath();c.moveTo(list[0],list[1]);
    for(let j=2;j<list.length;j+=2)c.lineTo(list[j],list[j+1]);
  }
  function line(col,size,...list){path(list);c.strokeStyle=col;c.lineWidth=size;c.stroke()}
  function fill(col,...list){path(list);c.closePath();c.fillStyle=col;c.fill()}
  function diamond(x,y,w,h,col){fill(col,x-w,y,x,y-h,x+w,y,x,y+h)}
  function glow(x,y,r,color){
    const grd=c.createRadialGradient(x,y,0,x,y,r);
    grd.addColorStop(0,color);grd.addColorStop(1,color.slice(0,7)+'00');
    rect(x-r,y-r,r*2,r*2,grd);
  }
  function vignette(amount){
    const gr=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.32,W/2,H/2,Math.hypot(W,H)/2);
    gr.addColorStop(0,'#03040900');gr.addColorStop(1,'rgba(1,2,8,'+amount+')');
    rect(0,0,W,H,gr);
  }
  function dust(time,n=75,crimson=false){
    for(let i=1;i<=n;i++){
      const x=((i*.618034)%1)*W+sin(time*.37+i)*23, y=H-((i*163+time*(4+i%14))%(H+8));
      c.globalAlpha=.39+.28*sin(i+time*1.5);
      if(crimson&&i%4===0)diamond(x,y,1.7,3.8,red);
      else dot(x,y,.7+i%5*.23,i%3===0?gold:ivory);
    }
    c.globalAlpha=1;
  }
  function still(key,t,breath=0){
    start();
    const img=load(key);
    if(ok(img)){
      const portrait=W/H<1;
      const scale=(key==='cover'||!portrait?Math.max(W/img.width,H/img.height):W/img.width)*(1+breath);
      const w=img.width*scale,h=img.height*scale;
      c.drawImage(img,(W-w)*(key==='cover'?(portrait?.79:.4):.5),(H-h)*(portrait?.39:.5),w,h);
    }
    vignette(.73);dust(t,58,true);
  }
  // A distant view for the opening pull into the house. Only the seven
  // sheets are sampled at this scale, with no full-size level bitmap.
  function arrival(t,reduce,touch){
    start();
    const first=House.rooms[0],roof=House.rooms.at(-1).top,height=1950-roof;
    const dest=frame(first,W,H,touch), z0=Math.min(W*.76/5640,H*.78/height);
    const u=reduce?0:clamp((t-1)/5,0,1);
    const travel=u*u*(3-2*u),zoom=z0*Math.pow(dest.z/z0,travel);
    const cx=dest.x+(2820-dest.x)*(1-travel)**3;
    const cy=dest.y+(-height/2-dest.y)*(1-travel)**3;
    const ox=W/2-cx*zoom,oy=H*(touch?.47:.5)-cy*zoom;
    glow(W*.5,H*.38,Math.max(W,H)*.53,'#8120348a');
    dot(W*.5,H*.29,H*.27,'#a52433');
    c.save();c.translate(ox,oy);c.scale(zoom,zoom);
    // Slate turrets and brass finials frame the cutaway at a distance.
    if(oy+roof*zoom>0){
      for(const [x,rise,width] of [[-340,1060,420],[5960,1060,420],[980,1250,825],[4660,1250,825],[2820,1650,1180]]){
        const tip=roof-rise;
        fill('#130e1b',x-width,roof,x-width,roof-250,x,tip,x+width,roof-250,x+width,roof);
        fill('#571427',x,tip,x+width,roof-230,x,roof-420);
        line('#9a4544',27,x-width-32,roof-218,x,tip,x+width+32,roof-218);
        line('#281423',30,x,tip,x,tip-210);diamond(x,tip-185,55,110,'#261421');
        ring(x,roof-365,134,'#9a5446',22);
        dot(x,roof-365,106,'#ed824d');
        line('#36172a',23,x,roof-495,x,roof-245);line('#36172a',23,x-119,roof-365,x+119,roof-365);
      }
    }
    for(const x of [-686,-12,5650,6325])line('#170f1b',49,x,roof,x,395);
    for(const x of [-500,6100]){
      fill('#0c0a15',x-668,380,x,-4800,x+668,380);
      for(let j=0;j<5;j++)rect(x-67,-3400+j*722,134,285,j%3?'#542235':'#b1453a');
    }
    for(const r of visibleRooms){
      if((r.left+r.w)*zoom+ox<0||r.left*zoom+ox>W||r.base*zoom+oy<0||(r.top-230)*zoom+oy>H)continue;
      c.save();c.translate(r.left,r.base);
      if(zoom>.32)room(r,t);
      else{
        const img=load((r.ruined?'ink':'wing')+r.chapter);
        if(ok(img)){
          const w=img.width/2,h=img.height/2;
          c.drawImage(img,(r.art%2)*w,Math.floor(r.art/2)*h,w,h,0,-r.h,r.w,r.h);
        }
        if(r.row===27)fill('#190e1a',-10,-r.h,r.w*.5,-r.h-220,r.w+10,-r.h);
      }
      if(r!==first)rect(0,-r.h,r.w,r.h,'rgba(3,4,10,'+(.32+.22*travel)+')');
      if(r===first&&zoom>.32){door(r,false,t)}
      if(r.type==='z'&&r===House.rooms[r.i]){
        glow(r.w*.5,-r.h*.5,310,'#fe102fce');
        line('#f02848',10,r.w*.5,-r.h*.5,r.w*.5,-r.h*10);
      }
      c.restore();
    }
    c.restore();dust(t,82,true);vignette(.8);
    const opacity=clamp(Math.min(t*1.8,(5-t)*1.2),0,1);
    if(t<1)rect(0,0,W,H,'rgba(1,3,9,'+(1-t)+')');
    return ['I opened the tiny front door. It pulled me through.',opacity];
  }
  function film(ending,time,reduce,touch){
    if(!ending&&time>=46)return arrival(time-46,reduce,touch);
    const scenes=ending?House.ending:House.intro;
    const index=scenes.findLastIndex(s=>s[0]<=time);
    const [at,key,msg]=scenes[index], next=scenes[index+1]||[ending?30:46,''];
    const local=time-at, different=scenes[index-1]?.[1]!==key;
    const into=time-scenes.find(s=>s[1]===key)[0];
    still(key,time,reduce?0:into*.004);
    if(!ending&&time>=17&&time<=30){
      const a=(time-17)/13;
      c.save();c.globalAlpha=Math.min(.86,a*3);
      for(let i=0;i<6;i++){
        c.beginPath();c.moveTo(W*(.08+i*.16),-12);
        c.bezierCurveTo(W*(.5+.35*sin(i*5+time)),H*a*.8,W*(.45+.08*i),H*.8,W*(.13+.15*i),H*1.1);
        c.strokeStyle='#cf142f';c.lineWidth=1.3;c.stroke();
      }
      c.restore();
    }
    // Six separate strings close across the faces with the bell strike.
    if(!ending&&time>=23&&time<29.8){
      const faces=load('family');
      const portrait=H>W;
      const cols=portrait?2:3, rows=6/cols;
      const size=Math.min(W/cols,H*.77/rows);
      if(ok(faces)){
        c.save();
        c.globalAlpha=clamp((time-23)*2,0,1)*clamp((29.8-time)*1.5,0,1);
        rect(0,0,W,H,bg);
        for(let j=0;j<6;j++){
          const local=time-23-j*.45;
          const x=(W-cols*size)*.5+(j%cols)*size,y=(H-rows*size)*.4+Math.floor(j/cols)*size;
          c.save();
          c.globalAlpha*=clamp(local*2,0,1);
          c.drawImage(faces,j%3*512+2,Math.floor(j/3)*512+2,508,508,x,y,size,size);
          const tension=clamp((local-1.2)*1.5,0,1);
          line('#f12e42',1.6,x+size*.64,y,x+size*.35,y+tension*size);
          if(tension>0)rect(x,y,size,size,'rgba(1,2,9,'+tension*.73+')');
          c.restore();
        }
        c.restore();
      }
    }
    const fade=Math.max(different?1-local*1.55:0,next[1]!==key?1-(next[0]-time)*1.55:0,0);
    if(fade)rect(0,0,W,H,'rgba(0,0,0,'+fade+')');
    if(!reduce&&!ending&&time>22.95&&time<23.45)rect(0,0,W,H,'rgba(170,0,12,'+(.5-(time-22.95))+')');
    const bar=H*.068;
    rect(0,0,W,bar,'#04050a');rect(0,H-bar,W,bar,'#04050a');
    return [msg,Math.min(1,local*3,(next[0]-time)*3)];
  }
  function room(r,t){
    const {w,h}=r, sheet=load((r.ruined?'ink':'wing')+r.chapter);
    // Wood between rooms has depth, so the outer edges stay visible on a pan.
    rect(-13,-h-15,w+26,h+30,'#110f19');
    box(-10,-h-12,w+20,h+24,'#372736',2);
    box(-6,-h-8,w+12,h+16,'#674445',1.5);
    rect(0,-h,w,h,'#211c28');
    if(ok(sheet)){
      const sw=sheet.width/2,sh=sheet.height/2;
      c.save();
      if(r.row%3===2){c.translate(w,0);c.scale(-1,1)}
      c.drawImage(sheet,r.art%2*sw+4,Math.floor(r.art/2)*sh+5,sw-8,sh-21,0,-h,w,h);
      c.restore();
    }
    rect(0,-h,w,h,r.ruined?'#04081615':'#08172b52');
    const shadow=c.createLinearGradient(0,-h,0,0);
    shadow.addColorStop(0,'#060511ba');shadow.addColorStop(.36,'#0d0b1e14');
    shadow.addColorStop(.78,'#0910241f');shadow.addColorStop(1,'#03040e9e');rect(0,-h,w,h,shadow);
    for(const x of [0,w]){
      rect(x-4,-h,8,h,'#1e1821');
      rect(x-2,-h,2,h,'#91644e');
      for(const y of [-h+10,-10]){
        diamond(x,y,8,13,'#816150');diamond(x,y,5,9,'#342737');dot(x,y,2,gold);
      }
    }
    rect(0,0,w,6,'#2d2230');rect(0,0,w,2,'#cca684');rect(0,7,w,1,'#8c6758');
    rect(0,-h,w,3,'#805944');
    for(let x=17;x<w;x+=48)diamond(x,10,2,2,'#85665a');
    // Thorny silhouettes break the straight line of the timbers.
    for(const dir of [-1,1]){
      c.save();c.translate(dir===1?0:w,-h);c.scale(dir,1);
      const n=(r.i+dir+4)%4;
      for(let j=0;j<3+n;j++){
        const x=j*17,h=21+21*cos(j*8+n);
        fill('#090913',x,0,x+9,h,x+4,h+9,x+6,h+20,x+4,h+10,x+2,h,x+4,0);
        fill('#090913',x+6,h*.58,x+17,h*.58-7,x+5,h*.74);
      }
      c.restore();
    }
    if(r.row===27){
      fill('#311522',-12,-h-15,w/2,-h-205,w+12,-h-15);
      line('#8b4750',6,-18,-h-12,w/2,-h-211,w+18,-h-12);
      for(let j=0;j<8;j++)line('#692934',2,12+j*w*.054,-h-23-j*23,w-12-j*w*.054,-h-23-j*23);
      dot(w/2,-h-91,38,dark);ring(w/2,-h-91,39,gold,3);
      line(gold,2,w/2,-h-129,w/2,-h-53);line(gold,2,w/2-38,-h-91,w/2+38,-h-91);
    }
  }
  function door(r,open,t){
    c.save();c.translate(r.exit,0);
    const arch=(w,col)=>{
      c.beginPath();c.moveTo(-w,0);c.lineTo(-w,-75);c.quadraticCurveTo(-w,-96,0,-123);
      c.quadraticCurveTo(w,-96,w,-75);c.lineTo(w,0);c.fillStyle=col;c.fill();
    };
    if(open)glow(0,-58,117,'#d3faf484');
    arch(34,bg);arch(31,'#a68a73');arch(29,'#282334');arch(24,open?'#f4ffff':'#10111c');
    diamond(0,-126,4,11,open?ivory:gold);
    if(open){
      fill('#1d202e',-24,-76,4,-85,4,-3,-24,0);
      fill('#c7fdff54',5,0,23,-72,55,0,-72,0);
      dot(-1,-40,1.6,ivory);
      c.translate(4*sin(t*4),-151);c.scale(r.side,1);
      line(ivory,1.8,-16,0,13,0,5,-7);line(ivory,1.8,13,0,5,7);
    }else{
      line('#51404d',1,0,-110,0,0);
      line('#c7263a',2,-31,-18,31,-86,-31,-48,31,-27,-31,-85);
      diamond(0,-56,6,10,red);diamond(0,-56,3,6,dark);
    }
    c.restore();
  }
  function weapon(id,len){
    const edge='#d9f0ee';
    line('#100f1e',4,-9,0,len,0);line(edge,1.6,0,0,len,0);
    diamond(-8,0,4,2,gold);line(gold,2,0,-5,0,5);
    if(id===0)line(edge,2,len-8,0,len-4,-6,len-2,-6);
    if(id===1)fill(edge,2,-3,len+4,0,2,2);
    if(id===2){
      fill(edge,2,-2,len,0,6,2);fill('#b6ada8',3,-2,len,-14,14,0);ring(-4,-4,4,gold,1.5);
    }
    if(id===3){
      fill('#62516a',len-8,-11,len+6,-15,len+6,14,len-8,9);
      line(gold,3,len-9,-11,len+6,-15,len+6,14,len-8,9,len-9,-11);
    }
  }
  function cut(reach,up,progress,col){
    c.save();c.scale(1,up?-1:1);c.rotate((progress-.5)*1.5);
    c.scale(reach/135,.84);
    c.beginPath();c.moveTo(19,-105);
    c.bezierCurveTo(205,-63,146,62,34,77);
    c.bezierCurveTo(120,54,195,-45,19,-105);c.fillStyle=col;c.fill();
    c.beginPath();c.moveTo(29,-82);c.bezierCurveTo(202,-24,133,67,7,89);
    c.strokeStyle=col;c.lineWidth=1.7;c.stroke();c.restore();
  }
  // Pose from articulated legs, sleeves, two coat tails and a loose cravat.
  function silas(p,g,t,echo=false){
    const ink='#090a14',edge=echo?'#ff2645':'#deeff2',coat=echo?'#440f25':'#21283e';
    const fast=p.pull||p.dash,run=p.ground&&Math.abs(p.vx)>10;
    const stride=run?sin(p.walk):0,high=p.ground?0:1,duck=p.duck;
    const step=run?Math.abs(cos(p.walk))*2:sin(t*3)*.6;
    const swing=p.swing>0, facing=swing?p.strikeDir:p.face;
    const k=swing?1-p.swing/.195:0;
    c.save();c.translate(p.x,-p.y);c.scale(facing||1,1);
    if(echo)c.globalAlpha*=.6;
    else if(p.immune>0&&p.immune<1.35&&sin(g.time*37)<-.14)c.globalAlpha*=.72;
    const hip=duck?-15:fast?-25:-38+step;
    function leg(side){
      const x=fast?-27+side*11:duck?side*18:run?side*20*stride:side*(high?10:6);
      const foot=fast?-5-side*5:high?-5-(side===1?15:0):run?-10*Math.max(0,side*cos(p.walk)):0;
      const knee=duck?11+side*7:fast?-8+side*8:high?13+side*8:x*.5+2-foot*.75;
      const y=duck?-12:fast?-14:high?-28:-19;
      line(edge,8,side*3,hip-2,knee,y,x,foot-4);
      line(ink,7,side*3,hip-2,knee,y,x,foot-3);
      fill(ink,x-4,foot-8,x+3,foot-7,x+10,foot-1,x+9,foot,x-4,foot);
      line('#61718b',1,x+3,foot-4,x+9,foot-2);
    }
    leg(-1);leg(1);
    c.translate(0,hip);
    const lean=duck?1.14:fast?.97:p.plunge?-.18:run?.31:swing?.22:.06;
    const wind=fast?50:run?24:high?11:3;
    for(let j=0;j<2;j++){
      const back=-13-wind-j*9+3*sin(t*7+j),end=26-j*5-wind*.37+4*sin(t*5+j);
      fill(j?coat:ink,-7,-9,back*.7,end*.48,back,end,back+12,end-6,-3,9,4,1);
      line('#798b9d',.8,-7,-7,back*.7,end*.48,back,end);
    }
    c.rotate(lean);
    const cloth=sin(t*7)*4;
    c.beginPath();c.moveTo(0,-23);c.bezierCurveTo(-17,-12,-22,-33+cloth,-44-wind,-19+cloth);
    c.bezierCurveTo(-19,-39+cloth,-15,-20,0,-27);c.fillStyle='#dc153a';c.fill();
    line('#ed364c',1.4,-3,-23,-14,-21,-24,-25,-35-wind,-20-cloth);
    // Tailored black morning coat, waistcoat, lapels and pin.
    fill(edge,-11,-26,-2,-29,10,-26,8,4,-11,5,-8,-5);
    fill(ink,-10,-25,-2,-28,9,-25,7,4,-12,9,-7,-6);
    fill(coat,-8,-24,2,-25,5,-9,-4,-1);
    fill(ivory,-3,-28,7,-26,6,-11);
    fill('#586079',-9,-24,-4,-26,5,-10,-6,-19,-3,-20);
    line('#ad9270',1,-3,-2,6,-5);
    diamond(4,-21,2.7,5,red);dot(4,-7,1.2,gold);
    line(ink,7,-6,-21,-13,-10,-10,-4);line(ivory,4,-11,-7,-9,-3);
    // Sharp silver fringe, narrow chin and a single inked eye in profile.
    c.save();c.translate(1,-34);c.rotate(-lean*.48+(p.plunge?.5:0));
    fill(ink,-10,-4,-1,-11,8,-9,12,-3,9,7,3,9,-5,6,-12,8);
    fill('#f6d9c6',0,-5,9,-4,9,0,11,2,9,2,8,6,4,7,-2,4);
    line(ink,1.5,4,-1,9,-1.5);dot(7,.1,1,ink);
    fill('#9ba8be',-14,6,-12,-6,4,-11,8,-7,3,3,1,0,-2,6,-4,3,-8,8,-7,4);
    fill(edge,-16,-5,-9,-6,-5,-11,3,-13,1,-11,9,-10,14,-4,10,-5,11,-2,6,-6,2,2,2,-4,-5,3,-4,-2,-14,2,-11,-2);
    line('#ffffff',1,-11,-5,-4,-10,4,-11,10,-8);
    c.restore();
    c.rotate(-lean);c.translate(1,-17);
    const arm=p.plunge?1.48:swing?(-1+2.18*k)*(p.combo===2?-1:1):fast?2.72:run?2.1:1.16;
    c.rotate(arm);
    line('#78839a',8,0,0,10,3,20,1);line(ink,7,0,0,10,3,20,1);line(ivory,5,17,1,23,1);
    c.translate(24,1);
    const id=g.save.weapon;
    if(g.save.owned.length){
      if(!swing&&!p.plunge&&!fast)c.rotate(duck?-1.35:run?.8:-.86);
      weapon(id,[53,20,39,44][id]);
    }
    c.restore();
    if(swing&&g.save.weapon!==1){
      c.save();c.translate(p.x,-p.y-(duck?21:40));c.scale(facing,1);
      c.globalAlpha*=Math.min(1,(1-k)*2.2);
      const reach=House.weapons[g.save.weapon].reach+(p.combo===3?20:0);
      cut(reach,p.combo===2,k,echo?'#ff2646':p.combo===3?'#fff3c5':'#e7ffff');
      if(g.save.weapon===2){c.scale(-1,1);cut(reach,true,k,edge)}
      c.restore();
    }
    if(p.plunge){
      fill(edge,p.x-5,-p.y-27,p.x,-p.y+19,p.x+5,-p.y-27,p.x,-p.y-124);
      line(edge,1,p.x-11,-p.y-89,p.x-9,-p.y-8);
    }
  }
  // The cutouts have uneven margins. Source rectangles stop before the
  // next silhouette, including at the tips of the needles and antlers.
  const creatures={
    tailor:['beast0',0,0,611,555],horse:['beast0',630,0,623,530],
    censer:['beast0',0,560,608,693],cage:['beast0',630,543,623,710],
    glass:['beast1',0,0,626,621],widow:['beast1',0,0,626,621],
    moth:['beast1',630,0,623,623],iron:['beast1',0,628,603,625],wolf:['beast1',608,649,645,604]
  };
  const keepers=[
    ['beast2',0,0,547,572],['beast2',565,0,688,580],['toys',0,620,620,627],
    ['beast2',0,577,642,676],['puppets',0,0,621,598],['puppets',630,0,622,613],
    ['beast2',664,601,589,652]
  ];
  function thread(x,y,x1,y1,col='#ec244c',w=1.6){
    line('#25081a',w+1,x,y,x1,y1);line(col,w,x,y,x1,y1);
  }
  function enemy(e,g,t){
    const boss=e===g.boss,h=e.size*1.07;
    const [sheet,sx,sy,sw,sh]=boss?keepers[g.r.chapter]:creatures[e.kind],img=load(sheet);
    const locked=e.guard||(e.crowned||e.marked)&&g.hearts.length, ready=e.wind>0;
    if(e.crowned){
      const y=-e.y-h*.55;
      fill('#1d111c',e.x-21,y-22,e.x-8,y-9,e.x,y-30,e.x+8,y-9,e.x+21,y-22,e.x+14,y,e.x-14,y);
      line(gold,1.6,e.x-21,y-22,e.x-8,y-9,e.x,y-30,e.x+8,y-9,e.x+21,y-22);
      diamond(e.x,y-11,3,8,red);
    }
    if(e.marked||boss){
      for(let j=-1;j<=1;j++)thread(e.x+j*19,-e.y,e.x+j*32+15*sin(t+j),-g.r.h,'#d72042',1.3);
      if(e.marked)diamond(e.x,-e.y-h*.63,6,11,red);
    }
    if(locked)for(const a of g.hearts)thread(e.x,-e.y,a.x,-a.y);
    if(ready&&(!boss||e.pattern==='pounce')){
      const y=e.kind==='moth'||e.kind==='horse'||e.kind==='iron'?-45:-e.y;
      line('#fe2349ab',1.5,e.x,-e.y,e.target,y);
      diamond(e.target,y,3,7,red);
    }
    if(e.charge>0)line('#ff1c4544',9,e.from,-e.base||-99,e.x,-e.y);
    c.save();c.translate(e.x,-e.y);
    if(e.spawn>0)c.globalAlpha=1-e.spawn/.62;
    if(locked)c.globalAlpha=.72;
    glow(0,0,h*.78,ready?'#f50038e3':boss?'#9d0f3d99':'#849aa767');
    if(e.kind==='glass'){
      for(let i=0;i<4;i++)diamond(54*cos(t*3+i*1.57),33*sin(t*3+i*1.57),5,19,'#ccecee9c');
    }
    if(e.kind==='widow'){
      for(let i=-1;i<=1;i++)line('#edeaff84',1,i*34,e.y-g.r.h,i*39,21,0,-18);
    }
    c.scale(-e.face,1);
    if(e.stun>0)c.rotate(.3);
    else c.rotate(e.charge?-.21:ready?.14:sin(t*3+e.phase)*.035);
    if(e.twin){
      c.save();c.scale(-1,1);
      silas({x:0,y:-44,face:1,strikeDir:1,ground:true,walk:g.time*6,
        vx:120,swing:e.charge>0?.17:0,combo:0},g,t,true);
      c.restore();
    }else if(ok(img)){
      const w=h*sw/sh;
      c.save();
      if(e.flash>0)c.filter='brightness(3.5) saturate(.25)';
      else if(e.kind==='glass')c.filter='brightness(1.5) hue-rotate(175deg)';
      c.drawImage(img,sx,sy,sw,sh,-w/2,-h/2,w,h);c.restore();
    }else{diamond(0,0,h*.32,h*.48,bg);diamond(0,-h*.18,6,14,red)}
    if(ready){
      const y=-h*.22, reach=h*(1.25-e.wind/e.tell)*.8;
      glow(-10,y,45,'#ff0023c9');diamond(-10,y,reach,2,'#ff3a55');diamond(-10,y,3,10,ivory);
    }
    c.restore();
    if(locked){ring(e.x,-e.y,h*.51,'#ff315ebe',1.5);ring(e.x,-e.y,h*.55,'#f6103866',1)}
    if(!boss&&e.hp<e.max){
      const y=-e.y-h*.57;
      rect(e.x-20,y,40,3,'#110816');rect(e.x-20,y,40*e.hp/e.max,2,ivory);
    }
  }
  function trap(a,g){
    const t=g.time,r=g.r,{x,y,high,soon}=Night.trapPose(a,r,t);
    c.save();c.translate(x,-y);
    if(a.kind==='razor'||a.kind==='curtain'){
      if(a.kind==='razor')c.rotate(pi/2);
      const l=a.kind==='razor'?52:r.h,b=a.kind==='razor'?52:0;
      for(let i=-1;i<=1;i++){
        line('#400525',3,i*4,b,i*4,-l);
        line(i?'#f41d4a':'#ffced3',1.8,i*4,b,i*4,-l);
      }
      for(let i=5;i<l+b;i+=16)diamond(0,b-i,6,4,red);
      for(const j of [-l,b])diamond(0,j,10,15,bg);
    }else if(a.kind==='mill'||a.kind==='pendulum'){
      if(a.kind==='pendulum')line('#c8987f',3,a.x-x,y-r.h,0,0);
      c.rotate(t*4);dot(0,0,30,dark);
      for(let i=0;i<12;i++){
        c.rotate(pi/6);fill('#601433',-5,24,2,41,8,23);line('#ff6581',1,-5,24,2,41,8,23);
      }
      ring(0,0,23,'#926a60',2);ring(0,0,16,'#fdd4ae',1);diamond(0,0,6,14,red);
    }else{
      if(soon||high)glow(0,0,88,soon?'#ff942598':'#ed1248a1');
      rect(-45,-4,90,5,soon?ivory:'#8f1638');
      if(a.kind==='hooks'){
        for(const i of [-1,0,1]){
          const h=high-r.h;
          line('#20101b',5,i*26,-r.h,i*26,h+44,i*26+9,h+36);
          line('#d3c3b4',2,i*26,-r.h,i*26,h+44,i*26+9,h+36);
          diamond(i*26,h+36,5,20,red);
        }
      }else{
        for(let i=-4;i<=4;i++){
          const x=i*10,z=high*(.9+.12*cos(i*3))+5;
          fill('#240b17',x-8,0,x+2,-z,x+6,0);
          line('#fa3857',1.6,x-8,0,x+2,-z,x+6,0);
          if(a.kind==='furnace'&&high>0)diamond(x,-z*.4,6,z*.5,'#ff885bcc');
        }
      }
    }
    c.restore();
  }
  function motes(r,t){
    c.save();
    const style=r.chapter;
    if(style===3){
      // Shadows of the escapement move across the clockmaker's glass.
      c.translate(r.w*.5,-r.h*.56);c.rotate(t*.18);
      for(let j=0;j<12;j++){
        c.rotate(pi/6);line('#00031146',7,0,r.h*.34,0,r.h*.38);
      }
      line('#08091766',6,-7,0,r.h*.32,0);c.restore();return;
    }
    for(let j=0;j<39;j++){
      const fall=(j*47+t*(17+j%9*3))%(r.h+17);
      const x=(r.w*.618*j+r.i*43)%r.w+sin(.8*t+j*3)*25;
      const y=style===1||style===5?-fall:fall-r.h;
      if(style===1)ring(x,y,1+j%4,'#d6ffff59',.86);
      else if(style===4){
        c.save();c.translate(x,y);c.rotate(t*1.6+j);
        dot(0,0,5,'#b82548a3',2);c.restore();
      }else if(style===2)line('#ffebfc6e',1.1,x,y,x+3,y-7);
      else if(style===6)line('#ed43636e',1.2,x,y,x+16,y-9);
      else diamond(x,y,1.25,2+j%3,style===5?'#ff9f76a1':'#cfffef62');
    }
    c.restore();
  }
  function active(g,t,show){
    const {r,p}=g;
    c.save();c.beginPath();c.rect(0,-r.h,r.w,r.h+6);c.clip();
    // Low moving layers of cold light separate the actors from the wall.
    c.save();c.scale(1,.22);
    for(let i=0;i<5;i++)glow((i+.5)*r.w/5+56*sin(.42*t+i*5),-134,276,'#d4f6ff48');
    c.restore();
    if(g.room!==g.r)rect(0,-r.h,r.w,r.h,'#58001c39');
    motes(r,t);
    if(r.type==='n'&&!g.alarm){
      c.save();c.translate(r.w/2,-r.h*.73);
      const open=.17+g.phrase;
      glow(0,0,132,'#ec0a234b');dot(0,0,64,bg,45*open);
      dot(0,0,45,ivory,34*open);diamond(18*(p.x/r.w-.5),0,8,34*open,'#c40c36');
      c.restore();
    }
    for(const a of g.traps)trap(a,g);
    for(const a of g.warning){
      c.save();c.translate(a.x,-a.y);
      if(!a.vertical){c.translate(-a.x,0);c.rotate(pi/2)}
      const len=a.vertical?r.h:r.w,v=a.life<=0;
      rect(v?-18:-9,-len,v?36:18,len,v?'#ee194bba':'#d109293c');
      line(v?ivory:red,v?6:2,0,0,0,-len);
      c.restore();
    }
    if(g.casket&&!g.clear&&!g.released){
      const a=g.casket;
      c.save();c.translate(a.x,0);
      fill(a.flash?ivory:'#190f20',-53,-4,-62,-47,-44,-58,43,-58,62,-47,50,-4);
      line('#c2a18d',2,-53,-4,-62,-47,-44,-58,43,-58,62,-47,50,-4,-53,-4);
      line('#ad8059',2,-57,-38,57,-38);
      for(let i=0;i<a.hp;i++)thread(22-i*44,-57,22-i*44,-4,red,5);
      if(a.hp===1)line(ivory,2,1,-57,-5,-29,3,-25,-2,-2);
      c.translate(0,-90+5*sin(t*4));line(ivory,2,-9,-7,0,1,9,-7);line(ivory,2,0,1,0,-18);
      c.restore();
    }
    if(g.gift){
      const {x,y,id}=g.gift;
      c.save();c.translate(x,-y+4*sin(4*t));
      glow(0,-7,74,'#ffd69ccc');c.rotate(-1.06);weapon(id,55);c.restore();
      diamond(x,-104+5*sin(t*4),4,9,ivory);
    }
    if(g.spirit){
      const x=g.spirit.x,y=-49+5*sin(t*3);
      glow(x,y,80,'#9cf7ffbe');
      fill('#d2ffffcf',x,y-18,x-14,y+11,x-23,y+32,x,y+22,x+22,y+27,x+9,y+2);
      dot(x,y-20,9,'#cdffff',13);line('#bdfffe74',1,x,y,p.x,-p.y-46);
    }
    for(const f of g.foes)enemy(f,g,t);
    if(g.boss&&!g.clear)enemy(g.boss,g,t);
    for(const a of g.hearts){
      thread(a.x,-r.h,a.x,-a.y);
      c.save();c.translate(a.x,-a.y);
      glow(0,0,56,'#ff0a40ea');
      diamond(0,0,19,29,bg);diamond(0,0,15,24,'#a21635');
      diamond(0,0,13,21*(a.hp/a.max),a.flash?ivory:red);
      diamond(0,0,4,12,ivory);c.restore();
    }
    for(const s of g.shots){
      const col=s.power?'#ddffff':'#ff2648';
      glow(s.x,-s.y,26,col+'8e');
      c.save();c.translate(s.x,-s.y);c.rotate(-Math.atan2(s.vy,s.vx));
      diamond(0,0,22,s.kind==='wave'?23:7,col);diamond(0,0,16,2,ivory);c.restore();
    }
    if(g.echo)silas(g.echo,g,t,true);
    if(show){
      if(p.pull>0)thread(p.x,-p.y-46,p.hook.x,-p.hook.y,ivory,2.3);
      for(const a of p.after){
        c.save();c.globalAlpha=.39*a.life/.18;
        silas({...a,dash:1,ground:false},g,t);c.restore();
      }
      if(g.pulse)dot(p.x,0,138*(.27-g.pulse)*4,'#cff6fc94',3);
      dot(p.x,0,28,'#02040e96',5);
      glow(p.x,-p.y-39,73,'#ecfbff59');
      silas(p,g,t);
    }
    for(const a of g.fx){
      line(a.col,1.7,a.x,-a.y,a.x-a.vx*Math.min(.055,a.life),-a.y+a.vy*Math.min(.055,a.life));
    }
    c.restore();
  }
  function frame(r,w=W,h=H,touch=false){
    const compact=h<560;
    const z=Math.min(w*(w<h?.865:.79)/r.w,h*(touch?.635:compact?.667:.695)/r.h);
    return {x:r.left+r.w/2,y:r.top+r.h/2,z};
  }
  // Side turrets and the plinth sit outside the playable stair route.
  const trim=House.rooms.filter(r=>r.col===0||r.col===5||r.row===0).flatMap(r=>{
    const parts=[];
    if(!r.row)parts.push({...r,base:390,top:30,h:360,art:(r.art+2)%4});
    if(r.left===0||r.left+r.w===5640)parts.push({...r,w:640,left:r.left===0?-666:5666,art:(r.art+1)%4});
    return parts;
  });
  const visibleRooms=[...House.rooms,...trim];
  function play(g,t,prev,progress,touch,reduce){
    start();
    const r=g.room, dest=frame(r,W,H,touch), src=prev?frame(prev,W,H,touch):dest;
    const u=progress*progress*(3-2*progress);
    const x=src.x+(dest.x-src.x)*u, y=src.y+(dest.y-src.y)*u;
    const zoom=src.z*Math.pow(dest.z/src.z,u);
    const shake=reduce?0:g.shake*18;
    c.save();c.translate(W/2-x*zoom+shake*sin(t*113),H*(touch?.47:.5)-y*zoom+shake*cos(t*89));
    c.scale(zoom,zoom);
    const reachX=W/(zoom*2)+40, reachY=H*.57/zoom+60;
    for(const a of visibleRooms){
      if(a.left+a.w<x-reachX||a.left>x+reachX||a.base<y-reachY||a.top>y+reachY+220)continue;
      c.save();c.translate(a.left,a.base);
      const focus=a===r?u:a===prev?1-u:0;
      if(a===r&&g.room!==g.r){
        room(g.r,t);
        if(g.peel){
          // The wall splits at its middle, exposing the room beneath.
          const w=r.w*g.peel*g.peel*.5;
          c.save();c.beginPath();c.rect(0,-r.h,w,r.h);c.rect(r.w-w,-r.h,w,r.h);c.clip();
          room(a,t);c.restore();
          for(const x of [w,r.w-w])line('#ffd6b7a6',2,x,-r.h,x,0);
        }
      }else room(a,t);
      if(House.rooms[a.i]===a)door(a,a.i<r.i||a===r&&Night.canExit(g),t);
      if(a===r)active(g,t,u===1);
      if(focus<1)rect(-13,-a.h-15,a.w+26,a.h+30,'rgba(2,4,12,'+(.51*(1-focus))+')');
      c.restore();
    }
    if(u<1&&prev){
      // Keep Silas visible through the adjoining wall. At a landing he
      // travels up the bell cord to the next floor.
      const from=prev.left+prev.exit,to=r.left+r.entry;
      const px=from+(to-from)*u, py=prev.base+(r.base-prev.base)*u;
      if(prev.row!==r.row)line(red,2,from,prev.base,to,r.top);
      c.save();c.translate(px,py);
      silas({...g.p,x:0,y:0,vx:180,walk:u*9,ground:prev.row===r.row},g,t);
      c.restore();
    }
    c.restore();vignette(.66);
    if(!reduce)dust(t,40);
    if(g.shake>0)rect(0,0,W,H,'rgba(194,14,34,'+g.shake*.8+')');
  }
  return {play,still,film,frame,load};
})(document.querySelector('canvas'));
