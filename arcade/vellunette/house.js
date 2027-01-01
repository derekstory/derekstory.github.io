// Vellunette • the full house is laid out in world space, ground floor first.
const House = (() => {
  const acts = [
    {
      wing: 'The Nursery', name: 'Nell', role: 'Younger daughter', boss: 'Thistle, the Hollow Hare',
      rooms: ['Entrance Hall', 'Cradle Chamber', 'Little Theatre', 'Canopy Room'],
      story: [
        'The chairs are still warm. From a room above me, Nell whispers through a keyhole.',
        '“I heard my rabbit walking on the ceiling. He’s tall enough to reach it now.”',
        'A small stocking by the cot. I mended that heel three times last winter.',
        '“He says I can go when I forget my name. Silas, will you keep saying it?”',
        '“Nell.” The thing in the rabbit skin goes still. “You came! Kit sailed down the banister to find you.”'
      ],
      route: [
        'dt rh.s rt.v dht qc.h aht/c/tc',
        'bg.t rn.l ptc.s dnc kgh.v att/hn/G',
        'mtc rhc.sl hgnt bhn.v lc/t/hn dTg.p',
        'pgc.v ktcn.s rn.tl amh/cg/Tn hHct.p z'
      ]
    },
    {
      wing: 'The Drowned Library', name: 'Kit', role: 'Younger son', boss: 'The Paper Fleet',
      rooms: ['Map Room', 'Tidal Archive', 'Bottle Dock', 'Whale Tank'],
      story: [
        'Kit folded a boat from the paper around the dollhouse. Now it hunts him through the stacks.',
        'His little wet footprints run straight up the wall. Here, even the sea is sewn in place.',
        'I find a scrap of the wrapping. “To the master who wishes to keep his children small.”',
        '“I was going to be a captain. Does that mean I can’t grow up?”',
        '“Permission to come aboard, Captain?” Kit takes my hand. Behind him, a piano plays with its lid shut.'
      ],
      route: [
        'rn.pv dnc.h qm.ps hmcn kngt.v anm/cc/Mh',
        'lcn/m/tc rt.ls bmch.p dNg knc.f amc/st/Cn',
        'pcnm.v rnm.sf cmh.p dCm mhc.t anC/hm/gt',
        'bst.l rn.vf hNcm.p lc/mh/nn dSct z'
      ]
    },
    {
      wing: 'The Hushed Opera', name: 'Iris', role: 'Elder daughter', boss: 'Harp of Teeth',
      rooms: ['Piano Salon', 'Glass Chapel', 'Mirror Studio', 'Opera Box'],
      story: [
        'Iris left her sheet music on the stairs. A ticket to the city is tucked inside.',
        '“Tomorrow I leave for school. Father has been setting a place for me next winter.”',
        'A voice behind the mirrors sings her first recital. Each true note costs her a year.',
        '“I tried to tell him. I want to miss home. Just once.”',
        'Iris tears the last bar from the score. For the first time all night, I hear the clocks.'
      ],
      route: [
        'dmn.l pnmc.v hsnt.s rsc.hl ams/Mh/st kcns',
        'qsn.lv dbs.f lt/cc/ns rn.tl hSmb amcn/gs/B',
        'msc.v kbnm.p rh.sl bcns.t dCs asg/cm/Sm',
        'psb.f ncm.v dNst lmn/bs/cn hMcs.t z'
      ]
    },
    {
      wing: 'The Brass Hours', name: 'Otto', role: 'Elder son', boss: 'The Minute Eater',
      rooms: ['Watch Bench', 'Clock Face', 'Boiler Room', 'Toy Station'],
      story: [
        'Otto took apart our kitchen clock. Inside, he found a tooth with his initials on it.',
        '“The bell is backwards, Silas. It doesn’t call the help. It calls the guests.”',
        'He has drawn six chairs and six strings. All six run through a little silver thimble.',
        'On the back of his plan there’s a seventh chair. Mine.',
        '“Something down there knows your name.” Otto winds my watch. At last it ticks forward.'
      ],
      route: [
        'rbg.sp dgB bhgt.f acg/Bh/nt ptgn.v hBhc',
        'kbct.p lg/tb/bc rgn.hl dBgh.m qgb.vs aBt/gh/Hc',
        'dbsn.t mhbg.v rbc.sl hGbn.l ahc/tm/Bg cbg.p',
        'nbs.f dTbc kgbm.m lbt/ng/sb pBhc.s z'
      ]
    },
    {
      wing: 'The Winter Garden', name: 'Ada', role: 'Mother', boss: 'Widow Shears',
      rooms: ['Dress Room', 'Thorn House', 'Porcelain Bath', 'Lily Court'],
      story: [
        'Mrs. Vellunette is sewing red stitches into the palms of six tiny gloves.',
        '“Every time I cut a string, another grows. So I’ve been sewing them to myself.”',
        'Inside her workbasket is my mother’s thimble. I buried it with her.',
        '“She made the house, Silas. Your father couldn’t bear the quiet after you went into service.”',
        'Ada takes my hand. “He ordered a home where no one ever leaves. My husband bought it.”'
      ],
      route: [
        'kwgt.v qwcs.lp dwc.f htWg.m lw/hc/gn agW/st/Cm',
        'rw.vs phwm.t bnwc.p mWg dnwT.h acw/Bt/wg',
        'dWS cwng.v hWbt.s rwm.hl lt/wc/mh aSg/wm/WT',
        'nwt.t bsw.v kWhm.p dWcg hSwn.f z'
      ]
    },
    {
      wing: 'The Long Supper', name: 'Edwin', role: 'Father', boss: 'The Antler Light',
      rooms: ['Dining Room', 'Hunting Lodge', 'Ballroom', 'Gallery of Kin'],
      story: [
        'Mr. Vellunette sits carving an empty platter. The knife keeps saying grace.',
        '“I only wanted one more summer with them all. The card said to ring for it.”',
        'On the mantel, a row of little summers in jars. None of the children are moving.',
        '“What does a man give his children when they already have everything?”',
        '“A key to the front door, sir.” He opens his fist. The six strings slide free. One stays taut.'
      ],
      route: [
        'dbtw.m hSbg.l rnw.tv kbcs.f amw/Ht/Bs lbn/cm/wt',
        'ntg.hl mWc.p dSb qtw.sv pbcw.m aBt/gs/WH',
        'bghw.t rwc.vh hTmw.p dsWg lsw/bn/tg acb/St/Mw',
        'kSmc.v dBG cwb.t pnws.f hBtw.m z'
      ]
    },
    {
      wing: 'The Seam Above', name: 'Silas', role: 'The butler', boss: 'The Son Who Stayed',
      rooms: ['Doll Attic', 'Belfry', 'Empty Portraits', 'Maker’s Loft'],
      story: [
        'The seventh string is stitched to my cuff. At the other end, a boy in my old coat.',
        'Mother built him to sit in my place at supper. She gave him my face and a little bell.',
        '“Every evening I rang. Nobody answered. So I learned to pull.”',
        '“Stay with me, Silas. I can keep the table set forever.”',
        'I catch the little boy before he falls. “Come with us.” We cut our last string together.'
      ],
      route: [
        'pmwt.v dTS.l lwn/bs/cg mswc.t rhc.pv aTn/Wg/Sm',
        'bsmg.p kBcw.m hMst.v rn.hs dWbn acw/HT/Ss',
        'ncb.f qsw.lv dGH.m cstw.p lTw/sc/Bn aMs/Wb/GT',
        'mBsw.f pwct.t hStn.p dBW amT/Hc/BS z'
      ]
    }
  ];
  const intro = [
    [0,'supper','On the last night of summer, Mr. Vellunette brought a house to supper.'],
    [6,'supper','Two daughters. Two sons. A mother and father. Six little chairs inside.'],
    [12,'bell','On the card, in my mother’s hand…'],
    [17,'bell','“To keep them as they are, ring once.”'],
    [23,'thread','I heard the bell in the pantry. I was halfway to the table when the screaming stopped.'],
    [30,'thread','Six red threads. Six empty chairs.'],
    [35,'cover','Then from inside the toy, a voice the size of a pin.'],
    [40,'cover','“Silas? Please. You always come when we ring.”']
  ];
  const ending = [
    [0,'thread','The house opens like a hand.'],
    [5,'dawn','Six places at breakfast. Nell fetches a seventh chair.'],
    [11,'dawn','In my pocket, the little boy grows still as the sun comes up.'],
    [17,'dawn','When Iris leaves that morning, her father holds the door.'],
    [23,'dawn','I bury the bell in the garden. That night, it rings under my pillow.']
  ];
  const weapons = [
    {name:'Fire iron',reach:125,damage:5,delay:.29,tip:'The third cut drives enemies back.'},
    {name:'Silver knives',reach:395,damage:4,delay:.31,tip:'Aim toward a foe to throw.'},
    {name:'Tailor’s shears',reach:99,damage:6,delay:.33,tip:'Cut on both sides at once.'},
    {name:'Bell hammer',reach:142,damage:12,delay:.62,tip:'Break a guard with a single blow.'}
  ];
  const gifts = {0:0,4:1,38:2,76:3};
  // Routes are read in travel order. The first letter describes the encounter,
  // slash separates reinforcements and a period introduces the scenery hazards.
  const names = {
    d:'Duel',r:'Passage',a:'Ambush',h:'Hunt',l:'Procession',k:'Lifelines',
    p:'Fugitive',b:'Coffin',m:'Reflection',q:'Gauntlet',c:'Chandelier',n:'Hush',z:'Keeper'
  };
  const forms={
    t:'tailor',h:'horse',c:'censer',g:'cage',s:'glass',n:'moth',b:'iron',w:'wolf',m:'widow'
  };
  const dangers={s:'thorns',v:'curtain',l:'razor',p:'pendulum',t:'teeth',f:'furnace',h:'hooks',m:'mill'};
  const numbers = ['I','II','III','IV','V','VI','VII'];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function random(seed) {
    let v=seed+39473;
    return n=>{v=(Math.imul(v,1664525)+1013904223)>>>0; return Math.floor(v/4294967296*n)};
  }
  const shadows=[
    ['The Hanging Hall','Cradle Chamber','The Torn Stage','The Sickbed'],
    ['Star Reader','The Black Pier','The Wreck','Salt Gallery'],
    ['Organ Loft','The Last Rehearsal','Mirror Nave','The Fallen Curtain'],
    ['The Lost Hour','Pendulum Gallery','The Kiln','Midnight Terminus'],
    ['The Empty Veil','Rose Crypt','The Graft','The Thirsting Lily'],
    ['Ghost Table','Trophy Chapel','The Last Dance','The Red Gallery'],
    ['The Discarded','Bell Tower','Empty Portraits','Maker’s Loft']
  ];
  // Each household hunter has a signature attack that returns at the
  // top of its wing. The first creature in the room takes the role.
  const hunters={17:'The Hemmer',33:'The Cartographer',64:'The Cantor',81:'The Furnace Knight',
    108:'The Briar Hound',128:'Lord Looking Glass',158:'The Key Collector'};
  // When the paper tears, the same four walls expose an earlier night.
  const memories={
    9:['kth','A red thread unravels from the hem of my coat.'],
    14:['ahh/Tc','Nell’s horses used to rock when nobody was here.'],
    25:['lcn/s/nc','Kit left his shadow on the wrong side of the glass.'],
    38:['pmh.p','The little ship sets sail without its captain.'],
    48:['msn','I bow. My reflection keeps its eyes on me.'],
    55:['csm.h','Something in the chandelier is beating time.'],
    68:['kNct','She holds the last note until the glass gives way.'],
    77:['bgt','The clock strikes thirteen. Something knocks back.'],
    91:['abc/GB','A clock inside a clock. Both are counting down.'],
    98:['pwn.s','A pulse moves through the roots.'],
    106:['kwb.f','Two red stitches hold the wolf together.'],
    117:['ls/wm/tc','Her shadow reaches out for my hand.'],
    121:['msb.l','In this dance I must play both parts.'],
    135:['bgw.p','The seventh place was set for a funeral.'],
    145:['ctgn.t','Three hearts. I only remember making one.'],
    154:['aTn/Sc/Wg','The bell calls every servant the house has kept.']
  };
  const rooms=[];
  // Each six-room storey is exactly the same total width. Landings line up
  // even when a little bedroom meets a ballroom directly above it.
  let top=0;
  for(let row=0;row<28;row++){
    const chapter=row>>2, act=acts[chapter], side=row%2?-1:1;
    const height=[388,468,414,508][row%4];
    const widths=[640,900,1140,750,1000,1080], rng=random(row*41);
    for(let i=4;i>0;i--){const j=rng(i+1);[widths[i],widths[j]]=[widths[j],widths[i]]}
    if(row===0) widths.splice(0,5,750,1140,900,640,1000);
    let left=side>0?0:5640;
    for(let col=0;col<6;col++){
      const i=rooms.length, w=widths[col], script=act.route[row%4].split(' ')[col],type=script[0];
      // Shuffle the eight sets in groups, avoiding back-to-back
      // duplicates even at a landing. The Nursery excludes the toy rabbit.
      const scene=[4,5,6,7,0,2,3,1, 6,0,7,5,2,4,1,3, 5,3,0,6,1,7,2,4][i%24];
      const art=type==='z'?[1,2,3,1,0,2,3][chapter]:(scene+chapter)%4;
      const ruined=chapter===0&&art===1||type==='z'||scene>=4;
      if(side<0) left-=w;
      const room={i,chapter,row,col,type,script,art,ruined,side,w,h:height,left,top:top-height,base:top,
        memory:memories[i], title:(ruined?shadows[chapter]:act.rooms)[art], hunter:hunters[i], act, exit:side>0?w-42:42, entry:side>0?48:w-48};
      rooms.push(room);
      left+=side>0?w+26:-26;
    }
    top-=height+30;
  }
  const escortNames=['Nell','Kit','Iris','Otto','Ada','Edwin','the boy'];
  const bodyguards=['Htt','NCn','sMm','Bgc','Wwg','Bwt','STw'];
  function layout(r){
    const [cast,scenery='']=r.script.slice(1).split('.');
    const at=f=>r.w*(r.side>0?f:1-f);
    const waves=cast?cast.split('/').map(group=>[...group]):[];
    const traps=[...scenery].map((code,j)=>{
      const where=scenery.length===1?.52+(r.i%3-1)*.067:.33+j*.35;
      return {kind:dangers[code],x:at(where),phase:(r.i%5)*.58+j*2};
    });
    // A gauntlet has a third threat near the far door. In hush rooms the
    // mirror turns hostile when the player runs under its gaze.
    if(r.type==='q')traps.push({kind:'teeth',x:at(.84),phase:1.3});
    return {waves,traps};
  }
  return {rooms,acts,layout,intro,ending,weapons,gifts,clamp,names,numbers,random,forms,dangers,escortNames,bodyguards};
})();
if(typeof module!=='undefined')module.exports=House;
