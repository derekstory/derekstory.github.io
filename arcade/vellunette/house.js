// Vellunette • the full house is laid out in world space, ground floor first.
const House = (() => {
  const acts = [
    {
      wing: 'The Nursery', name: 'Nell', role: 'Younger daughter', boss: 'Mr. Thistle',
      rooms: ['Entrance Hall', 'Rabbit Room', 'Little Theatre', 'Canopy Room'],
      story: [
        'The chairs are still warm. From a room above me, Nell whispers through a keyhole.',
        '“Mr. Thistle came to tuck me in. His paws were full of pins.”',
        'A small stocking by the cot. I mended that heel three times last winter.',
        '“He says I can go when I forget my name. Silas, will you keep saying it?”',
        '“Nell.” Her rabbit falls limp. “You came! Kit sailed down the banister to find you.”'
      ],
      route: ['pksbfa','hlcksw','mfbgha','sckmlz']
    },
    {
      wing: 'The Drowned Library', name: 'Kit', role: 'Younger son', boss: 'The Paper Fleet',
      rooms: ['Map Room', 'Tidal Archive', 'Bottle Dock', 'Whale Tank'],
      story: [
        'Kit folded a boat from the paper around the dollhouse. Now it hunts him through the stacks.',
        'His little wet footprints run straight up the wall. Here, even the sea is sewn in place.',
        'I find a scrap of the wrapping. “To the master who wishes to keep his children small.”',
        '“I was going to be a captain. Does that mean I can’t grow up?”',
        '“Permission to come aboard, Captain?” Kit grins. Behind him, a piano plays with its lid shut.'
      ],
      route: ['bfchga','skmblw','gchfsa','mlbckz']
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
      route: ['gslbca','fhmkgw','bclmha','kgfsbz']
    },
    {
      wing: 'The Brass Hours', name: 'Otto', role: 'Elder son', boss: 'The Minute Eater',
      rooms: ['Watch Bench', 'Clock Face', 'Boiler Room', 'Toy Station'],
      story: [
        'Otto took apart the kitchen clock once. For a week we had dinner when the dog got hungry.',
        '“The bell is backwards, Silas. It doesn’t call the help. It calls the guests.”',
        'He has drawn six chairs and six strings. All six run through a little silver thimble.',
        'On the back of his plan there’s a seventh chair. Mine.',
        '“Something down there knows your name.” Otto winds my watch. At last it ticks forward.'
      ],
      route: ['cmgkha','bflcsw','hlbgma','fsckgz']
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
      route: ['lhksma','gbcflw','skfmca','hblsgz']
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
      route: ['fgmbha','clkgsw','msbhfa','gcmlkz']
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
      route: ['shlfga','mbckhw','glsfba','cmghbz']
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
    [11,'dawn','In my pocket, a little wooden boy watches the sun come up.'],
    [17,'dawn','When Iris leaves that morning, her father holds the door.'],
    [23,'dawn','I keep the bell. Sometimes I ring it, just to hear him laugh.']
  ];
  const weapons = [
    {name:'Fire iron',reach:104,damage:3,delay:.31,tip:'A long thrust. Face your target.'},
    {name:'Silver knives',reach:395,damage:2,delay:.29,tip:'Throw at the closest target ahead.'},
    {name:'Tailor’s shears',reach:86,damage:4,delay:.34,tip:'Cut on both sides at once.'},
    {name:'Bell hammer',reach:129,damage:8,delay:.68,tip:'A slow blow that smashes through crowds.'}
  ];
  const gifts = {0:0,4:1,38:2,76:3};
  const names = {p:'The first cut',k:'Red knots',s:'Lost stars',b:'Bell stairs',l:'Candle run',m:'The echo',h:'The hunt',f:'Frayed boards',c:'The chimes',g:'The gaze',a:'Night watch',w:'The tide',z:'The keeper'};
  const numbers = ['I','II','III','IV','V','VI','VII'];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function random(seed) {
    let v=seed+39473;
    return n=>{v=(Math.imul(v,1664525)+1013904223)>>>0; return Math.floor(v/4294967296*n)};
  }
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
      const i=rooms.length, w=widths[col], type=act.route[row%4][col];
      const art=type==='z'?[1,2,3,1,0,2,3][chapter]:(row+col*3)%4;
      if(side<0) left-=w;
      const room={i,chapter,row,col,type,art,side,w,h:height,left,top:top-height,base:top,
        title:act.rooms[art], act, exit:side>0?w-42:42, entry:side>0?48:w-48};
      rooms.push(room);
      left+=side>0?w+26:-26;
    }
    top-=height+30;
  }
  // Stepped routes across the room. Every occupied column starts low or has
  // a neighbour one step lower. The second set of boards creates shortcuts.
  const paths = [
    [1,2,3,2,1,2,3],[2,1,2,3,2,1,2],[3,2,1,2,3,2,1],[1,2,1,2,3,2,1],
    [1,2,3,3,2,1,2],[1,1,2,3,2,3,2],[2,3,2,1,2,3,2],[1,2,2,3,2,1,2],
    [2,1,2,1,2,3,2],[1,2,3,2,3,2,1],[3,2,1,1,2,3,2],[1,2,1,2,1,2,3]
  ];
  function layout(r){
    const {w,h,i,type:t,side,chapter}=r, rng=random(937*i+113);
    const platforms=[], targets=[], traps=[], enemies=[];
    const n=Math.round((w-80)/146), gap=(w-104)/n, rise=h>420?101:90;
    const px=val=>side>0?val:w-val;
    const board=(j,y,kind='solid')=>{
      const x=px(52+gap*(j+.5)), width=gap*(.71+rng(16)/100);
      platforms.push({x,y:y*rise,width,kind,phase:j*1.84,home:x,level:y});
    };
    if(!i){
      board(1,1);board(2,2);board(3,1);
    } else if('azw'.includes(t)){
      for(let j=0;j<n;j++) board(j,[1,2,1,2,3,2,1][j]);
    } else {
      const pattern=paths[rng(paths.length)];
      for(let j=0;j<n;j++){
        const lvl=pattern[j];
        const kind=t==='f'&&j%2?'fray':chapter>0&&(j+i)%5===0?'slide':'solid';
        board(j,lvl,kind);
        if(lvl===3 || (lvl===1&&j%2===0&&(pattern[j-1]===2||(j+1<n&&pattern[j+1]===2)))) board(j,4-lvl);
      }
      if(h>440 && chapter>0){
        const high=platforms.filter(b=>b.level===3);
        if(high.length)board(Math.round(high[rng(high.length)].phase/1.84),4,'slide');
      }
    }
    const order=platforms.map((_,i)=>i);
    for(let j=order.length-1;j>0;j--){const k=rng(j+1);[order[j],order[k]]=[order[k],order[j]]}
    const add=(kind,platform,number=0,x=0)=>targets.push({kind,platform,number,x,y:0,hp:3});
    if(t==='p') add('knot',0);
    if(t==='k') order.slice(0,5+Math.floor(chapter/2)).forEach(j=>add('knot',j));
    if('smfg'.includes(t)) order.forEach(j=>add('star',j));
    if(t==='b') order.slice(0,5+Math.floor(chapter/2)).forEach((j,k)=>add('bell',j,k+1));
    if(t==='l'){
      add('source',-1,0,px(94));
      order.sort((a,b)=>Math.abs(platforms[b].x-r.entry)-Math.abs(platforms[a].x-r.entry)).slice(0,3+(chapter>2)).forEach(j=>add('wick',j));
    }
    if(t==='c') [0,1,2].forEach((v)=>add('chime',[0,Math.floor(n/2),n-1].map(j=>platforms.findIndex(p=>p.phase===j*1.84))[v],v+1));
    const code=[];
    for(let k=0;k<5+Math.floor(chapter/2);k++){
      let d=1+rng(3); if(code.at(-1)===d)d=d%3+1;
      code.push(d);
    }
    if(i && !'azwh'.includes(t)){
      const count=i<3?1:Math.min(5,1+Math.floor(w/440)+Math.floor(chapter/3));
      for(let j=0;j<count;j++) enemies.push([order[j%order.length],(j+chapter+i)%5]);
      if(i>1 && t!=='c') traps.push({x:px(w*(.33+rng(32)/100)),kind:'pins'});
      if(i>4 && !'gml'.includes(t))traps.push({x:w*.5,kind:'weight'});
      if(chapter>1 && t!=='l' && t!=='m')traps.push({x:px(w*.79),kind:'steam'});
    }
    return {platforms,targets,traps,enemies,code};
  }
  return {rooms,acts,layout,intro,ending,weapons,gifts,clamp,names,numbers,random};
})();
if(typeof module!=='undefined')module.exports=House;
