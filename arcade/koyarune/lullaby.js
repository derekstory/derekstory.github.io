// Two hands-free journeys. Only the scenery follows this timeline.
// The player may pause, look around or leave whenever they wish.
const Lullaby=(()=>{
  const peace=[
    [0,'A Little Peace','Let the dragon carry you for a while.'],
    [9,'Find a comfy spot','Your hands can rest, too.'],
    [19,'Watch the flower','Breathe along if it feels nice.'],
    [46,'Listen for the water','Does it bubble or whisper?'],
    [60,'A bird in the trees','Can you hear it?'],
    [74,'Find a speck of gold','Watch where the breeze takes it.'],
    [88,'Look at the clouds','What shapes can you see?'],
    [103,'A little stillness','Let your shoulders feel soft.'],
    [117,'One more visit to the flower','Your own breath can go at its own pace.'],
    [145,'Take in the whole sky','There is room for every kind of feeling.'],
    [158,'Bring one small thing home','A sound, a color, or a moment you liked.'],
    [172,'Here we are','Feel the ground beneath you.']
  ];
  const drift=[
    [0,'Drift Away','The dragon knows the way home.'],
    [14,'Let your wings rest','You can close your eyes whenever you like.'],
    [32,'',''],
    [49,'The hills turned pink.','Even the tallest mountain wore a blanket of mist.'],
    [64,'',''],
    [89,'Far beneath us, a light came on.','Then another, and another.'],
    [109,'',''],
    [131,'The last little whale yawned.','I yawned, too.'],
    [145,'',''],
    [166,'The lake tucked the stars into bed.','One silver shimmer at a time.'],
    [187,'',''],
    [213,'Nobody needed to hurry.','The moon would walk us home.'],
    [232,'',''],
    [253,'Our tree was waiting for us.','I could hear the leaves whispering.'],
    [271,'Good night, little one.',''],
    [284,'Sweet dreams',''],
    [290,'','']
  ];
  const cap=x=>Math.min(1,Math.max(0,x));
  const ramp=x=>Breath.ease(cap(x));
  function begin(q,kind){
    Object.assign(q,{program:kind,phase:'glide',duration:kind==='drift'?300:180,light:kind==='drift'?1:.06,
      volume:1,ambience:.32});
    update(q,0);
  }
  function update(q,dt){
    if(q.paused||q.phase==='asleep')return;
    const bedtime=q.program==='drift';
    q.time=Math.min(q.duration,q.time+dt);
    const t=q.time;
    const line=(bedtime?drift:peace).filter(row=>row[0]<=t).at(-1);
    q.words=line[1];q.hint=line[2];q.zoom=q.amount=0;
    q.clip=bedtime?Narration.bedtime[line[0]]??null:null;
    q.volume=bedtime?1-ramp((t-266)/31):.8-.38*ramp((t-42)/4)*(1-ramp((t-72)/5));
    q.ambience=bedtime?.23*(1-ramp((t-73)/47)):t>40&&t<76?.56:.25;
    q.light=bedtime?1-ramp((t-95)/145):ramp(t/134);
    if(!bedtime){
      const r=t-(t>110?122:24);
      if(r>=0&&r<21){
        const u=r%7;
        q.words=u<3?'Breathe in':'Breathe out';
        q.clip=u<3?'rest1':'rest2';q.hint='';
        q.amount=ramp(u<3?u/3:(7-u)/4);
        q.zoom=ramp(r/.8)*ramp((21-r)/.9);
        if(u>=3)q.waves=[{age:u-3,round:Math.floor(r/7)}];
        else q.waves=[];
      }else q.waves=[];
    }
    if(t===q.duration){
      q.phase='asleep';q.clip=null;q.words=bedtime?'Sweet dreams':'Carry this quiet with you';
      q.hint='';return true;
    }
  }
  function paint(v,s,q){
    const {c,d,w,h}=v,t=q.time,bed=q.program==='drift';
    const motion=q.reduced?0:1;
    const dock=bed?ramp((t-241)/8):Math.max(1-ramp((t-50)/6),ramp((t-106)/7));
    if(dock===1){
      Sanctuary.draw(v,s,q);
      if(bed){
        c.fillStyle='rgba(1,6,26,'+(.15+.76*ramp((t-260)/40))+')';c.fillRect(0,0,w,h);
      }
      return;
    }
    const scenes=bed?['day','garden','dawn','whales','lake','night']:['wood','cloud'];
    const dur=bed?42:30,time=bed?t:t-50;
    const i=Math.min(scenes.length-1,Math.max(0,Math.floor(time/dur)));
    const u=time/dur-i;
    c.setTransform(d,0,0,d,0,0);
    c.fillStyle='#081730';c.fillRect(0,0,w,h);
    const plate=(idx,f,alpha)=>{
      const im=art[scenes[idx]];
      if(!im?.naturalWidth)return;
      const r=im.naturalWidth/im.naturalHeight;
      const pw=Math.max(w,h*r)*1.18,ph=pw/r;
      c.globalAlpha=alpha;
      c.drawImage(im,(w-pw)*(.5+(f-.5)*.73*motion),(h-ph)*.55,pw,ph);
    };
    plate(i,u,1);
    if(i+1<scenes.length)plate(i+1,u-1,ramp((u-.83)/.17));
    c.globalAlpha=1;
    c.fillStyle='rgba(4,14,47,'+(bed?.14+.28*ramp((t-90)/150):.15)+')';c.fillRect(0,0,w,h);
    v.particles(t,true);
    if(i===3&&bed){
      const a=ramp((u-.05)/.89);
      Wonders.sprite(c,'whale',w*(-.22+1.45*a),h*(.43-.19*Math.sin(a*Math.PI)),w*.28,-.12);
    }
    if(!bed)Sanctuary.petals(v,t,.56);
    const size=Math.min(w/824,h/504);
    c.save();c.translate(w*(.5+.028*motion*Math.cos(t*.13)),h*(.46+motion*.05*Math.sin(t*.27)));
    c.scale(size,size);c.translate(145,0);
    const p=q.flier||(q.flier=new Dragon(0,0));
    p.swim=.73;p.wave=.92*t;p.pitch=.055*Math.sin(t*.9);p.joints[0].a=p.pitch;
    for(let i=1;i<p.joints.length;i++){
      const a=.44*Math.sin(i*.147-t*.93);
      const prev=p.joints[i-1],part=p.joints[i];
      part.a=a;part.x=prev.x-6*Math.cos(a);part.y=prev.y-6*Math.sin(a);
    }
    v.glow(0,0,150,'#96eaff',.26);p.draw(c,bed&&t>176?art.dreaming:art.head,t*.37,Dragon.tint);
    c.restore();
    // A veil of mist hides the change from gliding to the terrace.
    if(dock>0){
      if(dock>.5)Sanctuary.draw(v,s,q);
      c.fillStyle='rgba(12,30,62,'+Math.sin(dock*Math.PI)+')';c.fillRect(0,0,w,h);
    }
  }
  return {begin,update,paint};
})();
