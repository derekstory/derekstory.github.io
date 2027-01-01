// Hand-authored flight plans. Heights are absolute. Each new passage starts
// after the previous one ends, including the space its moving objects need.
const Journey=(()=>{
  const looks=typeof module!=='undefined'?require('./looks.js'):DragonLooks;
  const bedtime=typeof module!=='undefined'?require('./bedtime.js'):Bedtime;
  const figures=typeof module!=='undefined'?require('./figures.js'):Figures;
  const book=typeof module!=='undefined'?require('./story.js'):Story;
  const regions=['The valley','The inland sea','The high pass','The river towns','Beyond the shore','The lost light','Above the moon','The way home'];
  const moves={
    loop:{name:'Moon loop',duration:1.75},
    rise:{name:'Sky vault',duration:1.4},
    dive:{name:'River dive',duration:1.4}
  };
  function curve(kind,t){
    return kind==='loop' ? [230*t+165*Math.sin(2*Math.PI*t),148*(Math.cos(2*Math.PI*t)-1)]
      : [550*t,(kind==='rise'?-1:1)*230*Math.sin(Math.PI*t)**2];
  }
  const L=(...ys)=>ys.map(y=>({kind:'leaf',y}));
  const loop=y=>({kind:'loop',y}), up=y=>({kind:'rise',y}), down=y=>({kind:'dive',y});
  const rest=(y,sway=0,art=2)=>({kind:'rest',y,sway,art});
  const grove=(y,n=4,span=600)=>({kind:'grove',y,n,span});
  const glow=(...ys)=>({kind:'glow',y:ys[0],ys});
  const koi=(y,span,amplitude,speed,waves=1)=>({kind:'koi',y,span,amplitude,speed,waves});
  const echo=(y,notes)=>({kind:'echo',y,notes:String(notes)});
  const gate=y=>({kind:'gate',y});
  const jump=(y,end)=>({kind:'jump',y,end});
  const dash=(...ys)=>({kind:'dash',y:ys[0],ys});
  const task=(kind,y,span=0)=>({kind,y,span});
  const skies=[];
  function sky(name,art,lesson,memory,start,hidden,...plan){
    const course=plan.flat(),last=course.at(-1);
    last.art=1;
    skies.push({name,art,lesson,...book.chapters[skies.length],memory,start:[570,start],hidden,course});
  }
  sky('Moonfall Valley','night','Your first moon loop',
    'Nao once spent a whole summer teaching me to whistle back to the crickets.',1080,[1630,1570],
    L(1080,1045,960,895),loop(895),L(920,1020,1060),rest(1170),L(935,775,685),rest(710));
  sky('Firefly Wood','wood','Gather a wandering flock',
    'Nao used to call my antlers the smallest forest in the valley.',1000,[2450,1660],
    L(1000,910),grove(880,4,710),rest(1090),L(1260,1410,1370),grove(1040,4,720),L(790,640),rest(570));
  sky('Lantern Crossing','lanterns','Carry a spark from lamp to lamp',
    'Her very first lantern rose sideways and caught in my whiskers.',1200,[2640,420],
    L(1170,1020),glow(920,760,960),rest(1190),L(1040,870,710),glow(640,860,1060),rest(960));
  sky('Mirror Lake','lake','Travel beside a sky koi',
    'We used to count the stars in the lake. Nao always found one more than I did.',820,[2640,410],
    L(880,1000,1120),down(1170),koi(1150,1700,190,138),rest(1020),L(840,690),koi(730,1610,188,138),rest(890));
  sky('Starwater Grotto','cave','Remember a bell pattern',
    'She tapped that little greeting on my horns whenever I fell asleep.',1300,[2100,400],
    L(1280,1130),echo(980,132),L(850,705),rest(815),L(975,1100),echo(1140,221),L(980,860),rest(810));
  sky('Frostfall Gorge','snow','Glide between the stars',
    'The first time she saw snow, Nao tried to save some in her pocket.',1050,[2640,1630],
    L(1020,890),gate(840),gate(1090),rest(1240),L(1120,915),gate(890),gate(730),L(805,940),rest(1160));
  sky('The Bell Peaks','dawn','Leap between floating gardens',
    'On misty days, we found our way home by the sound of the bronze bells.',1440,[2640,1600],
    L(1410,1300),up(1210),jump(1200,930),L(800,640),jump(660,940),rest(1010),L(1210,1350),jump(1260,965),rest(860));
  sky('The Cloud Stair','cloud','Weave a path through the rings',
    'She made a map of the clouds one afternoon. We never found the same one twice.',1370,[2640,480],
    L(1310,1180),dash(1050,880,750,850,1080),rest(1010),L(920,730),dash(750,940,1080,880,670),rest(580));
  sky('Rain Shrine','shower','Bring rain to the shrine pools',
    'Every umbrella Nao owned was just wide enough for her and the tip of my nose.',790,[2640,1520],
    L(770,810),task('rain',910,960),L(1160,1320),rest(1350),L(1210,1070),task('rain',950,960),rest(1170));
  sky('Petal Harbor','garden','Pair treasures with their reflections',
    'She painted the sail with dye from the very ribbon she tied to my ear.',700,[2640,430],
    L(725,850,990),task('pairs',1030),L(890,760,690),rest(710),L(875,1030,1180),task('pairs',1230),rest(1100));
  sky('Fields of Gold','terraces','Brush the fields into bloom',
    'I learned to fly low here, to blow the mosquitoes off the workers’ necks.',590,[2640,1540],
    L(650,790),task('meadow',920,1250),L(1120,1270),rest(1350),L(1190,1060),task('meadow',915,1250),rest(770));
  sky('Windmill Bay','mills','Turn the vanes toward the stars',
    'Nao sewed a tiny carp for my tail. It followed me all through May.',1200,[2640,1590],
    L(1170,1050),task('wind',875),L(725,660,770),rest(860),L(1020,1170),task('wind',1270),L(1110,980),rest(890));
  sky('Jade Narrows','jade','Balance the jade pebbles',
    'She loved the sound pebbles made as a wave dragged them back to sea.',1080,[2640,390],
    L(1110,980),task('stones',890),L(780,660),rest(700),L(940,1120,1280),task('stones',1330),rest(1190));
  sky('The Great Migration','whales','Draw a whale among the stars',
    'We once followed a whale until we had forgotten which way was south.',850,[2640,1610],
    L(820,740),task('stars',780,1580),L(865,1030),rest(1120),L(1220,1300),task('stars',1230,1580),rest(1150));
  sky('The Open Sea','day','Breathe the storm away',
    'Before she left, Nao folded a flock of paper cranes. “For the days you need a little company.”',1230,[2640,370],
    L(1180,980,820),rest(800),L(930,1080,1160),task('sail',1130));


  const beyond=[
    ['The Glass Reef','reef','Fit the sea glass','Mugi keeps his very first nail bent into a ring.','shell',0,1080,down],
    ['Lantern Tide','tide','Free the jellyfish','When Nao was small she called them the candles of the sea.','net',1360,1320,up],
    ['The Northern Lights','aurora','Weave the three colors','The first green scarf Nao made was long enough for both of us.','weave',1550,780,loop],
    ['The Moon Orchard','orchard','Wake the silver trees','Pip keeps a jar of moon dust. He tells me it smells like pears.','dew',1430,620,down],
    ['River of Stars','galaxy','Join the twin stars','Sora once drew a map of the sky on the back of a feather.','twins',0,1050,up],
    ['The Sleeping Sun','eclipse','Trace the sun’s rim','We watched an eclipse through a hundred pinholes in the leaves.','orbit',840,870,loop],
    ['Kite Islands','kites','Lift the letters','Pip’s brother sent a reply. “Please save me some bread too.”','post',1210,710,down],
    ['The First Lantern','beacon','Guide a beam through glass','Mugi engraved the names of all six boats inside the lantern room.','prism',0,1160,up],
    ['Home in Spring','spring','Plant a riverside garden','Every year a fox, a crane and an otter come to tea under our trees.','seed',1270,860,loop]
  ];
  for(const [name,art,lesson,memory,kind,span,start,move] of beyond){
    const a=start>950?750:1190,b=2000-a;
    sky(name,art,lesson,memory,start,[3150,a<900?1630:365],
      L(start,start-55,start-180),move(start-180),L(970,a),rest(a),
      task(kind,970,span),L(b,b+150,b+210),rest(b),L(950,800),task(kind,860,span),
      L(a,1020,1120),rest(1060));
  }

  // A detour in each valley lets the visitor travel a while with the player.
  // Write the contours by hand so the dragon can follow the hills and rivers.
  const passages=[
    [L(725,625,535,505,560),loop(650),L(810,970,1120),rest(1200),L(1160,1010,895)],
    [L(1170,1280,1380),grove(1280,5,1180),up(990),L(850,670),rest(610),L(710,910,1130)],
    [L(1090,880),glow(750,650,870,1020),L(1090,1260),down(1310),rest(1370),L(1200,1040)],
    [L(1160,1320),koi(1340,2280,170,142,1.5),L(1130,920),up(870),rest(790),L(725,835)],
    [L(935,1100),echo(1170,312),L(1370,1470),loop(1330),rest(1160),L(960,765)],
    [L(980,840),gate(770),up(690),gate(580),L(620,775),rest(880),gate(1080),L(1200,1310)],
    [L(670,610),jump(570,800),L(925,1050),jump(1130,1410),rest(1410),L(1300,1090),up(900)],
    [L(1210,1320),dash(1300,1090,920,680,560),loop(650),rest(820),L(960,1150,1230)],
    [L(1210,1010),task('rain',875,1450),L(1120,1260),down(1340),rest(1400),L(1290,1130,1030)],
    [L(780,640),task('pairs',640),L(780,980,1210),loop(1260),rest(1300),L(1190,980,815)],
    [L(1120,935),task('meadow',800,1250),up(740),L(655,580,640),rest(770),L(880,1090,1260)],
    [L(1130,980,770),task('wind',650),L(700,870),up(940),rest(1060),L(1190,1280,1170)],
    [L(695,600),down(720),L(810,950),task('stones',1090),L(1250,1410),rest(1320),L(1140,900)],
    [L(780,650),up(610),task('stars',790,1580),L(1000,1130),rest(1200),L(1150,990,840)],
    [L(760,700),loop(720),L(890,1100,1320),rest(1410),L(1320,1120),down(1020),L(910,795,760)]
  ];
  const previousLengths=[];
  skies.forEach((region,i)=>{
    const path=region.course;
    previousLengths.push(path.length);
    path.forEach((g,j)=>g.former=j);
    const at=i>=15?7:i===14?6:Math.floor(path.length*.44);
    const height=path[at-1].y;
    const loopBack=passages[i]||[L(height,980,1120),i%2?up(1210):down(990),
      L(1200,1110,900),rest(760),L(675,740,890)];
    path.splice(at,0,{kind:'visit',y:height,span:320},...loopBack.flat());
    // After each meeting, alternate the climb with a long glide into the next sky.
    const shore=path.at(-1).y,from=path.at(-2).y;
    path.splice(-1,0,...L(...Array.from({length:6},(_,j)=>Math.round(
      from+(shore-from)*(j+1)/7+Math.sin((j+1)*Math.PI/7)*(i%2?302:-264)))));
  });

  function prepare(level){
    const region=skies[level];
    let cursor=region.start[0];
    const targets=region.course.map((raw,index)=>{
      const {kind,y}=raw;
      const x=cursor+(kind==='leaf'?358:kind==='gate'?720:kind==='rest'?565:605);
      const g={index,base:y,x,sway:0,...raw};
      g.exit={x,y};
      if(moves[kind])g.exit.x+=figures.paths[kind].end.x;
      if(g.span)g.exit.x+=g.span;
      if(kind==='orbit')g.exit.y=y+20;
      if(kind==='rain')g.exit.y+=150;
      if(kind==='koi')g.exit={x:x+g.span,y:y+g.amplitude*Math.sin(2*Math.PI*g.waves)};
      if(kind==='jump')g.exit={x:x+510,y:g.end};
      if(g.ys){
        g.nodes=g.ys.map((v,i)=>({x:x+i*(kind==='glow'?535:355),y:v}));
        g.exit={...g.nodes.at(-1)};
      }
      cursor=g.exit.x;
      return g;
    });
    const width=cursor+720;
    const islands=targets.filter(g=>g.kind==='rest');
    const [x,y]=region.hidden;
    const scenery=[{x:region.start[0]-175,y:region.start[1]+220,art:level%3===0?0:3,width:440},
      {x,y:y+148,art:3,width:350}];
    for(let a=1650;a<cursor-450;a+=1860){
      const b=(a+level)%4<2?1670:390;
      if(Math.abs(x-a)<580||targets.some(g=>Math.abs(g.x-a)<480&&Math.abs(g.y-b)<410))continue;
      scenery.push({x:a,y:b,width:310,art:b>1000?0:2});
    }
    return {region,targets,islands,scenery,width,crane:{x,y},total:targets.filter(t=>t.kind==='leaf').length};
  }
  const cap=(v,max)=>Number.isInteger(v)?Math.min(Math.max(0,v),max):0;
  function read(data){
    const raw=data&&typeof data==='object'?data:{};
    const legacy=raw.version!==2;
    const former=[0,3,6,9,14],old=cap(raw.cleared,5);
    // Keep the original skies accessible. Rejoin the story in Firefly Wood.
    const last=skies.length-1,extended=raw.route!==4;
    const afterSea=!legacy&&extended&&raw.finished===true;
    const level=legacy?(old>0?1:0):afterSea?15:cap(raw.level,extended?14:last);
    const flags=key=>skies.map((_,i)=>!!raw[key]?.[i]);
    const cranes=legacy?skies.map((_,i)=>former.includes(i)&&!!raw.cranes?.[former.indexOf(i)]):flags('cranes');
    const wins=legacy?skies.map((_,i)=>former.slice(0,old).includes(i)):flags('wins');
    const maxOpen=legacy?(old===5?14:former[old]):cap(raw.open,last);
    const lengths=[13,11,10,12,12,12,14,14,13,11,13,14,11,15,20];
    const path=skies[level].course;
    let index=cap(raw.index,path.length-1);
    if(afterSea||legacy&&old>0)index=0;
    else if(extended){
      const count=previousLengths[level];
      const formerGoal=raw.route===3||legacy?cap(index,count-1):
        Math.floor(cap(index,lengths[level]-1)*count/lengths[level]);
      index=Math.max(0,path.findIndex(g=>g.former===formerGoal));
    }
    const dragon=raw.dragon;
    let profile=null;
    // Pre-palette saves keep their old name until the player actually saves
    // an edit. Opening the creator or changing sound must not rename a dragon.
    if(dragon&&typeof dragon.name==='string'){
      profile=dragon.color===undefined?{
        name:dragon.name.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,18)||'Aoi',
        type:cap(dragon.type,2),silk:cap(dragon.silk,4),mark:cap(dragon.mark,3),tail:cap(dragon.tail,2)
      }:looks.profile(dragon);
    }
    return {version:2,route:4,open:Math.max(maxOpen,level),level,index,wins,cranes,
      bookmark:!legacy&&!extended&&!raw.finished?bedtime.read(raw.bookmark,level,index):null,
      radiance:Number.isFinite(raw.radiance)?Math.max(0,Math.min(1,raw.radiance)):0,
      perfect:flags('perfect'),mute:!!raw.mute,finished:!extended&&!!raw.finished,
      voice:raw.voice!==false,dragon:profile,breathTime:cap(raw.breathTime,300),
      lights:cap(raw.lights,Math.max(0,(skies[level].course[index]?.ys?.length||1)-1)),
      trail:cap(raw.trail,4),gentle:!!raw.gentle,rests:cap(raw.rests,5),bloom:flags('bloom')};
  }
  // The first leaves light the collar. Story progress alone grows the crown.
  // Optional discoveries add luster. Replaying a sky cannot take any away.
  function radiance(save){
    const count=flags=>flags.filter(Boolean).length;
    const path=skies[save.level].course;
    const partial=save.lights/(path[save.index]?.ys?.length||1);
    const progress=save.level+(save.index+partial)/path.length;
    const story=save.finished?1:Math.min(1,Math.max(progress,save.open,count(save.wins))/skies.length);
    const bonus=(flags,n)=>Math.min(1,count(flags)/n)**.65;
    return Math.max(save.radiance,Math.min(1,.42*Math.sqrt(story)+.40*story+
      .11*bonus(save.cranes,12)+.07*bonus(save.perfect,10)));
  }
  return {skies,regions,moves,curve,prepare,read,radiance};
})();
if(typeof module!=='undefined')module.exports=Journey;
