'use strict';
const Koyarune=(()=>{
  const $=id=>document.getElementById(id);
  const {skies,moves,curve,prepare}=Journey;
  const canvas=$('sky'),renderer=new Scenery(canvas);
  const slots=SaveSlots(Journey.read);
  const save=slots.save;
  function restoreRadiance(){
    save.radiance=Dragon.radiance=Journey.radiance(save);
  }
  restoreRadiance();
  function persist(){
    save.radiance=Journey.radiance(save);
    save.breathTime=Math.min(300,Math.floor(sinceRest));
    return slots.persist();
  }
  const s={save,mode:'title',time:0,level:save.level,cam:{x:0,y:0},elapsed:0,
    get storageFailed(){return slots.failed}};
  let wall=0,prev=0,menuOrigin='',touch=matchMedia('(pointer:coarse)').matches;
  let pointer=null,tap=null,keys=new Set(),captionUntil=0,memorized='',cueText='';
  let audio=null,unlocked=false;
  const score=Score(save);
  Dragon.profile=save.dragon;
  const tint=()=>save.trail?Challenges.palettes[save.trail][1]:null;
  Dragon.tint=tint();
  let sinceRest=save.breathTime;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer=null,warningUntil=0,launchFlight=null,fromMap=false;
  const brook=$('brook');
  let streamGain=null,streamLevel=0;
  brook.volume=0;
  function nature(){
    if(s.quiet&&!document.hidden&&!save.mute&&s.quiet.phase!=='asleep')brook.play().catch(()=>{});
    else brook.pause();
  }
  const scoreVolume=.82;
  let fade=1,bellTail=0;
  const scoreLevel=()=>scoreVolume*fade*fade*(3-2*fade);

  function mixScore(dt){
    // Keep the same envelope through answers, replays and the pause menu.
    const inFlight=s.mode==='play'||(s.mode==='menu'&&menuOrigin==='play');
    const bells=(inFlight||s.quiet&&quietOrigin==='play')&&s.event?.g.kind==='echo'&&Challenges.locked(s.event);
    const q=s.quiet;
    const stream=q&&!q.paused?(q.ambience??.28):0;
    streamLevel+=(stream-streamLevel)*(1-Math.exp(-dt*1.8));
    if(!q&&streamLevel<.002&&!brook.paused)brook.pause();
    if(streamGain)streamGain.gain.setTargetAtTime(streamLevel,audio.currentTime,.04);
    else if(q||!brook.paused)brook.volume=streamLevel;
    if(bells)bellTail=.35;
    else if(bellTail>0)bellTail-=dt;
    const desired=s.den?s.den.volume:q?(q.volume??(Breath.active(q)?.56:.78)):1;
    const target=bells||bellTail>0?0:q?.paused?Math.min(.26,desired):desired;
    fade=fade>target?Math.max(target,fade-dt/.65):Math.min(target,fade+dt/1.6);
    score.update(dt,scoreLevel());
  }
  function musicState(){
    score.resume(unlocked&&!sceneHold&&s.den?.volume!==0);
    if(s.quiet?.paused)score.holdVoice(true);
    nature();
    $('music').firstElementChild.firstElementChild.setAttribute('href',save.mute?'#muted':'#sound');
    $('music').title=(save.mute?'Enable':'Mute')+' sound (M)';
    $('music').setAttribute('aria-label',save.mute?'Enable sound':'Mute sound');
  }
  function listen(){
    if(!unlocked||(!save.mute&&score.paused)){unlocked=true;musicState()}
    if(!save.mute){
      try{
        if(!audio){
          audio=new (window.AudioContext||window.webkitAudioContext)();
          // Some mobile browsers leave element volume fixed at one.
          if($('score').volume===1){
            score.mobile(audio);
            streamGain=audio.createGain();streamGain.gain.value=0;
            audio.createMediaElementSource(brook).connect(streamGain).connect(audio.destination);
          }
        }
        if(audio.state==='suspended')audio.resume().catch(()=>{});
      }catch{}
    }
  }
  // The three memory bells sit a whole tone higher and about 4 dB above the other cues.
  function chime(kind){
    if(!audio||save.mute)return;
    const now=audio.currentTime;
    const base={leaf:1350,rest:680,crane:1010,trick:905,bell1:516,bell2:696,bell3:932}[kind]||1160;
    const bell=kind.startsWith('bell');
    for(const [ratio,vol] of [[1,.026],[2.68,.004]]){
      const osc=audio.createOscillator(),gain=audio.createGain();
      osc.frequency.value=base*ratio;
      gain.gain.setValueAtTime(.00001,now);
      gain.gain.exponentialRampToValueAtTime(bell?vol*1.65:vol,now+(bell?.012:.018));
      gain.gain.exponentialRampToValueAtTime(.00001,now+(kind==='leaf'?.86:1.8));
      osc.connect(gain);gain.connect(audio.destination);osc.start(now);osc.stop(now+1.9);
    }
  }
  function toggleMusic(){save.mute=!save.mute;persist();musicState();if(!save.mute)listen()}
  function clearControls(){keys.clear();pointer=tap=null}
  function announce(line,duration=6,memory=false){
    $('caption').textContent=line;captionUntil=s.time+duration;
    s.memoryUntil=memory?captionUntil:0;
  }
  let reading=false;
  function mode(name){
    score.hush();reading=false;
    $('readAloud').hidden=name!=='ending'&&!(name==='menu'&&menuPage==='journal');
    s.mode=name;clearControls();
    $('studio').hidden=name!=='studio';
    $('scene').hidden=!['talk','intro','crossing'].includes(name);
    $('scene').className=name;
    if(name==='title')score.track('Koyarune');
    $('painting').hidden=!['title','ending'].includes(name);
    $('painting').style.backgroundImage='url("'+art[name==='ending'?'farewell':'cover'].src+'")';
    $('title').hidden=name!=='title';
    $('retreat').hidden=name!=='quiet';
    $('stop').hidden=$('hud').hidden=name!=='play';
    $('sheet').hidden=name!=='menu';
    $('tale').hidden=name!=='ending';
    if(name==='menu'){
      $('painting').hidden=!(name==='menu'&&menuOrigin==='title');
    }
    if(name==='title'){
      $('begin').querySelector('span').textContent=save.finished?'Replay story':save.bookmark||save.index||save.level?'Continue flight':'Begin flight';
      const label='Slot '+(slots.active+1)+(save.dragon?' · '+save.dragon.name:'');
      $('slotName').textContent=label;
      $('saveSlots').title='Save slots · '+label;
    }
    if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur();
    if(name==='play')updateHud();
  }
  function fadeIn(){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    $('fade').animate([{opacity:.53},{opacity:0}],{duration:950,easing:'ease-out'});
  }
  const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  const action=(id,label,primary=false,mark='')=>'<button data-act="'+id+'" class="'+(primary?'primary':'simple')+'">'+(mark?icon(mark):'')+label+(primary?icon('arrow'):'')+'</button>';
  function savePlace(){
    if(s.player&&s.level===save.level&&s.idx===save.index&&!save.finished&&!s.free){
      save.bookmark=Bedtime.bookmark(s,line);
    }
    return persist();
  }
  function sleep(){
    timer=null;
    const flight=['play','talk','intro','crossing'].includes(s.mode)||s.mode==='menu'&&menuOrigin==='play';
    const visiting=flight||s.mode==='quiet'&&quietOrigin==='play'||s.mode==='studio'&&menuOrigin==='play'&&s.world;
    const saved=visiting?savePlace():persist();
    const name=save.dragon?.name||'little dragon';
    s.den=Den.begin(renderer,s,flight,reduced);
    s.den.volume=fade;
    s.quiet=previous=null;sceneHold=false;
    breeze();mode('den');score.stopWarning();
    $('game').classList.remove('unfold');
    $('tools').hidden=$('drowsy').hidden=true;
    $('den').querySelector('h2').textContent='Good night, '+name+'.';
    $('den').querySelector('p').textContent=saved?
      'Progress saved. You can turn off the game now.':
      'This browser couldn’t save your progress. Your latest changes may be lost.';
    $('den').hidden=false;
    canvas.ariaLabel=name+' asleep in the moonlit den';
  }
  function checkTimer(){
    if(!timer)return;
    const now=Date.now(),cue=timer.check(now,!document.hidden);
    if(cue==='sleep'){sleep();return}
    if(cue==='warn'){
      const name=save.dragon?.name||'Your dragon',onTime=timer.end-now>=110000;
      $('drowsy').querySelector('span').textContent=name+' is getting sleepy. '+
        (onTime?'In two minutes, the moon will light the way home.':'The moon will soon light the way home.');
      $('drowsy').classList.add('visible');
      warningUntil=now+10500;
      score.warn(Narration.sleepy(name),onTime);
    }else if(warningUntil&&now>=warningUntil){
      warningUntil=0;$('drowsy').classList.remove('visible');score.stopWarning();
    }
  }
  function denFrame(dt){
    const q=s.den;
    q.time+=dt;
    Den.draw(renderer,q);
    q.volume=Math.min(q.volume,1-Breath.ease(clamp(q.time/8)));
    if(q.time>=8&&!q.silent){q.silent=true;score.resume(false);brook.pause()}
  }
  // A rest owns its own scene, leaving the flight and its current goal intact.
  let quietOrigin='title',quietCode='',wind=null;
  const charms={
    tree:['Ruffle the cherry tree','The butterflies are waking up.'],
    pond:['Call the koi','Even the fish can fly here.'],
    cub:['Sit with the little dragon','Two dragons dreaming under one tree.'],
    bell:['Ring the wind bell','Can you hear the very last shimmer?'],
    house:['Send up lanterns','A little light for someone far away.']
  };
  for(const [key,[name]] of Object.entries(charms)){
    const b=document.createElement('button');
    b.dataset.spot=key;b.ariaLabel=b.title=name;
    b.onclick=()=>{
      const q=s.quiet;
      q.effects[key]=q.time;q.note=charms[key][1];q.until=q.time+6;quietCode='';
      chime(({bell:'bell2',tree:'leaf',pond:'crane',cub:'rest',house:'trick'})[key]);
      b.blur();
    };
    $('spots').appendChild(b);
  }
  function breeze(){
    // A filtered rustle swells and falls with the animated dragon.
    const q=s.quiet;
    const audible=audio&&q&&q.phase!=='asleep'&&!save.mute&&!document.hidden&&!q.paused;
    if(!audible){
      if(wind){wind.src.stop();wind.src.disconnect();wind=null}
      return;
    }
    if(!wind){
      const buf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
      const samples=buf.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
      src.buffer=buf;src.loop=true;
      filter.type='lowpass';filter.Q.value=-3;
      gain.gain.value=0;src.connect(filter).connect(gain).connect(audio.destination);src.start();
      wind={src,filter,gain};
    }
    const rush=q.phase==='out'?Math.sin((Math.PI/2)*Math.min(1,q.clock*1.7))*q.amount:q.amount*.58;
    wind.filter.frequency.setTargetAtTime(490+750*q.amount,audio.currentTime,.15);
    wind.gain.gain.setTargetAtTime((.007+.061*rush)*(q.volume??1),audio.currentTime,.14);
  }
  function openQuiet(place,day=false,finale=false,program=null){
    const from=s.mode==='play'&&!reduced?Passage.capture(renderer,s):null;
    score.hush();
    if(!s.quiet)quietOrigin=s.mode==='menu'?menuOrigin:s.mode;
    s.quiet=Breath.create(save,place,day);
    s.quiet.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    quietCode='';
    Object.assign(s.quiet,{from,finale});
    if(finale)s.quiet.ambience=0;
    if(program)Lullaby.begin(s.quiet,program);
    if(place!==null){
      Breath.start(s.quiet);sinceRest=0;s.coin=null;memorized='';persist();
    }
    mode('quiet');nature();
    $('calmTitle').textContent=place===null?'Sanctuary':skies[place].name;
    quietFrame(0);
  }
  function openLullaby(kind){
    openQuiet(null,false,false,kind);score.track(kind==='drift'?'Ripples':'Orchard');
    $('calmTitle').textContent=kind==='peace'?'A Little Peace':'Drift Away';
    quietFrame(0);
  }
  function openFinale(){
    openQuiet(14,false,true);
    $('calmTitle').textContent='The last storm';
    quietCode='';quietFrame(0);
  }
  function leaveQuiet(){
    const q=s.quiet,finale=q.finale;
    score.hush();
    if(q.from&&!q.back&&!finale){
      q.from=Passage.capture(renderer,s);
      q.paused=false;q.back=true;
      q.progress=Math.min(1,q.time/1.65);return;
    }
    if(finale&&q.landing&&!reduced){
      q.hideDragon=true;Sanctuary.draw(renderer,s,q);
      s.lastSea=Passage.capture(renderer,s,q.landing);
    }
    s.quiet=null;breeze();
    $('daylight').hidden=true;
    $('game').classList.remove('unfold');
    if(finale){
      s.idx=s.world.targets.length;s.event=null;finish();return;
    }
    mode(quietOrigin);
    if(quietOrigin==='play'){
      renderer.frame(s,0);
      if(save.bloom[s.level])announce('Flowers remember where we rested.',4.5);
    }
  }
  function playBreaths(){
    Breath.start(s.quiet);quietCode='';
    quietHud(s.quiet);
  }
  function quietHud(q){
    const active=Breath.active(q),home=q.place===null,end=q.complete;
    const notice=q.until>q.time;
    const code=end?'unguided':[q.phase,q.round,q.day,q.paused,q.hide,notice,q.note,q.words,q.clip].join('|');
    if(code!==quietCode){
      quietCode=code;
      $('game').classList.toggle('unfold',q.hide);
      $('daylight').hidden=active||!home||!!q.program;
      $('daylight').innerHTML=icon(q.day?'moon':'sun');
      $('daylight').ariaLabel=$('daylight').title=q.day?'See the stars':'See sunrise';
      $('leaveCalm').hidden=!!end;
      $('leaveCalm').querySelector('span').textContent=q.finale?'To the boat':q.program?'Title screen':q.hide?'Show controls':active?home?'Stop':'Leave':quietOrigin==='play'?'Resume flight':quietOrigin==='title'?'Title screen':'Back';
      $('spots').hidden=active||!home||q.hide||!!q.program;
      $('buds').hidden=!active||!!end;
      [...$('buds').children].forEach((b,i)=>b.classList.toggle('open',i<=q.round));
      let words='',hint='',actions='',clip=null;
      const btn=(id,name,main=false)=>'<button data-calm="'+id+'" class="'+(main?'primary':'simple')+'">'+name+'</button>';
      if(end){
        // Keep this same button mounted as the next silent breaths pass.
        const flight=quietOrigin==='play';
        actions=btn(flight?'leave':'return',flight?'Resume flight':'Return to sanctuary',true);
      }else if(q.paused){
        words='A quiet pause';actions=btn('resume','Resume',true);
      }else if(q.program){
        words=q.words;hint=q.hint;clip=q.clip;
        actions=q.phase==='asleep'?btn('leave','Title screen'):btn('pause','Pause');
      }else if(active){
        words={settle:'Get comfortable',in:'Breathe in',out:'Breathe out'}[q.phase];
        if(q.phase==='settle')hint=q.finale?'We can let this storm pass together.':'You can just watch.';
        clip=q.phase==='settle'?(q.finale?'rest3':'rest0'):q.phase==='in'?'rest1':'rest2';
        actions=btn('pause','Pause');
      }else{
        words=notice?q.note:'A little place to rest';
        hint=notice?'Touch the sparkles to play.':'Take three easy breaths or just watch. Touch a sparkle to play.';
        actions=btn('auto',icon('lotus')+'Breathe together',true)+btn('stay','Just watch');
      }
      if(q.hide||end||q.back)score.hush();
      else if(q.paused)score.holdVoice(true);
      else if(clip!==q.lastClip){
        if(clip)score.read(clip);else score.hush();
        q.lastClip=clip;
      }else score.holdVoice(false);
      $('breathWords').textContent=words;$('softHint').textContent=hint;
      $('calmActions').innerHTML=actions;
    }
    if(!$('spots').hidden){
      for(const b of $('spots').children){
        const pt=q.spots[b.dataset.spot];
        b.hidden=!pt;
        if(pt)b.style.transform='translate('+pt[0].toFixed(1)+'px,'+pt[1].toFixed(1)+'px) translate(-50%,-50%)';
      }
    }
  }
  function quietFrame(dt){
    const q=s.quiet;
    if(q.back){
      q.progress-=dt/1.2;
      if(q.progress<=0){leaveQuiet();return}
    }else if(q.program){
      if(Lullaby.update(q,dt)){
        save.rests=Math.min(5,save.rests+1);persist();nature();
      }
    }else if(Breath.tick(q,dt,save)){
      sinceRest=0;persist();
      if(q.place!==null)s.light=1;
    }
    breeze();
    if(q.program)Lullaby.paint(renderer,s,q);
    else{
      if(!q.back)q.progress=Math.min(1,q.time/1.65);
      q.hideDragon=!!q.from&&q.progress<1;
      Sanctuary.draw(renderer,s,q);
      if(q.hideDragon)Passage.glide(renderer,q.from,q.landing,Breath.ease(q.progress),q.time,tint(),true);
    }
    quietHud(q);
  }
  function backQuiet(){
    const q=s.quiet;
    if(q.back)return;
    if(q.program||q.place!==null){leaveQuiet();return}
    if(q.hide){q.hide=false;quietHud(q);return}
    if(Breath.active(q)){
      score.hush();q.phase='idle';q.complete=false;q.round=0;q.amount=0;q.paused=false;q.waves=[];
      quietHud(q);return;
    }
    leaveQuiet();
  }
  $('slow').onclick=()=>menu('journeys');
  $('garden').onclick=()=>openQuiet(null);
  $('breatheHere').onclick=()=>openQuiet(s.level);
  $('daylight').onclick=()=>{s.quiet.day=!s.quiet.day;$('daylight').blur()};
  $('leaveCalm').onclick=backQuiet;
  $('calmActions').onclick=event=>{
    const action=event.target.closest('[data-calm]')?.dataset.calm;
    const q=s.quiet;
    if(!action||!q||q.back)return;
    if(action==='leave'){leaveQuiet();return}
    if(action==='return'){backQuiet();return}
    if(action==='stay')q.hide=true;
    else if(action==='pause'||action==='resume')q.paused=action==='pause';
    else playBreaths();
    quietHud(q);
  };
  function calmKey(k){
    const q=s.quiet;
    if(q.back)return;
    if(k==='Escape'){backQuiet();return}
    if(q.hide){q.hide=false;quietHud(q);return}
    if(q.complete){
      if(k==='Enter'||k==='Space')$('calmActions').querySelector('button').click();
      return;
    }
    if(k==='KeyP'&&(Breath.active(q)||q.program&&q.phase!=='asleep')){
      q.paused=!q.paused;quietHud(q);return;
    }
    if(k!=='Space'&&k!=='Enter')return;
    if(q.phase==='asleep'){leaveQuiet();return}
    if(q.paused)q.paused=false;
    else if(!q.program&&!Breath.active(q))playBreaths();
    else q.paused=true;
  }
  function quietPointer(e){
    const q=s.quiet;
    if(e.target.closest('button'))return;
    if(q.hide){q.hide=false;quietHud(q);return}
  }
  let mapRegion=0,journalPage=0,menuPage='';
  const number=i=>String(i+1).padStart(2,'0');
  const earned=records=>records.filter(Boolean).length;
  const storageNote=()=>s.storageFailed?'Storage is unavailable. Progress lasts for this session.':'Progress is saved on this device.';
  let eraseTarget=null;
  function slotCard(record,i){
    const active=slots.active===i,used=slots.occupied(record),sky=skies[record.level];
    const summary=record.finished?'Story complete':'Flight '+number(record.level)+' · '+sky.name;
    return '<div class="slotRow '+(used?'saved':'vacant')+(active?' active':'')+'">'+
      '<button data-act="slot'+i+'" class="slotPick" aria-pressed="'+active+'"'+(used?' data-art="'+sky.art+'"':'')+'>'+
      '<span class="slotPortrait">'+(record.dragon?'<canvas width="240" height="120" aria-hidden="true"></canvas>':used?icon('lotus'):'+')+'</span>'+
      '<span class="slotInfo"><small>Slot '+(i+1)+(active?'　✦ Active':'')+'</small>'+
      '<span class="slotLabel" dir="auto"></span>'+(used?'<span class="slotSky">'+summary+'</span>':'')+'</span>'+
      icon('arrow')+'</button>'+
      (used?'<button class="slotErase" data-act="erase'+i+'" aria-label="Erase slot '+(i+1)+'">'+icon('erase')+'Erase</button>':'')+
      '</div>';
  }
  function resetForSlot(){
    restoreRadiance();
    sinceRest=save.breathTime;
    Dragon.profile=save.dragon;Dragon.tint=tint();
    Object.assign(s,{level:save.level,idx:save.index,world:null,player:null,free:false,
      event:null,trick:null,flourish:null,coin:null,garden:null,lastSea:null});
    previous=null;sceneHold=false;bellTail=0;
    renderer.reset();mode('title');musicState();
  }
  function chooseSlot(i){
    if(i===slots.active){
      mode(menuOrigin);
    }else{
      if(menuOrigin==='play'){
        if(timer)savePlace();else persist();
      }
      slots.select(i);resetForSlot();
    }
    if(!slots.occupied(save))begin();
  }
  function menu(page){
    menuPage=page;
    if(s.mode!=='menu')menuOrigin=s.mode;
    mode('menu');
    const panel=$('sheet');
    panel.classList.toggle('wide',page==='map');
    panel.classList.toggle('slotPanel',page==='slots'||page==='erase');
    panel.classList.toggle('timerPanel',page==='timer');
    if(page!=='erase')eraseTarget=null;
    let html='',records;
    if(page==='timer'){
      html='<div class="eyebrow">For parents</div><h2 id="timerTitle">Flight timer</h2>'+
        '<p class="timerNote"></p>'+
        '<div class="durations" role="radiogroup" aria-labelledby="timerTitle">'+
        Bedtime.minutes.map(n=>'<label><input type="radio" name="minutes" value="'+n+'" '+(!n?'checked':'')+'>'+
          '<span>'+(n?n+' minutes':'No timer')+'</span></label>').join('')+'</div>'+
        action('launch','Take flight',true)+action('close','Back');
    }else if(page==='slots'){
      records=slots.list();
      html='<div class="eyebrow">Koyarune</div><h2>Save slots</h2>'+
        '<p class="small">Choose a slot. Each journey saves separately.</p>'+
        '<div class="slotList">'+records.map(slotCard).join('')+'</div>'+
        '<p class="small">'+(menuOrigin==='play'?'Switching slots leaves this flight at its last checkpoint. ': '')+storageNote()+'</p>'+
        action('close','Back');
    }else if(page==='erase'){
      html='<div class="eyebrow">Slot '+(eraseTarget.i+1)+'</div><h2>Erase this journey?</h2>'+
        '<p class="eraseName" dir="auto"></p><p>This will erase the dragon, garden, and all progress in this slot. This cannot be undone.</p>'+
        action('slots','Keep journey',true)+action('confirmErase','Erase journey',false,'erase');
    }else if(page==='journeys'){
      html='<div class="eyebrow">Koyarune</div><h2>Quiet journeys</h2><p>Rest your hands. Your dragon knows the way.</p>'+
        '<div class="journeys">'+[
          ['peace','wood','A Little Peace','3 min','Watch the flower open, listen for birds and rest among the clouds.'],
          ['drift','lake','Drift Away','5 min','Fly from sunset to starlight. Fall asleep under the cherry tree.'],
          ['explore','day','Free flight','Any length','Choose an open sky to explore or find a hidden crane.']
        ].map(([id,artwork,name,duration,line])=>'<button data-act="'+id+'"><span data-art="'+artwork+'">'+name+'<small>'+duration+'</small></span><span>'+line+'</span></button>').join('')+
        '</div>'+action('close','Back');
    }else if(page==='pause'){
      html='<div class="eyebrow">'+(s.free?'Free flight':'Flight '+number(s.level)+' / '+skies.length)+'</div><h2>'+s.world.region.name+'</h2>'+
        action('close','Resume',true)+action('garden','Sanctuary',false,'lotus')+action('guide','Flight guide',false,'book')+action('map','Sky map',false,'map')+
        '<div class="settings">'+action('dragon','My dragon',false,'leafSpirit')+
        action('voice','Narration　'+(save.voice?'On':'Off'))+'</div>'+
        action('gentle','Gentle mode　'+(save.gentle?'On':'Off'))+
        '<p class="small">Gentle mode widens openings, slows the koi and shows the bell patterns.</p>'+
        (!s.free?action('retry','Restart this flight'):'')+
        '<div class="settings">'+action('slots','Save slots',false,'slots')+action('title','Title screen')+'</div>'+
        '<p class="small">Slot '+(slots.active+1)+' · '+storageNote()+'</p>';
    }else if(page==='guide'){
      const row=(name,desc,id)=>'<div class="row"><b>'+(id?icon(id):'')+name+'</b><span>'+desc+'</span></div>';
      html='<div class="eyebrow">Koyarune</div><h2>Flight guide</h2><p>Follow the gold star. Each sky teaches a new part of the journey.</p><div class="guideList">'+
        row('Steer',touch?'Tap or drag toward your destination':'Drag, use the arrow keys or WASD')+
        row('Glowing rings','Fly into a ring and your dragon will do the trick','loop')+
        row('Moon loop',touch?'Tap Loop':'<kbd>Space</kbd> or <kbd>J</kbd>','loop')+
        row('Sky vault',touch?'Tap Vault':'<kbd>↑</kbd> + <kbd>Space</kbd> or <kbd>K</kbd>','rise')+
        row('River dive',touch?'Tap Dive':'<kbd>↓</kbd> + <kbd>Space</kbd> or <kbd>L</kbd>','dive')+
        row('Land','Let go over a golden platform')+
        '</div><p class="small">Use the lotus to breathe with your dragon and earn a gold seal. Find paper cranes to unlock trail colors.'+(touch?'':' Hold Shift for speed. Press Esc to pause.')+'</p>'+
        action('close',menuOrigin==='play'?'Resume':'Back',true)+action('map','Sky map',false,'map')+
        '<p class="small">A game by Derek Story, created with AI assistance.<br>ImageGen created the illustrations. Sound generated the piano music, brook sounds and voices.</p>';
    }else if(page==='journal'){
      const i=journalPage,region=skies[i];
      html='<div class="eyebrow">Flight journal　·　'+number(i)+'</div><h2>'+region.name+'</h2>'+
        '<div class="journalArt"><div data-art="'+region.art+'"></div></div>'+
        '<p>'+region.opening+'</p>'+action('listen'+i,'Listen again',false,'sound')+
        (save.wins[i]?'<div class="logLines">'+region.lines.map((t,j)=>'<p><b>'+(j%2?'You':region.guest)+'</b> '+t.replaceAll('@','my friend')+'</p>').join('')+'</div>':'')+
        (save.wins[i]?'<p>'+region.close+'</p>':'<p class="small">Finish this flight to reveal its story.</p>')+
        (save.cranes[i]?'<p class="memory">'+region.memory+'</p>':'<p class="small">Find the paper crane to uncover a memory.</p>')+
        '<nav class="pages">'+(i?action('entry'+(i-1),'Previous'):'<span></span>')+action('returnMap','Sky map',false,'map')+
        (i<save.open?action('entry'+(i+1),'Next'):'<span></span>')+'</nav>';
    }else if(page==='retry'){
      html='<h2>Restart this flight?</h2><p>Return to the start of '+s.world.region.name+'. Your cranes and seals will stay with you.</p>'+action('confirm','Restart flight',true)+action('close','Keep flying');
    }else{
      const start=mapRegion*3;
      const craneCount=earned(save.cranes),seals=earned(save.perfect);
      html='<div class="eyebrow">'+earned(save.wins)+' / '+skies.length+' flights　·　'+craneCount+(craneCount===1?' crane':' cranes')+'　·　'+seals+(seals===1?' seal':' seals')+'</div><h2>Sky map</h2>'+
        '<nav class="regions">'+Journey.regions.map((region,i)=>'<button data-act="region'+i+'" aria-pressed="'+(i===mapRegion)+'"><b>'+['I','II','III','IV','V','VI','VII','VIII'][i]+'</b><span>'+region+'</span></button>').join('')+'</nav>'+
        '<div class="eyebrow subregion">'+Journey.regions[mapRegion]+'</div><div class="levels">'+
        skies.slice(start,start+3).map((region,j)=>{
          const i=j+start,locked=i>save.open;
          const isCurrent=i===save.level&&!save.finished;
          const labels=[save.wins[i]?'Cleared':'',save.cranes[i]?'Crane':'',save.perfect[i]?'Gold seal':''].filter(Boolean);
          return '<article class="level '+(locked?'locked':isCurrent?'current':'')+'"><div class="vista" data-art="'+region.art+'"><div class="flag">'+
            number(i)+'　'+(locked?'Locked':labels.join(' · ')||(isCurrent?'Current flight':'Open'))+'</div><h3>'+region.name+'</h3></div>'+
            '<div class="mapDetail"><p>'+region.lesson+'</p><div class="mapActions">'+(locked?'<small>Finish flight '+number(i-1)+' to open</small>':
            '<button data-act="fly'+i+'">'+(isCurrent&&save.index?'Continue':save.wins[i]?'Replay':'Play')+icon('arrow')+'</button><button data-act="free'+i+'">Free flight</button>')+'</div></div></article>';
        }).join('')+'</div><div class="trailPicker"><span>Tail light</span>'+
        Challenges.palettes.map(([name,col,cost],i)=>'<button data-act="trail'+i+'" style="--hue:'+col+'" title="'+name+'" aria-label="'+name+'" aria-pressed="'+(save.trail===i)+'" '+(craneCount<cost?'disabled':'')+'>'+(craneCount<cost?cost:'')+'</button>').join('')+'</div>'+
        '<p class="small">Find cranes for new colors. Breathe in a sky to earn its gold seal.</p>'+
        '<div class="links">'+action('entry'+Math.min(save.open,Math.max(start,Math.min(start+2,menuOrigin==='play'?s.level:save.level))),'Flight journal',false,'book')+
        action('close',menuOrigin==='play'?'Resume':'Back')+'</div>';
    }
    panel.innerHTML='<div class="panel">'+html+'</div>';
    if(page==='timer'){
      panel.style.setProperty('--den','url("'+art.den.src+'")');
      panel.querySelector('.timerNote').textContent='When time is up, '+save.dragon.name+
        ' will fall asleep in the den. '+(s.storageFailed?'This browser can’t save your progress.':'Your place will be saved automatically.');
      panel.querySelector('input:checked').focus({preventScroll:true});
    }
    panel.querySelectorAll('[data-art]').forEach(b=>b.parentNode.style.setProperty('--view','url("'+art[b.dataset.art].src+'")'));
    panel.querySelectorAll('.slotPick').forEach((b,i)=>{
      const record=records[i];
      b.querySelector('.slotLabel').textContent=record.dragon?.name||(slots.occupied(record)?'Saved journey':'New journey');
      if(record.dragon)Dragon.paintPortrait(b.querySelector('canvas'),record.dragon);
    });
    if(eraseTarget)panel.querySelector('.eraseName').textContent=eraseTarget.name;
    panel.scrollTop=0;
  }
  function begin(){
    if(!save.dragon){studio(begin);return}
    offerTimer(()=>{
      if(save.finished){
        Object.assign(save,{level:0,index:0,lights:0,finished:false,bookmark:null});persist();
      }
      enter(save.level,false,save.index);
    },false);
  }
  function offerTimer(launch,map){
    if(timer||map&&menuOrigin==='play'){launch();return}
    launchFlight=launch;fromMap=map;
    if(s.mode==='studio')mode('title');
    menu('timer');
  }
  function handle(what){
    if(what==='launch'&&launchFlight){
      const launch=launchFlight;launchFlight=null;
      timer=Bedtime.timer(Number($('sheet').querySelector('input:checked').value),Date.now());
      if(timer)setTimeout(checkTimer,Math.max(0,timer.end-Date.now()));
      launch();return;
    }
    if(what==='close'){
      if(menuPage==='timer'&&s.mode==='menu'){
        launchFlight=null;
        if(fromMap)menu('map');else mode('title');
      }else if(menuPage==='erase'&&s.mode==='menu')menu('slots');
      else if(menuPage==='slots'&&s.mode==='menu'&&menuOrigin==='play')menu('pause');
      else mode(menuOrigin);
    }
    else if(what==='slots')menu('slots');
    else if(what.startsWith('slot'))chooseSlot(Number(what.slice(4)));
    else if(what.startsWith('erase')){
      const i=Number(what.slice(5)),record=slots.list()[i];
      eraseTarget={i,name:record.dragon?.name||skies[record.level].name};
      menu('erase');
    }else if(what==='confirmErase'&&eraseTarget){
      const {i}=eraseTarget;
      slots.clear(i);
      if(i===slots.active)resetForSlot();
      menu('slots');
    }
    else if(what==='title'){
      if(timer&&s.mode==='menu'&&menuOrigin==='play')savePlace();
      mode('title');
    }
    else if(what==='garden')openQuiet(null);
    else if(what==='peace'||what==='drift')openLullaby(what);
    else if(what==='explore'){mapRegion=Math.floor(save.level/3);menu('map')}
    else if(what==='breathe')openQuiet(s.level);
    else if(what==='dragon')studio();
    else if(what==='voice'){
      save.voice=!save.voice;persist();menu('pause');
      if(!save.voice)score.stopWarning();
    }else if(what.startsWith('listen')){
      enableVoice();score.read(...Narration.journal(+what.slice(6),save));
    }
    else if(what==='guide'||what==='retry')menu(what);
    else if(what.startsWith('entry')){
      journalPage=Number(what.slice(5));menu('journal');
    }else if(what==='returnMap'){
      mapRegion=Math.floor(journalPage/3);menu('map');
    }else if(what==='map'){
      mapRegion=Math.floor((menuOrigin==='play'?s.level:save.level)/3);menu('map');
    }else if(what==='gentle'){
      save.gentle=!save.gentle;persist();
      if(s.event)s.event.help=save.gentle?Math.max(s.event.help,3):Math.min(4,s.event.errors);
      menu('pause');
    }else if(what==='confirm'){
      if(s.level===save.level&&!save.finished){save.index=0;save.lights=0;save.bookmark=null;persist()}
      enter(s.level,false,0);
    }else if(what.startsWith('region')){mapRegion=Number(what.slice(6));menu('map')}
    else if(what.startsWith('trail')){
      const index=Number(what.slice(5));
      if(Challenges.palettes[index][2]<=earned(save.cranes)){
        save.trail=index;Dragon.tint=tint();persist();
        $('sheet').querySelectorAll('.trailPicker button').forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
      }
    }else if(what.startsWith('free')||what.startsWith('fly')){
      const free=what.startsWith('free'),level=Number(what.slice(free?4:3));
      if(level<=save.open){
        if(timer&&menuOrigin==='play')savePlace();
        const launch=()=>offerTimer(()=>enter(level,free,!free&&level===save.level&&!save.finished?save.index:0),true);
        if(!save.dragon)studio(launch);else launch();
      }

    }else if(what==='again')enter(s.level,true,0);
  }
  function encounter(){
    s.event=s.free?null:Challenges.start(s.world.targets[s.idx],s.level,save.gentle);
    memorized='';
  }
  function enter(level,free,idx,joining=false){
    if(!save.dragon){studio(()=>enter(level,free,idx,joining));return}
    score.hush();score.track(skies[level].music);s.coin=null;
    Object.assign(s,{level,free,idx,world:prepare(level),hold:0,trick:null,flourish:null,elapsed:0,landed:null,depart:0,look:1,still:0,memoryUntil:0,
      light:free||save.bloom[level]?1:idx/skies[level].course.length});
    const {x,y}=s.world.targets[idx-1]?.exit||{x:s.world.region.start[0],y:s.world.region.start[1]};
    s.player=new Dragon(x,y);s.cam={x:x+Math.min(renderer.W*.106,Math.max(-54,renderer.W*.5-494)),y};
    renderer.reset();cueText='';$('cue').textContent='';encounter();
    const spot=!free&&save.level===level&&save.index===idx?save.bookmark:null;
    if(spot){
      s.player=new Dragon(clamp(spot.x,135,s.world.width-135),clamp(spot.y,145,1880));
      s.cam={x:s.player.x+renderer.W*.096,y:s.player.y};
      Bedtime.restore(s.event,spot);
    }else if(!free&&save.level===level&&save.lights&&s.event?.g.nodes){
      s.event.n=save.lights;s.event.phase='run';
      s.event.aim=s.event.g.nodes[save.lights];
      const last=s.event.g.nodes[save.lights-1];
      s.player=new Dragon(last.x,last.y);s.cam={x:last.x+renderer.W*.106,y:last.y};
    }
    $('chapterName').textContent=(free?'':number(level)+'　')+skies[level].name;
    announce(free?(save.cranes[level]?'The whole sky is yours.':'Be still. Blue sparks lead to a hidden crane.'):idx||spot?'The wind remembers where you were.':skies[level].opening,8.5);
    if(joining){captionUntil=0;return}
    if(spot?.line!==undefined&&s.world.targets[idx].kind==='visit')talk(spot.line);
    else if(!idx&&!free&&!spot){captionUntil=0;intro()}else mode('play');
    fadeIn();
  }
  const scene=$('scene');
  let sceneClock=0,sceneHold=false,previous=null,line=0;
  function studio(launch){
    score.hush();
    const back=s.mode;
    if(back==='title')menuOrigin='title';
    mode('studio');
    Studio.open(save.dragon,profile=>{
      if(profile){
        save.dragon=Dragon.profile=profile;persist();
        if(launch){launch();return}
      }
      mode(back);
      if(back==='menu'){
        if(menuOrigin==='play')renderer.frame(s,0);
        menu(launch?'map':'pause');
      }
    },!!launch);
  }
  $('editDragon').onclick=()=>studio();
  function intro(){
    const page=skies[s.level];
    sceneClock=0;sceneHold=false;
    mode('intro');
    scene.innerHTML='<div class="inscription"><div class="eyebrow">'+number(s.level)+'　·　'+
      (s.level<15?'The dragon’s tale':'Nao’s tale')+'</div><h2>'+page.name+'</h2><p>'+page.opening+'</p></div>'+
      '<div class="sceneButtons"><button class="simple" data-page="read">'+icon('sound')+'Listen again</button>'+
      '<button class="simple" data-page="hold">'+icon('pause')+'Pause</button><button class="simple" data-page="next">Fly on '+icon('arrow')+'</button></div>';
    score.read('sky'+s.level,s.level);
  }
  function speak(){
    const page=skies[s.level],you=line%2;
    const who=you?save.dragon.name:page.guest,clip=Narration.line(s.level,line);
    score.read(clip);
    const playback=clip?'<button class="lineVoice" data-page="repeat" aria-label="Listen again" title="Listen again">'+icon('sound')+'</button>':'';
    scene.innerHTML='<div class="speech"><canvas width="360" height="300"></canvas><div class="words"><div class="eyebrow"></div><p aria-live="polite"></p>'+
      '<nav>'+playback+'<button data-page="skip">Skip</button><button data-page="prev" '+(line?'':'hidden')+'>Back</button>'+
      '<button data-page="next">'+(line===page.lines.length-1?'Fly on':'Next')+icon('arrow')+'</button></nav></div></div>';
    scene.querySelector('.eyebrow').textContent=who;
    scene.querySelector('p').textContent=page.lines[line].replaceAll('@',()=>save.dragon.name);
    const canvas=scene.querySelector('canvas'),c=canvas.getContext('2d');
    if(you)c.drawImage(Dragon.portrait(save.dragon),0,54,355,188);
    else Passage.actor(c,page.actor,178,300,295);
  }
  function talk(start=0){
    s.memoryUntil=captionUntil=0;
    s.player.vx=s.player.vy=0;s.player.face=1;s.trick=s.landed=null;
    mode('talk');line=Math.min(start,s.world.region.lines.length-1);speak();
  }
  function pageAction(action){
    if(s.mode==='talk'){
      if(action==='repeat'){
        enableVoice();score.read(Narration.line(s.level,line));return;
      }
      if(action==='prev'){line=Math.max(0,line-1);speak();return}
      if(action!=='skip'&&++line<skies[s.level].lines.length){speak();return}
      mode('play');advance();return;
    }
    if(action==='read'){
      sceneHold=false;score.resume(unlocked);
      enableVoice();
      if(s.mode==='crossing'){
        sceneClock=0;scene.querySelector('[data-page=hold]').textContent='Pause';
        score.read('close'+(s.level-1));
      }
      else intro();
      return;
    }
    if(action==='hold'){
      sceneHold=!sceneHold;
      score.resume(unlocked&&!sceneHold);
      scene.querySelector('[data-page=hold]').textContent=sceneHold?'Resume':'Pause';
      return;
    }
    if(sceneHold){sceneHold=false;score.resume(unlocked)}
    if(s.mode==='crossing'){previous=null;if(s.idx)mode('play');else intro()}
    else if(s.mode==='intro'){score.hush();mode('play')}
  }
  scene.onclick=e=>{
    const b=e.target.closest('[data-page]');
    if(b)pageAction(b.dataset.page);
    else if(s.mode==='talk'&&e.target.closest('.speech'))pageAction('next');
  };
  function storyFrame(dt){
    if(document.hidden||sceneHold)return;
    s.time+=dt;sceneClock+=dt;
    const p=s.player;
    if(s.mode==='talk'){
      const g=s.world.targets[s.idx];
      p.x+=(g.x-95-p.x)*(1-Math.exp(-dt*4));
      p.y+=(g.y-p.y)*(1-Math.exp(-dt*4));
      s.cam.x+=(g.x-32-s.cam.x)*(1-Math.exp(-dt*3));
      s.cam.y+=(g.y+renderer.H*.112-s.cam.y)*(1-Math.exp(-dt*3));
      p.pose(dt,s.time,0,false);
      renderer.frame(s,dt);return;
    }
    p.pose(dt,s.time,null,false);
    if(s.mode==='crossing'){
      const f=clamp(sceneClock/7);
      renderer.frame({...s,hideDragon:true},dt);
      Passage.glide(renderer,previous,Passage.flight(renderer,s),Breath.ease(f),s.time,tint(),false,!reduced);
      if(f===1&&(!score.speaking||sceneClock>13))pageAction('next');
    }else{
      renderer.frame(s,dt);
      if(sceneClock>=10.7&&(!score.speaking||sceneClock>17))pageAction('next');
    }
  }
  function finish(){
    const end=s.level===skies.length-1;
    save.wins[s.level]=true;
    save.open=Math.max(save.open,Math.min(skies.length-1,s.level+1));
    if(s.level===save.level&&!save.finished){
      if(end)save.finished=true;else save.level++;
      save.index=0;save.lights=0;save.bookmark=null;
    }
    persist();
    const page=skies[s.level];
    if(end){
      mode('ending');
      s.garden=Breath.create(save,null,true);
      s.garden.effects.house=0;
      $('tale').classList.add('final');
      $('tale').innerHTML='<div class="story"><div class="eyebrow">Koyarune　·　Epilogue</div><h2>Two trees</h2><p>'+page.close+'</p>'+
        action('again','Fly freely',true)+action('title','Title screen')+'</div>';
      score.read(...Narration.ending);return;
    }
    previous=s.lastSea||Passage.capture(renderer,s);s.lastSea=null;
    const next=s.level+1;
    enter(next,false,next===save.level&&!save.finished?save.index:0,true);
    sceneClock=0;sceneHold=false;
    mode('crossing');score.read('close'+(next-1));
    scene.innerHTML='<div class="inscription"><div class="eyebrow">'+page.name+'　✦　'+skies[next].name+'</div><p>'+page.close+'</p></div>'+
      '<div class="sceneButtons"><button class="simple" data-page="read">'+icon('sound')+'Listen again</button><button class="simple" data-page="hold">'+icon('pause')+'Pause</button><button class="simple" data-page="next">Fly on '+icon('arrow')+'</button></div>';
  }
  function checkpoint(){
    if(s.level===save.level&&!save.finished&&!s.free){
      save.bookmark=null;
      save.index=s.idx;
      save.lights=s.event?.g.nodes?s.event.n:0;
      persist();
    }
  }
  function advance(){
    const target=s.world.targets[s.idx],pt=s.event||moves[target.kind]?s.player:target;
    if(target.kind==='leaf')s.player.sparkTime=s.time;
    renderer.burst(pt.x,pt.y,target.kind==='leaf'?'#ffdf83':'#a6ffff',target.kind==='leaf'?23:42);
    // Let the player's final bell ring on its own.
    if(target.kind!=='echo')chime(target.kind==='leaf'?'leaf':'rest');
    s.hold=0;s.idx++;encounter();
    if(s.idx===s.world.targets.length){finish();return}
    checkpoint();
    updateHud();
  }
  function updateHud(){
    const e=s.event,goal=s.free?null:s.world.targets[s.idx],kind=goal?.kind;
    const distTo=goal?dist(s.player,goal):Infinity;
    const ring=!!moves[kind],performing=!!s.trick?.gate;
    const info=e?Challenges.status(e,touch):null;
    const lock=!!Challenges.locked(e);
    const code=[s.level,s.idx,touch,s.free,save.cranes[s.level],s.elapsed<13,performing,e?.phase,e?.g.kind==='koi'?0:e?.n,e?.help,e?.last,!!s.coin].join(',');
    if(code!==memorized){
      memorized=code;
      const count=s.world.targets.slice(0,s.idx).filter(pt=>pt.kind==='leaf').length;
      $('count').lastElementChild.textContent=count+' / '+s.world.total;
      $('count').firstElementChild.hidden=!!info;
      $('count').hidden=s.free||(info?!info.meter:kind!=='leaf');
      $('track').hidden=s.free;
      $('track').firstElementChild.style.width=(100*s.idx/s.world.targets.length)+'%';
      $('task').textContent=info?.task||(s.free?(save.cranes[s.level]?'Crane found':'Find the paper crane'):kind==='visit'?'Meet '+s.world.region.guest:s.coin?'Fly into the lotus to breathe':kind==='leaf'?'Gather the golden leaves':kind==='rest'?'Land on the glowing island':performing?moves[kind].name:'Fly into the glowing ring');
      $('touch').hidden=!touch||lock||ring;
      $('keys').hidden=touch||s.elapsed>=13||s.level>0||lock||ring;
      $('keys').innerHTML='<span><kbd>W A S D</kbd> Fly</span><span><kbd>Esc</kbd> Pause</span>';
      $('special').hidden=!lock;
      let special='';
      if(e?.phase==='ready')special='<button class="leap" data-answer="4">Leap</button>';
      if(e?.phase==='answer'||e?.phase==='show'){
        const show=e.phase==='show';
        const pattern=e.sequence.map((v,i)=>i<e.n?'✓':e.help||show&&i<=e.last?v:'·').join('　');
        special='<div class="pattern">'+pattern+'</div>';
        if(!show){
          special+=[1,2,3].map(v=>'<button data-answer="'+v+'">'+v+'</button>').join('')+'<button data-answer="0">Listen again</button>';
        }
      }
      if(e?.phase==='choose')special=Array.from({length:Wonders.buttons(e)},(_,i)=>
        '<button data-answer="'+(i+1)+'">'+(i+1)+'</button>').join('');
      $('special').innerHTML=special;
    }
    if(info&&info.meter&&$('count').lastElementChild.textContent!==info.meter)$('count').lastElementChild.textContent=info.meter;
    if(e?.phase==='ready')$('special').classList.add('gold');
    let text='';
    if(ring&&!performing&&distTo<600)text='Your dragon knows the way';
    if(kind==='rest'&&distTo<405)text=s.hold>0?'Rest here for one breath':s.landed===goal?'Stay still':'Let go over the golden light';
    if(kind==='visit')text='Fly to '+s.world.region.guest;
    if(s.coin)text='Three quiet breaths with '+save.dragon.name;
    if(info&&(s.elapsed>4||lock||e.phase!=='seek'||e.noticeTime>0))text=info.hint;
    if(s.memoryUntil>s.time&&!lock&&e?.phase!=='run')text='';
    // Keep flight prompts visual and leave the bells clear of story audio.
    if(e?.g.kind==='echo'&&e.phase==='show'&&score.speaking)score.hush();
    if(text && !cueText && s.elapsed>2.5)captionUntil=s.time;
    if(text!==cueText){$('cue').textContent=cueText=text}
    const showingCaption=s.time<captionUntil&&!text;
    $('caption').style.opacity=showingCaption?1:0;
    $('readAloud').hidden=!(showingCaption&&s.time<s.memoryUntil&&!lock);
  }
  function challengeStep(dt){
    const e=s.event,p=s.player;
    const wasLocked=Challenges.locked(e);
    Challenges.tick(e,p,dt);
    if(e.finale){e.finale=false;openFinale();return}
    if(e.burst){
      if(e.g.nodes&&!e.done)checkpoint();
      renderer.burst(e.burst.x,e.burst.y,'#ffeda9',16);chime('leaf');e.burst=null;
    }
    if(e.tone){
      if(score.speaking)score.hush();
      chime('bell'+e.tone);e.tone=0;
    }
    if(e.push){
      e.push=false;
      s.trick=null;s.landed=null;tap=null;
      p.x=e.g.x-34;p.vx=0;
    }
    if(Challenges.locked(e)){
      if(!wasLocked){
        clearControls();s.trick=null;s.landed=null;
      }
      const a=Challenges.anchor(e),air=e.phase==='air';
      const factor=air?1:1-Math.exp(-dt*8);
      const dx=(a.x-p.x)*factor,dy=(a.y-p.y)*factor;
      p.vx=air?dx/dt:0;p.vy=air?dy/dt:0;p.x+=dx;p.y+=dy;p.face=1;
      p.pose(dt,s.time,air?Math.atan2(dy,Math.abs(dx)+40)*.74:0,e.phase==='ready');
    }
    if(e.done){
      if(wasLocked){clearControls();p.vx=p.vy=0}
      advance();
    }
  }
  // Manual tricks are still available outside the story rings.
  function trick(kind){
    const goal=s.free?null:s.world.targets[s.idx];
    if(s.mode!=='play'||s.trick||moves[goal?.kind]||Challenges.locked(s.event))return;
    const p=s.player,edge=p.x+p.face*curve(kind,1)[0];
    const face=edge<110||edge>s.world.width-110?-p.face:p.face;
    s.landed=null;s.hold=0;tap=null;p.face=face;
    s.trick={kind,x:p.x,y:p.y,elapsed:0,face,duration:moves[kind].duration};
    chime('trick');
  }
  function enterRing(goal){
    const p=s.player;
    s.landed=null;s.hold=0;tap=null;
    s.flourish=s.trick=Figures.start(goal,p);
    s.trick.reduced=reduced;
    p.face=1;
    renderer.burst(goal.x,goal.y,Rings.colors[goal.kind][0],reduced?6:22);
    chime('trick');
  }
  function trickStep(dt){
    const f=s.trick,p=s.player;
    let x,y;
    if(f.gate){
      ({x,y}=Figures.step(f,dt));
    }else{
      f.elapsed=Math.min(f.duration,f.elapsed+dt);
      [x,y]=curve(f.kind,f.elapsed/f.duration);
    }
    const nx=f.x+f.face*x,ny=f.y+y;
    p.vx=(nx-p.x)/dt;p.vy=(ny-p.y)/dt;p.x=nx;p.y=ny;
    if(!f.gate&&Math.random()<.65)renderer.sparks.push({x:nx,y:ny,vx:0,vy:15,r:6,col:'#fdffbc',life:.75});
    const heading=f.gate&&f.elapsed<f.lead?0:Math.atan2(p.vy,p.vx);
    p.pose(dt,s.time,heading,false);
    if(f.elapsed>=f.duration){
      p.vx=(f.gate?205:130)*f.face;p.vy=0;s.trick=null;
      if(f.gate){f.finished=s.time;advance()}
    }
  }
  function move(dt){
    const p=s.player,goal=s.free?null:s.world.targets[s.idx];
    let dx=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
    let dy=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));
    const target=pointer?worldPoint(pointer):tap;
    let drive=keys.has('ShiftLeft')||keys.has('ShiftRight')?730:437;
    if(target){
      dx=target.x-p.x;dy=target.y-p.y;
      drive=Math.min(520,Math.hypot(dx,dy)*4.1);
      if(Math.hypot(dx,dy)<13){tap=null;dx=dy=0}
    }
    const mag=Math.hypot(dx,dy),moving=mag>0;
    let vx=mag?dx*drive/mag:0,vy=mag?dy*drive/mag:0;
    // The active island has a soft capture zone. Other islands are optional perches.
    const pads=[...s.world.islands,...s.world.scenery];
    const pad=pads.find(o=>{
      const floor=o.y-(o.kind?0:33);
      return Math.abs(o.x-p.x)<(o===goal?162:118)&&p.y>=floor-(o===goal?122:61)&&p.y<=floor+67;
    });
    if(s.landed&&moving){
      p.vy=dy>0?90:-160;s.landed=null;s.hold=0;s.depart=.24;
    }
    s.depart-=dt;
    if(pad&&!moving&&s.depart<=0)s.landed=pad;
    if(s.landed){
      const o=s.landed;
      const h=o.y-(o.kind?0:33);
      p.x+=(o.x+85-p.x)*(1-Math.exp(-dt*5.5));p.y+=(h-p.y)*(1-Math.exp(-dt*8.5));
      p.vx=p.vy=0;p.face=1;
      if(o===goal&&Math.abs(h-p.y)<18){
        s.hold=clamp(s.hold+dt/1.8);
        if(s.hold===1)advance();
      }
    }else{
      const response=1-Math.exp(-dt*(moving?7.7:10.5));
      p.vx+=(vx-p.vx)*response;p.vy+=(vy-p.vy)*response;
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      if(goal?.kind==='leaf'){
        // A passing leaf drifts toward the dragon, allowing forgiving curved lines.
        const r=dist(p,goal);
        if(r<145&&!moving){
          p.x+=(goal.x-p.x)*dt*4;p.y+=(goal.y-p.y)*dt*4;
        }
      }
    }
    const ax=p.x,ay=p.y;
    p.x=clamp(ax,135,s.world.width-135);p.y=clamp(ay,145,1880);
    if(ax!==p.x)p.vx=0;if(ay!==p.y)p.vy=0;
    p.pose(dt,s.time,null,!!s.landed);
  }
  function step(dt){
    s.time+=dt;s.elapsed+=dt;
    const {world,player:p,cam}=s;
    for(const o of world.islands)o.y=o.base+o.sway*Math.sin(s.time*1.13+o.index);
    if(!Challenges.locked(s.event)){
      if(s.trick)trickStep(dt);else move(dt);
    }
    if(s.event)challengeStep(dt);
    if(s.mode!=='play')return;
    const goal=s.free?null:world.targets[s.idx];
    if(s.flourish?.finished&&s.time-s.flourish.finished>1.8)s.flourish=null;
    if(!s.free){
      if(!s.trick?.gate&&Figures.touched(goal,p))enterRing(goal);
      // Let a lotus replace the next ordinary leaf. It never expires and
      // never interrupts a conversation or a multi-part puzzle.
      sinceRest+=dt;
      const first=!save.wins[0]&&s.idx===world.targets.length-6&&s.level===0&&!save.bloom[0];
      if(goal?.kind==='leaf'&&!s.coin&&s.level!==14&&(first||sinceRest>=263)){
        s.coin=goal;memorized='';
      }
      if(goal?.kind==='visit'&&dist(goal,p)<161){talk();return}
      if(goal?.kind==='leaf'&&dist(goal,p)<(s.coin?128:117)){
        const breathe=!!s.coin;s.coin=null;
        advance();
        if(breathe){openQuiet(s.level);return}
      }
    }
    if(!save.cranes[s.level]&&dist(p,world.crane)<100){
      save.cranes[s.level]=true;persist();s.player.sparkTime=s.time;chime('crane');
      renderer.burst(p.x,p.y,'#acffff',54);announce(world.region.memory,9,true);score.read('memory'+s.level);
    }
    const f=s.trick;
    s.still=Math.hypot(p.vx,p.vy)<25?s.still+dt:0;
    s.look+=(p.face-s.look)*(1-Math.exp(-dt*3.4));
    // Center the whole figure during tricks, without spinning the camera.
    let focusX=f?f.x+(f.kind==='loop'?115:275)*f.face:p.x+Math.min(renderer.W*.096,Math.max(-24,renderer.W*.5-470))*s.look;
    let focusY=f?f.y+(f.kind==='dive'?107:-122):p.y;
    if(f?.gate){
      const center=f.x+Figures.paths[f.kind].end.x*.5;
      const inView=clamp((renderer.W-730)/2,50,300);
      const settle=Breath.ease(clamp(f.elapsed/.82))*Breath.ease(clamp((f.duration-f.elapsed)/.67));
      const lead=clamp(renderer.W*.096,-20,140);
      focusX=p.x+lead+(clamp(center-p.x,-inView-188,inView+188)-lead)*settle;
      const mid=f.y+(f.kind==='dive'?172:f.kind==='rise'?-184:-166);
      focusY=p.y+(mid-p.y)*settle;
    }
    if(!f&&renderer.W<1120&&['glow','gate','dash'].includes(s.event?.g.kind)){
      const reach=renderer.W*.27;
      focusX=p.x+clamp((s.event.aim.x-p.x)*.46,-reach,reach);
    }
    if(Challenges.locked(s.event)){
      const g=s.event.g;
      focusX=g.x+(g.kind==='jump'?255:0);
      focusY=g.kind==='jump'?(g.y+g.end)*.5-60:g.y-(Wonders.puzzles.includes(g.kind)?28:0);
    }
    cam.x+=(focusX-cam.x)*(1-Math.exp(-dt*4.1));
    cam.y+=(focusY-cam.y)*(1-Math.exp(-dt*4.5));
    const desired=s.free||save.bloom[s.level]?1:s.idx/world.targets.length;
    s.light+=(desired-s.light)*(1-Math.exp(-dt*1.8));
    if(s.mode==='play')updateHud();
  }
  function frame(now){
    const dt=Math.min(.07,(now-prev)/1000)||0;prev=now;wall+=dt;
    checkTimer();
    Dragon.radiance+=(save.radiance-Dragon.radiance)*(1-Math.exp(-dt*2));
    if(s.mode==='den')denFrame(dt);
    else if(s.mode==='quiet')quietFrame(document.hidden?0:dt);
    else if(s.mode==='studio')Studio.draw(renderer,wall);
    else if(s.mode==='title'||(s.mode==='menu'&&menuOrigin==='title')){
      renderer.title(wall,false);
    }else if(s.mode==='ending'){
      s.garden.time+=dt;Sanctuary.draw(renderer,s,s.garden);
    }else if(['talk','intro','crossing'].includes(s.mode)){
      storyFrame(dt);
    }else if(s.mode==='play'){
      const steps=Math.ceil(dt*90);
      for(let i=0;i<steps&&s.mode==='play';i++)step(dt/steps);
      if(s.mode==='play')renderer.frame(s,dt);
    }
    mixScore(dt);
    if(!score.speaking)reading=false;
    const reader=$('readAloud');
    if(reader.classList.contains('reading')!==reading){
      reader.classList.toggle('reading',reading);reader.ariaLabel=reading?'Stop reading':'Replay story';
      reader.title=reader.ariaLabel+' (V)';
    }
    requestAnimationFrame(frame);
  }
  function worldPoint(point){
    return {x:s.cam.x+(point.x-renderer.w/2)/renderer.scale,y:s.cam.y+(point.y-renderer.h/2)/renderer.scale};
  }
  function enableVoice(){
    if(!save.voice||save.mute){save.voice=true;save.mute=false;persist();listen();musicState()}
  }
  function readStory(){
    if(reading&&score.speaking){score.hush();reading=false;return}
    let clips;
    if(s.mode==='ending')clips=Narration.ending;
    else if(s.mode==='menu'&&menuPage==='journal')clips=Narration.journal(journalPage,save);
    else if(s.mode==='play'&&s.time<s.memoryUntil&&!Challenges.locked(s.event))clips=['memory'+s.level];
    else return;
    enableVoice();
    score.read(...clips);
    reading=score.speaking;
  }
  $('readAloud').onclick=()=>{readStory();$('readAloud').blur()};
  function keydown(e){
    if(s.den||e.metaKey||e.ctrlKey||e.altKey)return;
    listen();
    const k=e.code;
    if(k==='KeyV'&&!e.repeat&&!$('readAloud').hidden&&!e.target.closest?.('input,select')){readStory();return}
    if(s.mode==='studio'){if(k==='Escape')Studio.cancel();return}
    if(s.mode==='menu'&&menuPage==='timer'){
      if(k==='Escape')handle('close');
      if(k==='Enter'&&!e.repeat&&e.target.tagName!=='BUTTON'){e.preventDefault();handle('launch')}
      return;
    }
    if(k==='Tab')return;
    if((k==='Enter'||k==='Space')&&document.activeElement?.tagName==='BUTTON'&&document.activeElement.matches(':focus-visible'))return;
    if(['Space','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault();
    if(e.repeat)return;
    if(k==='KeyM'){toggleMusic();return}
    if(k==='KeyF'){$('full').click();return}
    if(['talk','intro','crossing'].includes(s.mode)){
      if(k==='Escape')pageAction('skip');
      else if(k==='KeyP'&&s.mode!=='talk')pageAction('hold');
      else if(k==='Space'||k==='Enter')pageAction('next');
      return;
    }
    if(s.mode==='quiet'){calmKey(k);return}
    if(k==='KeyH'&&s.mode==='play'){openQuiet(s.level);return}
    if(k==='Escape'||k==='KeyP'){
      if(s.mode==='play')menu('pause');
      else if(s.mode==='menu')handle('close');
      else if(s.mode==='ending')mode('title');
      return;
    }
    if(s.mode!=='play'){
      if(k==='Enter'||k==='Space'){
        if(s.mode==='title')begin();
        else if(s.mode==='ending')handle('again');
        else if(s.mode==='menu')handle('close');
      }
      return;
    }
    if(Challenges.locked(s.event)){
      if(s.event.phase==='choose'&&/^(Digit|Numpad)[1-6]$/.test(k))Challenges.act(s.event,Number(k.at(-1)));
      if(k==='Space'&&s.event.phase==='ready')Challenges.act(s.event,4);
      else if(s.event.phase==='answer'){
        if(['Digit1','Digit2','Digit3','Numpad1','Numpad2','Numpad3'].includes(k))Challenges.act(s.event,Number(k.at(-1)));
        if(k==='KeyR')Challenges.act(s.event,0);
      }
      return;
    }
    if(!['KeyA','KeyW','KeyS','KeyD','ArrowLeft','ArrowUp','ArrowDown','ArrowRight','KeyJ','KeyK','KeyL','Space','ShiftLeft','ShiftRight'].includes(k))return;
    touch=false;tap=null;keys.add(k);
    if(k==='Space')trick(keys.has('KeyW')||keys.has('ArrowUp')?'rise':keys.has('KeyS')||keys.has('ArrowDown')?'dive':'loop');
    else if(k==='KeyJ')trick('loop');else if(k==='KeyK')trick('rise');else if(k==='KeyL')trick('dive');
  }
  document.addEventListener('keydown',keydown);
  document.addEventListener('keyup',e=>{
    keys.delete(e.code);
  });
  document.addEventListener('pointerdown',e=>{
    if(s.den)return;
    listen();
    if(e.pointerType==='touch'||e.pointerType==='pen')touch=true;
    if(s.quiet){quietPointer(e);return}
    if(e.target===canvas&&s.mode==='play'&&!pointer&&e.button===0){
      touch=true;
      if(Challenges.locked(s.event)){
        if(s.event.phase==='choose'){
          const a=worldPoint({x:e.clientX,y:e.clientY});
          Challenges.act(s.event,Wonders.tap(s.event,a));
        }
        if(s.event.phase==='answer'){
          const a=worldPoint({x:e.clientX,y:e.clientY}),g=s.event.g;
          for(let i=1;i<=3;i++){
            if(Math.hypot(a.x-g.x-(i-2)*210,a.y-g.y+100+(i===2?36:0))<93){Challenges.act(s.event,i);break}
          }
        }
        return;
      }
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start:performance.now()};tap=null;
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove',e=>{
    if(pointer?.id===e.pointerId){pointer.x=e.clientX;pointer.y=e.clientY}
  });
  canvas.addEventListener('pointerup',e=>{
    if(pointer?.id===e.pointerId){
      if(performance.now()-pointer.start<230&&!s.trick)tap=worldPoint(pointer);
      pointer=null;
    }
  });
  canvas.addEventListener('lostpointercapture',e=>{
    if(pointer?.id===e.pointerId)pointer=null;
  });
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  $('touch').addEventListener('click',e=>{const b=e.target.closest('[data-move]');if(b)trick(b.dataset.move)});
  $('sheet').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)handle(b.dataset.act)});
  $('tale').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)handle(b.dataset.act)});
  $('music').onclick=()=>{toggleMusic();$('music').blur()};
  $('full').hidden=!document.documentElement.requestFullscreen&&!document.documentElement.webkitRequestFullscreen;
  $('full').onclick=async()=>{
    $('full').blur();
    try{
      const el=document.documentElement;
      if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else await (el.requestFullscreen||el.webkitRequestFullscreen).call(el);
    }catch{}
  };
  function screenState(){
    const expanded=document.fullscreenElement||document.webkitFullscreenElement;
    $('full').firstElementChild.firstElementChild.setAttribute('href',expanded?'#shrink':'#expand');
    $('full').setAttribute('aria-label',expanded?'Exit fullscreen':'Enter fullscreen');
  }
  document.addEventListener('fullscreenchange',screenState);
  document.addEventListener('webkitfullscreenchange',screenState);
  $('special').addEventListener('click',e=>{
    const b=e.target.closest('[data-answer]');
    if(b){b.blur();Challenges.act(s.event,Number(b.dataset.answer))}
  });
  $('guide').onclick=()=>menu('guide');$('begin').onclick=begin;$('stop').onclick=()=>menu('pause');
  $('saveSlots').onclick=()=>menu('slots');
  $('roam').onclick=()=>{mapRegion=Math.floor(save.level/3);menu('map')};
  window.addEventListener('blur',()=>{
    clearControls();
  });
  document.addEventListener('visibilitychange',()=>{
    checkTimer();
    if(timer&&document.hidden&&s.mode==='play')savePlace();
    if(document.hidden&&s.mode==='play')menu('pause');
    // Hidden tabs already receive zero time in quietFrame. Keep the player's
    // pause choice intact, including during the unguided breathing loop.
    if(document.hidden&&s.quiet)breeze();
    musicState();
  });
  window.addEventListener('resize',()=>{
    renderer.resize();
    if(s.world&&s.mode==='menu'&&$('painting').hidden)renderer.frame(s,0);
  });
  mode('title');musicState();requestAnimationFrame(frame);
  return {state:s,renderer};
})();
