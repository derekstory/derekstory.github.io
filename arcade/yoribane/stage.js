/* The moving shrine road, combat choreography, and rhythm display. */
(() => {
  'use strict';
  const {heroes,skyHero,moves,campaigns,specials,comboStep,corners,padArrow}=Yoribane;
  const art={};
  const loadArt=name=>new Promise((resolve,reject)=>{
    const img=art[name]=new Image();
    const path='assets/art/'+name+'.webp';
    // Decode the active road and props before the first strike. Keep
    // the image fallback for engines without bitmap snapshot support.
    img.onload=async()=>{
      if(window.createImageBitmap){
        try{
          const bitmap=await createImageBitmap(img);
          if(art[name]===img)art[name]=bitmap;
        }catch{/* The loaded image remains drawable. */}
      }
      resolve();
    };
    img.onerror=reject;img.src=window.embeddedArt?.[path]||path;
  });
  const ready=Promise.all(['souls','guardians','spirits'].map(loadArt));
  // Keep a single battlefield and one prop set decoded, even if the player
  // alternates between all four worlds in Practice.
  let currentScene,propFiles=[];
  async function prepareStage(hero,level=0){
    const {id,roads}=campaigns[hero],scene=roads[level].scene;
    const files=hero===skyHero?['sora_props','sora_portrait']:hero?[id+'_props','keepsakes']:['lantern','log','barricade','sweep','ward','fallen'];
    if(currentScene!==scene)delete art[currentScene];
    for(const name of propFiles)if(!files.includes(name))delete art[name];
    currentScene=scene;propFiles=files;
    await Promise.all([prepareGuardian(hero),...[scene,...files].map(name=>
      art[name]?.width?null:loadArt(name))]);
  }
  // Vanishing rows and perspective widths are measured per painting.
  const projection=[
    [[.57,.62,.556,.54,.55,.54],[174,220,232,179,181,187]],
    [[.594,.592,.644,.611,.615,.606],[228,268,253,245,168,271]],
    [[.562,.668,.655,.584,.652,.657],[347,236,182,305,199,157]],
    [[.592,.701,.657,.560,.705,.630],[216,245,240,363,159,135]],
    [[.61,.646,.592,.608,.62,.62],[222,253,207,179,181,179]]
  ];
  const props=[null,
    {log:[0,55,1254,156],barricade:[0,220,1254,210],sweep:[0,430,1254,135],
      ward:[94,574,654,668],post:[827,568,282,658],lamp:.69},
    {log:[8,10,1240,203],barricade:[18,232,1220,211],sweep:[10,450,1236,140],
      ward:[75,605,606,613],post:[792,594,349,654],lamp:.81},
    {log:[0,9,1254,202],barricade:[7,221,1240,221],sweep:[2,462,1250,134],
      ward:[96,601,583,585],post:[776,597,341,651],lamp:.70},
    {log:[5,3,1244,194],barricade:[7,212,1240,210],sweep:[3,427,1247,151],
      ward:[62,583,635,637],post:[778,567,344,667],lamp:.8}
  ];
  const {PI,sin,cos,max,min,floor,round}=Math, TAU=PI*2;
  const clip=n=>max(0,min(1,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=n=>clip(n)**2*(3-2*clip(n));
  const frac=n=>n-floor(n);
  const rand=n=>frac(sin(n*1234.567+31.7)*14437.2);
  const ink='#0e0c16',gold='#f5ce89',paper='#fff6de';
  function line(x,x1,y1,x2,y2,color,width=1){
    x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.strokeStyle=color;x.lineWidth=width;x.stroke();
  }
  function circle(x,cx,cy,r,color,width=0){
    x.beginPath();x.arc(cx,cy,r,0,TAU);
    if(width){x.lineWidth=width;x.strokeStyle=color;x.stroke()}
    else{x.fillStyle=color;x.fill()}
  }
  function diamond(x,cx,cy,size,color){
    x.save();x.translate(cx,cy);x.rotate(PI/4);x.fillStyle=color;
    x.fillRect(-size*.5,-size*.5,size,size);x.restore();
  }
  function text(x,str,cx,cy,size,color,align='center',font='Georgia, serif',weight='normal',spacing=0){
    x.textAlign=align;x.textBaseline='middle';
    x.fillStyle=color;x.font=weight+' '+size+'px '+font;
    if(spacing)x.letterSpacing=spacing+'px';
    // A narrow ink edge keeps the numbers legible even against snow and sky.
    if(color!==ink){
      x.save();x.lineJoin='round';x.strokeStyle='#0a0716db';x.lineWidth=min(5,max(2.4,size*.115));
      x.strokeText(str,cx,cy);x.restore();
    }
    x.fillText(str,cx,cy);
    if(spacing)x.letterSpacing='0px';
  }
  function label(x,s,cx,cy,size,col=paper,align='center',tracking=1.8){
    text(x,s.toUpperCase(),cx,cy,size,col,align,'-apple-system, BlinkMacSystemFont, Arial, sans-serif',650,tracking);
  }
  function fade(x,x1,y1,x2,y2,from,to){
    const grd=x.createLinearGradient(x1,y1,x2,y2);grd.addColorStop(0,from);grd.addColorStop(1,to);return grd;
  }
  // All glow colours come from the fixed game palette. Reuse the same
  // small soft-edged stamp for large halos, sword sparks and meter lights.
  const halos=new Map();
  function haloStamp(col){
    let stamp=halos.get(col);
    if(!stamp){
      stamp=document.createElement('canvas');
      stamp.width=stamp.height=128;
      const pen=stamp.getContext('2d');
      const g=pen.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
      pen.fillStyle=g;pen.fillRect(0,0,128,128);
      halos.set(col,stamp);
    }
    return stamp;
  }
  function glow(x,cx,cy,r,col){
    if(r>0)x.drawImage(haloStamp(col),cx-r,cy-r,r*2,r*2);
  }
  function fit(c,factor=1.5){
    // Cap the backing surface on very large / high-DPI screens. Never
    // reallocate a canvas just because a combo effect starts or ends.
    const d=min(devicePixelRatio||1,factor,Math.sqrt(2600000/max(1,innerWidth*innerHeight)));
    const w=round(innerWidth*d),h=round(innerHeight*d);
    if(c.width!==w||c.height!==h){c.width=w;c.height=h}
    return w/h*900;
  }
  // A forked stroke. Draw the haze and bright core along the same path.
  function lightning(x,x1,y1,x2,y2,bend,seed,width=2){
    x.beginPath();x.moveTo(x1,y1);
    for(let k=1;k<14;k++){
      const t=k/14,v=sin(PI*t)*bend;
      x.lineTo(mix(x1,x2,t)+v*(rand(k+seed)-.5),mix(y1,y2,t)+v*(rand(k*71+seed)-.5));
    }
    x.lineTo(x2,y2);
    x.lineJoin='round';
    x.lineWidth=width*4;x.strokeStyle='#159cff55';x.stroke();
    x.lineWidth=width*1.75;x.strokeStyle='#6efaff';x.stroke();
    x.lineWidth=width*.74;x.strokeStyle='#ffffff';x.stroke();
  }
  function petals(x,w,t,num,mode=0,menu=false){
    for(let i=0;i<num;i++){
      const a=rand(i*21),b=rand(i*31+3),r=rand(i+44);
      const px=frac(a-t*(.016+r*.032))*w;
      const py=(frac(b+t*(.026+r*.06)) * 1080)-100+sin(t*1.4+a*TAU)*42;
      const size=(menu?13:11)*(r*r+.16);
      const alpha=menu&&px<w*.47?.4:.8;
      x.save();x.translate(px,py);
      if(mode===1||i%3===0){
        x.globalAlpha=alpha*(.6+.35*sin(t*3+a*7));
        if(mode!==1&&r>.67)glow(x,0,0,size*1.8,'#ff4500aa');
        circle(x,0,0,max(1,size*.23),mode===1?'#eefbff':mode===2?'#f881ff':'#ffbd58');
      }else{
        x.rotate(t*(1.1+a)+i);x.scale(size,size*(.35+.45*sin(t*3+b*8)));
        x.globalAlpha=alpha;
        x.fillStyle=mode===2?'#ef559e':(a>.5?'#ee3921':'#c62619');
        x.beginPath();x.moveTo(-1.1,0);x.quadraticCurveTo(-.45,-.85,1,0);x.quadraticCurveTo(.4,.64,-1.1,0);x.fill();
        x.fillStyle=mode===2?'#fdaeff':'#ff6b3f';x.beginPath();x.moveTo(-1,0);x.lineTo(.85,0);x.lineTo(.18,.24);x.fill();
      }
      x.restore();
    }
  }
  // Every warrior uses the same combo rules. Their visual themes are distinct.
  const emblems=[
    {color:'#ff481a',light:'#ffcd73',names:['Flame','Sun Guard','Fire Dance','Ember Rain','Fire Phoenix','Red Comet','Sunburst','Solar Wind','Flame Wings','Dawn Phoenix']},
    {color:'#18caff',light:'#b9faff',names:['Frost','Ice Guard','Rime Star','Polar Wind','Ice Dragon','Icefall','Winter Tide','Snow Crown','Frozen Sky','Dragon Moon']},
    {color:'#ec9c23',light:'#ffe285',names:['Quake','Iron Guard','Stone Fist','Gold Rush','Gold Tiger','Rift','High Peak','Stone Fang','Tiger Claw','Mountain King']},
    {color:'#a85bff',light:'#efbaff',names:['Shade','Veil Guard','Night Bloom','Foxfire','Violet Fox','Dark Mirror','Phantom Step','Silk Moon','Star Tails','Night Empress']},
    {color:'#34e7ff',light:'#fff38a',names:['Volt','Storm Guard','Forked Sky','Starfall','Thunder Dragon','Arc Blade','Ion Halo','Lightning Crown','Zenith','Dragon Ascendant']}
  ];
  const guardians=[];
  // Decode and light the selected guardian while loading, before the music
  // clock starts. The same sprite works at every combo tier and screen size.
  async function prepareGuardian(id){
    await ready;
    if(guardians[id])return;
    if(id===skyHero&&!art.sora_dragon?.width)await loadArt('sora_dragon');
    const sheet=id===skyHero?art.sora_dragon:id<2?art.guardians:art.spirits;
    const w=sheet.width/(id===skyHero?1:2),h=sheet.height;
    const buffer=document.createElement('canvas');
    buffer.width=buffer.height=768;
    const pen=buffer.getContext('2d');
    pen.shadowColor=emblems[id].color;pen.shadowBlur=16;
    pen.drawImage(sheet,id%2*w,0,w,h,32,32,704,704);
    let sprite=buffer;
    if(window.createImageBitmap){
      try{sprite=await createImageBitmap(buffer)}
      catch{/* Canvas also works on browsers without bitmap snapshots. */}
    }
    const {color}=emblems[id];
    const aura=document.createElement('canvas');
    aura.width=aura.height=320;
    const brush=aura.getContext('2d');
    glow(brush,160,160,160,'#06081edc');
    glow(brush,160,160,130,color+'87');
    guardians[id]={sprite,aura};
    for(const col of [color+'66',color+'9e',heroes[id].color+'80'])haloStamp(col);
  }
  class Stage {
    static ready=ready;
    static prepare=prepareStage;
    static drawPadArrow(x,id,px,py,r,color){
      const corner=corners[id];
      Stage.arrowPath??=new Path2D(padArrow);
      x.save();x.translate(px,py);
      x.scale(corner.x*r/27,corner.y*r/27);
      x.fillStyle=color;x.fill(Stage.arrowPath);x.restore();
    }
    static wind(c,t,animate,home){
      const w=fit(c,1),x=c.getContext('2d');
      x.setTransform(c.height/900,0,0,c.height/900,0,0);x.clearRect(0,0,w,900);
      petals(x,w,animate?t/1000:0,home?61:22,0,true);
    }
    constructor(canvas,run,config){
      this.canvas=canvas;
      this.x=canvas.getContext('2d',{alpha:false});
      this.run=run;this.config=config;
      this.bg=art[run.chapter.scene];
      this.tiles=art[run.campaign.id+'_props'];this.props=props[run.hero];
      this.hero=heroes[run.hero];this.emblem=emblems[run.hero];
      this.effects=[];this.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;this.fallNotes=[];this.lastBeat=-1;
      this.touch=false; // Set alongside the live combat buttons by game.js.
      this.w=fit(canvas);
    }
    // Small deterministic layers over each painting. The play field and
    // prompts are drawn last, so even a full squall cannot hide a cue.
    atmosphere(kind,t,count){
      const x=this.x,w=this.w,c=w/2;
      const motes=(n,paint)=>{
        for(let i=0;i<n;i++)paint(i,rand(i*53),rand(i*67+6),rand(i*7+1));
      };
      const glints=(col,drift=.04)=>motes(count,(i,u,v,z)=>{
        const a=frac(v+t*(.05+z*.065)),px=w*frac(u+t*drift)+8*sin(i+t),py=806-810*a;
        x.globalAlpha=.64*sin(PI*a);
        diamond(x,px,py,2+z*4,col);
      });
      x.save();
      switch(kind){
        case 'heaven':
          x.globalCompositeOperation='lighter';
          for(let i=0;i<6;i++){
            const px=w*frac(i*.13+sin(t*.25+i)*.048);
            x.fillStyle=fade(x,0,0,0,540,'#ffe59158','#ffde7600');
            x.beginPath();x.moveTo(px,0);x.lineTo(px+38,0);
            x.lineTo(px-146,540);x.lineTo(px-292,540);x.fill();
          }
          glints('#ffe397',.04);break;
        case 'tempest':{
          const u=frac(this.b/6),cycle=floor(this.b/6);
          if(!this.reduce&&this.config.flash&&u<.29){
            x.globalAlpha=.62*(1-u/.29);x.globalCompositeOperation='lighter';
            const px=w*(cycle%2?.79:.23);
            lightning(x,px-69,0,px,382,111,cycle*31,3.8);
            lightning(x,px-31,164,px+117,293,49,cycle*21,1.9);
          }
          motes(count*1.65,(i,u,v,z)=>{
            const y=frac(t*(.83+z*.7)+v)*970;
            x.globalAlpha=.29;line(x,frac(u-y*.00026)*w,y,frac(u-y*.00026)*w-11,y+20+13*z,'#85edff',1.3);
          });break;
        }
        case 'shards':
          motes(count*.56,(i,u,v,z)=>{
            const a=frac(v+t*(.055+.041*z));
            x.save();x.globalAlpha=.76*sin(PI*a);
            x.translate(w*u+12*cos(t+i),850-910*a);
            x.rotate(t*.6+i);x.scale(.45,1.45);
            diamond(x,0,0,6+z*11,'#deb7ff');diamond(x,1.5,1,4+z*8,'#8064ef');x.restore();
          });break;
        case 'solar':
          x.globalCompositeOperation='lighter';
          motes(count,(i,u,v,z)=>{
            const a=frac(v+t*(.14+z*.095)),angle=u*TAU+.35*a;
            const px=c+cos(angle)*a*w*.7,py=157+sin(angle)*a*766;
            x.globalAlpha=.74*sin(PI*a);
            line(x,px,py,px+(px-c)*.073,py+(py-157)*.073,'#ff9e27',3*z+.4);
          });break;
        case 'scales':
          x.globalCompositeOperation='lighter';
          for(let j=0;j<3;j++){
            for(let k=0;k<44;k++){
              const a=k/44,f=frac(t*.16+j/3-a*.42);
              x.globalAlpha=.6*(1-a)*sin(PI*f);
              diamond(x,w*f,204+j*55+108*sin(TAU*f+t+j),14*(1-a),j?'#35ffd3':'#ffd16d');
            }
          }
          glints('#46fad1',-.024);break;
        case 'crown':
          x.save();x.translate(c,155);x.globalCompositeOperation='lighter';
          for(let i=0;i<3;i++){
            x.save();x.rotate((i-1)*.83+t*.18);
            const r=167+i*53;
            x.beginPath();x.ellipse(0,0,r,r*.5,0,0,TAU);
            x.lineWidth=1.2;x.strokeStyle='#ffc46098';x.stroke();
            for(let j=0;j<13;j++){
              const a=j*TAU/13+t*.77;
              diamond(x,r*cos(a),r*.5*sin(a),j%4?5:13,'#ffde8d');
            }
            x.restore();
          }
          x.restore();glints('#7eeaff',.013);break;
        case 'gulls':
          motes(11,(i,u,v,z)=>{
            const px=w*frac(u+.048*t),py=83+v*137+24*sin(i+t*.73),l=7+z*10;
            x.globalAlpha=.86;
            x.beginPath();x.moveTo(px-l,py+sin(t*5+i)*l*.48);
            x.quadraticCurveTo(px-l*.36,py-5,px,py+3);
            x.quadraticCurveTo(px+l*.34,py-5,px+l,py+sin(t*5+i)*l*.48);
            x.strokeStyle='#473355';x.lineWidth=1.4+z;x.stroke();
          });
          glints('#ffe4ae',-.024);break;
        case 'bubbles':
          motes(count,(i,u,v,z)=>{
            const a=frac(v+t*(.06+.13*z)),px=w*u+22*sin(i+t*1.6),py=850-900*a,r=2+z**3*11;
            x.globalAlpha=.48*sin(PI*a);
            circle(x,px,py,r,'#8afcf5',1.2);circle(x,px-r*.42,py-r*.5,r*.22,'#eeffff');
          });break;
        case 'squall':
          if(this.config.flash&&!this.reduce){
            const a=frac(this.b/16);
            x.globalAlpha=.16*max(0,1-a*40);
            x.fillStyle='#ddf3ff';x.fillRect(0,0,w,900);
          }
          motes(count*2.4,(i,u,v,z)=>{
            const f=frac(u+t*(.98+z*.67)),px=frac(v-.33*f)*w,py=f*930-20;
            x.globalAlpha=.19+.26*z;
            line(x,px,py,px-13*z,py+26*z,'#d1e8ff',.6+z);
          });break;
        case 'flurries':
          motes(count*1.5,(i,u,v,z)=>{
            const f=frac(v+t*(.09+z*.18));
            x.globalAlpha=.62+.25*sin(i+t*4);
            circle(x,frac(u-.41*f)*w+19*sin(i+3*t),f*905,1+z*z*3.6,'#f5fdff');
          });break;
        case 'aurora':
          x.globalCompositeOperation='lighter';
          for(let k=0;k<3;k++){
            x.globalAlpha=.2;
            x.beginPath();x.moveTo(0,-60);
            for(let i=0;i<=32;i++)x.lineTo(w*i/32,86+42*k+45*sin(i*.26+t*.52+k)+24*cos(i*.38+t*.34));
            x.lineTo(w,-60);x.closePath();
            x.fillStyle=fade(x,0,0,0,210,'#1a97c400',k?'#2affbc':'#c343ff');x.fill();
          }
          glints('#bafffa',.008);break;
        case 'vortex':
          motes(count,(i,u,v,z)=>{
            const a=t*(.55+z*.19)+TAU*u,r=frac(v-t*.049),rx=w*.59*r,ry=306*r;
            x.globalAlpha=.8*sin(PI*r);
            line(x,c+cos(a)*rx,138+sin(a)*ry,c+cos(a+.082)*rx,138+sin(a+.082)*ry,'#d7fffa',1+z*2);
          });break;
        case 'chaff':
        case 'gust':
          motes(count,(i,u,v,z)=>{
            const gust=kind==='gust',speed=gust?.26:.06;
            const px=w*frac(u+t*speed*(1+z)),py=870*frac(v+t*.039)+36*sin(t*2+i);
            x.globalAlpha=.62;
            if(gust&&i%3)line(x,px,py,px+30+z*80,py-6,'#fff3c9',.9);
            else{
              x.beginPath();x.ellipse(px,py,3+8*z,1+2*z,i+t*3,0,TAU);
              x.fillStyle=gust?'#cf5127':'#ffcd59';x.fill();
            }
          });break;
        case 'dust':
          x.globalCompositeOperation='lighter';
          for(let i=0;i<7;i++){
            const px=frac(.157*i+t*.026)*w;
            x.globalAlpha=.34;
            glow(x,px,520+48*sin(t+i),196,'#de812c66');
          }
          glints('#ffbc73',.018);break;
        case 'slag':
        case 'cinders':
        case 'molten':
          motes(count,(i,u,v,z)=>{
            const arc=kind==='slag',ash=kind==='cinders';
            const a=frac(v+t*(arc?.38:ash?.13:.26)*(1+z));
            const px=arc?c+(i%2?1:-1)*w*(.48-a*.32*z):w*frac(u-a*.1);
            const py=arc?506-260*sin(PI*a)*u:ash?850*a:850*(1-a);
            x.globalAlpha=sin(PI*a)*.95;
            if(ash&&i%3){diamond(x,px,py,3+7*z,'#341f2d');return}
            if(z>.5)glow(x,px,py,20*z,ash?'#ff2325a0':'#ff6e16ae');
            const dx=arc?(i%2?4:-4):ash?2:-3;
            line(x,px,py,px+dx,py+(arc?cos(PI*a):ash?-1:1)*(4+11*z),ash?'#ff5034':'#ffce63',1+2*z);
          });break;
        case 'blossom':
        case 'confetti':
          motes(count,(i,u,v,z)=>{
            const paper=kind==='confetti',a=frac(v+t*(paper?.126:.068)*(1+z));
            const px=w*frac(u-.11*a)+15*sin(t*2+i),py=a*918-9;
            x.globalAlpha=.92*sin(PI*a);
            x.save();x.translate(px,py);x.rotate(i+2.4*t);
            x.scale(1,.56+.43*sin(t*4+i));
            if(paper){
              x.fillStyle=i%3===1?'#ffe29b':i%3?'#fff8ee':'#f25358';
              x.fillRect(-4,-6,6,12);
            }else{
              x.fillStyle=i%3?'#ffd2f1':'#d89af9';
              x.beginPath();x.ellipse(0,0,4+z*6,3+z*2,0,0,TAU);x.fill();
            }
            x.restore();
          });break;
        case 'foxfire':
          x.globalCompositeOperation='lighter';
          motes(count*.35,(i,u,v,z)=>{
            const a=frac(u+t*.06),px=w*v+26*sin(i+t),py=665-557*a;
            x.globalAlpha=.79*sin(PI*a);
            glow(x,px,py,18+z*34,'#0aff999f');
            circle(x,px,py,2+4*z,'#70ffcd');
            line(x,px,py,px+4*sin(i+t*6),py-14*z,'#98ffc7',2.2);
          });break;
        case 'mirror':
          motes(count*.6,(i,u,v,z)=>{
            const a=frac(t*.46+z),px=u*w;
            x.globalAlpha=.53*sin(PI*a);
            diamond(x,px,50+v*296,3+4*z,'#f1e4ff');
            x.globalAlpha=.47*(1-a);
            x.beginPath();x.ellipse(px,815-v*357,56*a,8*a,0,0,TAU);
            x.lineWidth=1.6;x.strokeStyle='#cab9ff';x.stroke();
          });break;
        case 'paper':
          motes(15,(i,u,v,z)=>{
            const px=frac(u-t*(.063+z*.069))*w,py=80+235*v+31*sin(i+t*2),l=10+z*16;
            x.save();x.translate(px,py);x.scale(l,l);
            for(const s of [-1,1]){
              x.beginPath();x.moveTo(-1,0);x.lineTo(-.12,.19);x.lineTo(.26*s,-.45+sin(t*4+i)*.63);
              x.lineTo(.34,.06);x.lineTo(1,-.22);x.lineTo(0,.39);x.closePath();
              x.fillStyle=s<0?'#ffdaf9':'#fff9e8';x.fill();
            }
            x.restore();
          });
          glints('#ffb5e3',-.052);break;
        case 'eclipse':{
          // Track the painted moon as the camera pushes in. The shadow
          // reaches totality when the Lady of the Eclipse takes the stage.
          const progress=clip(this.b/this.run.bossAt);
          const {width,sky}=this.moon;
          x.save();
          x.translate(c+width*.004,416-sky*.53);
          x.scale(width*.167,sky*.454);
          x.beginPath();x.arc(0,0,1,0,TAU);x.clip();
          const shadow=fade(x,0,.04,0,.57,'#151029eb','#28193900');
          circle(x,(1-progress)*1.98,0,.971,shadow);
          x.restore();
          x.globalCompositeOperation='lighter';glints('#f7c3ff',-.01);
          break;
        }
      }
      x.restore();
    }
    weather(){
      const x=this.x,w=this.w,r=this.run,scene=r.chapter.scene;
      const t=this.b*60/r.bpm,count=this.mobile?42:86;
      if(r.chapter.weather)return this.atmosphere(r.chapter.weather,t,count);
      if(scene==='rain'){
        x.save();
        for(let i=0;i<count*3;i++){
          const v=rand(i*41),f=frac(rand(i*363)+t*(.94+.78*v));
          const px=frac(rand(i+667)-f*.09)*w,py=f*980-60;
          x.globalAlpha=.12+.22*v;
          const len=11+20*v;
          line(x,px,py,px-4,py+len,'#baefff',.65+v);
          if(i%3||py<410)continue;
          const a=frac(v*71+t*2.5);
          x.globalAlpha=(1-a)*.39;
          x.beginPath();x.ellipse(w*rand(i+55),455+v*340,23*a,4*a,0,0,TAU);
          x.strokeStyle='#a4ebed';x.lineWidth=1.6;x.stroke();
        }
        x.restore();
      }else if(scene==='fire'){
        x.save();x.globalCompositeOperation='lighter';
        for(let i=0;i<count*1.7;i++){
          const v=rand(i+3),s=frac(i*.37+t*(.086+.18*v));
          const px=frac(rand(i+7)+s*.08)*w+16*cos(i+t*1.6);
          const py=(1-s)*850;
          x.globalAlpha=.6*sin(PI*s);
          if(v>.66)glow(x,px,py,12*v,'#ff3400a0');
          line(x,px,py,px+v*3,py-v*v*9,'#ff9d3b',1+2*v);
        }
        x.restore();
      }else{
        petals(x,w,t,count,scene==='snow'?1:scene==='abyss'||scene==='city'?2:0);
        if(scene!=='city'||!this.config.flash)return;
        x.save();x.globalCompositeOperation='lighter';
        for(let i=0;i<3;i++){
          const age=frac((this.b+i*3)/11),cycle=floor((this.b+i*3)/11);
          if(age>.48)continue;
          const u=age/.48,cx=(i+.27+.5*rand(cycle+i))*w/3,cy=60+rand(cycle-2*i)*158;
          const col=['#f69ca5','#57daca','#fabc5e'][i];
          x.globalAlpha=.67*(1-u);
          for(let k=0;k<44;k++){
            const angle=k*TAU/44,l=(1-(1-u)**3)*(40+64*rand(k));
            const px=cx+cos(angle)*l,py=cy+sin(angle)*l+u*u*63;
            line(x,px,py,px-cos(angle)*7,py-sin(angle)*7,col,2);
          }
        }
        x.restore();
      }
    }

    handle(beat){
      const r=this.run;
      for(const e of r.events.splice(0)){

        if(e.type==='ignite'){
          Sound.play('ignite',e.combo/comboStep);
          this.ignition=e;
        }
        if(e.type==='boss')Sound.play('boss');
        if(e.type==='swing'){
          Sound.play(e.special?specials[e.special].name.toLowerCase():['slash','heavy','dash'][e.move],r.index);
          this.action=e;
        }
        if(e.type==='cut'){
          this.action=this.judgement=e;
          e.move=e.note.move;
          if(e.quality==='miss'){
            Sound.play(e.blocked?'parry':'hurt');
          }else{
            const fx=e.special?e.form:e.form==='kick'?'kick':
              e.note.part===1?'quick':e.form==='thrust'?'thrust':['slash','heavy','parry'][e.move];
            Sound.play(fx,r.index);
            if(e.twin)Sound.play('twin',r.index);
            else if(e.chain)Sound.play('dash',r.index);
          }
          if(r.end==='defeat')Sound.play('over');
          const buildup=e.combo%comboStep;
          if(buildup&&e.quality!=='miss'&&(buildup>=7||e.quality==='perfect'))Sound.play('spark',Math.ceil(buildup/2));
          if(r.end==='victory'||r.end==='rest'&&e.note.boss)Sound.play('ultimate');
        }
        this.effects.push(e);
      }
      for(const e of this.effects){
        if(e.special==='X'&&e.quality!=='miss'&&!e.landed&&beat-e.at>1.12){
          e.landed=true;Sound.play('land');
        }
        if(e.type==='cut'&&!e.sounded&&beat-e.at>this.impactTime(e)){
          e.sounded=true;
          if(e.quality!=='miss'){
            if(e.special==='B')Sound.play('shatter');
            if(!e.special&&(e.note.part!==1||this.isFinalCut(e)))Sound.play(e.chain||e.note.boss?'kill':'hit');
          }
          if(this.config.shake&&this.touch&&navigator.vibrate&&document.visibilityState==='visible'){
            navigator.vibrate(e.move===2?[13,25,10]:e.chain?28:15);
          }
        }
      }
      this.effects=this.effects.filter(e=>beat-e.at<3.5);
      const step=floor(beat*2);
      if(this.step!==step&&!r.end){
        this.step=step;
        if(!this.action||beat-this.action.at>1.1)Sound.play('step',step);
      }
    }
    isFinalCut(e){
      return this.run.end&&this.run.end!=='defeat'&&e===this.judgement;
    }
    moveDuration(e){
      if(e?.special)return 1.28;
      if(e?.note?.part===1)return .49;
      if(e?.chain)return 1.2;
      return 1.02;
    }
    impactTime(e){
      if(e.quality==='miss')return 0;
      if(e.special)return {X:1.12,S:.46,B:.23}[e.special];
      if(e.note?.part===1)return .096;
      if(this.isFinalCut(e)){
        // Match the contact cel in Fighters.draw, including longer finishers.
        const phase=({slash:.24,heavy:.44,guard:.5,spin:.24,cleave:.28,reverse:.36,
          thrust:.29,riposte:.29,kick:.22,vault:.38})[e.form];
        if(phase)return phase*this.moveDuration(e);
      }
      return ({kick:.24,quick:.1,thrust:.3,riposte:.35,reverse:.34,cleave:.3,vault:.39,spin:.22,heavy:.4,guard:.39})[e.form]||.21;
    }
    sinceImpact(e,age){
      // The sword slows for the follow-through. Let the sparks and opponent
      // keep moving so the flash clears while the attack is still visible.
      if(this.exit&&this.isFinalCut(e)&&!e.special&&e.quality!=='miss'){
        return (this.exit.elapsed-this.exit.contact)*1.8;
      }
      return age-this.impactTime(e);
    }
    finishFrame(timestamp,beat){
      const r=this.run;
      if(r.end==='defeat'){
        this.handle(beat);
        this.draw(beat);
        return (beat-r.endAt)*60/r.bpm>=r.exitSeconds;
      }
      if(!this.exit){
        // Start the exit on the last strike, even after a late frame.
        this.handle(r.endAt);
        const last=this.judgement;
        this.exit=new Yoribane.ChapterExit(r,last,this.moveDuration(last),this.impactTime(last));
      }
      const visualBeat=this.exit.step(timestamp);
      this.handle(visualBeat);
      this.draw(visualBeat);
      return this.exit.done;
    }
    draw(beat){
      const x=this.x,c=this.canvas,r=this.run;
      const oldWidth=this.w,w=this.w=fit(c),center=w/2;
      if(oldWidth!==w&&this.heroX!=null){
        // The foot position and the start of a lunge are in stage coordinates.
        // Rotate the phone mid-stroke without sending either off the road.
        const ratio=min(1,w/590)/min(1,oldWidth/590);
        const reposition=px=>center+max(-w*.36,min(w*.36,(px-oldWidth/2)*ratio));
        this.heroX=reposition(this.heroX);
        if(this.action?.origin!=null)this.action.origin=reposition(this.action.origin);
      }
      this.mobile=w<920;
      this.mid=center;
      this.scale=min(1,w/590);
      const elapsed=(beat-r.endAt)*60/r.bpm;
      const falling=r.end==='defeat';
      if(falling){
        this.fallTime=elapsed;
        // Decelerate the world around the last hit. The falling keepsake uses real time.
        beat=r.endAt+(.72*(1-Math.exp(-elapsed*1.7))+.085*elapsed)*r.bpm/60;
      }
      const action=this.action,dt=this.judgement?this.sinceImpact(this.judgement,beat-this.judgement.at):100;
      const shake=this.config.shake&&!this.reduce&&dt>=0?max(0,1-dt*2.6)*(action?.chain?12:7):0;
      const pulse=this.pulse=1-smooth(frac(beat)*3);
      const t=this.b=beat;
      x.setTransform(c.height/900,0,0,c.height/900,0,0);
      x.save();
      x.translate(center+shake*sin(beat*54),475+shake*sin(beat*62));
      const zoom=1.021+(this.config.shake?.002*pulse+shake*.003:0);
      x.scale(zoom,zoom);x.translate(-center,-475);
      this.road();
      this.weather();
      if(falling){
        x.save();
        x.globalAlpha=smooth(elapsed/1.27);
        x.globalCompositeOperation='saturation';x.fillStyle='#777';x.fillRect(0,0,w,900);
        x.globalCompositeOperation='source-over';x.fillStyle='#1904138c';x.fillRect(0,0,w,900);
        x.restore();
      }
      if(!falling&&this.ignition&&r.combo>=this.ignition.combo)this.summon();
      this.actors();
      x.restore();
      if(this.judgement?.quality==='miss'&&!this.judgement.blocked&&this.config.flash&&dt<.84){
        x.globalAlpha=1-clip(dt/.84);
        x.fillStyle=fade(x,0,0,0,450,'#ff2318ae','#ff201000');x.fillRect(0,0,w,450);
        x.fillStyle=fade(x,0,900,0,480,'#e92e18ae','#e92e1800');x.fillRect(0,480,w,420);x.globalAlpha=1;
      }
      if(falling)this.defeatScene(elapsed);
      else if(this.exit){
        const fadeOut=smooth((this.exit.elapsed/this.exit.recovery-.62)/.38);
        if(fadeOut<1){
          x.save();x.globalAlpha=1-fadeOut;
          this.hud();
          x.restore();
        }
        if(this.exit.departure>0)this.exitShot(this.exit.departure);
      }
      else{
        this.hud();
        this.guidance();
        this.banners();
      }
      this.lastBeat=t;
    }
    defeatScene(t){
      const x=this.x,w=this.w,c=this.mid,ground=this.ground;
      const {hero}=this.run,accent=this.emblem.color,light=this.emblem.light;
      const less=this.reduce,fall=clip((t-.57)/1.09),rest=clip((t-1.66)/.46);
      const focus=smooth((t-.2)/1.75);
      const size=126*this.scale,dx=min(w*.19,183);
      const tokenX=c+dx*(less?.94:mix(-.2,1,fall)+rest*.23);
      const floorY=ground+22;
      const tokenY=less?floorY:mix(ground-135*this.scale,floorY,fall)-sin(PI*fall)*143*this.scale-sin(PI*rest)*31*this.scale;
      const crack=clip(t/.48);
      x.save();
      // Fast blade of light on contact, then the last drifting sparks.
      if(crack<1&&!less&&this.config.flash){
        x.save();x.translate(c,ground-124*this.scale);x.rotate(-.43);
        x.globalAlpha=(1-crack)**2;
        const len=w*min(1,t*11);
        x.fillStyle='#c31e10';x.fillRect(-len,-11,len*2,22);
        x.fillStyle='#ffefe3';x.fillRect(-len,-3,len*2,6);
        x.restore();
      }
      const edge=x.createRadialGradient(c,ground-142,100,c,ground-142,max(w*.62,560));
      edge.addColorStop(0,'#12000900');edge.addColorStop(.72,'#13020bac');edge.addColorStop(1,'#08030cfa');
      x.fillStyle=edge;x.fillRect(0,0,w,900);
      x.globalAlpha=focus*.85;
      x.fillStyle=fade(x,0,0,0,ground-160,'#08030c','#17051000');
      x.fillRect(0,0,w,ground);
      x.globalAlpha=1;
      if(!less)for(let i=0;i<26;i++){
        const p=frac(rand(i*13)+t*.21);
        const xx=c+(rand(i*91+1)-.5)*w+35*sin(t+i);
        const yy=ground+44-p*545;
        x.globalAlpha=sin(PI*p)*.9;
        diamond(x,xx,yy,2+6*rand(i+1),i%4?accent:light);
      }
      if(t>.57){
        x.save();
        x.globalAlpha=smooth((t-.57)/.32);
        this.shadow(tokenX,floorY+size*.26,size,.9);
        x.translate(tokenX,tokenY);
        const angle=[1.24,1.34,-.64,.38,.55][hero];
        x.rotate(less?angle:mix(-.38,angle,fall)+sin(rest*PI)*.54);
        x.shadowColor=light;x.shadowBlur=9;
        if(hero===skyHero){
          x.drawImage(this.tiles,...this.props.ward,-size*.43,-size*.62,size*.86,size*.86);
        }else if(hero){
          const sheet=art.keepsakes,unit=sheet.width/3;
          x.drawImage(sheet,(hero-1)*unit,0,unit,unit,-size*.5,-size*.66,size,size);
        }else x.drawImage(art.fallen,-size*.417,-size*.69,size*.834,size);
        x.restore();
      }
      for(const [i,at] of [1.66,2.12].entries()){
        const u=clip((t-at)/1.04);
        if(u===0)continue;
        if(!this.fallNotes[i]){Sound.play('drop',hero*2+i);this.fallNotes[i]=true}
        if(less||u===1)continue;
        x.save();x.globalAlpha=(1-u)**2;x.translate(c+dx*(1+i*.23),floorY+size*.26);
        x.scale(1,.19);circle(x,0,0,(i?112:208)*u,light,4*(1-u));x.restore();
      }
      const bar=smooth(t/.65)*79;
      x.globalAlpha=1;x.fillStyle='#07030a';x.fillRect(0,0,w,bar);x.fillRect(0,900-bar,w,bar);
      x.globalAlpha=smooth((t-1.47)/.74);
      const y=less?228:240-16*focus;
      x.shadowBlur=10;x.shadowColor='#050007';
      label(x,this.run.chapter.name,c,y-49,15,'#f0b682','center',3);
      text(x,['The bell falls silent','Lost to the tide','The forge goes dark','The curtain falls','The last star fades'][this.run.hero],c,y,min(66,w/10.2),paper);
      const l=min(w*.26,265)*smooth((t-1.6)/.64);
      for(const dir of [-1,1])line(x,c+dir*18,y+55,c+dir*l,y+55,accent,1.6);
      diamond(x,c,y+55,14,accent);
      if(t>3.48){
        x.shadowBlur=0;
        x.globalAlpha=smooth((t-3.48)/.96);x.fillStyle='#08070d';x.fillRect(0,0,w,900);
      }
      x.restore();
    }
    exitShot(u){
      const x=this.x,r=this.run,c=this.mid,w=this.w;
      if(!this.exitBell&&u>.12){
        this.exitBell=true;
        Sound.play('clear');
      }
      x.save();
      // The camera holds as the warrior runs on toward the next gate.
      const bars=91*smooth(u*3.5);
      x.fillStyle='#09070d';
      x.fillRect(0,0,w,bars);x.fillRect(0,900-bars,w,bars);
      if(u>.13){
        x.globalAlpha=smooth((u-.13)*4.4);
        const y=239;
        x.fillStyle=fade(x,0,103,0,y,ink+'00',ink+'ce');x.fillRect(0,103,w,y-103);
        x.fillStyle=fade(x,0,y,0,377,ink+'ce',ink+'00');x.fillRect(0,y,w,377-y);
        x.shadowColor=ink;x.shadowBlur=11;
        label(x,r.cleared?r.campaign.name:'Chapter '+['I','II','III','IV','V','VI'][r.level],c,y-45,15,gold,'center',3);
        const message=r.cleared?r.campaign.victory:r.checkpointEarned?'Checkpoint saved':'Chapter clear';
        text(x,message,c,y+3,min(this.mobile?39:66,w/(r.checkpointEarned?10.8:7)),paper);
        const len=min(w*.31,290)*smooth((u-.14)*3.5);
        for(const d of [-1,1])line(x,c+d*18,y+55,c+d*len,y+55,gold,1.4);
        diamond(x,c,y+55,14,gold);
        x.globalCompositeOperation='lighter';
        for(let i=0;i<40;i++){
          const age=frac(u*1.6+rand(i));
          x.globalAlpha=sin(PI*age)*sin(PI*u)*.7;
          const xx=c+(rand(i+1)-.5)*w*.91+sin(6*age+i)*22;
          const yy=790-480*age;
          glow(x,xx,yy,11+rand(i+2)*14,'#ff8c22ad');
          diamond(x,xx,yy,5,gold);
        }
        x.globalCompositeOperation='source-over';
      }
      x.globalAlpha=smooth((u-.66)/.34);x.fillStyle='#08070d';x.fillRect(0,0,w,900);
      x.restore();
    }
    get riteAge(){return this.ignition?(this.b-this.ignition.at)*60/this.run.bpm:100}
    summon(){
      const n=this.ignition.combo/comboStep,hero=this.run.hero;
      const u=clip(this.riteAge/(n%5===0?1.56:1.18));
      if(!u||u===1)return;
      const x=this.x,{color,light}=this.emblem;
      const quiet=this.reduce||!this.config.flash;
      const p=quiet?.62:1-(1-u)**3,fadeIn=smooth(u/.18)*smooth((1-u)/.45);
      const size=min(this.w*.87,this.mobile?396:550);
      const y=this.mobile?445:443;
      const radius=size*(.23+.36*p),tier=n%10;
      const angle=(n%5)*PI/5+Math.floor(n/10)*.34;
      x.save();x.translate(this.mid,y);
      x.globalAlpha=fadeIn*(quiet?.45:1);
      const {sprite,aura}=guardians[hero];
      x.drawImage(aura,-size*.95,-size*.95,size*1.9,size*1.9);
      if(!quiet){
        x.save();x.globalCompositeOperation='lighter';
        if(hero===skyHero){
          x.rotate(angle-u*.74);
          const points=6+(tier%5)*2;
          for(let i=0;i<points;i++){
            x.rotate(TAU/points);
            const len=radius*(i%2?.78:1.18);
            lightning(x,0,0,len,0,radius*.33,i*24+floor(u*7),tier%2?1.75:2.5);
            diamond(x,len,0,7+9*(1-u),light);
          }
          for(let k=0;k<3;k++){
            x.rotate(PI/3);
            x.beginPath();x.ellipse(0,0,radius,radius*(.38+.08*sin(tier+u*4)),0,0,TAU);
            x.strokeStyle=k%2?color:light;x.lineWidth=(1-u)*4+.4;x.stroke();
          }
        }else if([4,6,8,9].includes(tier)){
          this.flourish(hero,tier,radius,u,p,fadeIn);
        }else if(hero===0){
          // Ren fans out flaming pinions, then sweeps them into a rising sun.
          x.rotate((tier%2?-.15:.22)+.06*sin(u*PI));
          for(const d of [-1,1]){
            x.save();x.scale(d,1);
            const count=5+n%5;
            for(let k=0;k<count;k++){
              const a=k/(count-1),length=radius*(.84+.36*sin(PI*a));
              x.save();x.rotate(-1.08+a*1.56+u*.29);
              x.fillStyle=k%3?color:light;
              x.globalAlpha=fadeIn*(.26+.51*a);
              x.beginPath();x.moveTo(0,0);
              x.quadraticCurveTo(length*.62,length*.3,length,-length*(.1+u*.3));
              x.quadraticCurveTo(length*.64,length*.07,0,0);x.fill();
              x.restore();
            }
            x.restore();
          }
          if(tier===3||tier===7||tier===0)circle(x,0,0,radius*.9,light,4);
        }else if(hero===1){
          // Yuki's frozen wheel grows a branching lattice of ice.
          x.rotate(angle+(n%2?u:-u)*.62);
          const spokes=6+2*(tier%4);
          for(let j=0;j<spokes;j++){
            x.rotate(TAU/spokes);
            line(x,0,0,0,-radius,light,2.6);
            for(const d of [-1,1]){
              line(x,0,-radius*.47,d*radius*.18,-radius*.67,color,5);
              line(x,0,-radius*.71,d*radius*.13,-radius*.84,light,2);
            }
            diamond(x,0,-radius*.93,size*.026,light);
          }
          circle(x,0,0,radius*.65,color,1.8);
          if(n%2)circle(x,0,0,radius*.7,light,1);
        }else if(hero===2){
          // Daigo fractures the ground and pulls stone spires out of the cracks.
          x.translate(0,size*.43);
          for(const d of [-1,1]){
            for(let k=0;k<5+n%4;k++){
              const f=k/(5+n%4),dx=d*radius*(.19+f*.82);
              const high=radius*(.65+.99*rand(k+n));
              x.save();x.translate(dx,0);x.rotate(d*(.1+f*.36));
              x.globalAlpha=fadeIn*.81;
              x.beginPath();x.moveTo(-size*.07,0);x.lineTo(-size*.05,-high*.76);
              x.lineTo(0,-high);x.lineTo(size*.052,-high*.68);x.lineTo(size*.08,0);
              x.fillStyle=fade(x,0,0,0,-high,'#70310d00',color);x.fill();
              line(x,0,-high,-size*.05,-high*.76,light,3);
              x.restore();
            }
          }
          x.scale(1,.19);
          circle(x,0,0,radius*1.53,light,9);
        }else{
          // Aya weaves strips of moonlight into a rotating orchid.
          x.rotate(angle-u*1.3);
          const count=5+tier%5;
          for(let j=0;j<count;j++){
            x.rotate(TAU/count);
            x.beginPath();x.moveTo(0,0);
            x.bezierCurveTo(-radius*.74,-radius*.26,radius*.11,-radius*.74,0,-radius);
            x.bezierCurveTo(radius*.34,-radius*.8,radius*.24,-radius*.48,0,0);
            x.strokeStyle=light;x.lineWidth=1.65;x.stroke();
            x.fillStyle=fade(x,0,0,0,-radius,color+'0a',color+'ae');x.fill();
            diamond(x,0,-radius,size*.03,light);
          }
        }
        x.restore();
      }
      // Summon at ten, then every fifty. Keep the spirit behind enemies and
      // input rings, with a restrained fade for reduced motion.
      if(n===1||n%5===0){
        const scale=size*(n%10===0?1.21:n===1?.92:1.06);
        x.save();x.globalAlpha=fadeIn*(quiet?.4:.89);
        x.translate(0,quiet?0:mix(size*.17,-size*.035,p));
        const pad=scale*32/704;
        x.drawImage(sprite,-scale*.5-pad,-scale*.56-pad,scale+2*pad,scale+2*pad);
        x.restore();
      }
      if(!quiet){
        x.globalCompositeOperation='lighter';
        for(let i=0;i<38;i++){
          const a=TAU*rand(i+1)+angle,mag=radius*(.6+rand(i+19)*.72);
          const px=cos(a)*mag,py=sin(a)*mag;
          x.globalAlpha=fadeIn*(.28+.69*rand(i));
          if(hero===1||hero===3)diamond(x,px,py,2+rand(i)*7,light);
          else line(x,px,py,px+cos(a)*18,py+sin(a)*18,i%2?light:color,hero===2?4:2);
        }
      }
      x.restore();
    }
    // These milestones break up the radial patterns between big summons.
    // The origin is the centre of the arena, underneath the fighters and cues.
    flourish(hero,tier,radius,u,p,opacity){
      const x=this.x,{color,light}=this.emblem;
      const r=radius;
      if(hero===0){
        // Long brush strokes fall as embers, streak sideways and rise as wings.
        x.rotate(({4:.39,6:1.08,8:1.75,9:PI})[tier]);
        const count=tier===6?7:17;
        for(let i=0;i<count;i++){
          const t=frac(u*1.3+rand(i)),dx=(i/(count-1)-.5)*r*2.25;
          const len=(tier===6?1:.55)*r*(.6+.6*rand(i+1));
          x.save();x.translate(dx,(t*2.45-1)*r);
          x.rotate(tier===9?dx/r*.85:.24*sin(i+u*5));
          x.globalAlpha=opacity*sin(t*PI);
          x.fillStyle=fade(x,0,0,0,-len,light,color+'22');
          x.beginPath();x.moveTo(0,0);
          x.quadraticCurveTo(-len*.16,-len*.34,0,-len);
          x.quadraticCurveTo(len*.035,-len*.32,0,0);
          x.fill();line(x,0,0,-len*.018,-len*.23,light,3);x.restore();
        }
      }else if(hero===1){
        // Faceted ice lances, forming a crown or sweeping down like hail.
        for(let j=-6;j<=6;j++){
          const high=tier===8||tier===9;
          const t=high?p:frac(u+rand(j));
          const h=r*(.42+.75*rand(j+tier))*t;
          x.save();
          if(high){
            x.rotate(j*(tier===8?.22:.47)+sin(PI*u)*.19);
            x.translate(0,-r*.19);
          }else{
            x.rotate(tier===4?1.1:2.86);
            x.translate(j*r*.19,(1-t*2.3)*r);
          }
          x.globalAlpha=opacity*(high?.82:sin(t*PI));
          x.fillStyle=fade(x,0,-h,0,0,light,color+'17');
          x.beginPath();x.moveTo(0,-h);x.lineTo(r*.063,-h*.31);
          x.lineTo(0,0);x.lineTo(-r*.06,-h*.28);x.closePath();x.fill();
          line(x,0,-h,0,-h*.21,light,2);
          line(x,0,-h,-r*.06,-h*.28,color,3);
          x.restore();
        }
      }else if(hero===2){
        // The tiger tears open the air in sets of three claw marks.
        const sets=tier===9?2:1;
        for(let d=0;d<sets;d++){
          x.save();x.rotate((d?-1:1)*({4:1.35,6:-.43,8:.22,9:.75})[tier]);
          for(let i=-1;i<=1;i++){
            const t=smooth((u-.06*(i+1)-d*.12)/.34);
            const a=(i*.31+.04)*r,base=(-1+2*t)*r;
            x.beginPath();x.moveTo(a,-r);
            x.quadraticCurveTo(a-r*.4,-r*.42,a+r*.19,base);
            x.quadraticCurveTo(a-r*.05,-r*.42,a,-r);
            x.fillStyle=fade(x,0,-r,0,r,color+'11',light);
            if(t>0){x.fill();x.strokeStyle=light;x.lineWidth=2.5;x.stroke()}
          }
          x.restore();
        }
      }else{
        // Pairs of luminous moths trace loops through the fox's tails.
        const count=tier===6?6:12;
        for(let i=0;i<count;i++){
          const a=i*TAU/count+u*(tier===4?-2:2);
          const dist=r*(.9+.15*sin(a*3)),px=cos(a)*dist;
          const py=tier===6?sin(a*2)*dist*.72:sin(a)*dist;
          x.save();x.translate(px,py);x.rotate(a+(tier===8?PI:0));
          const h=r*(tier===6?.27:.18);
          x.scale(.28+.72*Math.abs(cos(13*u+i)),1);
          for(const d of [-1,1]){
            x.beginPath();x.moveTo(0,0);
            x.bezierCurveTo(.27*h*d,-h,1.7*h*d,-h,.53*h*d,0);
            x.bezierCurveTo(h*d,.65*h,.2*h*d,.93*h,0,0);
            x.fillStyle=i%2?color:light;x.fill();
            x.strokeStyle=light;x.lineWidth=1.65;x.stroke();
          }
          x.restore();
        }
      }
    }
    fireTrail(px,py,h){
      const x=this.x,r=this.run,{color,light}=this.emblem;
      const buildup=(r.combo%comboStep)/comboStep;
      const charge=r.combo<comboStep?buildup*.55:.67+.33*buildup;
      x.save();x.globalCompositeOperation='lighter';
      x.globalAlpha=charge;
      glow(x,px,py-h*.42,h*(.51+this.pulse*.06),color+'66');
      const quiet=this.reduce||!this.config.flash;
      const amount=quiet?3:round(5+15*buildup+(r.combo>=20?5:0));
      for(let i=0;i<amount;i++){
        const t=frac(this.b*.67+rand(i+5));
        const dx=(rand(i+1)-.5)*h*(.48+t*.55),dy=-h*(.1+.96*t);
        x.globalAlpha=(1-t)*charge;
        if(r.ultra&&i<3&&!quiet)lightning(x,px+dx,py+dy,px+dx*.5,py-h*.4,h*.13,i+floor(this.b*4),1.25);
        else if(r.hero===1)diamond(x,px+dx,py+dy,3+5*rand(i),light);
        else if(r.hero===2)line(x,px+dx,py+dy,px+dx+6,py+dy+9,light,3.5);
        else if(r.hero===3)circle(x,px+dx+cos(t*6+i)*21,py+dy,2+rand(i)*3,light,1.5);
        else line(x,px+dx,py+dy,px+dx-7*cos(i+t*5),py+dy+6+h*.08*t,i%3?color:light,1+i%3);
      }
      x.restore();
    }
    fireMeter(x){
      const r=this.run,{color,light,names}=this.emblem;
      const count=r.combo?1+(r.combo-1)%comboStep:0;
      x.save();x.translate(122,94);
      if(this.mobile)x.scale(.94,.94);
      for(let i=0;i<comboStep;i++){
        const on=i<count,p=i*14+6;
        diamond(x,p,0,9,on?light:'#ddc4af9a');
        diamond(x,p,0,6.5,on?color:'#1b141c');
        if(on)glow(x,p,0,11,color+'9e');
      }
      const description=r.bellfire===1?names[0]+'  '+r.combo+'/'+comboStep:
        r.guardReady?'Guard ×2':names[0]+' ×'+r.bellfire;
      label(x,description,comboStep*14+8,0,16,light,'left',1);
      x.restore();
    }
    comboBanner(){
      const r=this.run,e=this.ignition;
      if(!e||r.combo<e.combo||this.riteAge>1.37||r.end)return false;
      const x=this.x,sm=this.mobile,n=e.combo/comboStep;
      const {color,light,names}=this.emblem;
      const name=names[(n-1)%names.length];
      const caption=e.combo+' HIT COMBO'+(n===1?'  ◆  ×1.5':n===2?'  ◆  ×2':'');
      const p=this.riteAge/1.37;
      const cx=sm?this.mid:this.w*.166,cy=sm?184:208;
      const width=sm?min(this.w*.64,359):min(this.w*.31,510);
      const size=min(sm?38:52,width/(name.length*.55+1));
      x.save();
      x.globalAlpha*=smooth(p/.075)*smooth((1-p)/.26);
      x.translate(cx,cy-(this.reduce?0:p*10));
      const g=fade(x,-width*.53,0,width*.53,0,'#09061000','#09061000');
      g.addColorStop(.18,'#0a0614d1');g.addColorStop(.82,'#0a0614d1');
      x.fillStyle=g;x.fillRect(-width*.53,-size*1.28,width*1.06,size*2.18);
      x.shadowColor=color;x.shadowOffsetY=2;
      label(x,caption,0,-size*.77,min(sm?13:17,width/19),light,'center',1.35);
      text(x,name,0,size*.1,size,paper);
      const span=width*.4*(this.reduce?1:smooth(p*4));
      for(const d of [-1,1])line(x,0,size*.79,span*d,size*.79,light,1.45);
      diamond(x,0,size*.79,7,light);
      x.restore();
      return sm;
    }
    road(){
      const x=this.x,t=this.b,w=this.w,bg=this.bg,cx=w/2,im=this.run.level;
      const distance=clip(t/this.run.limit);
      const z=distance*.07;
      const bw=max(1530,w),bh=max(900,min(1080,bw*.56));
      const horizon=416;
      const [rows,spans]=projection[this.run.hero];
      const crop=bg.height*rows[im],y=horizon-bh*rows[im];
      const p=1+z+.0025*sin(t*PI);
      x.fillStyle=ink;x.fillRect(-20,-20,w+40,940);
      // Tile motion, surface glints and parallax all project from one vanishing point.
      if(this.run.hero){
        // Preserve the skyline while keeping each road at the same eye level.
        const sky=426*p;
        if(this.run.chapter.weather==='eclipse')this.moon={width:bw*p,sky};
        x.drawImage(bg,0,0,bg.width,crop,cx-bw*p/2,horizon-sky,bw*p,sky+1);
        x.drawImage(bg,0,crop,bg.width,bg.height-crop,cx-bw*p/2,horizon,bw*p,510*p);
      }else x.drawImage(bg,cx-bw*p/2,horizon+(y-horizon)*p,bw*p,bh*p);
      const near=900,far=horizon-3;
      const span=bw/2/spans[im];
      x.save();x.beginPath();x.moveTo(cx,far);x.lineTo(cx-(near-far)*span,near);x.lineTo(cx+(near-far)*span,near);x.closePath();x.clip();
      // Repaint the path with the original road perspective, stretched down
      // to cover the play field. Two offset scales blend as the tiles pass.
      const phase=frac(t*.25);
      for(let i=0;i<2;i++){
        const q=1+.55*(phase-i);
        x.globalAlpha=i?smooth(phase):1;
        const f=bw*max(1,q);
        x.drawImage(bg,0,crop,bg.width,bg.height-crop,cx-f/2,far,f,510*max(.98,q));
      }
      x.globalAlpha=1;
      x.fillStyle=fade(x,0,far,0,874,'#110b1700','#10091977');x.fillRect(0,far,w,500);
      for(let i=0;i<23;i++){
        const a=1/(1+(i-frac(t*1.25))*.27);
        const y=far+440*a,l=(y-far)*span;
        line(x,cx-l,y,cx+l,y,'#170d1d59',max(.5,a*2.7));
        line(x,cx-l,y+2*a,cx+l,y+2*a,'#ffe1bc45',a*1.45);
      }
      // Reflected lights and ground streaks reinforce the speed.
      for(let i=0;i<162;i++){
        const dep=frac(.064*t+rand(i+3)),progress=dep**2;
        const side=rand(i*37)-.5, y=far+progress*522;
        const xx=cx+side*progress*bw*3.1;
        const len=.005+rand(i*7)*.055;
        x.globalAlpha=clip(progress*3)*.6;
        line(x,xx,y,xx+(xx-cx)*len,y+(y-far)*len,i%5===0?this.hero.color:this.emblem.light+'4d',.5+progress*1.7);
      }
      x.restore();
      const factor=min(1,w/1250);
      for(let j=8;j>=0;j--){
        const depth=1/(1+(.9*(j-frac(t/3.5))));
        const y=far+depth*188,offset=depth*760*factor;
        const h=depth*455*factor;
        if(offset>cx+h*.27)continue;
        for(const sign of [-1,1]){
          const xx=cx+sign*offset;
          x.save();
          x.globalAlpha=clip(depth*5-.45);
          if(this.props){
            const post=this.props.post,width=h*post[2]/post[3];
            x.drawImage(this.tiles,...post,xx-width/2,y-h,width,h);
          }else x.drawImage(art.lantern,xx-h/3,y-h,h*2/3,h);
          x.globalCompositeOperation='lighter';
          x.globalAlpha*=.38+(this.config.flash?.2*this.pulse:0);
          glow(x,xx,y-h*(this.props?.lamp??.76),h*.4,this.props?this.hero.color+'b8':im===5?'#ff1f46cc':'#ff8f35a0');
          x.restore();
        }
      }
    }
    target(note,delta){
      const s=this.scale,boss=note.boss;
      const d=max(0,delta);
      const closeness=boss?max(.62,1/(1+d*.36)):1/(1+d*.405);
      const lane=boss?.72:note.lane;
      const h=[256,256,288,365,258,303,260,272,316,265,350][note.kind]*s*closeness;
      const px=this.mid+lane*min(212,this.w*.276)*closeness;
      return {px,py:420+closeness*(this.mobile?222:266),h};
    }
    shadow(px,py,h,alpha=.75){
      const x=this.x;
      x.save();x.translate(px,py);x.scale(1,.17);x.globalAlpha*=alpha;glow(x,0,0,h*.56,'#08030bff');x.restore();
    }
    obstacle(note,d,cut){
      const x=this.x,t=-d,c=this.mid,kind=note.kind;
      const depth=t<0?1/(1-t*.36):1+t*.52+t*t*.24;
      const py=415+(this.ground-415)*.71*depth;
      const width=min(785,this.w*.82)*depth;
      x.save();x.globalAlpha*=clip((8-d)/3);
      if(kind==='ward'){
        // A slash through the glowing core splits the two halves of the seal.
        const age=cut?this.b-cut.at:0;
        const split=cut&&cut.quality!=='miss'?clip((age-.22)/.85):0;
        const w=min(604,this.w*.78)*depth,h=w/2;
        const dist=(1-(1-split)**2)*w*.82;
        x.globalAlpha*=1-smooth(split);
        if(cut?.quality==='miss')x.globalAlpha*=1-smooth(t/.9);
        for(const side of [-1,1]){
          x.save();x.translate(c+side*dist,py+split*h*.21);
          x.rotate(side*split*.43);
          const [sx,sy,sw,sh]=this.props?.ward??[0,0,1774,887];
          x.drawImage(this.tiles||art.ward,sx+(side===1?sw/2:0),sy,sw/2,sh,side===1?0:-h,-h,h,h);
          x.restore();
        }
        x.globalCompositeOperation='lighter';
        glow(x,c,py-.404*h,h*(.18+.07*this.pulse),this.props?this.hero.color+'bf':'#e431ffbf');
      }else if(kind==='sweep'){
        // The blade passes just over a skidding warrior. Keep open space
        // below it so the player can see the slide and the next opponent.
        const edge=py-153*this.scale*depth-max(0,t-.64)**2*750;
        const w=width*1.06,h=w*.126;
        x.globalAlpha*=1-smooth((t-.58)/.54);
        x.translate(c+sin(t*4)*w*.053,edge-h*.5);
        x.rotate(.046*sin(t*3.1));
        for(const side of [-1,1]){
          const p=side*w*.26;
          line(x,p,0,p,-h*2.2,'#160a09',w*.011);
          for(let i=1;i<=15;i++){
            x.beginPath();x.ellipse(p,-h*i*.144,w*(i%2?.008:.004),h*.109,0,0,TAU);
            x.lineWidth=w*.003;x.strokeStyle=i%2?'#cc935e':'#814f31';x.stroke();
          }
        }
        x.drawImage(this.tiles||art.sweep,...(this.props?.sweep??[0,219,2172,274]),-w/2,-h/2,w,h);
        x.globalCompositeOperation='lighter';
        glow(x,w*(frac(this.b*.8)-.5)*.75,h*.43,h*.38,'#95faffbc');
      }else{
        const log=kind==='log',height=width/(log?7.08:5.26);
        const crop=log?[4,209,2168,306]:[8,172,2156,410];
        x.save();x.translate(c,py-3);x.scale(1,.105);
        glow(x,0,0,width*.62,'#07030afa');x.restore();
        x.drawImage(this.tiles||art[kind],...(this.props?.[kind]??crop),c-width/2,py-height,width,height);
      }
      x.restore();
      return {px:c,py};
    }
    skid(px,py,h,u){
      const x=this.x;
      x.save();x.globalCompositeOperation='lighter';
      for(let i=0;i<38;i++){
        const t=frac(u*2+rand(i));
        x.globalAlpha=sin(u*PI)*(.85-t*.74);
        const dx=(i%2?-1:1)*(t*.7+rand(i*3)*.3)*h;
        const y=py-5+24*t-sin(t*PI)*h*.14*rand(i+4);
        line(x,px+dx,y,px+dx*1.24,y+12*t,i%3?'#a3fff0':'#ffd785',1+i%3);
      }
      x.restore();
    }
    burst(age){
      const x=this.x,h=this.scale*315,u=clip((age-.2)/1.06);
      if(u===0||u===1)return;
      const p=1-(1-u)**3;
      x.save();x.translate(this.mid,this.ground-h*.67);
      x.globalCompositeOperation='lighter';x.globalAlpha=1-u;
      if(this.config.flash)glow(x,0,0,h*.82*p,'#ac35ff9a');
      for(let i=0;i<2;i++){
        circle(x,0,0,h*p*(i?1:.87),i?'#d590ff':paper,(1-u)*(i?9:4));
        x.save();x.rotate(.8+PI*i*.5);x.scale(1,.045);
        glow(x,0,0,h*(.45+p),'#ed9dff');x.restore();
      }
      for(let i=0;i<39;i++){
        const theta=i*2.4,rad=h*p*(.45+.92*rand(i+6));
        x.save();x.translate(cos(theta)*rad,sin(theta)*rad+u*u*96);
        x.rotate(theta+u*6);
        const l=h*(.045+.08*rand(i+1));
        x.fillStyle=i%3?'#ee96ff':paper;
        x.beginPath();x.moveTo(-l,0);x.lineTo(l*.62,-l*.24);x.lineTo(l,.12*l);x.fill();x.restore();
      }
      x.restore();
    }
    rival(note,d,pose,progress,px,py,h){
      const x=this.x,side=Math.sign(note.lane),id=note.kind;
      const entry=clip((2.7-d)/2.7),s=sin(entry*PI);
      if(id===10){
        // Each orbiting light represents one remaining strike.
        x.save();x.globalCompositeOperation='lighter';
        const radius=h*.46;
        for(let i=0;i<this.run.bossHP;i++){
          const a=TAU*i/this.run.boss.hp+this.b*.26;
          const xx=px+cos(a)*radius,yy=py-h*.55+sin(a)*radius*.66;
          glow(x,xx,yy,h*.092,this.emblem.color+'d1');
          diamond(x,xx,yy,h*.036,this.emblem.light);
        }
        x.restore();
      }
      if(id===4||id===9){
        // Feint, then rush back into the attack lane.
        px+=side*h*s*(id===4?.24:-.29);
        if(d>0&&d<1.25){
          for(let i=2;i>0;i--){
            x.save();x.globalAlpha*=.19/i;
            Fighters.draw(x,false,id,px+side*i*s*h*.21,py,h,'dash',progress,side<0,this.run.hero);
            x.restore();
          }
        }
      }
      if(id===5||id===8){
        const col=this.props?(id===5?this.hero.color:this.emblem.light):id===5?'#66ffe1':'#acf4ff';
        x.save();x.translate(px,py-h*.44);
        for(let i=0;i<7;i++){
          const a=this.b*1.85+TAU*i/7;
          const dx=cos(a)*h*.44,dy=sin(a)*h*.21-h*.12;
          if(id===5)circle(x,dx,dy,h*.022,col);
          else diamond(x,dx,dy,h*.05,col);
        }
        x.restore();
      }
      if(id===6){
        py-=h*.5*s;
        if(d>1.05&&d<2.2){pose='jump';progress=.47}
        if(d<1.05&&d>0){pose='dash';progress=1-d}
      }
      if(id===7&&d>.12&&d<1.3){pose='dash';progress=clip(1-d*.72)}
      Fighters.draw(x,false,id,px,py,h,pose,progress,px<this.mid,this.run.hero);
      return {px,py,h};
    }
    jumpDust(age,px,feet){
      const x=this.x;
      x.save();
      for(let i=0;i<22;i++){
        const u=clip((age-(i%2===0?1.12:0))/.58);
        if(!u||u===1)continue;
        x.globalAlpha=.66*(1-u);
        const xx=px+(i%4<2?-1:1)*(32+(33+rand(i)*91)*u)*this.scale;
        const yy=feet-62*rand(i+2)*sin(PI*u);
        line(x,xx,yy,xx+(xx-px)*.14,yy+4,'#ffe8cb',3);
      }
      x.restore();
    }

    actors(){
      const r=this.run,b=this.b,x=this.x;
      const n=r.next;
      const j=this.judgement;
      const bossMode=b>=r.bossAt-7;
      const last=this.action,age=last?b-last.at:100;
      const miss=last?.quality==='miss'&&!last?.blocked;
      let focus=null;
      const visible=r.notes.slice(r.index,r.index+7).filter(e=>e.at-b<10);
      if(bossMode&&n?.boss&&!visible.length)visible.push(n);
      if(!r.end){
        for(let k=visible.length-1;k>=0;k--){
          const note=visible[k],d=note.at-b;
          if(k&&(note.boss||note.part===2))continue;
          if(note.special){
            const obstacle=this.obstacle(note,d);
            if(!k)focus={...obstacle,note,d};
            continue;
          }
          const {px,py,h}=this.target(note,note.part===2?0:d);
          let pose=d>1.05?'run':d>0?'windup':'slash';
          let progress=pose==='run'?frac(b*1.13+k*.4):pose==='windup'?clip(1-d/1.05):clip(.22-d*1.45);
          if(note.boss&&d>1.6){pose='idle';progress=frac(b*.3)}
          if(note.boss&&j?.note.boss&&b-j.at<.86&&j.quality!=='miss'){
            pose='hurt';progress=clip((b-j.at)/.86);
          }
          x.save();
          x.globalAlpha=note.boss?clip((b-r.bossAt+7)/2):clip((10-d)/3);
          this.shadow(px,py,h);
          // A follow-up is the same fighter reeling from the first strike.
          if(note.part===2&&j?.note.part===1){
            pose=j.quality==='miss'?'slash':'guard';
            progress=clip((b-j.at)*.83);
          }
          const pos=this.rival(note,note.part===2?0:d,pose,progress,px,py,h);
          x.restore();
          if(k===0)focus={...pos,note,d};
        }
      }
      for(const e of this.effects){
        if(e.type!=='cut')continue;
        const age=b-e.at,ms=e.quality==='miss';
        if(e.special){
          if(e.special==='B'||b-e.note.at<.46){
            if(age<1.6)this.obstacle(e.note,e.note.at-b,e);
          }
          continue;
        }
        if(e.note.part===1&&!(e.note.boss&&!r.bossHP&&e===j))continue;
        const dt=this.sinceImpact(e,age);
        if(dt>1.35||e.note.boss&&(r.bossHP||e!==j))continue;
        const {px,py,h}=this.target(e.note,0);
        const dr=clip(dt/1.29);
        const dir=Math.sign(px-this.mid),fx=px+dir*(ms?230:144)*dr,fy=py+(ms?220:-53)*dr;
        x.save();
        x.globalAlpha=1-smooth((dr-.22)/.78);
        this.shadow(fx,fy,h);
        const size=h*(1+(ms?.31:-.25)*dr),pose=dt<0||ms?'slash':'dead',phase=dt<0||ms?clip(.39+age):dr;
        Fighters.draw(x,false,e.note.kind,fx,fy,size,pose,phase,dir<0,this.run.hero);
        if(!ms&&dt>0&&dt<.13&&this.config.flash){
          x.globalCompositeOperation='lighter';
          Fighters.draw(x,false,e.note.kind,fx,fy,size,pose,phase,dir<0,this.run.hero);
        }
        x.restore();
      }
      const leave=this.exit?smooth(this.exit.departure):0;
      const falling=r.end==='defeat';
      const normalH=326*this.scale*(1-.94*leave)*(falling&&!this.reduce?1+.22*smooth(this.fallTime/2.5):1);
      const jumping=last?.special==='X'&&!miss;
      const special=last?.special;
      const lastNote=special?null:last?.note;
      const target=lastNote?this.target(lastNote,0):null;
      const facing=lastNote?Math.sign(target.px-this.mid):(n?.boss?1:Math.sign(n?.lane||1));
      const feet=mix(this.ground,424,leave);
      const d0=n?.boss||!n?1:n.special==='B'||n.special==='S'?.92:Math.sign(n.lane);
      const idleX=this.mid-(falling?.58:d0)*min(128,this.w*.174)*(1-leave);
      if(this.heroX==null)this.heroX=idleX;
      const duration=this.moveDuration(last);
      const u=clip(age/duration),dash=lastNote&&!miss;
      const lunge=.52*smooth((u-.13)/.25);
      const dest=dash?target.px-facing*normalH*(.47-.22*lunge):idleX;
      let px;
      if(this.exit){
        // The last lunge leads into the road. There is no next opponent to
        // turn toward, so keep the front foot planted until the run begins.
        const origin=last.origin??this.heroX;
        const endX=dash?target.px-facing*326*this.scale*(.47-.22*lunge):special&&!miss?this.mid:origin;
        const planted=mix(origin,endX,smooth(u/.25));
        px=mix(planted,this.mid,smooth(this.exit.departure*1.65));
      }else if(dash&&u<.77)px=mix(last.origin??this.heroX,dest,smooth(u/.25));
      else if(special&&u<.81)px=mix(last.origin??this.heroX,this.mid,smooth(u/.18));
      else px=mix(this.heroX,idleX,clip((b-this.lastBeat)*3.3));
      const airborne=jumping&&u<1;
      const rise=airborne?normalH*.67*4*u*(1-u):0;
      const py=feet-rise-(dash?sin(PI*u)*57:0);
      if(last&&!('origin'in last))last.origin=this.heroX;
      this.heroX=px;
      let pose='run',prog=frac(b);
      if(falling){
        pose=this.fallTime<.45?'guard':'dead';
        prog=this.fallTime<.45?this.fallTime*.9:clip((this.fallTime-.45)/1.33);
      }
      else if(this.exit?this.exit.elapsed<this.exit.recovery:age<duration){
        pose=miss?'hurt':last.form||(special?specials[special].name.toLowerCase():['slash','heavy','guard'][last.move]);
        prog=u;
      }else if(this.exit){pose='run';prog=frac((this.exit.elapsed-this.exit.recovery)*r.bpm/60*1.15)}
      else if(r.end||bossMode){pose='idle';prog=frac(b/4)}
      const hh=normalH*(1-(dash?.066*sin(PI*u):0));
      this.shadow(px,py+rise,hh,airborne?.43:.75);
      if(jumping&&age<1.72)this.jumpDust(age,px,feet);
      if(dash&&u<.55){
        for(let k=3;k>0;k--){
          x.save();x.globalAlpha=(.3-k*.053)*(1-u/.55);
          Fighters.draw(x,true,r.hero,mix(last.origin,dest,smooth((u-k*.053)/.25)),py+8*k,hh,'dash',prog,facing>0);
          x.restore();
        }
      }
      const mirror=['guard','reverse','vault'].includes(pose)?facing<0:facing>0&&pose!=='run';
      if(pose==='slide')this.skid(px,feet,hh,u);
      if(r.combo>=5)this.fireTrail(px,py,hh);
      if(r.guardReady&&!r.end){
        x.save();
        x.globalAlpha=.37+this.pulse*.32;
        x.globalCompositeOperation='lighter';
        x.translate(px,py-hh*.46);
        const radius=hh*.55;
        for(const d of [-1,1]){
          x.beginPath();
          const start=d<0?PI:0;
          x.arc(0,0,radius,start-.56,start+.56);
          x.strokeStyle=this.emblem.light;x.lineWidth=1.6;x.stroke();
          diamond(x,d*radius,0,10,this.emblem.light);
        }
        x.restore();
      }
      if(last?.signature&&this.config.flash&&!this.reduce&&age<1&&r.hero===3){
        for(let i=1;i<=2;i++){
          x.save();x.globalAlpha=.44*(1-u);
          x.globalCompositeOperation='lighter';
          Fighters.draw(x,true,3,px+facing*i*hh*.32,py-i*19,hh,'spin',frac(prog+i*.22),!mirror);
          x.restore();
        }
      }
      Fighters.draw(x,true,r.hero,px,py,hh,pose,prog,mirror);
      for(const e of this.effects){
        const age=b-e.at;
        if(e.move!==3&&(e.type==='cut'||e.type==='swing')&&age<1.55)this.strikeFX(e,age,px,py,hh);
      }
      for(const e of this.effects){
        if(e.type!=='cut'||!e.special)continue;
        if(e.special==='B'){
          if(e.quality!=='miss')this.burst(b-e.at);
        }else if(b-e.note.at>=.46&&b-e.note.at<1.65)this.obstacle(e.note,e.note.at-b,e);
      }
      if(focus&&!r.end&&focus.d<3.65)this.marker(focus);
    }
    signature(px,py,h,dt){
      const x=this.x,id=this.run.hero,u=clip(dt/1.16);
      if(!u||u===1)return;
      const t=1-(1-u)**3;
      x.save();x.translate(px,py);x.globalCompositeOperation='lighter';
      x.globalAlpha=sin(PI*u)**.65;
      if(id===2){
        // Expanding rings below the point of impact.
        x.save();x.translate(0,h*.34);x.scale(1,.23);
        circle(x,0,0,h*t*1.25,'#ffb239',8*(1-u));
        circle(x,0,0,h*t,'#ffec8d',4*(1-u));x.restore();
      }
      for(let i=0;i<32;i++){
        const theta=TAU*i/32,v=rand(i+8),radius=h*(.15+.7*v)*t;
        x.save();
        if(id===0){
          const a=theta+u*1.7;
          x.translate(cos(a)*radius,sin(a)*radius*.77-u*h*.3);x.rotate(a);
          x.fillStyle=i%3?'#ff3d0f':'#ff9819';x.beginPath();
          x.moveTo(0,-h*.22);x.quadraticCurveTo(h*.1,0,0,h*.08);x.quadraticCurveTo(-h*.04,0,0,-h*.22);x.fill();
        }else if(id===1){
          x.rotate(theta);x.translate(0,-radius);
          const len=h*(.035+v*.18);
          x.fillStyle=i%2?'#7ddfff':'#a1fff8';
          x.beginPath();x.moveTo(0,-len);x.lineTo(len*.16,0);x.lineTo(0,len*.33);x.lineTo(-len*.12,0);x.closePath();x.fill();
        }else if(id===skyHero){
          if(i%4===0)lightning(x,0,0,cos(theta)*radius,sin(theta)*radius,h*.21,i,2);
          else diamond(x,cos(theta)*radius,sin(theta)*radius,7,'#ffe175');
        }else if(id===2){
          x.translate(cos(theta)*radius,h*.36);x.rotate(cos(theta)*.4);
          line(x,0,0,0,-h*v*t,'#ffa733',3*(1-u));
        }else{
          x.translate(cos(theta)*radius,sin(theta)*radius);x.rotate(.78);
          line(x,0,-h*.14,0,h*.14,'#cd85ff',4*(1-u));
        }
        x.restore();
      }
      x.restore();
    }
    strikeFX(e,age,hx,hy,h){
      const x=this.x,n=e.note;
      const miss=e.quality==='miss'&&!e.blocked;
      const dt=this.sinceImpact(e,age),dir=n?Math.sign(n.boss?1:n.lane):1;
      const contact=n?this.target(n,0):null;
      const px=miss?hx:n?contact.px:hx+dir*h*.42;
      const py=miss?hy-h*.49:n?contact.py-contact.h*.45:hy-h*.42;
      const color=miss?'#fe4731':e.chain?this.hero.color:moves[e.move].color;
      const signature=e.signature&&!this.reduce&&this.config.flash;
      if(signature)this.signature(px,py,h,dt);
      if(this.run.ultra&&signature&&dt>=0&&dt<.71){
        x.save();x.globalAlpha=1-dt/.71;x.globalCompositeOperation='lighter';
        lightning(x,px-dir*h*.55,0,px,py,h*.61,floor(e.at*2),4.5);
        lightning(x,px+dir*h*.68,py-h*.78,px,py,h*.26,floor(e.at*4),2.2);
        glow(x,px,py,h*.49,'#36e9ffae');x.restore();
      }
      if(e.form==='kick'&&!miss){
        const t=clip((dt+.16)/.62);
        x.save();x.translate(px,py);x.scale(dir,1);x.globalCompositeOperation='lighter';
        x.globalAlpha=sin(PI*t);
        for(let i=0;i<3;i++){
          x.beginPath();x.arc(-h*.38,h*.25,h*(.52+.05*i),-.22-t*1.55,1.33-t*1.38);
          x.lineWidth=(i===1?8:3)*this.scale;x.strokeStyle=i===1?color:paper;x.stroke();
        }
        x.restore();
      }
      if(!miss){
        const count=e.form==='kick'?0:n?.part===1?1:signature?[2,2,1,4,4][this.run.hero]:e.chain||e.move===2?2:1;
        for(let k=0;k<count;k++){
          const a=clip((dt+.14-k*.12)/(n?.part===1?.34:.59));
          if(a<=0||a>=1)continue;
          const ang=signature?[-.28+k*.53,-.9+k*1.8,1.56,.57+k*.14,-.8+k*1.52][this.run.hero]:
            ({thrust:.02,reverse:.82,riposte:-.11,cleave:1.51,vault:-.78,jab:-.04,quick:-.91})[e.form]??[-.38,1.23,.6][e.move];
          const angle=ang+k*(signature?0:1.73);
          x.save();x.translate(px,py);x.scale(dir,1);x.rotate(angle);x.scale(h*(k?1.24:1),h*(['thrust','jab','riposte'].includes(e.form)?.24:1));
          if(signature&&this.run.hero===3)x.translate(0,(k-1.5)*.19);
          x.globalAlpha=(n?.92:.6)*sin(PI*a)**.65;
          x.globalCompositeOperation=signature?'source-over':'lighter';
          // A translucent outer blade replaces several large blur passes
          // per slash, especially on the second strike of a pair.
          for(let i=this.config.flash?0:1;i<4;i++){
            const wi=[.31,.18,.095,.044][i]*(signature?[1.15,.67,1.6,.5,.72][this.run.hero]:1),length=.68+.52*a;
            x.fillStyle=i===3?'#ffffff':i===2?color:color+(i?'79':'28');
            x.beginPath();x.moveTo(-length,-.32);
            x.quadraticCurveTo(-.13,.23+wi,length,-.12);
            x.quadraticCurveTo(-.14,.23-wi,-length,-.32);x.fill();
          }
          x.restore();
        }
      }
      if(dt<0||dt>1.1||!n)return;
      x.save();x.globalCompositeOperation='lighter';
      const spark=1-clip(dt/(n.part===1?.38:.97));
      if(this.config.flash)glow(x,px,py,max(1,h*.58*spark),color+'c4');
      if(e.move===2&&!miss&&dt<.57){
        x.globalAlpha=spark;
        circle(x,px,py,h*(.1+dt*.6),color,spark*6);
        circle(x,px,py,h*(.08+dt*.6),paper,spark*3);
      }
      for(let i=0;i<(e.chain?49:32);i++){
        const a=rand(i+3)*TAU,len=(.23+rand(i*33)*1.1)*h,d=(1-spark**3)*len;
        const xx=px+cos(a)*d,yy=py+sin(a)*d*.8+dt*dt*146;
        x.globalAlpha=spark;
        line(x,xx,yy,xx+cos(a)*len*.15*spark,yy+sin(a)*len*.15*spark,i%2?color:paper,(1+i%4)*spark+.01);
      }
      x.restore();
      if(!miss){
        x.save();x.globalAlpha=spark;
        for(let i=0;i<24;i++){
          const a=rand(i+3)*TAU,len=(.13+rand(i*6)*.52)*h*(1-spark**2);
          diamond(x,px+cos(a)*len,py+sin(a)*len-dt*69,rand(i+36)*14*spark,ink);
        }
        x.restore();
      }
    }
    token(move,px,py,r,active,special){
      const x=this.x,m=this.touch?moves[move]:specials[special]||moves[move];
      const fg=active?ink:'#fff';
      if(special){
        x.beginPath();x.roundRect(px-r,py-r,r*2,r*2,7);
        x.fillStyle=active?m.color:m.bg;x.fill();
        x.lineWidth=2.5;x.strokeStyle=active?paper:m.color;x.stroke();
      }else{
        circle(x,px,py,r+4,'#090811ef');
        circle(x,px,py,r,active?m.color:m.bg);
        circle(x,px,py,r,active?paper:m.color,2.5);
      }
      if(this.touch)return Stage.drawPadArrow(x,move,px,py,r,fg);
      const code=this.padLabels?.[move]||this.config.keys[move];
      if(code.startsWith('Arrow')){
        x.save();x.translate(px,py);x.rotate(({ArrowLeft:PI,ArrowDown:PI/2,ArrowRight:0,ArrowUp:-PI/2})[code]);
        x.lineCap=x.lineJoin='round';x.lineWidth=r*.18;x.strokeStyle=fg;
        x.beginPath();x.moveTo(-r*.55,0);x.lineTo(r*.55,0);
        x.moveTo(.06*r,-r*.49);x.lineTo(.55*r,0);x.lineTo(.06*r,r*.49);x.stroke();x.restore();
      }else text(x,Yoribane.keyLabel(code),px,py+1.5,r*(code==='Space'?.51:1.28),fg,'center','Arial, sans-serif','bold');
    }
    marker({px,py,h,note,d}){
      const x=this.x,m=this.touch?moves[note.move]:specials[note.special]||moves[note.move];
      const r=(this.mobile?25:33)*(this.config.largeCues?1.26:1);
      const yy=note.special?330:max(this.mobile?309:265,py-h-r-(note.boss?51:34));
      const active=d<=0,second=note.part===2;
      const linked=note.follow!=null;
      // First stroke on the left. Keep the second target in place when
      // the key changes, even for bosses in the rightmost phone lane.
      const edge=min(this.w/2,r*2.58+52);
      const pairCenter=max(edge,min(this.w-edge,px));
      if(linked)px=pairCenter+(second?1:-1)*r*1.58;
      else if(this.config.largeCues)px=max(r+12,min(this.w-r-12,px));
      const remaining=clip(d/(second?.5:2.8))**.8;
      const outer=r+6+remaining*(second?23:41);
      x.save();x.globalAlpha=clip((3.65-d)*1.55);
      if(note.special){
        x.beginPath();x.roundRect(px-outer,yy-outer,outer*2,outer*2,10);
        x.fillStyle='#08081466';x.fill();
        x.lineWidth=7;x.strokeStyle='#080814c9';x.stroke();
        x.lineWidth=active?5:3;x.strokeStyle=active?'#fff':m.color;x.stroke();
      }else{
        circle(x,px,yy,outer,'#0009',7);
        circle(x,px,yy,outer,active?'#fff':m.color,active?5:3.5);
      }
      if(linked&&!second){
        const next=pairCenter+r*1.58;
        line(x,px+r,yy,next-r*.78,yy,'#10131e',10);
        line(x,px+r,yy,next-r*.78,yy,'#a2f7ff',2.5);
        this.token(note.follow,next,yy,r*.8,false);
      }
      this.token(note.move,px,yy,r,active,note.special);
      if(linked){
        const tagWidth=this.mobile?96:113;
        x.fillStyle='#051327f5';x.strokeStyle='#8ff9ff';x.lineWidth=1.4;
        x.beginPath();x.roundRect(pairCenter-tagWidth/2,yy-r-36,tagWidth,25,5);x.fill();x.stroke();
        label(x,second?'2 / 2':'Crosscut',pairCenter,yy-r-23,this.mobile?12:15,'#c4ffff','center',1.1);
      }else if(note.special||note.part){
        // Pin the badge to the target, away from the timing outline.
        const name=note.special?specials[note.special].name:second?'2 / 2':'×2';
        const wid=note.special?r*2.9:r*2,hei=note.special?r*.82:r*.9;
        const y=note.special?yy+r+24:yy-r-18;
        const color=note.special?m.color:gold;
        x.beginPath();x.roundRect(px-wid/2,y-hei/2,wid,hei,4);
        x.fillStyle=second?gold:'#0c0914';x.fill();
        x.strokeStyle=color;x.lineWidth=1.7;x.stroke();
        label(x,name,px,y+1,r*(note.special?.49:second?.48:.67),second?ink:color,'center',1);
      }else diamond(x,px,yy+r+17,8,m.color);
      x.restore();
    }

    portrait(x,px,py,r){
      const w=art.souls.width/4;
      circle(x,px,py,r+3,gold,1);
      x.save();x.beginPath();x.arc(px,py,r,0,TAU);x.clip();
      if(this.run.ultra)x.drawImage(art.sora_portrait,0,108,1024,1024,px-r,py-r,r*2,r*2);
      else x.drawImage(art.souls,w*this.run.hero,art.souls.height*.108,w,w,px-r,py-r,r*2,r*2);x.restore();
    }
    get ground(){return this.mobile?640:this.touch?694:752}
    get lesson(){
      const r=this.run;
      if(r.level!==0||!r.next||r.end)return;
      if(r.ultra)return r.next.at===16&&this.b>=13?{at:16,hint:'Crosscut · Left symbol first'}:null;
      return Yoribane.lessons.find(l=>l.at===r.next.at&&this.b>=l.at-3);
    }
    hud(){
      const x=this.x,w=this.w,c=this.mid,r=this.run,b=this.b,sm=this.mobile;
      x.save();
      const sky=fade(x,0,0,0,sm?192:180,'#090812fb','#09081200');
      sky.addColorStop(.5,'#09081299');
      x.fillStyle=sky;x.fillRect(0,0,w,193);
      x.fillStyle=fade(x,0,900,0,696,this.touch?'#060610ff':'#06061063','#06061000');x.fillRect(0,690,w,210);
      const k=sm?min(.74,w/596):min(1,w/1200);
      x.save();x.scale(k,k);
      this.portrait(x,68,63,40);
      label(x,this.hero.name,129,36,18,paper,'left',2.5);
      for(let i=0;i<r.max;i++){
        const px=136+i*min(22,188/(r.max-1));
        diamond(x,px,64,14,i>=r.hp?'#e2c6a754':'#ffce93');
        diamond(x,px,64,11.5,i>=r.hp?'#160b15':'#ef422b');
      }
      if(r.wards)label(x,'◆ '+r.wards+(r.wards===1?' ward':' wards'),249,36,14,'#99fafa','left');
      this.fireMeter(x);
      if(r.ultra)for(let i=0;i<3;i++){
        diamond(x,303+i*17,64,12,i<r.arcs?'#9cfbff':'#7cb2cb88');
        if(i>=r.arcs)diamond(x,303+i*17,64,8,'#111629');
      }
      x.restore();
      const right=w-(sm?max(62,w*.14):max(99,w*.076));
      label(x,r.practice?'Practice':r.ranked?'Ranked':'Journey',right,sm?25:39,sm?12:15,gold,'right',2.3);
      text(x,String(r.score).padStart(6,0),right,sm?51:74,sm?min(r.score>=1e6?22:24,w*.059):38,paper,'right','Georgia, serif','normal',1.4);
      const titleY=sm?101:45,boss=b>=r.bossAt-7,len=min(266,w*.51);
      x.shadowColor=ink;x.shadowOffsetY=2;
      label(x,boss?r.boss.name:['I','II','III','IV','V','VI'][r.level]+'   /   '+r.chapter.name,c,titleY,sm?13:16,paper);
      const yy=titleY+23;
      if(boss){
        line(x,c-len/2,yy,c+len/2,yy,'#fff2cf55',4);
        line(x,c-len/2,yy,c-len/2+len*r.bossHP/r.boss.hp,yy,'#ff4839',7);
        diamond(x,c-len/2,yy,6,gold);diamond(x,c+len/2,yy,6,gold);
      }else{
        const seconds=Math.ceil(max(0,r.limit-b)*60/r.bpm);
        const timer=floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
        label(x,r.bpm+' BPM    ◆    '+timer,c,yy,sm?12:14,gold,'center',1.2);
      }
      if(r.combo>1&&(!sm||b>=5&&!(b>=r.bossAt-7.6&&b<r.bossAt-2.1))){
        const px=sm?w*.87:w*.877,py=sm?(this.lesson?235:177):209;
        text(x,r.combo,px,py,sm?39:61,gold);
        label(x,'Combo',px,py+(sm?30:41),sm?11:15);
        if(r.mult>1)text(x,'×'+r.mult*r.bellfire,px,py+(sm?57:75),sm?20:29,gold);
      }
      const compactBanner=this.comboBanner();
      const j=this.judgement;
      const a=this.action;
      if(a?.type==='swing'&&b-a.at<.72&&r.next?.at-b<1.5){
        label(x,a.wrong?'Wrong move':'Too early',sm?c:w*.152,sm?239:306,sm?14:18,paper);
      }else if(j&&b-j.at<1.68&&!compactBanner){
        const dt=b-j.at;
        x.globalAlpha*=clip(2.9-dt*1.8);
        const msg=j.blocked?'Guarded':({perfect:'Perfect',good:'Good',miss:'Miss'})[j.quality];
        const col=j.blocked?this.emblem.light:j.quality==='miss'?'#ff7253':j.quality==='good'?paper:gold;
        const px=sm?c:w*.152,py=(sm?(this.lesson?249:r.next?.special?199:242):311)-dt*(sm&&this.lesson?6:14);
        text(x,msg,px,py,(sm?30:46)+8*(1-clip(dt*3)),col);
        if(j.quality==='miss'&&!j.blocked){
          const control=this.touch?corners[j.move].name:this.padLabels?.[j.move]||Yoribane.keyLabel(this.config.keys[j.move]);
          label(x,control+'  ·  '+(specials[j.special]||moves[j.move]).name,px,py+37,sm?12:15,paper);
        }
        else if(j.points)label(x,(j.quality==='good'?(j.ms<0?'Early  ':'Late  '):'')+'+'+j.points,px,py+36,sm?13:18,paper);
        if(j.healed||j.chain)label(x,j.healed?'+1 Life':j.chain,px,py+66,sm?11:15,j.healed?'#98ffb8':this.hero.color);
      }
      x.restore();
    }
    guidance(){
      const x=this.x,r=this.run,b=this.b,c=this.mid,sm=this.mobile;
      if(r.end)return;
      const lesson=this.lesson;
      const n=r.next;
      x.save();x.shadowColor=ink;x.shadowOffsetY=2;
      if(lesson&&n&&n.at===lesson.at&&(!sm||this.riteAge>=1.37)){
        const m=this.touch?moves[n.move]:specials[n.special]||moves[n.move];
        const hint=this.touch?'Tap '+corners[n.move].name:'Press '+(this.padLabels?.[n.move]||Yoribane.keyLabel(this.config.keys[n.move]));
        const y=sm?175:185;
        const width=min(this.w,550);
        const shade=x.createLinearGradient(c-width/2,0,c+width/2,0);
        shade.addColorStop(0,'#0a091000');shade.addColorStop(.21,'#0a0910e8');
        shade.addColorStop(.79,'#0a0910e8');shade.addColorStop(1,'#0a091000');
        x.fillStyle=shade;x.fillRect(c-width/2,y-35,width,70);
        text(x,lesson.hint,c,y-10,sm?20:24,paper);
        const prompt=n.follow!=null?'Strike the second half a beat later':n.part?hint+' twice, half a beat apart':hint+(n.special?' when the square closes':' when the ring closes');
        label(x,prompt,c,y+16,sm?10.5:14,m.color,'center',.88);
      }
      x.restore();
    }
    banners(){
      const b=this.b,x=this.x,w=this.w,c=this.mid,r=this.run,sm=this.mobile;
      let start,title,sub;
      if(b<5){start=0;title=r.chapter.name;sub=r.level===0?'Follow the ring. Strike on the beat.':r.chapter.story}
      if(b>=r.bossAt-7.6&&b<r.bossAt-2.1){
        start=r.bossAt-7.6;title=r.boss.name;sub='Land '+r.boss.hp+' strikes to win the duel.';
      }
      if(title){
        x.save();x.globalAlpha=clip((b-start+.23)*2)*clip((start+5.5-b)*1.1);
        const y=sm?223:228;
        x.fillStyle=fade(x,0,y-95,0,y,ink+'00',ink+'d8');x.fillRect(0,y-95,w,95);
        x.fillStyle=fade(x,0,y,0,y+95,ink+'d8',ink+'00');x.fillRect(0,y,w,95);
        x.shadowColor=ink;x.shadowBlur=9;
        text(x,title,c,y-12,sm?min(36,w*(title.length>19?.081:.089)):58,paper);
        text(x,sub,c,y+38,sm?min(17,w/24):22,gold);
        x.restore();
      }
    }
  }
  window.Stage=Stage;
})();
