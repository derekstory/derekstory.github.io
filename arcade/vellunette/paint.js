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
        const img=load('wing'+r.chapter);
        if(ok(img)){
          const w=img.width/2,h=img.height/2;
          c.drawImage(img,(r.art%2)*w,Math.floor(r.art/2)*h,w,h,0,-r.h,r.w,r.h);
        }
        if(r.row===27)fill('#190e1a',-10,-r.h,r.w*.5,-r.h-220,r.w+10,-r.h);
      }
      if(r!==first)rect(0,-r.h,r.w,r.h,'rgba(3,4,10,'+(.32+.22*travel)+')');
      if(r===first&&zoom>.32){door(r,false,t);House.layout(r).platforms.forEach(shelf)}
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
    const {w,h}=r, sheet=load('wing'+r.chapter);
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
    rect(0,-h,w,h,'#04081631');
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
    if(open)glow(0,-57,128,'#edbd6877');
    const col=open?gold:'#836359';
    const arch=(s,color)=>{
      c.beginPath();c.arc(0,-74,s,pi,0);c.lineTo(s,0);c.lineTo(-s,0);c.fillStyle=color;c.fill();
    };
    arch(34,bg);arch(31,col);arch(29,'#241928');arch(25,open?'#ffce83':'#100f18');
    if(open){
      fill('#382033',-24,-94,5,-83,5,-4,-24,0);
      fill('#fff5c2',7,-91,21,-96,21,0,7,0);
      const dir=r.side;
      const x=4*sin(4*t);
      c.translate(x,-130);
      c.scale(dir,1);line(ivory,2,-16,0,13,0,5,-7);line(ivory,2,13,0,5,7);
    }else{
      box(-20,-72,40,61,'#59434a',2);
      line('#b72d40',2,-29,-25,29,-72,-29,-60,29,-34);
      diamond(0,-49,7,10,red);diamond(0,-49,3,6,dark);
    }
    c.restore();
  }
  function shelf(b){
    const x=b.x-b.width/2,y=-b.y,w=b.width;
    if(b.gone){rect(x,y,w,2,'#b6c9df55');return}
    const hue=b.kind==='slide'?'#97ebf8':b.kind==='fray'?'#f49670':'#edcba3';
    fill('#0a0c13',x-2,y,x+w+2,y,x+w-8,y+13,x+8,y+13);
    rect(x,y,w,2.5,hue);rect(x+4,y+4,w-8,3,'#503741');
    rect(x+10,y+10,w-20,1,'#946c60');
    for(const sign of [-1,1]){
      const end=b.x+(w/2-9)*sign;
      diamond(end,y+6,5,5,hue);diamond(end,y+6,2.8,3,dark);
      if(b.kind==='slide')line(hue,1.7,b.x+sign*7,y+4,b.x+sign*13,y+7,b.x+sign*7,y+10);
    }
    if(b.kind==='fray')for(let j=1;j<5;j++){
      const m=x+j*w/5;
      line(b.fray?red:'#090915',2,m+2,y,m-3,y+5,m+1,y+10);
    }
  }
  function weapon(id,len,slashing){
    line('#995638',3,-4,0,len,0);line(ivory,1,-4,-1,len,-1);
    if(id===0)line('#cdd2dc',3,len-12,0,len-5,-6,len,-7,len+4,0);
    if(id===1)fill('#dce8f5',4,-3,len+5,-1,9,4);
    if(id===2){
      for(const s of [1,-1]){
        ring(2,s*4,4,gold,2);
        fill('#ecf7ff',4,s*3,len,s*(slashing?3:10),len*.62,s*2,6,s*-3);
      }
    }
    if(id===3){rect(len-8,-13,14,26,'#a27155');rect(len-8,-13,4,26,gold);rect(len-6,-9,12,4,ivory)}
  }
  function silas(p,g,t,echo=false){
    c.save();c.translate(p.x,-p.y);
    const atk=p.swing>0&&!echo,dir=atk?p.strikeDir:p.face;
    c.scale(dir,1);
    const run=Math.abs(p.vx)>20&&p.ground!==null, air=p.ground===null;
    if(echo)c.globalAlpha=.48;
    const phase=p.walk||0;
    const leg=air?.76:run?sin(phase):.14;
    const body=run?Math.abs(cos(phase))*2:sin(t*3)*.65;
    if(!echo&&p.immune>0&&p.hp<p.max&&sin(t*32)<0)c.globalAlpha=.6;
    glow(0,-35,68,echo?'#fd1c44cc':'#c9eeff62');
    if(!p.y)dot(0,1,19,'#04040baa',3);
    // Alternating thighs, bent knees and boots. Pivot the torso separately.
    for(const s of [-1,1]){
      const dx=s*leg*12, knee=dx*.65+2, up=air?(s<0?9:4):run?Math.max(0,-s*cos(phase))*6:0;
      line('#080916',6,0,-26+body,knee,-14+up*.65,dx,-3-up);
      line('#a3a3bc',1,-1,-26+body,knee-2,-14+up*.65,dx-2,-4-up);
      fill('#080916',dx-3,-6-up,dx+3,-5-up,dx+8,-2-up,dx+7,-up,dx-3,-up);
      line('#c0b3ae',.9,dx+3,-4-up,dx+7,-2-up);
    }
    c.translate(0,-26+body);
    c.rotate(p.dash?.44:run?.21:air?.08:0);
    const tail=(run||air?18:8)+sin(t*6)*2;
    fill('#070916',-7,-12,-tail,14,-6,9,-10,15,5,-1,6,-16,1,-20);
    line('#9c8a95',1,-7,-11,-tail,14,-7,9);
    fill('#29273a',-6,-18,0,-20,8,-16,6,0,-5,-1);
    fill(ivory,-1,-19,8,-18,5,-7);
    line('#0c0c17',2,-3,-18,3,-10,0,-8,5,-2);
    dot(4,-3,1,gold);
    fill('#f3efe4',0,-22,7,-23,5,-17,0,-17);
    fill('#941831',1,-19,8,-15,8,-19,1,-15);
    // White gloves and a loose crimson cuff ribbon.
    line('#121321',5,-4,-15,-11,-6,-9,1);
    dot(-9,1,2.7,ivory,3.5);
    line(red,1.5,-9,0,-17,1+sin(t*7)*2,-26-tail*.5,-3+cos(t*7)*2);
    c.save();c.translate(3,-14);
    c.rotate(atk?-.24:run?1.6+sin(phase)*.44:.98);
    line('#090a13',6,0,0,9,3,16,1);
    line('#838092',1,0,-2,9,1,14,-1);
    c.translate(16,1);
    if(!echo&&g.save.owned.length){
      c.save();c.rotate(atk?.14:.18);
      weapon(g.save.weapon,atk?House.weapons[g.save.weapon].reach-20:g.save.weapon===1?14:29,atk);
      c.restore();
    }
    dot(0,0,3.6,ivory,2.9);c.restore();
    // Profile, ear, silver fringe and flyaway strands.
    c.translate(2,-26);
    fill('#f6cca9',-6,-5,6,-6,8,0,10,2,8,3,7,7,2,7,-5,3);
    line('#20131c',1.7,4,0,8,-1);dot(6,1,1,'#711625');
    const hair=echo?red:'#fdf5e4';
    fill(hair,-9,-3,-13,-4,-8,-8,-11,-10,-4,-10,-2,-13,0,-10,6,-11,11,-7,8,-7,11,-3,6,-5,4,1,3,-4,-1,4,-1,0,-4,7,-8,3,-13,4,-9,0,-14,-1);
    fill(echo?'#bd1237':'#afbbcd',-11,-3,-5,-1,0,-5,-4,2,-5,5,-8,2,-11,3,-8,0);
    line('#8993ac',.65,-9,-6,-4,-8,3,-8,9,-5);
    c.restore();
    if(atk){
      c.save();c.translate(p.x,-p.y-28);c.scale(dir,1);c.globalAlpha=p.swing/.205;
      for(const s of g.save.weapon===2?[-1,1]:[1]){
        c.save();c.scale(s,1);
        const len=g.save.weapon===1?45:House.weapons[g.save.weapon].reach;
        c.beginPath();c.moveTo(17,-43);c.quadraticCurveTo(len+70,-21,len-15,35);
        c.quadraticCurveTo(len+49,-13,17,-43);c.fillStyle='#fff6d6dc';c.fill();c.restore();
      }
      c.restore();
    }
    if(g.lit&&!echo)flame(p.x-18*dir,-p.y-44,t);
  }
  function flame(x,y,t){
    glow(x,y,40,'#64edffba');
    fill('#47cdff',x-7,y,x-8,y-10,x-3,y-8,x+sin(t*9)*4,y-24,x+8,y-7,x+5,y+3);
    dot(x,y-4,4,'#edffff',8);
  }
  function target(a,g,t){
    if(a.done&&a.kind!=='wick')return;
    const x=a.x,y=-a.y;
    c.save();c.translate(x,y);
    if(a.kind==='knot'){
      line('#cc1834',1.5,0,0,7,-g.r.h-y);glow(0,0,50,'#ef1236a6');
      diamond(0,0,14,19,'#670c27');ring(0,0,12,red,3);
      line('#ffc1ac',2,-6,-9,7,8,1,15,-8,9,6,-9,0,-15,-6,-9);
      dot(0,0,3,ivory);
    }else if(a.kind==='star'){
      c.translate(0,Math.sin(x+t*3)*4);
      glow(0,0,34,'#f7ac52b8');diamond(0,0,6,16,'#ffd080');diamond(0,0,13,4,'#ffe6b6');diamond(0,0,4,10,'#ffffff');
    }else if(a.kind==='source'||a.kind==='wick'){
      rect(-6,0,12,24,gold);rect(-4,0,6,24,ivory);rect(-2,-6,4,7,dark);
      if(a.kind==='source'||a.done)flame(0,-5,t);
      else {ring(0,-6,12,ivory,1.6);diamond(0,-6,4,8,ivory)}
    }else{
      const on=a.number===(a.kind==='chime'?g.code[g.completed]:g.completed+1);
      if(on)glow(0,0,50,'#ffbe52ad');
      dot(0,-15,4,gold);dot(0,13,4,ivory);
      fill(on?gold:'#736378',-17,12,-12,4,-11,-9,0,-17,11,-9,12,4,17,12);
      dot(0,-2,11,'#13121e');
      if(on)ring(0,-2,18,ivory,1.5);
      c.fillStyle=ivory;c.font='bold 16px Georgia';c.textAlign='center';c.fillText(a.number,0,4);
    }
    c.restore();
  }
  function eyes(y=0){
    for(const x of [-5,5]){dot(x,y,3,'#57071f',4);dot(x,y,1.6,'#ff3044',2.7);dot(x,y-1,1,ivory)}
  }
  function toy(f,t){
    c.save();c.translate(f.x,-f.y);c.scale(f.dir,1);
    if(f.wake)c.globalAlpha=1-f.wake;
    glow(0,0,32,'#ce102c7d');
    c.rotate(sin(t*5+f.x*.01)*.095);
    const main=f.flash?ivory:'#341e32', rim='#db9181';
    if(f.kind===0){
      ring(-13,-1,8,rim,3);fill(rim,7,8,14,8,26,-12,20,-10,10,0);
      dot(0,0,16,rim,14);dot(0,0,14,main,12);
      rect(-11,-15,22,4,gold);dot(0,-18,3,rim);
      for(const k of [-1,1])line(rim,3,k*6,10,k*9,17+k*3*sin(t*8),k*10+4,17+k*3*sin(t*8));
    }else if(f.kind===1){
      for(const k of [-1,1]){
        c.save();c.scale(k,1);c.rotate(-sin(t*9)*.49);
        fill('#c59b8f',0,-5,16,-10,28,-8,25,11,0,13);
        line('#6b1b34',4,0,13,27,11,30,-7);line('#492439',2,6,0,21,-4);c.restore();
      }
      dot(0,0,11,main);
    }else if(f.kind===2){
      for(const k of [-1,1]){
        line(rim,3,10*k,-24,13*k,6,18*k,18,22*k,20);
        line(rim,3,8*k,4,6*k,19,10*k,21);
      }
      rect(-11,-17,22,21,main);rect(-15,3,30,6,rim);rect(-15,4,30,2,main);
    }else if(f.kind===3){
      dot(0,15,17,gold,5);rect(-9,-11,18,28,rim);rect(-8,-6,16,15,main);
      diamond(sin(t*7)*2,-21,6,12,red);dot(0,-17,3,ivory);
    }else{
      for(const k of [-1,1]){
        c.save();c.rotate(k*(.39+.3*sin(t*8)));ring(-13,0,6,gold,3);
        fill('#efb7a4',-7,0,4,-4,28,0,4,4);c.restore();
      }
      dot(0,0,8,main);
    }
    eyes();if(f.cool<.56&&(f.kind===0||f.kind===3))ring(0,0,23,red,2);
    c.restore();
  }
  function boss(g,t){
    const e=g.boss;
    c.save();c.translate(e.x,-e.y);
    for(let j=-2;j<=2;j++)line('#bb173b',1.6,j*20,0,j*33+13*cos(t+j),e.y-g.r.h);
    glow(0,0,135,'#b60032ab');c.rotate(.09*sin(t*4));
    const id=g.r.chapter, sheet=load(id<4?'toys':'puppets');
    if(ok(sheet)){
      const cut=id===4||id===6?598:620;
      const row=id%4>=2, y0=row?cut:0;
      const h=row?sheet.height-cut:cut;
      const w=sheet.width/2, size=id===6?180:157;
      c.save();
      if(e.flash)c.filter='brightness(2.2)';
      c.drawImage(sheet,(id%2)*w,y0,w,h,-size/2,-size/2,size,size);
      c.restore();
    }else{
      dot(0,0,54,dark);ring(0,0,54,gold,2);
      c.save();c.scale(3,3);eyes();c.restore();
    }
    if(e.veil){
      ring(0,0,76,'#f14d75',3);
      for(let j=0;j<8;j++){c.rotate(pi/4);line('#dc284aad',2,-55,52,55,52)}
    }
    c.restore();
  }
  function danger(g,t){
    for(const a of g.traps){
      if(a.kind==='weight'&&a.y!==undefined){
        line('#c58971',2,a.x,-g.r.h,a.cx,-a.y);
        dot(a.cx,-a.y,23,'#291622');ring(a.cx,-a.y,22,'#dc7255',3);
        diamond(a.cx,-a.y,11,20,red);diamond(a.cx,-a.y,5,12,dark);
      }else if(a.kind==='pins'){
        for(let j=-3;j<=3;j++){
          const x=a.x+j*11;
          fill('#ea334c',x-5,0,x,-19,x+5,0);line('#ffb099',1,x,-18,x-4,-2);
        }
      }else if(a.kind==='steam'){
        rect(a.x-24,-7,48,7,red);
        if(a.phase>2.21)glow(a.x,-8,50,'#ff2648bd');
        if(a.phase>2.86)for(let j=0;j<6;j++)diamond(a.x+18*sin(t*24+j),-64,9,64+10*sin(t*17+j),'#ff533e99');
      }
    }
    for(const a of g.warning){
      const v=a.vertical,h=g.r.h, y=v?-h:-a.pos,w=g.r.w;
      const size=a.life<=0?38:2, color=a.life<=0?'#ffe3ba':red;
      rect(v?a.pos-20:0,v?y:y-20,v?40:w,v?h:40,'#ff224a3d');
      rect(v?a.pos-size/2:0,v?y:y-size/2,v?size:w,v?h:size,color);
    }
    if(g.gaze){
      const x=g.gaze.x,y=-g.r.h+29;
      rect(x-30,y,60,-y,g.gaze.on?'#f1002f70':'#ffc38925');
      diamond(x,y,34,20,'#100e1a');diamond(x,y,28,12,ivory);dot(x,y,9,g.gaze.on?red:dark);
    }
    if(g.water){
      rect(0,-g.water,g.r.w,g.water,'#af0b2f99');
      for(let j=0;j<g.r.w-7;j+=8)dot(j+4,3-g.water+sin(j*.02+t*7)*4,6,'#ff4b57',5);
    }
  }
  function active(g,t,showPlayer){
    const {r,p,gift}=g;
    if(!g.clear)danger(g,t);
    g.platforms.forEach(shelf);
    if(g.boss&&!g.clear)boss(g,t);
    if(gift){
      c.save();c.translate(gift.x,-gift.y+sin(t*3)*3);glow(0,0,56,'#ffcc66b0');
      c.rotate(-.9);c.translate(-16,0);weapon(gift.id,37,false);c.restore();
      diamond(gift.x,-gift.y-34,4,7,ivory);
    }
    if(g.heart){
      const {x,y}=g.heart;glow(x,-y,38,'#70fce3ad');diamond(x,-y,12,16,'#8dffde');
      rect(x-7,-y-2,14,4,dark);rect(x-2,-y-7,4,14,dark);
    }
    g.foes.forEach(f=>toy(f,t));
    if(!g.clear)for(const a of g.targets)target(a,g,t);
    if(g.echo)silas(g.echo,g,t,true);
    if(!g.dead&&showPlayer)silas(p,g,t);
    for(const s of g.shots){
      glow(s.x,-s.y,22,s.friendly?'#97ecffab':'#ff0018ce');
      line(s.friendly?ivory:red,5,s.x,-s.y,s.x-s.vx*.048,-s.y+s.vy*.048);dot(s.x,-s.y,4,ivory);
    }
    for(const e of g.fx)diamond(e.x,-e.y,Math.min(2,8*e.life),Math.min(5,18*e.life),e.color);
  }
  // Padding is a fraction of the viewport on both axes. Interpolate the
  // camera centre and the log of the magnification, never the rooms.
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
    const r=g.r, dest=frame(r,W,H,touch), src=prev?frame(prev,W,H,touch):dest;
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
      room(a,t);
      if(House.rooms[a.i]===a)door(a,a.i<r.i||a===r&&g.clear,t);
      if(a===r)active(g,t,u===1);
      else{
        if(!a.boards)a.boards=House.rooms[a.i]===a?House.layout(a).platforms:[];
        a.boards.forEach(shelf);
      }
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
      silas({...g.p,x:0,y:0,vx:180,walk:u*9,ground:prev.row===r.row?-1:null},g,t);
      c.restore();
    }
    c.restore();vignette(.66);
    if(!reduce)dust(t,40);
    if(g.shake>0)rect(0,0,W,H,'rgba(194,14,34,'+g.shake*.8+')');
  }
  return {play,still,film,frame,load};
})(document.querySelector('canvas'));
