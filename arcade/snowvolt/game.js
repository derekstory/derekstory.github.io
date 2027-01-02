(() => {
  const $=s=>document.querySelector(s),menu=$('#menu'),hud=$('#hud'),head=$('header');
  const {courses,riders,boards,clamp}=Snow;
  const draw=Mountain($('#slope')),audio=AudioDeck(),slot='snowvolt-progress-v1';
  const icons={
    left:'M15 5l-7 7 7 7',right:'M8 5l7 7-7 7',
    race:'M3 21V4m0 1c7-5 11 5 18 0v11c-7 5-11-5-18 0M9 4v11m6-9v11M3 10c7-5 11 5 18 0',
    trophy:'M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2c0 5 1 7 5 7m11-7h4c0 5-1 7-5 7m-5 3v5m-5 1h10',
    watch:'M12 6a8 8 0 1 1 0 16 8 8 0 0 1 0-16ZM10 2h4m-2 0v4m6 2 2-2m-8 8 3-4',
    ghost:'M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3-4 3ZM9 10v2m6-2v2',
    fast:'M4 5l7 7-7 7m9-14 7 7-7 7',
    gear:'M5 18a7 7 0 0 1 14 0M12 3a4 4 0 1 1-.01 0M1 21h22M19 3l3 3m-3 0 3-3',
    help:'M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01',
    volume:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14',
    mute:'M3 9h4l5-5v16l-5-5H3Zm14 0 5 6m0-6-5 6',
    expand:'M9 3H3v6m12-6h6v6M9 21H3v-6m12 6h6v-6',
    pause:'M8 4v16m8-16v16',lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
    check:'M3 12l6 6L21 5',retry:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
    bolt:'M14 2 4 14h7l-1 8 10-13h-7Z',play:'M6 3l14 9L6 21Z'
  };
  const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
  const portrait=id=>id>=6?'<div class="face champ" style="background-position-x:'+(id-6)*100/3+'%"></div>':'<div class="face" style="background-position:'+id%3*50+'% '+floor(id/3)*100+'%"></div>';
  const floor=Math.floor;
  const label=(name,svg,id,key='')=>'<button class="action '+key+'" data-do="'+id+'">'+icon(svg)+'<span>'+name+'</span>'+icon('fast')+'</button>';
  const time=sec=>sec?floor(Math.round(sec*100)/6000)+':'+((Math.round(sec*100)%6000)/100).toFixed(2).padStart(5,'0'):'—';
  const place=['','1st','2nd','3rd','4th','5th','6th','7th','8th','9th','10th'];
  const two=n=>String(n).padStart(2,'0');
  const int=n=>n.toLocaleString('en-US');
  const bg=i=>'url(art/'+courses[i].art+'.webp)';
  let info;
  try{info=JSON.parse(localStorage.getItem(slot))}catch{}
  const save=Snow.readProgress(info);
  function store(){
    try{localStorage.setItem(slot,JSON.stringify(save))}catch{$('#notice').hidden=false}
  }
  let page='',level=Math.min(save.wins,courses.length-1),race,returnPage='title',tab='rider',choice;
  let finishTime=0,earned=false,story=false,scene=0,line=0;
  const currentRider=()=>story?0:save.rider;
  const unlocksRider=n=>n<riders.length&&!(save.legacyChamp&&n>5);
  const sheets=['lastlift','rivals','beacons'];
  const loaded=new Set();
  function prepareScene(chapter){
    if(!LastLift[chapter])return;
    const name=sheets[floor(LastLift[chapter][1]/4)];
    if(loaded.has(name))return;
    const preload=document.createElement('link');
    preload.rel='preload';preload.as='image';preload.href='art/'+name+'.webp';
    document.head.append(preload);loaded.add(name);
  }
  let countdown=0,flash='',tip='',acc=0,prev=0;
  const inputs=new Map(),taps=[];
  const touch=matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints>0;
  document.body.classList.toggle('touch',touch);
  for(const k of ['left','right'])$('[data-hold="'+k+'"]').innerHTML=icon(k);
  audio.setMuted(save.muted);
  function chrome(){
    if(page==='finish'){
      head.innerHTML='<i></i><button class="tool back" data-do="results">Results '+icon('fast')+'</button>';return;
    }
    const tool=(a,svg,title)=>'<button class="tool" aria-label="'+title+'" title="'+title+'" data-do="'+a+'">'+icon(svg)+'</button>';
    let back=page==='title'?'<a class="tool back" href="../">'+icon('left')+' Arcade</a>':
      ['race','paused','results'].includes(page)?'<i></i>':'<button class="tool back" data-do="back">'+icon('left')+' Back</button>';
    const restart=page==='courses'&&story&&save.storyWins>0?
      '<button class="tool back story-reset" data-do="resetStory">'+icon('retry')+' Restart story</button>':'';
    head.innerHTML=back+restart+tool('sound',save.muted?'mute':'volume',save.muted?'Turn sound on':'Mute sound')+
      (page==='race'?tool('pause','pause','Pause'):document.documentElement.requestFullscreen?tool('expand','expand','Toggle fullscreen'):'');
  }
  function screen(id,html=''){
    page=id;document.body.dataset.page=id;
    hud.hidden=page!=='race';
    $('#photo').hidden=page!=='finish';
    menu.hidden=!html;menu.innerHTML=html;
    menu.style.setProperty('--scene',bg(level));
    inputs.clear();taps.length=0;
    chrome();
  }
  function title(){
    story=false;audio.music('menu');
    screen('title','<div class="snow"></div><div class="home"><h1><img src="art/logo.webp" alt="Snowvolt"></h1><nav>'+
      label('Story Mode','trophy','story','primary')+label('Quick Race','fast','quick')+
      label('Riders & Boards','gear','locker')+label('How to play','help','help')+'</nav></div>');
  }
  const perks=[
    'Quick fall recovery','35% longer boosts','Easier grinds, 2× boost time','Faster starts and top speed',
    '25% faster rotations','Boost grows with streak','2× pickup range','2× pad boost time',
    '20% more ramp airtime','Shield and quick recovery','Faster, stronger trick boosts'
  ];
  function quickHeading(step){
    const names=['Rider','Board','Course'];
    const path=names.map((name,i)=>{
      if(i<step){
        const selection=i===0?riders[save.rider][0]:boards[save.board][0];
        const badge=i===0?portrait(save.rider):icon('bolt');
        return '<button data-do="'+(i===0?'quick':'quickBoard')+'" aria-label="Change '+name.toLowerCase()+', '+selection+'">'+badge+selection+'</button>';
      }
      return '<span'+(i===step?' aria-current="step"':'')+'>'+name+'</span>';
    }).join(icon('right'));
    return '<div class="quick-heading"><h2>Choose '+names[step]+'</h2><div class="quick-steps">'+path+'</div></div>';
  }
  function quickPick(kind){
    const decks=kind==='board',list=decks?boards:riders,limit=decks?save.wins:Snow.riderLimit(save);
    const cards=list.map(([name],i)=>{
      const locked=i>limit,chosen=i===save[kind];
      const preview=decks?board(i):portrait(i);
      const description=locked?'Win '+courses[i-1].name:decks?perks[i]:'';
      return '<button class="pick'+(chosen?' selected':'')+'" data-do="pick" data-i="'+i+'" '+
        (locked?'disabled':'aria-pressed="'+chosen+'"')+' style="--paint:'+(decks?boards[i][2]:Snow.color(i))+'">'+
        '<div class="pick-art">'+preview+'</div>'+
        '<div class="pick-name">'+name+icon(locked?'lock':chosen?'check':'right')+'</div>'+
        (description?'<span>'+description+'</span>':'')+'</button>';
    }).join('');
    screen(decks?'quickBoard':'quickRider','<section class="wrap quick-picker">'+quickHeading(decks?1:0)+
      '<div class="picks '+(decks?'pick-boards':'pick-riders')+'">'+cards+'</div>'+
      '<small class="pick-hint">'+(limit<list.length-1?icon('lock')+' Unlock more in Story Mode':
      icon('check')+' All '+(decks?'boards':'riders')+' unlocked')+'</small></section>');
  }
  function coursesMenu(){
    audio.music('menu');
    if(story)prepareScene(level);
    const wins=Snow.progress(save,story);
    const chosen=courses[level],n=level+1,cleared=level<wins;
    const lineup=Snow.lineup(currentRider(),level);
    const field=lineup.map(id=>'<div title="'+riders[id][0]+'">'+portrait(id)+'<b>'+riders[id][0]+'</b></div>').join('');
    const best=save.best[level],old=save.sprint[level].time?save.sprint[level]:save.classic[level];
    const goal=level<save.wins?'Finish 1st to continue':'Win '+(unlocksRider(n)?riders[n][0]+' &amp; ':'')+boards[n][0];
    const reward=story&&!cleared?goal:
      best.time?'Best time '+time(best.time)+' • '+int(best.style)+' pts':
      old.time?'Classic best &nbsp; '+time(old.time):story?'Chapter cleared':wins>=courses.length-1?'Set your first time':'Unlock courses in Story Mode';
    const list=courses.map((course,i)=>{
      const locked=i>wins,record=save.best[i].time;
      const stamp=record?'<b class="course-best">'+icon('watch')+'Best '+time(record)+'</b>':'';
      return '<button class="course '+(level===i?'selected':'')+'" data-do="course" data-i="'+i+'" style="--track:'+bg(i)+'" '+(locked?'disabled':'')+'>'+
        '<small>'+two(i+1)+'</small><span>'+course.name+stamp+'</span>'+icon(locked?'lock':i<wins?'check':'right')+'</button>';
    }).join('');
    const complete=story&&wins===courses.length&&n===courses.length;
    const heading=story?'<h2>Story Mode <small>'+wins+' / '+courses.length+' wins</small></h2>':quickHeading(2);
    const count=story?'':'<small class="course-count" title="Courses open">'+icon('race')+(lastOpenLevel()+1)+'/'+courses.length+'</small>';
    const hint=best.ghost?'Your ghost replays your fastest run.':best.time?'Beat your best to save a ghost.':'Finish once to race a replay of your run.';
    const help='<button data-do="help" aria-label="How to play">'+(story?'How to play':icon('help'))+'</button>';
    const options=story?'<div class="pair"><button data-do="start">Skip to race</button>'+
      (complete?'<button data-do="ending">Epilogue</button>':help)+'</div>':
      '<div class="pair trials"><button data-do="solo">Solo run</button>'+
      '<button data-do="ghost" aria-describedby="ghost-hint" '+(best.ghost?'':'disabled')+'>'+icon('ghost')+'Race my ghost</button>'+help+
      '</div><p id="ghost-hint">'+hint+'</p>';
    screen('courses','<section class="wrap">'+heading+
      '<div class="split"><div class="rows">'+list+'</div><div class="detail"><small class="field-info">'+
      (story?two(n)+' &nbsp; '+LastLift[level][0]:chosen.name)+' <span>'+int(chosen.length)+' m</span></small>'+
      '<div class="field">'+field+'</div>'+
      '<div class="reward">'+icon(cleared?'check':'trophy')+reward+count+'</div>'+
      (story?'<button class="kit" data-do="locker">'+icon('gear')+' '+riders[currentRider()][0]+' &nbsp;/&nbsp; '+boards[save.board][0]+icon('right')+'</button>':'')+
      label(story?(cleared?'Replay chapter':'Play chapter'):'Race now','race',story?'chapter':'start','primary')+
      options+'</div></div></section>');
  }
  function confirmRestart(){
    const open=Math.min(save.wins+1,courses.length);
    screen('confirmRestart','<section class="dialog reset-confirm" aria-labelledby="reset-title">'+
      '<h2 id="reset-title">Restart story?</h2><p>Rin will start again at Chapter 1. All '+open+' courses stay open in Quick Race. You keep your riders, boards and records.</p>'+
      label('Cancel','left','courses','primary')+label('Restart story','retry','confirmRestart')+'</section>');
    menu.querySelector('.primary').focus();
  }
  function dialogue(chapter,beat=0){
    scene=chapter;line=beat;
    const [name,panel,...lines]=LastLift[scene],outro=scene===courses.length;
    const [speaker,speech]=lines[line],last=line===lines.length-1;
    const close=outro?'courses':'start',skip=outro?'Chapters':'Skip to race';
    const picture=scene===8&&beat>=3?2:panel;
    const sheet=sheets[floor(picture/4)];
    const art='<div class="still panel'+picture%4+'" style="background-image:url(art/'+sheet+'.webp)"></div>';
    const meta=outro?'Epilogue':two(scene+1)+' / '+courses[scene].name;
    const dots=lines.map((_,i)=>'<i class="'+(i<=line?'lit':'')+'"></i>').join('');
    screen('scene','<section class="novel">'+art+'<div class="scene-title"><small>Last Lift • '+meta+'</small><h2>'+name+'</h2></div>'+
      '<article style="--accent:'+Snow.color(speaker)+'">'+portrait(speaker)+
      '<div class="speech"><h3>'+riders[speaker][0]+'</h3><p aria-live="polite">'+speech+'</p></div>'+
      '<footer><button data-do="prev" aria-label="Previous line" '+(line?'':'disabled')+'>'+icon('left')+'</button><div class="steps">'+dots+'</div>'+
      (!last?'<button data-do="'+close+'">'+skip+'</button>':'')+'<button class="primary" data-do="'+(last?close:'advance')+'">'+
      (last?(outro?'The end':'Race now'):'Next')+icon('right')+'</button></footer></article></section>');
  }
  function board(i){
    return '<div class="deck pattern'+i+'" style="--paint:'+boards[i][2]+'"><i></i>'+icon('bolt')+'<i></i></div>';
  }
  function locker(){
    const fixed=story&&returnPage==='courses',isBoard=tab==='board',list=isBoard?boards:riders,limit=isBoard?save.wins:Snow.riderLimit(save),owned=choice<=limit,active=save[tab]===choice;
    const items=list.map(([name],i)=>'<button class="tile '+(i===choice?'selected':'')+'" data-do="choose" data-i="'+i+'">'+
      (isBoard?board(i):portrait(i))+'<span>'+name+'</span>'+(save[tab]===i?icon('check'):i>limit?icon('lock'):'')+'</button>').join('');
    screen('locker','<section class="wrap"><h2>Riders & boards</h2><div class="split"><div>'+
      '<div class="pair tabs"><button class="'+(!isBoard?'active':'')+'" data-do="rider" '+(fixed?'disabled':'')+'>'+(fixed?'Rin · Story':'Riders')+'</button><button class="'+(isBoard?'active':'')+'" data-do="board">Boards</button></div>'+
      '<div class="tiles '+(isBoard?'decks':'team')+'">'+items+'</div></div>'+
      '<div class="detail inspect">'+(isBoard?board(choice):portrait(choice))+'<h3>'+list[choice][0]+'</h3><p>'+
      (isBoard?boards[choice][1]:['Bluebird local','Pink lightning','Fjord freestyler','Rail specialist','Midnight acrobat','Mountain champion','Ice pilot','Forest racer','Freestyle ace','Sunset chaser'][choice])+'</p>'+
      (owned?label(active?'Equipped':'Equip '+tab,active?'check':'bolt',active?'back':'equip','primary'):
      '<div class="reward">'+icon('lock')+'Win '+courses[choice-1].name+'</div>')+'</div></div></section>');
  }
  function help(){
    const hints=[
      [touch?'◀ &nbsp; ▶':'← &nbsp; →','Steer','Speed builds automatically. Blue ramps launch you. Gold ramps go higher. Avoid red cliffs.'],
      [touch?'Flip':'Space','Jump & chain','Tap to jump. Hold for Backflip, Indy Grab, Wildcat and Method.'],
      [touch?'Front / Spin':'↑ &nbsp; ↓','Mix tricks','Front chains nose and tail grabs. Spin adds twists and a 720. Steer for off-axis flips.'],
      ['★','Boost','Land cleanly for speed. Hold to chain safely. A late tap risks a wipeout. Ride pink rails to grind.'],
      ['⚡','Power-ups','Violet pulses boost you. Cyan shields save one fall. Riders pass through each other.']
    ];
    screen('help','<section class="wrap guide"><h2>How to play</h2>'+hints.map(([k,t,p])=>'<div><b>'+k+'</b><p><strong>'+t+'</strong> '+p+'</p></div>').join('')+
      label(returnPage==='title'?'Story Mode':'Got it','check',returnPage==='title'?'story':'back','primary')+'</section>');
  }
  function start(mode='quick'){
    race=Snow.create(save,level,story?'story':mode);
    const best=save.best[level].time;
    $('#target').textContent=best?(race.ghost?'Ghost ':'Best ')+time(best):'';
    $('#target').classList.toggle('ghost',!!race.ghost);
    countdown=2.55;flash=tip='';acc=0;
    burst.innerHTML=flight.innerHTML=chain.innerHTML=coach.innerHTML='';
    chain.dataset.move='';
    route.querySelectorAll('em').forEach(el=>el.remove());
    dots=(race.ghost?[race.ghost]:race.rivals).map(r=>{
      const dot=document.createElement('em');
      if(race.ghost){
        dot.className='ghost';dot.title='Your ghost';
      }else{
        dot.title=riders[r.rider][0];
        dot.style.backgroundColor=Snow.color(r.rider);
        dot.style.top=(r.slot%3*33.33+16.67)+'%';
      }
      route.append(dot);return dot;
    });
    audio.music(race.course.music,430,true);audio.pause(false);
    screen('race');draw(race,0);updateHud();audio.effect('count');
  }
  function pause(){
    if(page!=='race')return;
    audio.pause(true);
    screen('paused','<section class="dialog"><h2>Paused</h2>'+label('Resume','play','resume','primary')+label('Restart','retry','restart')+
      label('How to play','help','help')+label('Quit race','left','quit')+'</section>');
  }
  const newBest=()=>race.bestDelta===null||race.bestDelta<0;
  const ghostResult=()=>race.bestDelta===0?'Tie!':race.bestDelta<0?'You win!':'Ghost wins';
  function crossLine(){
    earned=Snow.complete(save,race);store();
    if(story&&race.won)prepareScene(level+1);
    screen('finish');finishTime=0;
    const hero=race.ghost?race.bestDelta<0:race.won||race.solo;
    audio.cross(hero);
    const result=race.ghost?ghostResult():race.solo?'Run complete':race.won?'Victory':place[race.place]+' place';
    const photo=$('#photo');
    photo.className=hero?'winner':'';
    photo.innerHTML='<section><aside>'+portrait(race.rider)+'</aside><small>'+race.course.name+'</small><strong>'+result+'</strong>'+
      '<span>'+time(race.time)+' &nbsp; / &nbsp; '+int(race.score)+' pts</span>'+
      (newBest()?'<b>'+icon('watch')+'New personal best!</b>':'')+'</section>';
  }
  function finish(){
    if(page!=='finish')return;
    const win=race.won,solo=race.solo,n=level+1;
    audio.music('menu',850);
    const finalChapter=n===courses.length;
    const result=race.ghost?ghostResult():solo?'Run complete':win?story&&finalChapter?'Champion!':'Victory!':place[race.place]+' place';
    const next=win&&story;
    const reward=(unlocksRider(n)?'<div class="rival">'+portrait(n)+'<div><small>Unlocked</small><h3>'+riders[n][0]+'</h3></div></div>':'<h3>Board unlocked</h3>')+
      '<div class="reward">'+icon('bolt')+boards[n][0]+' board</div>'+
      (finalChapter?'':'<p>'+courses[n].name+' is open in Quick Race.</p>');
    const field=Snow.order(race);
    const ranking=solo?'':'<div class="ranking">'+field.map((r,i)=>
      '<div class="'+(r===race?'mine':'')+'"><b>'+place[i+1]+'</b>'+portrait(r.rider)+
      riders[r.rider][0]+(r===race?' (you)':'')+'<span>'+
      (r.finishTime?time(r.finishTime):Math.ceil(race.course.length-r.dist)+' m left')+'</span></div>').join('')+'</div>';
    const stats=[['Tricks',race.landed],['Grinds',race.grinds],['Wipeouts',race.falls],['Style',int(race.score)]];
    const delta=race.bestDelta;
    const comparison=delta===null?'First finish':delta===0?'Matched':Math.abs(delta).toFixed(2)+'s '+(delta<0?'faster':'slower');
    const target=race.ghost?'Ghost':newBest()?'Prev. best':'Best time';
    const record='<div class="record'+(newBest()?' improved':'')+'">'+icon('watch')+
      '<div>'+(newBest()?'New best':'Your time')+'<b>'+time(race.time)+'</b></div>'+
      (race.previousBest?'<div>'+target+'<b>'+time(race.previousBest)+'</b></div>':'')+'<span>'+comparison+'</span></div>';
    const summary=race.ghost?'<div class="rival">'+portrait(race.ghost.rider)+'<div><small>Your ghost</small><h3>'+
      riders[race.ghost.rider][0]+'</h3><p>'+boards[race.ghost.board][0]+'</p></div></div>':
      earned?reward:solo?'<h3>Solo run</h3>':'<h3>'+ (win?'1st place':riders[field[0].rider][0]+' wins')+'</h3><p>'+
      (win?'You beat all nine rivals!':'Hold '+(touch?'Flip':'Space')+' on snow ramps to chain tricks for speed.')+'</p>';
    screen('results','<section class="wrap results"><h2>'+result+'</h2><div class="split"><div class="detail">'+
      '<h4>'+courses[level].name+'</h4>'+record+ranking+'<div class="stats">'+
      stats.map(([k,v])=>'<div>'+k+' <b>'+v+'</b></div>').join('')+
      '</div></div><div class="detail">'+summary+
      label(next?(finalChapter?'Epilogue':'Next chapter'):race.ghost&&newBest()?'Race new ghost':'Race again',next?'race':'retry',next?(finalChapter?'ending':'next'):'restart','primary')+
      '<div class="pair"><button data-do="courses">'+(story?'Story Mode':'Courses')+'</button>'+
      (story?'<button data-do="locker">Gear</button>':'<button data-do="quick">Change rider</button>')+'</div></div></div></section>');
  }
  function activate(action,i){
    audio.enable();audio.effect('tap');
    switch(action){
      case 'sound':save.muted=!save.muted;store();audio.setMuted(save.muted);chrome();break;
      case 'expand':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});break;
      case 'back':
        if(page==='quickRider')title();
        else if(page==='quickBoard')quickPick('rider');
        else if(page==='courses'){if(story)title();else quickPick('board')}
        else if(page==='paused')activate('resume');
        else if(page==='results'||page==='scene'||page==='confirmRestart')coursesMenu();
        else if(returnPage==='paused') {page='race';pause()}
        else if(returnPage==='courses')coursesMenu();else title();
        break;
      case 'story':story=true;level=lastOpenLevel();coursesMenu();break;
      case 'quick':story=false;quickPick('rider');break;
      case 'quickBoard':quickPick('board');break;
      case 'pick':{
        const rider=page==='quickRider',key=rider?'rider':'board';
        if(i>=0&&i<=(rider?Snow.riderLimit(save):save.wins)){
          save[key]=i;store();
          if(rider)quickPick('board');else coursesMenu();
        }
        break;
      }
      case 'courses':coursesMenu();break;
      case 'resetStory':confirmRestart();break;
      case 'confirmRestart':
        if(page==='confirmRestart'&&story){
          Snow.restartStory(save);store();
          level=0;dialogue(level);
        }
        break;
      case 'chapter':dialogue(level);break;
      case 'ending':if(story&&save.storyWins===courses.length)dialogue(courses.length);break;
      case 'advance':dialogue(scene,line+1);break;
      case 'prev':if(line)dialogue(scene,line-1);break;
      case 'course':if(i<=lastOpenLevel()){level=i;coursesMenu()}break;
      case 'next':level++;dialogue(level);break;
      case 'locker':returnPage=page==='title'?'title':'courses';tab=story?'board':'rider';choice=save[tab];locker();break;
      case 'rider':case 'board':tab=action;choice=save[tab];locker();break;
      case 'choose':choice=i;locker();break;
      case 'equip':
        if(choice<=(tab==='rider'?Snow.riderLimit(save):save.wins)){
          save[tab]=choice;store();locker();
        }
        break;
      case 'help':returnPage=page;help();break;
      case 'results':finish();break;
      case 'start':start();break;
      case 'solo':start('solo');break;
      case 'ghost':if(!story&&save.best[level].ghost)start('ghost');break;
      case 'restart':start(race.ghost?'ghost':race.solo?'solo':'quick');break;
      case 'pause':pause();break;
      case 'resume':audio.pause(false);screen('race');break;
      case 'quit':audio.music('menu');audio.pause(false);coursesMenu();break;
    }
  }
  // A real interaction unlocks media playback on browsers with autoplay limits.
  document.addEventListener('pointerdown',audio.enable,{once:true});
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-do]');
    if(el&&!el.disabled)activate(el.dataset.do,+el.dataset.i);
  });
  const mapping={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'back',ArrowUp:'front',KeyW:'front',ArrowDown:'spin',KeyS:'spin'};
  function hold(k,value){
    if(page!=='race')return;
    inputs.set(k,value);
    if(value!=='left'&&value!=='right'&&countdown<=0)taps.push(value);
  }
  document.addEventListener('keydown',e=>{
    const k=e.code;
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(page==='title'&&!e.repeat)audio.enable();
    if(page==='scene'&&['Space','Enter','ArrowRight','ArrowLeft'].includes(k)&&!e.target.closest('button,a')){
      e.preventDefault();
      if(!e.repeat){
        if(k==='ArrowLeft')activate('prev');
        else menu.querySelector('.primary')?.click();
      }
      return;
    }
    if(page==='finish'){
      if(!e.repeat&&['Space','Enter','Escape'].includes(k)){e.preventDefault();finish()}
      return;
    }
    if(page==='race'&&mapping[k]){
      e.preventDefault();if(!e.repeat)hold(k,mapping[k]);return;
    }
    if(e.repeat)return;
    if(k==='KeyM')activate('sound');
    if(k==='Escape'||k==='KeyP'){
      if(page!=='title')activate(page==='race'?'pause':'back');
    }else if(k==='Enter'&&page!=='race'&&!e.target.closest('button,a')){
      e.preventDefault();menu.querySelector('.primary,.pick.selected')?.click();
    }else if(page==='courses'&&['ArrowUp','ArrowDown'].includes(k)){
      e.preventDefault();activate('course',clamp(level+(k==='ArrowUp'?-1:1),0,lastOpenLevel()));
    }
  });
  function lastOpenLevel(){return Math.min(courses.length-1,Snow.progress(save,story))}
  document.addEventListener('keyup',e=>inputs.delete(e.code));
  for(const b of document.querySelectorAll('[data-hold]')){
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);hold(e.pointerId,b.dataset.hold);
    };
    b.onlostpointercapture=e=>inputs.delete(e.pointerId);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  window.addEventListener('blur',pause);
  const rank=$('#rank'),route=$('#route'),clock=$('#elapsed'),speed=$('#speed'),coach=$('#coach'),flight=$('#flight'),burst=$('#burst'),count=$('#count');
  const myDot=route.querySelector('i'),fill=route.querySelector('b'),chain=$('#chain');
  const power=$('#power'),warning=$('#warning');
  let dots=[];
  function say(event){
    audio.effect(event.type);
    if(event.text){
      burst.className=event.type==='plunge'?'crash plunge':event.type;
      burst.innerHTML='<aside>'+portrait(race.rider)+'</aside><section><strong>'+event.text+'</strong><b>'+event.sub+(event.type==='boost'?' &nbsp; BOOST!':'')+'</b></section>';
      flash=race.time+1.16;
    }
  }
  function updateHud(){
    const a=race.air,field=Snow.order(race),position=field.indexOf(race)+1,km=countdown>0?0:Math.round(3.6*race.speed);
    const pos=race.ghost?'You':race.solo?'Solo':place[position];
    const lead=race.ghost?race.dist-race.ghost.dist:race.solo?0:race.dist-field[position===1?1:0].dist;
    if(rank.dataset.pos!==pos){
      rank.dataset.pos=pos;
      rank.innerHTML='<b>'+pos+'</b>'+(race.solo?'':'<em>/10</em>')+'<small></small>';
    }
    const gap=Math.round(Math.abs(lead))+' m '+(lead>=0?'ahead':'back');
    rank.lastChild.textContent=race.ghost?(race.ghost.finished?'Ghost finished':Math.abs(lead)<.5?'Even':gap):
      race.solo?int(race.score)+' pts':race.time===0?'Starting grid':gap;
    myDot.style.left=fill.style.width=(100*race.dist/race.course.length)+'%';
    race.rivals.forEach((r,i)=>dots[i].style.left=100*r.dist/race.course.length+'%');
    if(race.ghost)dots[0].style.left=100*race.ghost.dist/race.course.length+'%';
    clock.textContent=race.time?time(race.time):'0:00.00';
    const bonus=race.power,show=bonus&&race.time-bonus.start<1.5;
    const key=show?bonus.type:race.shield?'shield':'';
    power.className=key;power.textContent=show?bonus.label:race.shield?'Shield':'';
    const cut=race.course.cliffs.find(c=>race.dist>=c.start-108&&race.dist<c.end);
    const danger=cut&&!race.rescue&&!race.invincible&&race.x*cut.side>.41;
    const final=race.course.length-race.dist<180;
    warning.textContent=danger?(cut.side===1?'◀  Cliff right':'Cliff left  ▶'):race.rescue?'Rescue line':final?'Final stretch':'';
    warning.className=race.rescue?'tow':!danger&&final?'sprint':'';
    const ticks=Math.ceil(10*race.boost/5);
    if(speed.dataset.v!==km+'/'+ticks){
      speed.dataset.v=km+'/'+ticks;
      speed.innerHTML='<b>'+km+'</b> km/h<div><i style="width:'+ticks*10+'%"></i></div>';
      speed.classList.toggle('hot',ticks>0);
    }
    const message=countdown>0?Math.ceil(countdown):race.time<.62?'GO!':'';
    if(count.textContent!==String(message))count.textContent=message;
    if(flash && race.time>flash){burst.innerHTML='';flash=''}
    let guide='';
    if(!touch)guide='<b>← →</b> Steer &nbsp; <b>Space</b> Flip &nbsp; <b>↑</b> Front &nbsp; <b>↓</b> Spin';
    if(race.time<2.75 && level===0)guide='Hold <b>'+(touch?'Flip':'Space')+'</b> on the snow ramp!';
    if(race.ghost&&race.time<2.75)guide='Beat your <b>cyan ghost</b> to set a new best!';
    if(race.rail)guide='<b>Grind!</b> '+Math.round(race.dist-race.rail.d)+' m &nbsp; • &nbsp; Jump for a rail pop';
    if(race.rescue)guide='';
    if(tip!==guide){coach.innerHTML=guide;tip=guide}
    const move=a&&(a.trick?.key||a.moves.at(-1));
    const number=move?a.moves.length+Number(!!a.trick):0;
    const stamp=move?move+number:race.rail?'rail':'';
    if(stamp!==chain.dataset.move){
      chain.dataset.move=stamp;
      chain.innerHTML=move?'<section><b>'+number+'×</b><strong>'+Snow.tricks[move][0]+'</strong></section>':
        race.rail?'<section><b>GRIND!</b></section>':'';
    }
    if(a){
      const left=a.duration-a.t;
      const desc=left<.56?'Land it!':move?'Air '+left.toFixed(1)+'s':touch?'Hold flip!':'Hold space!';
      flight.innerHTML=desc+'<div><i style="width:'+100*left/a.duration+'%"></i></div>';
    }else if(flight.innerHTML)flight.innerHTML='';
  }
  function frame(now){
    const dt=Math.min(.08,(now-prev)/1000);prev=now;
    if(page==='finish'){
      finishTime+=dt;
      draw(Snow.coast(race,finishTime),dt);
      if(finishTime>=Snow.finishDuration)finish();
    }else if(page==='race'){
      if(countdown>0){
        const n=Math.ceil(countdown);countdown-=dt;
        if(n!==Math.ceil(countdown))audio.effect(countdown<=0?'go':'count');
      }else{
        acc+=dt;
        const keys=[...inputs.values()];
        const dir=+keys.includes('right')-keys.includes('left');
        const trick=keys.reverse().find(k=>k!=='left'&&k!=='right')||'';
        while(acc>=1/120&&!race.finished){Snow.step(race,1/120,dir,taps.shift()||trick);acc-=1/120}
        for(const event of race.events)say(event);
        race.events.length=0;
        audio.update(race);
      }
      draw(race,countdown>0?0:dt);updateHud();
      if(race.finished)crossLine();
    }
    requestAnimationFrame(frame);
  }
  title();requestAnimationFrame(frame);
})();
