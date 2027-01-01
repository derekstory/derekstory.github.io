// The garden is composed in an 800-unit landscape. All effects, lights and
// interaction points use the same camera, including in narrow portrait views.
const Sanctuary=(()=>{
  const crops={cub:[47,96,576,482],bell:[815,4,264,613],
    flowers:[37,799,578,336],house:[641,631,592,572]};
  const {sin,cos,PI}=Math;
  function item(c,name,x,y,w){
    if(!art.nestlings.naturalWidth||w<1)return;
    const box=crops[name],h=w*box[3]/box[2];
    c.drawImage(art.nestlings,...box,x-w/2,y-h,w,h);
  }
  function image(c,name,x,y,w){
    const im=art[name];
    if(im.naturalWidth)c.drawImage(im,x,y,w,w*im.naturalHeight/im.naturalWidth);
  }
  function petals(v,t,amount){
    const {c,w,h}=v;
    c.save();
    for(const [a,b,d,f] of v.dust.slice(0,68)){
      const x=((a*w-t*(14+33*d)+sin(b*12+t)*22)%(w+64)+w+64)%(w+64)-32;
      const y=(b*h+t*(16+20*d)+sin(t+f*8)*12)%(h+40)-20;
      c.save();c.globalAlpha=clamp(amount*2-f)*(.45+.5*d);
      c.translate(x,y);c.rotate(PI*f+t*d);c.scale(1,.2+.8*sin(t*1.3+a*12));
      c.fillStyle=f>.55?'#fff9e4':f>.3?'#ffc6d5':'#ff97b7';
      const r=2+d*d*7;
      c.beginPath();c.moveTo(-r,0);c.quadraticCurveTo(0,-r*1.1,r,-r*.32);
      c.lineTo(.75*r,0);c.lineTo(r,r*.25);c.quadraticCurveTo(0,r,-r,0);c.fill();
      c.restore();
    }
    c.restore();
  }
  function background(v,q,light,motion){
    const {c,w,h}=v,pan=motion?sin(q.time*.09)*.008:0;
    const home=q.place===null;
    const base=home?art.moonrise:art[Journey.skies[q.place].art];
    if(!base.naturalWidth)return;
    const aspect=base.naturalWidth/base.naturalHeight;
    const width=Math.max(w,h*aspect)*(1.09-.045*q.zoom*motion),height=width/aspect;
    const x=home?w*.68-width*.652+pan*w:(w-width)*(.48+pan);
    const y=(h-height)*.6;
    c.drawImage(base,Math.min(0,Math.max(w-width,x)),y,width,height);
    if(home&&art.sunrise.naturalWidth){
      c.globalAlpha=light;
      c.drawImage(art.sunrise,Math.min(0,Math.max(w-width,x)),y,width,height);
      c.globalAlpha=1;
    }
    if(!home){
      c.fillStyle='rgba(4,12,51,'+(.58-.54*light)+')';c.fillRect(0,0,w,h);
      v.glow(w*.67,h*.35,w*.76,'#ffb259',light*.28);
    }
    // Warm beams stretch down the valley as the mist lifts.
    c.save();c.globalCompositeOperation='screen';
    c.translate(.68*w,h*.32);
    const ray=c.createLinearGradient(0,0,0,h*.7);
    ray.addColorStop(0,'#fff1b4');ray.addColorStop(1,'#ffe2a000');
    c.fillStyle=ray;
    for(let i=0;i<15;i++){
      c.save();c.rotate(-.68+i*.132+.1*sin(q.time*.15+i*6)*motion);
      c.globalAlpha=light*(.04+.09*sin(i*2)**2);
      c.beginPath();c.moveTo(0,0);c.lineTo(-h*.08,h);c.lineTo(h*.06,h);c.fill();c.restore();
    }
    c.restore();
    v.particles(q.time*.52,true);
    const band=c.createLinearGradient(0,0,0,h);
    band.addColorStop(0,'#0613387d');band.addColorStop(.25,'#09133800');
    band.addColorStop(.58,'#040c2900');band.addColorStop(1,'#0717358f');
    c.fillStyle=band;c.fillRect(0,0,w,h);
  }
  function stream(v,t,amount){
    if(amount<.01)return;
    const c=v.c;
    c.save();c.translate(557,143);
    c.globalAlpha=amount;
    const water=c.createLinearGradient(0,0,0,330);
    for(const [stop,col] of [[0,'#98fbea'],[.04,'#efffff'],[.19,'#53caf7'],[.49,'#9de8ff80'],[1,'#8ad3fa00']])water.addColorStop(stop,col);
    // Each ribbon spills at a different speed, then separates into mist.
    c.lineCap='round';
    c.strokeStyle=water;
    for(let i=-5;i<=5;i++){
      const x=i*3.7,drift=sin(i*9+t*1.25);
      c.globalAlpha=amount*(.56+.15*sin(i*12+t));
      c.lineWidth=6+2*cos(7*i+t*1.5);
      c.beginPath();c.moveTo(x,-2+drift);
      c.bezierCurveTo(x+drift*4,14,x*1.45,16,x*1.23+drift,59);
      c.bezierCurveTo(x*1.16,109,x*1.76+drift*9,173,1.98*x+drift*17,334);c.stroke();
    }
    c.fillStyle='#ebfffd';
    for(const [a,b,z] of v.dust.slice(0,85)){
      const u=(b+t*(.55+z*.28))%1,y=u*u*328,x=(a-.5)*(36+47*u)+sin(t*3+a*4)*u*4;
      c.globalAlpha=amount*(1-u)*(.46+.48*z);
      c.beginPath();c.moveTo(x,y);c.lineTo(x+(a-.5)*8*u,y+2+u*28);
      c.lineWidth=z*2.1+.7;c.strokeStyle='#e8ffff';c.stroke();
      c.globalAlpha=amount*(.28+.33*z);
      c.beginPath();c.ellipse((a-.5)*45,6*b+sin(4*t+a*12)*2,1+z*3,1+z*2,0,0,PI*2);c.fill();
    }
    c.globalAlpha=amount;
    v.glow(0,18,59,'#aaffff',.56);
    for(let i=0;i<16;i++)v.star(i*3-21,15+8*sin(i+t*2),2+sin(i*3+t*5));
    c.restore();
  }
  function pond(v,t,age){
    const c=v.c;
    c.save();c.translate(581,118);
    for(let i=0;i<2;i++){
      const a=t*.55+i*PI,flip=sin(a)>0?-1:1;
      c.save();c.translate(cos(a)*62,sin(a)*16);c.scale(flip,.53);
      c.globalAlpha=.87;Encounters.sprite(c,'fish',0,0,40,cos(a)*.5*flip);c.restore();
    }
    c.save();c.scale(1,.23);
    for(let i=0;i<4;i++){
      const u=(t*.35+i*.25)%1;
      c.globalAlpha=(1-u)*.7;
      v.ring(0,0,u*109,'#ebfff3',1.7);
    }
    c.restore();
    if(age<5){
      for(let i=0;i<3;i++){
        const u=(age-i*.47)/2.9;
        if(u<0||u>1)continue;
        const x=168*u-84,y=-sin(u*PI)*(114+i*30);
        v.glow(x,y,64,'#c4ffff',.9);
        Encounters.sprite(c,'fish',x,y,71,-1.05*cos(PI*u));
        for(let j=0;j<14;j++){
          const f=u-j*.015;
          if(f>0)v.star(168*f-84+6*sin(j*8),-sin(f*PI)*(114+i*30)+j*2.7,4-j*.21);
        }
      }
    }
    c.restore();
  }
  function sparks(v,t,x,y,strength,motion){
    const c=v.c;
    c.save();c.globalCompositeOperation='lighter';
    for(const [a,b,d,f] of v.dust.slice(0,65)){
      const ang=a*TAU+t*motion*.26;
      const u=motion?(b+t*.3)%1:b;
      const dist=32+(1-u)*260;
      const px=x+dist*cos(ang),py=y+dist*sin(ang)*.75;
      c.globalAlpha=clamp(strength*sin(u*PI)*.85);
      v.glow(px,py,8+d*9,'#ffb953',.69);v.star(px,py,1.1+f*2.7);
    }
    c.restore();
  }
  function lotus(v,q,x,y,motion){
    const c=v.c,a=q.amount,r=27+a*65,t=q.time;
    c.save();c.translate(x,y);c.globalAlpha=q.zoom;
    v.glow(0,0,r*1.84,'#16357a',.78);
    v.glow(0,0,r*1.45,'#ffda75',.74);
    c.lineWidth=1.3;
    for(let ring=0;ring<2;ring++)for(let i=0;i<8;i++){
      c.save();c.rotate((i+ring*.5)*PI/4+t*.064*motion);
      const size=r*(ring?.64:1);
      c.scale(size,size);c.lineWidth=1.3/size;
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-.37,-.49,-.31,-.64,0,-1);
      c.bezierCurveTo(.31,-.64,.37,-.49,0,0);
      c.fillStyle=ring?'#ffe5b1b3':'#fff3ae47';c.fill();
      c.strokeStyle='#fff0ba';c.stroke();c.restore();
    }
    v.ring(0,0,r*1.14,'#fff5beac',1.2);
    for(let i=0;i<16;i++){
      const u=i*PI/8-t*.06*motion;
      v.star(cos(u)*r*1.14,sin(u)*r*1.14,i%2?2.2:4);
    }
    v.glow(0,0,r*.77,'#fffdf0',1);v.star(0,0,12);
    c.restore();
    sparks(v,t,x,y,q.zoom*(.34+.66*a),motion);
  }
  function wave(v,q,wave,x,y,motion){
    const {c,w,h}=v;
    const u=clamp(wave.age/3.4),r=35+Math.hypot(w,h)*.87*(1-(1-u)**1.6);
    const tint=['#81ffff','#ffc5d2','#ffe98a'][wave.round];
    c.save();c.translate(x,y);c.globalCompositeOperation='screen';
    c.globalAlpha=(1-u)*Math.min(1,u*13);
    if(!motion){v.glow(0,0,w*.72,tint,.32);c.restore();return}
    const g=c.createRadialGradient(0,0,0,0,0,r+32);
    g.addColorStop(0,tint+'00');g.addColorStop(.55,tint+'0a');
    g.addColorStop(.93,tint+'5c');g.addColorStop(1,tint+'00');
    c.fillStyle=g;c.fillRect(-r-34,-r-34,2*r+68,2*r+68);
    for(let k=0;k<3;k++){
      c.beginPath();
      for(let i=0;i<=190;i++){
        const a=i*TAU/190,d=r+sin(a*6+u*7+k)*12+sin(a*3-k)*11;
        c.lineTo(cos(a)*d,sin(a)*d);
      }
      c.strokeStyle=k===0?'#fffbd6':tint+'a9';c.lineWidth=k===0?2:1;c.stroke();
    }
    for(const [a,b,z,d] of v.dust){
      const angle=TAU*a+u*.31,dist=r*(.61+.45*b);
      v.star(cos(angle)*dist,sin(angle)*dist,(1+4.3*z)*(.72+.28*sin(d*32+q.time*6)));
    }
    c.restore();
  }
  // The last three breaths move the boat out of the rain. Use the same
  // shoreline and sun position at every aspect ratio.
  function ocean(v,q){
    const {c,w,h}=v,{light:t,time,amount}=q;
    const motion=q.reduced?0:1;
    const width=Math.max(w,2*h)*1.04;
    const left=Math.min(0,Math.max(w-width,w*.64-width*.643));
    const y=h*.49-width*.255;
    for(const [im,alpha] of [[art.storm,1],[art.horizon,t]]){
      c.globalAlpha=alpha;
      if(im.naturalWidth)c.drawImage(im,left,y,width,width/2);
    }
    c.globalAlpha=1;
    const u=Math.min(w/1040,h/576);
    const ship=w*(.68+.10*t),water=h*.648+sin(time*1.92)*u*(5-3*t);
    // The sail catches the light as the waves grow smaller.
    for(const [a,b,f,z] of v.dust){
      const x=w*a,yy=h*(.49+.39*b);
      c.globalAlpha=(.45+.42*sin(time*2+b*24))*t;
      v.star(x,yy,1+z*3);
    }
    c.globalAlpha=1;
    c.save();c.translate(ship,water);c.scale(u,u);
    const size=230-44*t;
    const sway=(.1-.07*t)*sin(time*1.92+.38)*motion;
    c.save();c.scale(1,-.51);c.globalAlpha=.2;
    Wonders.sprite(c,'boat',0,-size*.42,size,sway);c.restore();
    Wonders.sprite(c,'boat',0,-size*.43,size,sway);
    for(let i=0;i<7;i++){
      c.save();c.scale(1,.12);c.globalAlpha=.46*(1-i/7);
      v.ring(0,2*i,100+i*9+sin(time*2+i)*11,'#ddffff',3);c.restore();
    }
    c.restore();
    c.globalAlpha=1-t;
    for(const [a,b,z] of v.dust){
      const px=(a*w+time*66)%w,py=(h*b+time*(140+156*z))%h;
      c.strokeStyle='#d5eaff99';c.lineWidth=1.5;c.beginPath();c.moveTo(px,py);c.lineTo(px+5,py+19);c.stroke();
    }
    c.globalAlpha=1;
    const origin=w*.422,base=h*.424+motion*(8*sin(time*1.23));
    c.save();c.translate(origin,base);c.scale(u,u);
    const dragon=q.oceanDragon||(q.oceanDragon=new Dragon(0,0));
    dragon.rest(time*.63,amount,.55+.45*amount);dragon.swim=.68;
    v.glow(0,-45,174,'#d6f8ff',.34);
    q.landing={dragon,x:origin,y:base,u};
    if(!q.hideDragon)dragon.draw(c,art.dreaming,time*.51,Dragon.tint);
    lotus(v,q,177,-61-amount*25,motion);
    c.restore();
    for(const entry of q.waves)wave(v,q,entry,origin+64*u,base+u*(dragon.joints[0].y-16),motion);
    const fly=q.complete?1:q.round===2&&q.phase==='out'?clamp(q.clock/4):0;
    if(fly>0&&ginkgo.naturalWidth){
      const x=origin+66*u+(ship-origin-66*u)*fly,y=base+(water-base-32*u)*fly-79*u*sin(fly*PI);
      v.glow(x,y,64,'#ffd445',.9);c.save();c.translate(x,y);c.rotate(.5*sin(time*3));
      c.drawImage(ginkgo,-22*u,-18*u,44*u,36*u);c.restore();
    }
    const foot=c.createLinearGradient(0,h*.57,0,h);
    foot.addColorStop(0,'#06214900');foot.addColorStop(1,'#02163de8');c.fillStyle=foot;c.fillRect(0,h*.57,w,h*.43);
  }
  function draw(v,s,q){
    const {c,w,h,d}=v;
    const t=q.time,light=q.light,motion=q.reduced?0:1;
    const age=id=>q.effects[id]===undefined?Infinity:t-q.effects[id];
    c.setTransform(d,0,0,d,0,0);
    c.fillStyle='#0b2243';c.fillRect(0,0,w,h);
    if(q.finale){ocean(v,q);return}
    background(v,q,light,motion);
    const zoom=q.zoom*motion;
    const unit=Math.min(w/(w<h?863:1020),h/651)*(1+.1*zoom);
    const left=w/2-400*unit;
    const top=h*(w<h?.49:.525)-unit*(108-14*zoom+3*sin(t*.66)*motion);
    const xy=(x,y)=>[left+x*unit,top+y*unit];
    const spots=q.spots={};
    const tree=clamp(q.growth+clamp(light*3)*(Breath.active(q)?1:0));
    const waterfall=Math.max(clamp(q.growth-1),Breath.active(q)?clamp(light*3-1):0);
    const flower=Math.max(tree,light);
    const wings=Math.max(clamp(light*3-2),clamp(1-age('tree')/7),clamp(1-age('cub')/6));
    c.save();c.translate(left,top);c.scale(unit,unit);
    image(c,'haven',0,0,800);
    const trunk=159,root=108,wide=284+tree*132;
    const shade=wide*2/3;
    c.save();c.translate(trunk,root);
    c.rotate(sin(t*.66)*.006*motion);
    image(c,'sakura',-wide/2,-shade,wide);
    c.restore();
    spots.tree=xy(trunk,root-shade*.63);
    if(q.growth>4){
      c.save();c.globalAlpha=clamp(q.growth-4);
      item(c,'house',658,81,167);c.restore();
      spots.house=xy(658,-5);
      v.glow(661,13,100,'#ffb940',.64);
    }
    c.save();c.globalAlpha=.24+flower*.76;
    for(const [x,y,size] of [[59,136,72],[112,154,71],[455,171,64],[488,165,49],[710,155,83],[753,140,57]]){
      item(c,'flowers',x,y,size*(.45+.55*flower));
    }
    c.restore();
    // A single wash unifies the different planes under the same sky.
    const wash=c.createRadialGradient(375,80,10,375,80,530);
    wash.addColorStop(0,'#1b225631');wash.addColorStop(1,'#08184f00');
    c.fillStyle=wash;c.globalAlpha=(1-light)*.92;
    c.fillRect(-180,-470,1180,1120);c.globalAlpha=1;
    stream(v,t,waterfall);
    if(s.save.finished)Celestial.gift(c,3,644,99,104,.04*sin(t));
    if(q.growth>3){
      c.save();c.globalAlpha=clamp(q.growth-3);
      c.translate(51,-53);
      const a=age('bell');
      c.rotate(sin(2*t)*.07+(a<5?.76*sin(a*10)*Math.exp(-a):0));
      item(c,'bell',0,85,37);c.restore();
      spots.bell=xy(51,-12);
    }
    v.glow(732,40,66,'#ffbf6c',.88);
    v.glow(300,99,189,'#6acfea',.38);
    const b=q.amount,body=light*.02+.09+.07*sin(t*1.55);
    const dragon=q.dragon||(q.dragon=new Dragon(424,55));
    dragon.rest(t*.55,q.zoom*b+(1-q.zoom)*body,q.zoom*(.45+.55*b));
    c.save();c.globalAlpha=.5-.3*q.zoom;
    c.fillStyle='#12252e';c.beginPath();c.ellipse(276,130,176,14,0,0,TAU);c.fill();c.restore();
    const sleeping=q.program==='drift'||Breath.active(q)||age('cub')<5;
    q.landing={dragon,x:left,y:top,u:unit};
    if(!q.hideDragon)dragon.draw(c,sleeping&&art.dreaming.naturalWidth?art.dreaming:art.head,t*.45,
      s.save.trail?Challenges.palettes[s.save.trail][1]:null);
    if(q.growth>2){
      c.save();c.globalAlpha=clamp(q.growth-2);
      const cy=151+sin(t*1.55)*1.45;
      item(c,'cub',234,cy,96);
      for(let i=0;i<3;i++){
        const tick=(t*.29+i/3)%1;
        v.glow(201-12*sin(tick*PI),110-tick*35,5,'#a1ffff',1-tick);
      }
      c.restore();spots.cub=xy(234,117);
    }
    pond(v,t,age('pond'));spots.pond=xy(576,118);
    if(wings>0){
      c.save();c.globalAlpha=wings;
      for(let i=0;i<14;i++){
        const x=416+397*sin(i*3.33+t*.3),y=12+118*cos(t*.8+i*4)+21*sin(3*t+i);
        const r=24+6*sin(i*4);
        v.glow(x,y,35,'#56fdff',.72);
        c.save();c.translate(x,y);c.rotate(.23*sin(i+t));c.scale(.4+.6*Math.abs(cos(t*4+i*3)),1);
        Encounters.sprite(c,'wings',0,0,r);c.restore();
      }
      c.restore();
    }
    const lanterns=Math.max(clamp(1-age('house')/9),clamp(light*4-3)*clamp(q.growth-4)*.65);
    if(lanterns){
      c.save();c.globalAlpha=lanterns;
      for(let i=0;i<14;i++){
        const f=(t*.06+i*.173)%1,x=667+f*(255*sin(i*7)-125),y=20-f*540;
        v.glow(x,y,48,'#ffc149',.65);Encounters.sprite(c,'lamp',x,y,13+i*.8,.1*sin(i+t));
      }
      c.restore();
    }
    for(const [a,b,d,f] of v.dust.slice(0,60)){
      const x=800*a+13*sin(t+f*9),y=145-180*d+11*cos(t*.7+b*5);
      c.globalAlpha=.49+.42*sin(t+f*15);
      v.glow(x,y,12,'#ffea58',.83);v.star(x,y,1+2*f);
    }
    c.globalAlpha=1;
    const flowerY=-16-b*34;
    if(q.zoom>.001)lotus(v,q,553,flowerY,motion);
    c.restore();
    if(flower>.03||age('tree')<8)petals(v,t,Math.max(.65*flower,clamp(1-age('tree')/8)));
    for(const entry of q.waves)wave(v,q,entry,...xy(498,dragon.joints[0].y-18),motion);
  }
  return {draw,item,petals};
})();
