(() => {
  'use strict';
  const {Run,Journey,heroes,campaigns,skyHero,blessings,moves,specials,rivals,defaults,validKeys,keyLabel,bind,corners,padArrow}=Yoribane;
  // Phones in previews and tablets with a trackpad can report a fine primary pointer.
  const touchPointers=matchMedia('(pointer: coarse), (any-pointer: coarse)');
  let usedTouch=false;
  function wantsPads(){
    const {innerWidth:w,innerHeight:h}=window;
    return usedTouch||navigator.maxTouchPoints>0||touchPointers.matches||
      w<=760||(w<=1024&&(h>=w||h<=540));
  }
  let touch=wantsPads(),controller=false;
  const padLabels=['X','A','B','Y'];
  const padIcon=i=>`<svg class="pad-arrow" viewBox="-20 -20 40 40" aria-hidden="true"><path transform="scale(${corners[i].x} ${corners[i].y})" d="${padArrow}" fill="currentColor"/></svg>`;
  const $=selector=>document.querySelector(selector);
  const all=selector=>[...document.querySelectorAll(selector)];
  const screen=$('#screen'),tools=$('#tools');
  const artPaths={
    sword:'M4 21l3-3m-3-3 5 5M7 16l11-13 3-1-1 4L9 17M3 19l2 2',
    crossed:'M2 2l4 1 14 15-2 2L3 6zM15 20l5-5m-1 4 3 3M2 22l3-3m-1-4 5 5M4 18l5-5m-3 7 5-5m2-6 5-6 4-1-1 4-6 5',
    trophy:'M6 3h12v4c0 5-2.5 9-6 9S6 12 6 7zm6 13v4m-5 1h10M6 5H2q0 7 5 7m11-7h4q0 7-5 7',
    book:'M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4Q17 2 12 6v15M5 8l4 1M5 12l4 1m6-4 4-1m-4 5 4-1',
    gear:'M10 2h4l.6 2.6 1.9.8 2.4-1.3 2.9 3-1.4 2.3.8 2 2.3.5v3.5l-2.5.7-.7 1.7 1.1 2.1-2.7 2.7-2.2-1.3-2 .9-.6 2.3h-4l-.6-2.3-1.9-.9-2.2 1.3-2.8-2.7 1.3-2.1-.8-1.8-2.4-.6V12l2.4-.7.8-1.9-1.4-2.3 2.9-3 2.3 1.3 2-.8z M16 13.3a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    sound:'M3 9v6h4l5 4V5L7 9zM16 8q3 4 0 8M19 5q6 7 0 14',
    mute:'M3 9v6h4l5 4V5L7 9zM16 9l6 6m0-6-6 6',
    full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
    exit:'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4',
    left:'M21 12H3m7-7-7 7 7 7',right:'M3 12h18m-7-7 7 7-7 7',
    pause:'M8 5v14M16 5v14',shield:'M12 2Q7 6 3 6q0 12 9 16 9-4 9-16-4 0-9-4Zm0 5v10m-3-6 3 3 3-3',
    break:'M3 4l4 1 12 13-1 1L4 7zm12 16 5-5m-1 4 3 3M3 13l4-1-2 4 5-1-2 6m6-19-2 4 5-1-2 4 5-1',
    star:'M12 1l2.3 8.7L23 12l-8.7 2.3L12 23l-2.3-8.7L1 12l8.7-2.3zm-5 6L4 4m13 3 3-3M7 17l-3 3m13-3 3 3',
    fire:'M10 22C-1 18 7 9 8 8c0 3 2 4 2 4s3-3 0-10c8 4 8 11 8 11l2-2c2 7-2 10-6 11 3-3 0-7-1-8 0 4-4 4-3 8Z',
    bell:'M3 17c5-4 0-12 9-12s4 8 9 12c-3 2-15 2-18 0zm9-15v3m-2 16q2 2 4 0M6 14h12',
    moon:'M20 15A8 8 0 0 1 9 4a9 9 0 1 0 11 11ZM17 3v6m-3-3h6',
    special:'M4 4h16v16H4zM9 12h6m-3-3v6',
    slide:'M2 4h20M4 15h16l-5-5m5 5-5 5',
    burst:'M12 1l2.5 8.5L23 12l-8.5 2.5L12 23l-2.5-8.5L1 12l8.5-2.5Z',
    jump:'M3 19h18M12 15V3m-6 6 6-6 6 6',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
    atlas:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15',
    check:'M4 12l5 5L20 6',
    crown:'M3 6l5 5 4-7 4 7 5-5-2 11H5zm3 14h12M12 10v3'
  };
  const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name==='pause'?3:1.65}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${artPaths[name]}" ${name==='gear'?'transform="translate(1 0) scale(.915)"':''}/></svg>`;
  const btn=(act,text,ico='',primary=false)=>`<button class="btn ${primary?'primary':''}" data-act="${act}">${ico?icon(ico):''}${text}</button>`;
  const round=(act,ico,title)=>`<button class="round" data-act="${act}" title="${title}" aria-label="${title}">${icon(ico)}</button>`;
  const back=()=>`<button class="back" data-act="back">${icon('left')}Back</button>`;
  const head=(tag,title)=>`<div class="flourish label">${tag}</div><h1>${title}</h1>`;
  const styleHero=id=>id===skyHero?'--face:var(--storm-face);--sz:cover;--pos:50%;--accent:#72faff':`--pos:${id*100/3}%;--accent:${heroes[id].color}`;
  const scoreText=n=>n.toLocaleString('en-US');
  const scrub=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('ronin.v1.'+key))??fallback}catch{return fallback}};
  let volatile=false;
  function save(key,data){
    try{localStorage.setItem('ronin.v1.'+key,JSON.stringify(data));return true}
    catch{volatile=true;toast('Storage unavailable. This session only.')}
  }
  const config={music:.74,sfx:.86,muted:false,offset:0,largeCues:false,shake:true,flash:!matchMedia('(prefers-reduced-motion: reduce)').matches,...read('options',{})};
  // Keep the first four bindings from earlier five-action profiles.
  if(Array.isArray(config.keys)&&config.keys.length===5)config.keys=config.keys.slice(0,4);
  if(!validKeys(config.keys))config.keys=defaults.slice();
  let binding=-1,pads=[],glowPad=-1,shownCue=null;
  const key=i=>controller?padLabels[i]:keyLabel(config.keys[i]);
  Sound.set(config);
  let scores=read('scores',[]),alias=read('name','Player 1'),hero=read('hero',0);
  const rankedOnly=list=>Array.isArray(list)?list.filter(e=>e&&(!e.mode||e.mode==='ranked')):[];
  scores=rankedOnly(scores);
  let stormScores=rankedOnly(read('skyScores',[]));
  if(!Number.isInteger(hero)||!heroes[hero])hero=0;
  let chapters=campaigns[hero].roads;
  let page='',selection=0,filter=-1,previous='home',run,stage,toastTimer,entry,resumeAt=0;
  function toast(message){
    $('#toast').textContent=message;$('#toast').classList.add('on');clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>$('#toast').classList.remove('on'),2400);
  }
  function brush(){
    const c=document.createElement('canvas');c.width=1100;c.height=208;
    const x=c.getContext('2d');
    const g=x.createLinearGradient(0,0,c.width,0);
    g.addColorStop(0,'#94120e');g.addColorStop(.28,'#d22316');g.addColorStop(.72,'#d52a19');g.addColorStop(1,'#940e0c');
    x.fillStyle=g;
    for(let i=0;i<510;i++){
      const p=Math.random(),y=p*156+28;
      const l=12+Math.random()**2*118+44*(1-p),r=1094-Math.random()**.74*269-190*(p-.3)**2;
      x.globalAlpha=.16+Math.random()*.65;
      const h=Math.random()**2*11+.2;
      x.beginPath();x.moveTo(l+18,y);x.quadraticCurveTo(390,y-7,r,y-14+Math.random()*6);
      x.lineTo(r*.85,y+h-10);x.lineTo(l,y+h);x.fill();
    }
    x.globalCompositeOperation='destination-out';
    for(let i=0;i<2400;i++){
      x.globalAlpha=Math.random()*.31;
      x.fillRect(Math.random()*1100,Math.random()*208,Math.random()**6*27+1,Math.random()*1.8);
    }
    for(let i=0;i<35;i++){
      x.globalAlpha=Math.random()*.88;
      x.fillRect(i%2?880:0,Math.random()*208,Math.random()*300,Math.random()*3);
    }
    document.documentElement.style.setProperty('--brush','url('+c.toDataURL()+')');
  }
  function toolbar(){
    const expand=document.fullscreenElement||document.webkitFullscreenElement;
    const available=document.fullscreenEnabled||document.webkitFullscreenEnabled;
    tools.innerHTML=page==='battle'?round('pause','pause','Pause (Esc)'):
      round('mute',config.muted?'mute':'sound',config.muted?'Unmute (M)':'Mute (M)')+
      (available?round('full',expand?'exit':'full',expand?'Exit fullscreen':'Fullscreen (F)'):'');
  }
  function show(name,content,narrow=false){
    binding=-1;page=name;
    $('#toast').classList.remove('on');
    document.body.dataset.page=page;
    document.body.classList.toggle('in-game',!!run&&name!=='world');
    toolbar();
    screen.innerHTML=['home','battle','loading','story','world','awakening'].includes(name)?content:
      (['select','scores','guide','settings','bindings','enemies','modes','calibrate'].includes(name)?back():'')+
      '<section class="panel enter'+(narrow?' tight':'')+'">'+content+'</section>';
  }
  const numeral=['I','II','III','IV','V','VI'];
  // Per-chapter marks live outside replaceable journeys and the ranked top 100.
  const recordKey=(warrior,level)=>'chapter.'+warrior+'.'+level;
  function personalBest(warrior,level){
    const value=read(recordKey(warrior,level),null);
    if(!value||!['perfect','good','miss','points','combo'].every(k=>Number.isSafeInteger(value[k])&&value[k]>=0))return null;
    return {...value,...Yoribane.chapterGrade(value.perfect,value.good,value.miss)};
  }
  function markClear(){
    const {hero,level,report}=run;
    const best=personalBest(hero,level);
    const better=!best||report.accuracy>best.accuracy||
      report.accuracy===best.accuracy&&(report.combo>best.combo||
      report.combo===best.combo&&report.points>best.points);
    const improved=!run.practice&&better&&save(recordKey(hero,level),report);
    run.mark={level,report,best,tag:run.practice?'Practice':improved?'New best':'Cleared'};
  }
  function gradeMark(report){
    return '<i class="grade-mark"><b>'+report.grade+'</b></i>';
  }
  function showReport(){
    const mark=atlas.mark;
    if(!mark||atlas.busy)return;
    const {level,report:r,tag,best}=mark;
    const dialog=$('#ledger');
    dialog.innerHTML='<div class="ledger-art" style="background-image:url('+art(chapters[level].scene)+')"></div>'+
      '<div class="ledger-page">'+head(heroes[hero].name+' &nbsp; ◆ &nbsp; Chapter '+numeral[level],chapters[level].name)+
      '<div class="ledger-grade">'+gradeMark(r)+'<div><small class="label">'+tag+'</small><strong>'+r.accuracy+'%</strong> Accuracy</div></div>'+
      '<div class="ledger-tally">'+stat(r.perfect,'Perfect')+stat(r.good,'Good')+stat(r.miss,'Miss')+
      stat(r.combo+'×','Best combo')+stat(scoreText(r.points),'Points')+'</div>'+
      '<p class="footnote">Perfect earns full credit, Good earns 70%. A miss earns none.</p>'+
      (best?'<p class="prior">'+(tag==='New best'?'Previous best':'Personal best')+' &nbsp; '+best.grade+' · '+best.accuracy+'%</p>':'')+
      (tag==='Practice'?'<p class="prior">Practice leaves your records unchanged.</p>':'')+
      btn('close-report','World map','atlas',true)+'</div>';
    dialog.showModal();
  }
  const art=name=>window.embeddedArt?.['assets/art/'+name+'.webp']||'assets/art/'+name+'.webp';
  const modeTitle={ranked:'Ranked',checkpoint:'Checkpoints',practice:'Practice'};
  let mode='checkpoint';
  const journeys=heroes.map((_,i)=>new Journey(i,read('roads.'+i,null)??read('lantern.'+i,null)));
  const original=heroes.slice(0,skyHero).map((_,id)=>id);
  // A seal records a lifetime victory, independent of a replaceable journey
  // and of scores falling off the top 100. Import earlier six-chapter wins.
  const seals=new Set();
  function earnSeal(id){
    if(seals.has(id))return;
    seals.add(id);
    save('seal.'+id,true);
  }
  for(const id of heroes.keys()){
    if(read('seal.'+id,false)===true)seals.add(id);
    else if(journeys[id].cleared===6||(id===skyHero?stormScores:scores).some(
      s=>s.hero===id&&s.level===5&&s.cleared===true))earnSeal(id);
  }
  const unlocked=()=>original.every(id=>seals.has(id));
  const available=()=>unlocked()?[...original,skyHero]:original;
  const savedHeroes=()=>available().filter(i=>journeys[i].cleared);
  const progress=()=>available().reduce((sum,i)=>sum+(seals.has(i)?6:journeys[i].cleared),0)+
    ' / '+(unlocked()?30:24)+' chapters cleared';
  let witnessed=read('awakeningSeen',false)===true;
  const revealDue=()=>unlocked()&&!witnessed;
  let picker='new',roster=available(),completed=null,ceremony=null;
  if(!roster.includes(hero)){hero=0;chapters=campaigns[0].roads}
  const sessionOnly=new Set();
  let atlas;
  function persistJourney(){
    if(save('roads.'+hero,journeys[hero]))sessionOnly.delete(hero);
    else sessionOnly.add(hero);
  }
  function saveCheckpoint(blessing=null){
    if(journeys[hero].capture(run,blessing))persistJourney();
  }
  function modes(){
    run=null;previous='home';Sound.scene('menu');selection=0;
    show('modes',head('Yoribane','Choose your path')+
      '<p class="prologue">Four warriors set out before dawn. Each has a world to cross, six chapters to fight through and someone to bring home.</p>'+
      '<div class="paths">'+[
        ['checkpoint','tale3','bell','With checkpoints','Unranked','Save after every chapter. Travel to unlocked roads on the world map.'],
        ['ranked','tale5','trophy','Without checkpoints','Ranked','Only this path saves leaderboard scores. Your first move inside each ring counts.']
      ].map(([name,img,symbol,title,label,body],i)=>
        `<button data-act="route-${name}" class="path${i?'':' active'}">
          <img src="${art(img)}" alt=""><span class="path-copy"><small class="label">${icon(symbol)} ${label}</small>
          <strong>${title}</strong><span>${body}</span></span></button>`).join('')+
      '</div><div class="actions">'+btn('route-practice','Practice a chapter','sword')+'</div>');
    if(journeys.some(j=>j.cleared)||seals.size){
      $('.paths').insertAdjacentHTML('afterend','<p class="footnote saved-note">◆ &nbsp; World progress &nbsp; · &nbsp; '+progress()+'</p>');
    }
  }
  function journeyActions(){
    const target=$('#journey-actions');
    const journey=journeys[hero];
    const fresh=mode==='checkpoint'&&picker==='new';
    target.innerHTML=mode==='ranked'?btn('play','Start ranked run','crossed',true):
      fresh?btn('map','Begin journey','crossed',true):
      btn('map',picker==='continue'?'Continue journey':'World map','atlas',true);
    if(picker==='handoff'){
      target.innerHTML+=btn('home','Main menu')+(completed.ranked?btn('scores','Leaderboard','trophy'):'');
    }
    $('#journey-tip').textContent=mode==='practice'?'All chapters open · Unlimited life · No saves':
      mode==='ranked'?'No checkpoints · Eligible for the local leaderboard':
      fresh&&journey.cleared?'This warrior has a saved journey. Starting over will erase it.':
      journey.cleared===chapters.length?'Journey complete · All chapters open':
      journey.cleared?'Chapter '+numeral[journey.furthest]+' · '+chapters[journey.furthest].name:
      'Save after each chapter · No leaderboard';
  }
  // The map owns the destination. Keep the previous clear intact until the
  // player commits to the next chapter, including an unspent blessing.
  const atEnding=i=>run?.hero===hero&&run.cleared&&i===chapters.length-1;
  const continuing=i=>run?.hero===hero&&run.end==='rest'&&i===run.level+1;
  const needsBlessing=i=>continuing(i)||mode==='checkpoint'&&journeys[hero].stops[i-1]?.blessing===null;
  function storyPage(){
    const level=atlas.target,ending=atEnding(level);
    const tale=ending?Yoribane.epilogue(hero):Yoribane.story(level,hero);
    Sound.scene('story');
    const saved=mode==='checkpoint'&&(ending||journeys[hero].stops[level-1]);
    const badge=saved?`<div class="save-seal"><i>${icon('bell')}</i><div><strong>${ending?'Journey complete':'Checkpoint saved'}</strong><span>${sessionOnly.has(hero)?'Available this session only':'Saved in this browser'} · ${ending?'All roads open':'Chapter '+numeral[level]+' unlocked'}</span></div></div>`:'';
    const action=ending?(revealDue()?'Open the sky':'Choose next warrior'):needsBlessing(level)?'Choose a blessing':'Begin chapter';
    show('story',`<section class="story-panel">
      <div class="tale-image"><img src="${art(tale.image)}" style="object-position:${tale.position}" alt="">
      <div class="tale-mark" aria-hidden="true">${numeral[level]}</div></div>
      <article><div class="label">${numeral[level]} &nbsp; / &nbsp; ${chapters[level].name} &nbsp; ◆ &nbsp; ${ending?'Epilogue':chapters[level].bpm+' BPM'}</div>
      <h1>${tale.title}</h1><p>${tale.body}</p>${badge}
      ${!ending&&hero===skyHero&&level===0?'<p class="storm-tip">Crosscut · Strike both symbols from left to right, half a beat apart. Three perfect pairs in a row grant a ward.</p>':''}
      <div class="actions">${btn('next',action,'right',true)}
      <button class="text-button" data-act="map">World map</button></div></article></section>`);
  }
  function storyNext(){
    if(page!=='story')return;
    if(atEnding(atlas.target))completeCampaign();
    else start(atlas.target);
  }
  function completeCampaign(){
    completed=run;
    run=stage=null;
    if(revealDue()){awaken();return}
    const ids=available();
    const next=ids.find(id=>id!==completed.hero&&!seals.has(id))??
      ids[(completed.hero+1)%ids.length];
    select('handoff',next);
  }
  function awaken(){
    const quiet=!config.flash||matchMedia('(prefers-reduced-motion: reduce)').matches;
    const replay=page==='select'&&witnessed;
    run=stage=null;
    if(!replay&&!completed)mode='checkpoint';
    show('awakening','');
    const rise=$('#rise');
    rise.hidden=false;
    rise.innerHTML=`
      <div class="sky-veil">
        <img class="crossed-sky" src="${art('sora_t8')}" alt="">
        <div class="storm-art" style="--sky:url('${art('sora_reveal')}')"></div>
      </div>
      <canvas id="thunder" aria-hidden="true"></canvas>
      <div class="convergence">
        <div class="label">All four worlds cleared</div>
        <div class="four-seals">${original.map(i=>`<i style="${styleHero(i)}"><b class="portrait"></b>${icon('crown')}</i>`).join('')}</div>
        <p>The four paths become one.</p>
      </div>
      <div id="summon">
        <div class="flourish label">Warrior &amp; world unlocked</div>
        <div class="hero celestial active" id="storm-card" style="${styleHero(skyHero)}">
          <div class="portrait"></div>
          <div class="reveal-copy"><h1>Sora</h1><div class="storm-sub">The storm bearer</div></div>
        </div>
        <div class="sky-invite"><h2>The Storm Beyond</h2>
        <p>Six ultra-hard chapters &nbsp; ◆ &nbsp; 156–188 BPM</p>
        </div>
      </div>
      <button class="text-button skip-storm" data-act="skip-event">Skip animation &nbsp; →</button>
      <button class="text-button skip-storm" data-act="claim" hidden>Choose warrior &nbsp; →</button>`;
    ceremony=new Awakening(rise,$('#thunder'),quiet);
    // A partial Continue Journey roster may have no slot for Sora.
    const fullRoster=picker!=='continue'||roster.length===heroes.length;
    ceremony.picker=replay&&fullRoster?picker:completed?'handoff':'change';
    Sound.scene('ascension');
  }
  function prepareLanding(){
    screen.inert=true;
    select(ceremony.picker,skyHero);
    const target=$('.grid .celestial');
    target.scrollIntoView({block:'nearest',inline:'nearest'});
    ceremony.target=target;
  }
  function claim(){
    if(!ceremony)return;
    if(!ceremony.target)prepareLanding();
    const {root,target,skipped}=ceremony;
    root.hidden=true;root.innerHTML='';
    root.classList.remove('settled');
    screen.inert=false;
    ceremony=null;
    if(!witnessed){witnessed=true;save('awakeningSeen',true)}
    target.classList.add('landed');
    if(skipped)target.classList.add('still');
    target.focus({preventScroll:true});
    if(!skipped)Sound.play('saved');
    Sound.scene('menu');
  }
  function home(){
    run=completed=null;
    previous='home';selection=0;resumeAt=0;
    Sound.scene('menu');
    const menu=[['modes','Begin Journey','crossed'],['scores','Leaderboard','trophy'],['guide','How to Play','book'],['settings','Settings','gear']];
    if(savedHeroes().length)menu.splice(1,0,['continue','Continue Journey','bell']);
    if(revealDue())menu.unshift(['awaken','Open the sky','star']);
    show('home',`<section id="home">
      <div class="logo">
        <img alt="Yoribane" src="${art('yoribane')}" draggable="false"><span class="seal" aria-hidden="true">${icon('bell')}</span>
        <div class="subtitle">Six Roads to Dawn</div>
      </div>
      <nav id="menu" aria-label="Main menu">${menu.map(([key,name,symbol],i)=>`<button class="option${i?'':' chosen'}" data-act="${key}">${icon(symbol)}${name}</button>`).join('')}</nav>
    </section><footer class="home-bottom">
      <div class="hints"><span class="pad-hint">D-pad · Navigate &nbsp; A · Select &nbsp; B · Back</span><span class="keyhint"><kbd>↑</kbd><kbd>↓</kbd> Navigate</span><span class="keyhint"><kbd>↵</kbd> Select</span></div>
      <button class="record" data-act="scores">${icon('crown')}<span><span class="mini label">Best score</span><b>${String(scores[0]?.score||0).padStart(6,'0')}</b></span></button>
    </footer>`);
  }
  function choose(id){
    hero=id;chapters=campaigns[id].roads;
    if(!run?.ranked||run.hero===id)save('hero',id);
  }
  function selectHero(id){
    if(!roster.includes(id))return;
    choose(id);journeyActions();
    all('.grid .hero').forEach((b,i)=>{
      b.classList.toggle('active',roster[i]===hero);b.setAttribute('aria-pressed',roster[i]===hero);
    });
    const h=heroes[hero];
    $('.bio').innerHTML=`<span class="label" style="color:${h.color}">${icon('atlas')}${campaigns[hero].name}</span><p>${campaigns[hero].goal}</p>`;
  }
  function select(kind=picker,preferred=hero){
    run=null;previous='home';
    if(!ceremony)Sound.scene('menu');
    picker=kind;
    const resume=picker==='continue';
    roster=resume?savedHeroes():available();
    if(!roster.length){home();return}
    const after=kind==='handoff'&&completed;
    const heading=resume?head(progress(),'Continue Journey'):after?
      head(heroes[completed.hero].name+' ◆ '+campaigns[completed.hero].victory,
        seals.size===5?'All worlds cleared':'Choose your next warrior'):
      head(modeTitle[mode]+' &nbsp; ◆ &nbsp; '+(unlocked()?'Five worlds · 30 chapters':'Four worlds · 24 chapters'),'Choose your warrior');
    const results=after?`<div class="handoff"><span>${scoreText(completed.score)} points · ${completed.best}× best · ${completed.perfect} perfect</span>
      ${completed.ranked?nameField():`<span>${completed.practice?'Practice · No seal earned':progress()}</span>`}</div>`:'';
    const card=i=>`<button class="hero${i===skyHero?' celestial':''}" data-act="hero-${i}" style="${styleHero(i)}">
      <div class="portrait"></div>
      ${seals.has(i)?`<span class="little-seal" aria-label="World cleared">${icon('crown')} ${mode==='checkpoint'&&journeys[i].cleared<6?journeys[i].cleared+' / 6':'Cleared'}</span>`:
        mode==='checkpoint'&&journeys[i].cleared?`<span class="little-seal">${icon('bell')} ${journeys[i].cleared} / 6</span>`:''}
      <div class="identity"><span>${heroes[i].name}</span><small>${i===skyHero?'Ultra hard':heroes[i].title}</small></div></button>`;
    const grid='<div class="grid'+(roster.length===5?' five':resume?' saved-roster':'')+'">'+roster.map(card).join('')+'</div>';
    const bio='<div class="bio" aria-live="polite"></div>';
    show('select',heading+results+(ceremony?bio+grid:grid+bio)+
      '<p class="footnote" id="journey-tip"></p><div class="actions" id="journey-actions"></div>'+
      (unlocked()?'<button class="text-button unlock-replay" data-act="awaken">Replay awakening</button>':
        '<p class="seal-goal">'+icon('lock')+' Fifth world · '+seals.size+' / 4 worlds cleared · Checkpoints or ranked</p>'));
    if(ceremony)$('.panel').classList.add('arrival');
    selectHero(roster.includes(preferred)?preferred:roster[0]);
  }
  function warnBeforeRestart(){
    if(page!=='select'||mode!=='checkpoint'||picker!=='new'||!journeys[hero].cleared)return false;
    const journey=journeys[hero],name=heroes[hero].name;
    show('replace',`<div class="replace-journey" role="alertdialog" aria-labelledby="replace-title" aria-describedby="replace-detail">
      <div class="flourish label">Saved journey</div>
      <h1 id="replace-title">Start over with ${name}?</h1>
      <div class="save-preview" style="background-image:url('${art(chapters[journey.furthest].scene)}')">
        <div class="portrait" style="${styleHero(hero)}"></div>
        <div><strong>${name}</strong><span>${journey.cleared} of ${chapters.length} chapters cleared</span></div>
      </div>
      <p id="replace-detail">Starting at Chapter I will permanently erase ${name}’s saved checkpoints, blessings and progress. World seals, other warriors and leaderboard scores will stay intact.</p>
      <div class="actions">${btn('back','Cancel','left')}${btn('erase-journey','Erase &amp; begin','crossed',true)}</div>
    </div>`,true);
    $('[data-act="back"]').focus();
    return true;
  }
  function replaceJourney(){
    if(page!=='replace'||mode!=='checkpoint'||picker!=='new')return;
    const fresh=new Journey(hero);
    // Write the empty slot first so a failed write cannot discard the save
    // and legacy checkpoint data cannot reappear after a reload.
    if(!save('roads.'+hero,fresh)){
      toast('Could not replace the save. Your journey is still available.');
      return;
    }
    try{localStorage.removeItem('ronin.v1.lantern.'+hero)}catch{}
    journeys[hero]=fresh;
    sessionOnly.delete(hero);
    world();
  }
  function guide(){
    const order=touch?[0,2,1,3]:[0,1,2,3];
    show('guide',head('The way of the blade','How to play')+
      `<div class="lesson"><canvas id="lesson" width="220" height="220"></canvas>
      <p>You run forward automatically. ${touch?'Tap the corner matching the arrow':controller?'Use X on the left, A below, B on the right and Y above. Strike':'Press the key above each enemy'} as the outline closes. <b>White means go.</b> For <b>×2</b>, hit the same control on the beat and again half a beat later.</p></div>
      <div class="rulebox guide">
      ${order.map(i=>{
        const m=moves[i],symbol=touch?padIcon(i):icon(m.icon)+'<kbd>'+key(i)+'</kbd>';
        return `<div style="--accent:${m.color}"><span class="tag">${symbol}</span><h3>${m.name}</h3><p>${['Cut down advancing foes.','Crack the armor of heavy foes.','Counter quick attackers.','Follow the square to jump, slide or burst.'][i]}</p></div>`;
      }).join('')}</div>
      ${hero===skyHero?'<p class="footnote">Crosscut · Hit the two symbols from left to right, half a beat apart. Three perfect pairs in a row recharge one Storm Ward.</p>':''}
      <p class="footnote">Good and Perfect hits count. At 10, summon your guardian for ×1.5 points. At 20, get ×2 and guard one miss. Every ten hits bring a new effect.</p>
      <div class="actions">${previous==='pause'?btn('back','Back to pause','left'):btn('modes','Begin journey','crossed',true)}</div>
      <button class="text-button" data-act="enemies">Enemy guide &nbsp; →</button>`);
  }
  function enemies(){
    const columns=[[0,4,7],[2,5,8],[1,6,9]];
    const names=Fighters.names[hero]||rivals;
    show('enemies',head(campaigns[hero].name,'Enemy guide')+
      '<div class="foes">'+columns.map((types,index)=>
        `<section style="--accent:${moves[index].color}">
          <h3>${touch?padIcon(index):'<kbd>'+key(index)+'</kbd>'}${moves[index].name}</h3>
          ${types.map(id=>`<figure><canvas width="440" height="254" data-enemy="${id}" aria-hidden="true"></canvas><figcaption>${names[id]}</figcaption></figure>`).join('')}
        </section>`).join('')+'</div>'+
      '<p class="footnote">For ×2, strike once on the beat and again half a beat later. Watch for the second ring.</p>'+
      '<div class="actions">'+btn('back','How to play','left')+(previous==='pause'?'':btn('modes','Begin journey','crossed',true))+'</div>');
    Fighters.prepare(hero).then(()=>{
      if(page!=='enemies')return;
      for(const canvas of all('[data-enemy]')){
        const id=+canvas.dataset.enemy;
        const pen=canvas.getContext('2d');
        Fighters.draw(pen,false,id,220,348,334,'idle',.2,false,hero);
      }
    });
  }
  function lesson(t){
    const c=$('#lesson');if(!c)return;
    const x=c.getContext('2d'),step=t/1800%1,i=Math.floor(t/1800)%4;
    const current=moves[i],active=step>.78;
    x.clearRect(0,0,220,220);
    x.strokeStyle=active?'white':current.color;x.lineWidth=6;
    const outline=r=>{
      x.beginPath();
      if(i===3)x.roundRect(110-r,110-r,r*2,r*2,14);
      else x.arc(110,110,r,0,Math.PI*2);
    };
    outline(62+42*Math.max(0,1-step/.78));x.stroke();
    x.fillStyle=active?current.color:current.bg;
    outline(54);x.fill();
    x.fillStyle=active?'#130e17':'white';x.textAlign='center';x.textBaseline='middle';
    if(touch)return Stage.drawPadArrow(x,i,110,110,54,x.fillStyle);
    x.font='bold '+(key(i).length>1?29:68)+'px Arial';x.fillText(key(i),110,113);
  }
  function settings(){
    const sliders=[['music','Music'],['sfx','Sound effects'],['offset','Beat delay']];
    const toggles=[['muted','Mute all'],['shake',navigator.vibrate?'Shake & vibration':'Camera shake'],['flash','Light effects'],['largeCues','Large combat cues']];
    show('settings',head('Preferences','Settings')+
      '<article class="rulebox">'+sliders.map(([k,label])=>{
        const timing=k==='offset',v=timing?config[k]:Math.round(config[k]*100);
        return `<label class="row">${label}<span class="group"><input type="range" min="${timing?-180:0}" max="${timing?320:100}" step="${timing?5:1}" value="${v}" data-setting="${k}" aria-label="${label}"><output>${v}${timing?' ms':'%'}</output></span></label>`;
      }).join('')+toggles.map(([k,label])=>`<div class="row">${label}<button class="toggle" aria-label="${label}" role="switch" aria-checked="${config[k]}" data-act="set-${k}">${config[k]?'On':'Off'}</button></div>`).join('')+
      '</article><button class="tune" data-act="calibrate">'+icon('bell')+' Calibrate to the beat</button><div class="actions">'+(touch||controller?'':btn('bindings','Custom keys'))+btn('back','Done','',true)+'</div>',true);
  }
  let check=null;
  function calibrate(){
    if(config.muted){toast('Unmute the game to hear the test bells.');return}
    const trial=new Yoribane.BeatCheck();
    const elapsed=Sound.startCheck(trial);
    if(!elapsed){toast('Audio unavailable. Adjust Beat delay manually.');return}
    check={trial,elapsed};
    show('calibrate',head('Sound & timing','Find the beat')+
      '<p>Listen for the bells. Tap along eight times using the button, Space or A on a controller.</p>'+
      '<button id="beat-tap" aria-label="Tap in time with the bell">'+icon('bell')+'<span>Tap</span></button>'+
      '<div id="tap-dots" aria-hidden="true">'+'<i></i>'.repeat(8)+'</div>'+
      '<p class="footnote" id="tap-count" role="status">Listen first, then join in.</p>',true);
  }
  function tapBeat(){
    if(!check?.elapsed)return;
    const {trial,elapsed}=check;
    if(!trial.tap(elapsed()))return;
    const count=trial.taps.length;
    $('#tap-count').textContent=count+' / 8 taps';
    all('#tap-dots i')[count-1].classList.add('lit');
    const target=$('#beat-tap');
    target.classList.add('lit');
    setTimeout(()=>target.classList.remove('lit'),120);
    if(count===8)finishCheck();
  }
  function finishCheck(){
    Sound.stopCheck();
    check.elapsed=null;
    const offset=check.trial.result;
    const valid=offset!==null;
    show('calibrate',head('Sound & timing',valid?'Your timing':'Try another beat')+
      (valid?'<div class="offset-value">'+(offset>0?'+':'')+offset+' ms</div><p>Recommended delay · Currently '+config.offset+' ms</p>':
        '<p>We need eight steady taps. Listen for a few bells before joining in.</p>')+
      '<div class="actions">'+btn('calibrate','Try again','bell',!valid)+(valid?btn('apply-delay','Use timing','check',true):'')+'</div>',true);
  }
  function leaveCheck(apply=false){
    Sound.stopCheck();
    if(apply&&check?.trial.result!=null){
      config.offset=check.trial.result;
      save('options',config);
    }
    check=null;
    settings();
  }
  function bindings(){
    show('bindings',head('Keyboard','Custom keys')+
      '<article class="rulebox">'+moves.map((m,i)=>`<button class="row key-row" style="--accent:${m.color}" data-act="bind-${i}"><span>${icon(m.icon)}${m.name}</span><kbd>${key(i)}</kbd></button>`).join('')+
      '</article><p class="footnote" id="bind-tip" aria-live="polite">Select an action, then press a letter, number, arrow or Space. Assigning a key already in use swaps the two actions.</p>'+
      '<div class="actions">'+btn('reset-keys','Reset keys')+btn('back','Done','',true)+'</div>',true);
  }
  function capture(slot){
    bindings();
    binding=slot;
    const button=all('.key-row')[slot];
    button.focus();button.classList.add('listening');button.querySelector('kbd').textContent='Press a key';
    $('#bind-tip').textContent='Choose a key for '+moves[slot].name+'. Press Escape to cancel.';
  }
  function switchWorld(id){
    if(page!=='world'||id===hero)return;
    if(!available().includes(id)){
      toast('Clear all four worlds in checkpoint or ranked play. '+seals.size+' of 4 complete.');
      return;
    }
    if(atlas.busy)atlas.skip();
    if(revealDue()&&id===skyHero){
      if(run?.cleared){completeCampaign();return}
      if(!run?.ranked){awaken();return}
    }
    // Preview other worlds during a ranked break, without moving that run.
    if(!run?.ranked)run=null;
    picker='change';choose(id);world(true);
  }
  function world(switching=false){
    if(warnBeforeRestart())return;
    const ranked=mode==='ranked',practice=mode==='practice';
    const returning=page==='story';
    const justWon=page==='battle'&&(run?.end==='rest'||run?.cleared);
    const origin=switching?null:returning?atlas.target:run?.level;
    if(justWon&&mode==='checkpoint'&&picker==='new')picker='change';
    // Preserve the live clear through map ↔ intro. Leaving a battle through
    // Pause or Results opens ordinary chapter selection instead.
    if(!justWon&&!returning&&!(switching&&run?.ranked))run=null;
    if(picker==='handoff'){picker='change';completed=null}
    const preview=ranked&&run&&run.hero!==hero;
    const journey=journeys[hero];
    const cleared=ranked?(run&&!preview?run.level+1:0):practice?0:journey.cleared;
    const open=ranked?Math.min(cleared,chapters.length-1):practice?chapters.length-1:journey.furthest;
    const pending=ranked?(justWon?cleared:0):practice?0:journey.pending;
    const from=origin??(practice?0:open);
    const to=justWon&&run.end==='rest'?from+1:from;
    const pin=(i,strip=false)=>'<button class="'+(strip?'map-stop':'map-pin')+'" data-act="travel-'+i+'" aria-label="'+
      numeral[i]+' · '+chapters[i].name+'"><span class="pin-seal"><span>'+numeral[i]+'</span>'+icon('lock')+
      '</span>'+(strip?'':'<span class="pin-name">'+chapters[i].name+'</span>')+'</button>';
    if(!returning)previous=page==='home'?'home':'select';
    stage=null;
    Sound.scene(run?'story':'menu');
    const portals=heroes.map((h,id)=>{
      const locked=id===skyHero&&!unlocked();
      const title=locked?'Fifth world locked':h.name+' · '+campaigns[id].name;
      return `<button class="world-gate ${locked?'sealed':''}" data-act="world-${id}"
          style="${styleHero(id)}" title="${title}" aria-label="${title}" aria-pressed="${id===hero}">
        ${locked?icon('lock'):'<i class="portrait"></i>'}${seals.has(id)?icon('crown'):''}
        <span>${locked?'Sealed':h.name}</span></button>`;
    }).join('');
    show('world',(ranked&&run?'':back())+`<section id="overworld" aria-label="World map">
      <canvas id="landscape" aria-hidden="true"></canvas>
      <div class="map-shade"></div>
      <div class="map-heading"><h1>${campaigns[hero].name}</h1>
        <div id="map-progress" class="label">${hero===skyHero?'Ultra hard · ':''}${preview?'Ranked · Preview':practice?'Practice · All roads open':(ranked?'Ranked':'Unranked')+' · '+cleared+' / 6 cleared'}</div>
      </div>
      <nav class="world-gates" aria-label="Switch worlds">${portals}</nav>
      <div class="map-pins">${chapters.map((_,i)=>pin(i)).join('')}</div>
      <div id="map-announcement" class="label" role="status"></div>
      <button id="road-grade" data-act="report" aria-haspopup="dialog" hidden></button>
      <dialog id="ledger" aria-label="Chapter results"></dialog>
      <footer class="map-footer">
        <div class="map-details" aria-live="polite">
          ${ranked?`<div class="portrait" style="${styleHero(hero)}"></div>`:
            `<button class="portrait" data-act="select" aria-label="Change warrior" title="Change warrior" style="${styleHero(hero)}">${icon('right')}</button>`}
          <div><div class="label" id="map-meta"></div><h2 id="map-title"></h2><p id="map-caption"></p></div>
        </div>
        <nav aria-label="${ranked?'Ranked progress':'Travel to chapter'}" class="map-stops">${chapters.map((_,i)=>pin(i,true)).join('')}</nav>
        <div class="map-actions">${btn('enter-road','Enter chapter','right',true)}
          <span class="pad-hint">A · Enter &nbsp; LB / RB · World</span><span class="keyhint">${ranked?'<kbd>↵</kbd> Continue':'<kbd>←</kbd><kbd>→</kbd> Travel &nbsp; <kbd>Q</kbd><kbd>E</kbd> World'}</span>
        </div>
      </footer>
    </section>`);
    const pins=all('.map-pin'),stops=all('.map-stop');
    const records=chapters.map((_,i)=>personalBest(hero,i));
    function update(map){
      const i=map.target,chapter=chapters[i];
      const last=run?.hero===hero&&run.mark;
      const justCleared=last&&(last.level===i||last.level+1===i);
      map.mark=justCleared?last:records[i]?{level:i,report:records[i],tag:'Personal best'}:null;
      const badge=$('#road-grade');
      badge.hidden=!map.mark||map.busy||!!preview;
      if(!badge.hidden){
        const {level,report,tag}=map.mark;
        badge.innerHTML=gradeMark(report)+'<span>'+numeral[level]+' · '+tag+' &nbsp; '+report.accuracy+'%</span>'+icon('book');
      }
      for(let j=0;j<chapters.length;j++){
        const locked=j>map.visibleThrough;
        for(const button of [pins[j],stops[j]]){
          button.classList.toggle('locked',locked);
          button.classList.toggle('cleared',j<cleared);
          button.classList.toggle('here',j===i);
          button.disabled=!!preview||ranked&&(j!==open||map.busy);
          button.setAttribute('aria-disabled',String(button.disabled||locked));
          button.setAttribute('aria-pressed',String(j===i));
          button.setAttribute('aria-label',numeral[j]+' · '+chapters[j].name+(locked?' · Locked':j<cleared?' · Cleared':''));
        }
      }
      $('#map-meta').textContent=heroes[hero].name+'  ◆  Chapter '+numeral[i]+'  ·  '+chapter.bpm+' BPM';
      $('#map-title').textContent=chapter.name;
      $('#map-caption').textContent=preview?'Preview · '+heroes[run.hero].name+'’s ranked run is waiting':atEnding(i)?'Journey complete · '+scoreText(run.score)+' points':
        ranked?(run?scoreText(run.score)+' points · '+run.combo+' combo · Full health':'Ranked run · No checkpoints'):
        practice?'Unlimited life · No checkpoints':
        sessionOnly.has(hero)?'Checkpoints available this session only':
        map.pending?'Chapter '+numeral[i]+' cleared · Checkpoint saved':
        needsBlessing(i)?'Checkpoint saved · Full health restored':
        i<cleared?'Cleared · Replay keeps later roads open':
        i>0?'Checkpoint · '+scoreText(journey.stops[i-1].state.score)+' points · Full health':chapter.story;
      const label=preview?'Return to '+heroes[run.hero].name:map.pending?'Skip reveal':map.moving?'Skip travel':atEnding(i)?'View ending':
        practice?'Practice chapter':!ranked&&i<cleared?'Replay chapter':'Enter chapter';
      $('[data-act="enter-road"]').innerHTML=icon(map.busy?'right':'book')+label;
      if(!preview&&!map.busy&&!atEnding(i))Sound.prepare(i,hero);
    }
    function revealRoad(index){
      if(mode==='checkpoint'){journey.pending=0;persistJourney()}
      const note=$('#map-announcement');
      note.textContent=index===chapters.length?'All six roads cleared':'Chapter '+numeral[index]+' unlocked';
      note.classList.add('lit');
      setTimeout(()=>note.classList.remove('lit'),2700);
    }
    atlas=new Overworld({canvas:$('#landscape'),pins,hero,open,from,to,pending,flash:config.flash,update,unlocked:revealRoad});
  }
  function travel(i){
    if(page!=='world')return;
    if(mode==='ranked'){
      if(i===atlas.open&&!atlas.busy)enterRoad();
      return;
    }
    if(i>atlas.open){toast('Clear '+chapters[i-1].name+' to unlock this road.');return}
    if(atlas.pending){atlas.skip();return}
    if(i===atlas.target)enterRoad();
    else atlas.travel(i);
  }
  function enterRoad(){
    if(page!=='world')return;
    if(run?.ranked&&run.hero!==hero){switchWorld(run.hero);return}
    if(atlas.busy){atlas.skip();return}
    storyPage();
  }

  function board(){
    const list=filter===skyHero?stormScores:scores.filter(s=>filter===-1||s.hero===filter);
    const rows=list.map((s,i)=>`<tr class="${s.id===entry?.id?'latest':''}"><td>${i+1}</td><td><div class="group"><div class="portrait" style="${styleHero(s.hero)}"></div>${scrub(s.name)}</div></td><td>${heroes[s.hero].name}</td><td>${s.cleared?'Cleared':s.chapter||['Maple Crossing','Frostbound Keep','The Hollow Throne'][s.level]||campaigns[s.hero]?.roads[s.level]?.name}</td><td>${s.best}×</td><td>${scoreText(s.score)}</td></tr>`).join('');
    show('scores',head(filter===skyHero?'Ultra hard · Local records':'Local records','Leaderboard')+
      '<div class="tabs">'+[unlocked()?'Standard':'All',...available().map(i=>heroes[i].name)].map((name,i)=>`<button class="choice ${filter===i-1?'active':''}" data-act="filter-${i-1}">${name}</button>`).join('')+
      '</div><div class="rank-wrap rulebox">'+(list.length?
      '<table class="rank-table"><thead><tr><th>#</th><th>Player</th><th>Warrior</th><th>Chapter</th><th>Combo</th><th>Score</th></tr></thead><tbody>'+rows+'</tbody></table>':
      '<div class="empty">'+icon('trophy')+'<h2>No runs recorded</h2><p>Finish a scored run to leave your mark here.</p></div>')+
      '</div><p class="footnote">'+(volatile?'Storage unavailable. Records last for this session.':filter===skyHero?'Ultra-hard top 100 · Ranked runs with Sora':'Top 100 in this browser · Only runs without checkpoints qualify.')+'</p><div class="actions">'+btn('back',previous==='result'?'Results':'Main menu','left')+btn('modes','New run','crossed',true)+'</div>');
  }
  function pause(){
    if(page!=='battle')return;
    if(run.end)return;
    resumeAt=0;
    Sound.scene('pause');
    show('pause',head(modeTitle[run.mode]+' · '+chapters[run.level].name,'Paused')+'<div class="stack">'+
      btn('resume','Resume','',true)+btn('guide','How to play')+btn('settings','Settings')+
      (run.ranked?btn('restart','Restart run'):btn('retry','Retry chapter')+btn('map','World map','atlas'))+btn('home','Main menu')+'</div><p class="footnote">Leaving ends this run. Saved checkpoints remain available.</p>',true);
  }
  function backdrop(level){
    const img=document.createElement('img');
    img.src=art((run.cleared?Yoribane.epilogue(hero):Yoribane.story(level,hero)).image);img.alt='';img.className='story-backdrop';
    screen.prepend(img);
  }
  function intermission(){
    Sound.scene('story');Sound.play('power');
    Sound.prepare(run.level+1,hero);
    selection=0;
    show('rest',head(chapters[run.level].name+' cleared','Choose a blessing')+
      '<div class="cards">'+run.choices.map((id,i)=>{
        const b=blessings[id];
        return `<button class="blessing ${i===0?'active':''}" data-act="bless-${id}">${icon(b.icon)}<h3>${b.name}</h3><p>${b.desc}</p></button>`;
      }).join('')+`</div><div class="summary rulebox">${stat(run.hp+' / '+run.max,'Life')}${stat(run.perfect-run.statsAtStart.perfect,'Perfect hits')}${stat(scoreText(run.score),'Score')}</div><p class="label">Next &nbsp; ◆ &nbsp; ${chapters[run.level+1].name} &nbsp; · &nbsp; ${chapters[run.level+1].bpm} BPM</p><p class="footnote">Health fully restored.</p>`);
    backdrop(run.level);
  }
  const stat=(n,label)=>`<div><span>${n}</span><small class="mini label">${label}</small></div>`;
  function record(){
    if(!run.ranked||!['victory','defeat'].includes(run.end))return;
    entry={id:Date.now(),mode:run.mode,name:alias,score:run.score,hero,level:run.level,chapter:chapters[run.level].name,cleared:run.cleared,best:run.best,perfect:run.perfect};
    const key=run.ultra?'skyScores':'scores';
    const records=rankedOnly(read(key,run.ultra?stormScores:scores));
    const latest=[entry,...records].sort((a,b)=>b.score-a.score).slice(0,100);
    if(run.ultra)stormScores=latest;else scores=latest;
    save(key,latest);
  }
  function nameField(){
    const rank=(entry?.hero===skyHero?stormScores:scores).findIndex(s=>s.id===entry?.id)+1;
    const status=!rank?'Outside top 100':volatile?'Session rank #'+rank:'Saved locally  ◆  Rank #'+rank;
    return `<label class="group"><span class="mini label">Player name</span><input id="nickname" type="text" maxlength="14" spellcheck="false" autocomplete="off" value="${scrub(alias)}" placeholder="Player 1"></label><p class="footnote" id="save-status">${status}</p>`;
  }
  function results(){
    Sound.scene('over');
    show('result',head(modeTitle[run.mode]+'  ·  '+heroes[hero].name+' &nbsp; ◆ &nbsp; '+chapters[run.level].name,run.cleared?campaigns[hero].victory:'Journey’s end')+
      `<small class="label">Final score</small><div class="result-score">${scoreText(run.score)}</div>
      <p>${run.cleared?campaigns[hero].outcome:run.cuts+' defeated'} &nbsp; ◆ &nbsp; ${run.obstacles} obstacles cleared</p>
      <div class="summary rulebox">${stat(run.best+'×','Best combo')}${stat(run.perfect,'Perfect')}${stat(run.good,'Good')}${stat(run.doubles,'Doubles')}${stat(run.miss,'Missed')}${stat(run.obstacles,'Specials')}</div>`+
      (!run.ranked?'<p class="footnote">'+modeTitle[run.mode]+' runs stay off the leaderboard.</p>':nameField())+
      '<div class="actions">'+btn('home','Main menu')+(run.ranked?btn('scores','Leaderboard','trophy'):'')+(run.ranked?btn('restart','Play again','crossed',true):btn('map','World map','atlas',run.cleared)+(run.cleared?'':btn('retry','Retry chapter','bell',true)))+'</div><button class="text-button" data-act="select">Change warrior</button>');
    backdrop(run.level);
  }
  function refreshInput(force){
    const next=!controller&&wantsPads();
    if(touch===next&&force!==true)return;
    touch=next;
    if(page==='battle')controls();
    else if(page==='guide')guide();
    else if(page==='enemies')enemies();
    else if(page==='settings')settings();
  }
  function controls(){
    stage.touch=touch;
    stage.padLabels=controller?padLabels:null;
    const markup=touch?'<div id="controls" role="group" aria-label="Combat">'+moves.map((m,i)=>{
      const corner=corners[i];
      return `<button class="move" data-move="${i}" style="--accent:${m.color};grid-area:${corner.y<0?1:2}/${corner.x<0?1:2}" aria-label="${m.name}, ${corner.name}">
        ${padIcon(i)}<span class="title">${m.name}</span>
      </button>`;
    }).join('')+'</div>':'';
    show('battle',markup+(resumeAt?'<div id="countdown"></div>':''));
    pads=touch?all('.move'):[];
    glowPad=-1;shownCue=null;
  }
  function illuminate(beat){
    if(!pads.length)return;
    const n=run.next;
    const cue=n&&!run.end&&n.at-beat<3.65?n:null;
    if(cue!==shownCue){
      if(shownCue?.part)pads[shownCue.move].removeAttribute('data-double');
      if(cue?.part)pads[cue.move].dataset.double=cue.part===2?'2/2':cue.follow!=null?'1/2':'×2';
      const pad=pads[3],move=specials[cue?.special]||moves[3];
      if(pad.dataset.action!==move.name){
        pad.querySelector('.title').textContent=move.name;
        pad.setAttribute('aria-label',move.name+', '+corners[3].name);
        pad.dataset.action=move.name;
      }
      shownCue=cue;
    }
    const lit=cue&&beat>=cue.at?cue.move:-1;
    if(lit===glowPad)return;
    pads[glowPad]?.classList.remove('cue');
    pads[lit]?.classList.add('cue');
    glowPad=lit;
  }
  let retryLevel=0;
  async function start(startLevel=0){
    if(!available().includes(hero)||mode==='checkpoint'&&!journeys[hero].canEnter(startLevel))return;
    if(!Number.isInteger(startLevel)||!chapters[startLevel])return;
    show('loading','<div class="flourish label" role="status">Drawing blades</div>');
    Sound.scene('menu');
    // Never spend a blessing or start the rhythm clock while the track is in flight.
    let missing;
    try{
      const [ready]=await Promise.all([Sound.prepare(startLevel,hero),Stage.prepare(hero,startLevel),Fighters.prepare(hero)]);
      if(ready===false)missing='soundtrack';
    }catch{missing='artwork'}
    if(missing){
      retryLevel=startLevel;
      show('load-error',head(chapters[startLevel].name,'The road awaits')+
        '<p role="alert">The chapter '+missing+' couldn’t load. Check the game files and try again.</p>'+
        '<div class="actions">'+btn('home','Main menu')+btn('retry-load','Try again','',true)+'</div>',true);
      return;
    }
    if(continuing(startLevel)){intermission();return}
    entry=null;
    run=mode==='checkpoint'?journeys[hero].start(startLevel):new Run(hero,mode==='practice',startLevel);
    if(!run){select();toast('This checkpoint could not be loaded.');return}
    if(run.end==='rest')intermission();
    else begin();
  }
  function begin(){
    stage=new Stage($('#field'),run,config);
    resumeAt=0;controls();Sound.scene('battle',run.level,hero);Sound.play('start');
    if(document.hidden)pause();
  }
  function exitStage(){
    if(document.body.classList.contains('leaving'))return;
    document.body.classList.add('leaving');
    if(run.end!=='defeat')markClear();
    Sound.fadeStage(run.end==='defeat'?1.2:run.exitSeconds-.25);
    if(run.checkpointEarned)saveCheckpoint();
    if(run.cleared&&!run.practice)earnSeal(run.hero);
    if(run.ranked&&run.end!=='rest')record();
  }
  function finishStage(){
    document.body.classList.remove('leaving');
    if(run.end==='defeat')results();
    else world();
  }

  function resume(){
    resumeAt=performance.now()+1550;
    controls();
  }
  function act(key,button){
    if(key==='calibrate'){calibrate();return}
    if(key==='apply-delay'){leaveCheck(true);return}
    if(key==='back'&&page==='calibrate'){leaveCheck();return}
    if(key==='mute'&&check?.elapsed)leaveCheck();
    if(key==='report'){showReport();return}
    if(key==='close-report'){$('#ledger').close();return}
    if(key==='mute'||key.startsWith('set-')){
      const name=key==='mute'?'muted':key.slice(4);
      config[name]=!config[name];save('options',config);Sound.set(config);Sound.play('select');toolbar();
      if(page==='settings'){
        settings();
        if(controller)$('[data-act="set-'+name+'"]')?.focus();
      }
      return;
    }
    if(key==='full'){
      if(document.fullscreenElement||document.webkitFullscreenElement)(document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)?.call(document.documentElement)?.catch(()=>toast('Fullscreen is unavailable in this browser.'));
      return;
    }
    if(ceremony){
      if(key==='skip-event'||key==='claim'){
        Sound.play('select');
        if(ceremony.target||ceremony.skipped)claim();
        else ceremony.skip();
      }
      return;
    }
    Sound.play(key==='back'?'back':'select');
    if(key==='back'){
      if(page==='enemies')guide();
      else if(page==='bindings')settings();
      else if(page==='world'){
        if(mode==='ranked'&&run){if(run.hero!==hero)switchWorld(run.hero);else if(atlas.busy)atlas.skip()}
        else if(previous==='home')home();
        else select();
      }
      else if(page==='replace')select('new');
      else if(page==='select'){
        if(picker==='continue'||picker==='handoff')home();
        else modes();
      }
      else if(page==='modes'||previous==='home')home();
      else if(previous==='pause'){page='battle';pause()}
      else if(previous==='result')results();
      else if(previous==='select')select(picker);
      return;
    }
    if(key.startsWith('bind-')){capture(+key.slice(5));return}
    if(key==='reset-keys'){
      config.keys=defaults.slice();save('options',config);bindings();return;
    }
    if(key.startsWith('world-')){switchWorld(Number(key.slice(6)));return}
    if((key==='awaken'||(key==='continue'||key==='modes')&&revealDue())&&unlocked()){awaken();return}
    if(key.startsWith('route-')){
      mode=key.slice(6);
      select('new');return;
    }
    if(key==='continue'){mode='checkpoint';select('continue');return}
    if(key==='erase-journey'){replaceJourney();return}
    if(key.startsWith('travel-')){travel(+key.slice(7));return}
    if(key.startsWith('hero-')){
      if(hero===skyHero&&button.classList.contains('landed')){
        world();return;
      }
      selectHero(+key.slice(5));warnBeforeRestart();return;
    }
    if(key.startsWith('filter-')){filter=+key.slice(7);board();return}
    if(key.startsWith('bless-')){
      if(page!=='rest')return;
      const choice=+key.slice(6);
      if(run.checkpointEarned&&run.choices.includes(choice))saveCheckpoint(choice);
      if(run.advance(choice))begin();
      return;
    }
    if(['settings','guide','scores'].includes(key)){previous=page;filter=entry?.hero===skyHero&&['select','result'].includes(page)?skyHero:-1}
    const commands={home,modes,select:()=>select('change'),enemies,scores:board,settings,guide,play:world,map:world,'enter-road':enterRoad,bindings,
      retry:()=>start(run.level),'retry-load':()=>start(retryLevel),next:storyNext,pause,resume,restart:()=>{run=null;world()}};
    commands[key]?.();
  }
  const choices=()=>all(({home:'.option',modes:'.path',rest:'.blessing'})[page]||'.option');
  function mark(i){
    const homeMenu=page==='home';
    const list=choices();
    selection=(i+list.length)%list.length;
    list.forEach((b,j)=>b.classList.toggle(homeMenu?'chosen':'active',j===selection));
  }
  const beat=()=>Sound.beat()-config.offset*run.bpm/60000;
  function strike(i){
    if(page!=='battle'||resumeAt||run.end)return;
    const b=beat();
    run.input(i,b);
    if(run.end)exitStage();
    else stage.handle(b);
    const button=pads[i];
    if(!button)return;
    button.classList.add('pressed');
    clearTimeout(button.timer);
    button.timer=setTimeout(()=>button.classList.remove('pressed'),118);
  }
  // Standard Gamepad API layout. Commit on the press edge so a held
  // button never repeats a strike or clicks through two menu screens.
  function setController(enabled){
    if(controller===enabled)return;
    controller=enabled;
    document.body.classList.toggle('controller',enabled);
    refreshInput(true);
  }
  function controllerPress(i){
    const active=document.activeElement;
    if(page==='battle'){
      if(i===9)pause();
      else if(i<4)strike([1,2,0,3][i]);
      return;
    }
    if(page==='world'&&$('#ledger').open){
      if(i===0||i===1)act('close-report');
      return;
    }
    if(ceremony){
      if(i===0||i===9)act(ceremony.skipped?'claim':'skip-event');
      return;
    }
    if(page==='calibrate'&&check?.elapsed){
      if(i===1)leaveCheck();
      else if(i<4)tapBeat();
      return;
    }
    if(i===9&&page==='pause'){resume();return}
    if(i===1){
      if(page==='pause')resume();
      else if(page==='story')act('map');
      else if(page==='result'||page==='load-error')home();
      else if(!['home','rest','loading'].includes(page))act('back');
      return;
    }
    if(page==='world'){
      if(i===0)enterRoad();
      else if(i===3&&!$('#road-grade').hidden)showReport();
      else if(i===4||i===5){
        const ids=available();
        switchWorld(ids[(ids.indexOf(hero)+(i===4?-1:1)+ids.length)%ids.length]);
      }else if(i>=12&&i<=15&&mode!=='ranked'){
        const dir=i===12||i===14?-1:1;
        if(atlas.pending)atlas.skip();
        atlas.travel(Math.max(0,Math.min(atlas.open,atlas.target+dir)));
      }
      return;
    }
    if(page==='modes'&&i===3){act('route-practice');return}
    if(i===0){
      if(['home','modes','rest'].includes(page))choices()[selection]?.click();
      else if(page==='select')$('#journey-actions .primary').click();
      else if(page==='story')storyNext();
      else if(active?.matches('#screen button'))active.click();
      else if(page==='replace')act('back');
      else ($('#screen .primary')||$('#screen [data-act="back"]'))?.click();
      return;
    }
    if(i<12||i>15)return;
    const dir=i===12||i===14?-1:1;
    if(page==='home'||page==='modes'||page==='rest')mark(selection+dir);
    else if(page==='select')selectHero(roster[(roster.indexOf(hero)+dir+roster.length)%roster.length]);
    else if(active?.type==='range'&&i>=14){
      if(dir>0)active.stepUp();else active.stepDown();
      active.dispatchEvent(new Event('input',{bubbles:true}));
    }else{
      const list=all('#screen .panel button:enabled,#screen .panel input[type=range]');
      const k=list.indexOf(active);
      list[k<0?(dir>0?0:list.length-1):(k+dir+list.length)%list.length]?.focus();
    }
    Sound.play('hover');
  }
  let held=0,controllerIndex=-1;
  let canPoll=typeof navigator.getGamepads==='function';
  function pollController(){
    if(!canPoll||document.hidden)return;
    let devices;
    try{devices=navigator.getGamepads()}catch{canPoll=false;return}
    let pad=devices[controllerIndex];
    if(!pad)for(const device of devices)if(device?.mapping==='standard'){pad=device;break}
    if(!pad){
      if(controller){pause();setController(false)}
      controllerIndex=-1;held=0;return;
    }
    controllerIndex=pad.index;
    let mask=0;
    for(let i=0;i<16;i++)if(pad.buttons[i]?.pressed)mask|=1<<i;
    const [x,y]=pad.axes;
    if(Math.abs(x)>.65)mask|=1<<(x<0?14:15);
    else if(Math.abs(y)>.65)mask|=1<<(y<0?12:13);
    const pressed=mask&~held;
    held=mask;
    if(!pressed||!document.hasFocus())return;
    Sound.unlock();
    setController(true);
    controllerPress(31-Math.clz32(pressed&-pressed));
  }
  window.addEventListener('resize',refreshInput);
  touchPointers.addEventListener?.('change',refreshInput);
  document.addEventListener('pointerdown',event=>{
    Sound.unlock();
    if(event.target.closest('#beat-tap')){event.preventDefault();tapBeat();return}
    if(event.pointerType==='touch'&&!usedTouch){usedTouch=true;refreshInput()}
    setController(false);
    const b=event.target.closest('[data-move]');
    if(b&&!b.disabled){event.preventDefault();strike(+b.dataset.move)}
  });
  document.addEventListener('click',event=>{
    Sound.unlock();
    const b=event.target.closest('button');if(!b||b.disabled)return;
    if(b.id==='beat-tap'&&event.detail===0){tapBeat();return}
    if(b.dataset.act)act(b.dataset.act,b);
    if(b.dataset.move&&event.detail===0)strike(+b.dataset.move);
  });
  document.addEventListener('pointerover',event=>{
    const b=event.target.closest('[data-act]');
    if(!b||b.contains(event.relatedTarget)||event.pointerType==='touch')return;
    if(b.matches('.option,.blessing,.path'))mark(choices().indexOf(b));
    Sound.play('hover');
  });
  document.addEventListener('focusin',event=>{
    if(event.target.matches('.option,.blessing,.path'))mark(choices().indexOf(event.target));
  });
  document.addEventListener('input',({target:t})=>{
    if(t.id==='nickname'){
      alias=t.value.trim()||'Player 1';entry.name=alias;save('name',alias);
      const key=entry.hero===skyHero?'skyScores':'scores';
      const fresh=read(key,entry.hero===skyHero?stormScores:scores);
      const current=fresh.find(s=>s.id===entry.id);
      if(current){current.name=alias;save(key,fresh)}
    }else if(t.dataset.setting){
      const key=t.dataset.setting,timing=key==='offset';
      config[key]=+t.value/(timing?1:100);
      t.nextElementSibling.value=t.value+(timing?' ms':'%');
      save('options',config);Sound.set(config);
    }
  });
  document.addEventListener('change',({target:t})=>{if(t.dataset.setting==='sfx')Sound.play('select')});
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    Sound.unlock();
    if(e.target.id==='nickname'){
      if(['Enter','Escape'].includes(e.key)){e.target.value=alias;e.target.blur()}
      return;
    }
    setController(false);
    const code=e.code;
    if(e.repeat&&e.target.type!=='range'){e.preventDefault();return}
    const cancel=()=>e.preventDefault();
    const inputCode=/^Numpad[0-9]$/.test(code)?'Digit'+code.slice(-1):code;
    if(page==='calibrate'){
      if(code==='Escape'){cancel();leaveCheck();return}
      if(check?.elapsed&&(code==='Space'||code==='Enter'&&!e.target.matches('button'))){cancel();tapBeat();return}
      if(!check?.elapsed&&code==='Enter'&&!e.target.matches('button')){cancel();$('.primary').click();return}
    }
    if(page==='world'&&$('#ledger').open)return;
    if(binding>=0){
      cancel();
      if(code==='Escape'){bindings();return}
      const updated=bind(config.keys,binding,inputCode);
      if(updated===config.keys){$('#bind-tip').textContent='Use a letter, a digit from 0 to 9, an arrow or Space.';return}
      const slot=binding;
      config.keys=updated;save('options',config);Sound.play('select');bindings();
      all('.key-row')[slot].focus();return;
    }
    if(page==='battle'){
      const i=config.keys.indexOf(inputCode);
      if(i>=0){cancel();strike(i);return}
      if(code==='Escape'||code==='KeyP'){cancel();pause();return}
      if(defaults.includes(code))cancel();
    }
    if(code==='KeyM'||code==='KeyF'){
      cancel();act(code==='KeyM'?'mute':'full');return;
    }
    if(page==='battle')return;
    if(ceremony){
      if(['Escape','Enter','Space'].includes(code)){
        cancel();act(ceremony.skipped?'claim':'skip-event');
      }else if(code.startsWith('Arrow'))cancel();
      return;
    }
    if(code==='Escape'){
      cancel();
      if(page==='pause')resume();
      else if(['select','replace','scores','settings','guide','bindings','world','enemies','modes'].includes(page))act('back');
      else if(page==='result')home();
      else if(page==='story')act('map');
      return;
    }
    if(page==='pause'&&code==='KeyP'&&!config.keys.includes(code)){resume();return}
    if(e.target.type==='range')return;
    const dir=/^(ArrowUp|ArrowLeft)$/.test(code)?-1:/^(ArrowDown|ArrowRight)$/.test(code)?1:0;
    if(page==='world'){
      if(code==='KeyR'&&!$('#road-grade').hidden){cancel();showReport()}
      else if(code==='KeyQ'||code==='KeyE'){
        cancel();const ids=available();switchWorld(ids[(hero+ids.length+(code==='KeyQ'?-1:1))%ids.length]);
      }else if(dir&&mode!=='ranked'){
        cancel();e.target.blur();Sound.play('hover');
        if(atlas.pending)atlas.skip();
        atlas.travel(Math.max(0,Math.min(atlas.open,atlas.target+dir)));
      }else if(/^Digit[1-6]$/.test(inputCode)){
        cancel();e.target.blur();travel(+inputCode.slice(-1)-1);
      }else if((code==='Enter'||code==='Space')&&!e.target.matches('button')){
        cancel();act('enter-road');
      }
      return;
    }
    if(dir){
      cancel();Sound.play('hover');
      if(page==='home'||page==='rest'||page==='modes'){mark(selection+dir);e.target.blur()}
      else if(page==='select'){selectHero(roster[(roster.indexOf(hero)+dir+roster.length)%roster.length]);e.target.blur()}
      else if(page==='scores'&&['ArrowLeft','ArrowRight'].includes(code)){const count=available().length+1;filter=(filter+dir+1+count)%count-1;board()}
      else {
        const list=all('#screen .btn,#screen .toggle,#screen .tune,#screen .text-button,#screen .key-row');
        const n=list.indexOf(e.target);
        list[(Math.max(n,-1)+dir+list.length)%list.length]?.focus();
      }
    }
    if(code==='Enter'&&!e.target.matches('button')){
      cancel();
      const action={home:()=>choices()[selection].click(),modes:()=>choices()[selection].click(),
        select:()=>$('#journey-actions .primary').click(),replace:()=>act('back'),story:()=>act('next'),rest:()=>choices()[selection].click(),
        pause:resume,result:()=>act(run.ranked?'restart':run.cleared?'map':'retry'),
        enemies:()=>act('back'),bindings:()=>act('back'),guide:()=>previous==='pause'?act('back'):modes(),settings:()=>act('back'),scores:()=>act('back')};
      action[page]?.();
    }
  });
  for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,toolbar);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(check?.elapsed)leaveCheck();pause()}});
  window.addEventListener('blur',pause);
  let windTime=0;
  function loop(t){
    requestAnimationFrame(loop);
    pollController();
    if(check?.elapsed&&check.elapsed()>check.trial.period*check.trial.count)finishCheck();
    if(ceremony){
      const step=ceremony.tick(t);
      if(step==='depart')prepareLanding();
      if(step==='land')claim();
      return;
    }
    if(page==='world'){atlas.tick(t);return}
    if(page==='battle'){
      if(resumeAt){
        if(resumeAt>t){
          const n=Math.ceil((resumeAt-t)/520);
          if($('#countdown').textContent!==String(n)){Sound.play('warning');$('#countdown').textContent=n}
          return;
        }
        resumeAt=0;$('#countdown').remove();Sound.scene('battle');
      }
      const b=beat();
      run.step(b);
      if(run.end){
        exitStage();
        if(stage.finishFrame(t,b))finishStage();
        return;
      }
      stage.handle(b);stage.draw(b);
      illuminate(b);
    }else{
      if(!run&&page!=='story'&&t-windTime>30){windTime=t;Stage.wind($('#wind'),t,config.flash,page==='home')}
      if(page==='guide')lesson(t);
    }
  }
  brush();home();requestAnimationFrame(loop);
})();
