/* Beat maps and scoring. Time is measured in quarter notes on the music clock. */
(() => {
  'use strict';
  const heroes = [
    {name:'Ren', title:'The wandering flame', color:'#ff7553'},
    {name:'Yuki', title:'The winter crane', color:'#84ecff'},
    {name:'Daigo', title:'The iron mountain', color:'#ffc76d'},
    {name:'Aya', title:'The night orchid', color:'#d7a3ff'}
  ];
  // The chart letters are action IDs. They are independent of player bindings.
  const moves=[
    {id:'J',name:'Slash',color:'#ff7253',bg:'#b82b19',icon:'sword'},
    {id:'K',name:'Break',color:'#ffc15a',bg:'#8b4b03',icon:'break'},
    {id:'L',name:'Parry',color:'#74eaff',bg:'#006781',icon:'shield'},
    {id:'X',name:'Special',color:'#8cf0ad',bg:'#086345',icon:'special'}
  ];
  const defaults=['ArrowLeft','ArrowDown','ArrowRight','Space'];
  const symbols={ArrowLeft:'←',ArrowDown:'↓',ArrowRight:'→',ArrowUp:'↑',Space:'Space'};
  const keyLabel=code=>symbols[code]||code.replace(/^(Key|Digit)/,'');
  // The same arrowhead and feathered shaft are painted in SVG and Canvas.
  // Reflect the bottom-right arrow into each corner, indexed by action ID.
  const padArrow='M16 16L-6 14L5 9L-8 -4L-8 0L-15 -7L-15 -15L-7 -15L0 -8L-4 -8L9 5L14 -6Z';
  const corners=[
    {x:-1,y:-1,name:'top left'}, {x:-1,y:1,name:'bottom left'},
    {x:1,y:-1,name:'top right'}, {x:1,y:1,name:'bottom right'}
  ];
  const validKeys=keys=>Array.isArray(keys)&&keys.length===moves.length&&new Set(keys).size===moves.length&&
    keys.every(code=>typeof code==='string'&&(Object.hasOwn(symbols,code)||/^(Key[A-Z]|Digit[0-9])$/.test(code)));
  function bind(keys,slot,code){
    const result=keys.slice(),other=result.indexOf(code);
    if(other!==-1)result[other]=keys[slot];
    result[slot]=code;
    return validKeys(result)?result:keys;
  }

  // Checkpoints store these IDs. Keep them stable when retiring a blessing.
  const blessings = {
    1:{name:'Golden fox', icon:'star', desc:'Earn 40% more points with every strike for the rest of this run.', apply:r=>{r.bonus+=.4}},
    2:{name:'Temple bell', icon:'bell', desc:'Add 200 points to each Perfect hit before multipliers.', apply:r=>{r.bellBonus+=200}},
    3:{name:'Jade seal', icon:'shield', desc:'Keep your combo and life through the next 3 misses.', apply:r=>{r.wards+=3}},
    4:{name:'Still water', icon:'moon', desc:'Widen the perfect timing window by 30 milliseconds for this run.', apply:r=>{r.window+=30}}
  };
  // Uppercase sword cues take one strike. Lowercase cues take two strikes
  // half a beat apart against a single enemy. X / S / B share Special.
  const chapters=[
    {name:'Maple Crossing',scene:'shrine',bpm:96,story:'At dusk, the fallen return to guard the road.',
      bars:[
        'J---J---','K---K---','L---L---','X---X---',
        'S---B---','j---k---','L-X-l-B-','J-K-J---','S---L-K-',
        'J-X-J-L-','K---X---','l-J-K---','J-L-B-K-',
        'J--S--L-','X---K-L-','J-j-K-L-','K-L-X-J-'
      ]},
    {name:'Bamboo in the Rain',scene:'rain',bpm:108,story:'A shadow moves against the wind.',
      bars:[
        'L---J-K-','l-J-K---','X---L-J-','K-S-X---',
        'J-k-J-L-','J-X-L-K-','K-J-B---','L-X---j-',
        'J-J-L-K-','S---X---','L-J-K-j-','L-K-B---',
        'k--J--L-','X-S---K-','L-J-l-X-','J---K-L-',
        'K-B-J-j-','X---L-K-','J-L-S-X-'
      ]},
    {name:'Lantern District',scene:'city',bpm:120,story:'Behind every mask, a hungry ghost.',
      bars:[
        'J---K-L-','J-k-J-L-','X-J---L-','K-L-S---',
        'LL--j-K-','J--B--K-','X---J-j-','L-K-JL--',
        'J-S-X-L-','J-K-l---','K-L-JK--','L-B-X---',
        'JL--K-l-','X---S-J-','K-l-L-X-','J-KL--k-',
        'L-B-J-K-','J---X-j-','--------'
      ],boss:{kind:10,name:'Keeper of Twelve Lamps',hp:12},duel:['J-L-k---','K-L-J-l-','L-J-K-L-']},
    {name:'Frostbound Keep',scene:'snow',bpm:132,story:'Beneath the winter moon, a stolen bell tolls.',
      bars:[
        'L-k-J-L-','J-J-KL--','B--j-LK-','X---K-J-',
        'JJ-k-LL-','K-S-JK--','J-l-X-K-','LJ-K--JK',
        'L-X-JJL-','K-JK-l--','J-X-S-L-','l-K-X---',
        'J-B-KL--','X-J-k-K-','J-JK-LJ-','S---B-l-',
        'k-J-X---','L-JK-L-J','K--X-JL-','X---S-K-',
        'j-J-KL--','L-B-J-k-','X-K-S---','K-JK-l--'
      ]},
    {name:'Burning Gate',scene:'fire',bpm:140,story:'The last gate burns. The road is still open.',
      bars:[
        'K-j-LJK-','L-KJ--JL','K-B-J-j-','X-S-L-K-',
        'J-K-X-KJ','J-KK-LJ-','KL-j-J-L','K-B-X---',
        'JL-KJ-LL','k-JK-l--','X-S-X-L-','J-l-KL-J',
        'K-JL--k-','X-k-L-B-','KJ-L-l-J','K--X-J--',
        'L-KJ-KL-','X-j-S-B-','K-JJ-LK-','J-l-KJ--',
        'LJ-k-LK-','J-X-B-X-','j-KL-S--','KJ-L-KL-',
        'X---j-K-'
      ]},
    {name:'The Hollow Throne',scene:'abyss',bpm:152,story:'Break the curse of the Lord of Ash.',
      bars:[
        'K-J-LJK-','L-KJ--JL','K-l-J-X-','LJ-k-S-J',
        'J-B-L-KJ','J-KK-LJ-','KL-j-X-L','k-J-LJK-',
        'JL-KJ-LL','K-JK-S--','X-k-L-B-','l-J-X-J-',
        'KL-JL-k-','J-l-KJ-X','--j-S-X-','B-J-l-K-',
        'L-KJ-KL-','J-X-k-B-','LJ-k-J--','S-LK-JL-',
        'X-j-X-K-','LJ-B-LK-','J-l-KL--','--------'
      ],boss:{kind:3,name:'Lord of Ash',hp:15},duel:['J-K-L-J-','k--L-J-L','J-K-L-J-','K-L-JK-L']}
  ];
  // Each score keeps the same choreography, tempo and distribution of gaps.
  // The three alternate arrangements shift the accents within 16-beat phrases.
  // The introduction up to the first burst and both duels stay in sync.
  const arrangements={
    yuki:[
      'J---J--- K---K--- L---L--- X---X--- S---B--- j---k--- L-X-l-B- --J-K-J- S-L-K-J- X---J-L- --K---X- --l-J-K- J--L--B- K-J-S-L- X-K-L-J- --j-K-L- K-L-X-J-',
      'L-J-K-l- J---K--- X-L---J- --K-S-X- J-k-J-L- J-X-L-K- --K-J-B- --L-X-j- J---J-L- K-S---X- L---J-K- j-L-K-B- -k--J-L- --X-S-K- --L-J-l- X-J-K-L- --K-B-J- j-X-L-K- J-L-S-X-',
      'J-K-L-J- k-J---L- X---J-L- K---L-S- L--L--j- KJ--B-K- X-J-j-L- K--JL--- J-S-X--- L-J-K-l- --K-L-JK --L-B-X- -JL-K-l- X-S---J- K-l-L-X- JK--L-k- L---B-J- K-J-X-j- --------',
      'L-k-J--- L-J-J-KL --B--j-L K-X-K-J- JJ-k-LL- K-S--JK- J---l-X- KLJ-KJ-K --L-X-J- JLK-JK-l --J-X-S- L-l-K-X- J-B--KL- X-J-k-K- J---JK-L J-S-B-l- k-J---X- L-JK-L-J K-X-JL-X --S-K--- j-JK--L- L-B-J-k- X---K-S- K-JK-l--',
      'K-j-L-JK L--KJ-JL K-B-J-j- X-S-L-K- J-K-X-KJ J-KK-LJ- KL---j-J -LK-B-X- JL-KJ-LL k-JK-l-- X-S-X-L- J-l-KL-J K--JL-k- X-k-L-B- K--J-L-l -JK--X-J L-KJ-KL- X-j-S-B- K-JJ-LK- J-l-KJ-- LJ-k-LK- J-X-B-X- -j-KL-S- KJ-L-KL- X---j-K-',
      'KJL-J-K- LKJ-JL-- K-l-J-X- LJ-k-S-J J-B-LKJ- J-KK-LJ- KL-j-X-L k-JLJ-K- JL--KJ-L LK-JK-S- X-k-L-B- l-J-X-J- KL-JL-k- J-l-KJ-X --j-S-X- B-J-l-K- L-KJ-KL- J-X--k-B -LJ-k-J- S-LK-JL- X-j-X-K- LJ-B-LK- J-l-KL-- --------'
    ],
    daigo:[
      'J---J--- K---K--- L---L--- X---X--- S---B--- j---k--- L-X-l-B- J---K-J- S-L-K-J- X-J-L--- K---X-l- J---K--- J-L-B--- K-J-S--L --X-K-L- J-j-K-L- K-L-X-J-',
      'L-J-K--- l-J---K- X-L-J-K- S---X--- J-k-J-L- J-X-L-K- K---J-B- L---X-j- J---J-L- K-S-X--- L-J-K--- j-L-K-B- -k--J-L- X-S-K--- L-J-l-X- J-K-L--- K-B-J-j- X-L-K--- J-L-S-X-',
      'J-K-L-J- k-J-L--- X-J-L-K- L---S--- LL--j-K- J-B--K-- X-J-j-L- K---J--L J-S-X-L- J-K-l--- K---L-J- KL--B-X- J--LK-l- X-S-J--- K-l-L-X- J--KL-k- L-B-J-K- J---X-j- --------',
      'L-k-J-L- J-J-KL-- B---j-LK -X--K-J- JJ-k-LL- K-S-J--K J-l-X-KL J-KJ-K-- L-X-J-JL K---JK-l --J-X-S- L-l-K-X- J-B-KL-- X-J-k-K- J---JK-L J-S-B-l- k-J-X-L- JK-L---J K---X-JL -X--S-K- j-J-K--L L-B-J-k- X-K-S-K- JK---l--',
      'K-j-LJ-- KLK-JJL- K-B-J-j- X-S-L-K- J-K-X-KJ J-KK-LJ- KL-j-J-L K-B-X--- JL-KJ-LL k-JK-l-- X-S-X-L- J-l-KL-J K--JL-k- X-k-L-B- K--J-L-l -JK--X-J L-KJ-KL- X-j-S-B- K-JJ-LK- J-l-KJ-- LJ-k-LK- J-X-B-X- j-KL-S-K J---L-KL -X--j-K-',
      'K-J-L-JK L--KJ-JL K-l-J-X- LJ-k-S-J J-B-LK-- JJK-K-LJ -KL-j-X- Lk-J-LJK -JL-KJ-L LK-JK-S- X-k-L-B- l-J-X-J- KL-JL-k- J-l-KJ-X --j-S-X- B-J-l-K- L-KJ-KL- J-X--k-B -LJ-k-J- S-LK-JL- X-j-X-K- LJ-B-LK- J-l-KL-- --------'
    ],
    aya:[
      'J---J--- K---K--- L---L--- X---X--- S---B--- j---k--- L-X-l-B- J-K---J- --S-L-K- J-X-J-L- --K---X- l-J---K- J-L-B-K- J-S--L-- X-K-L-J- j-K---L- K-L-X-J-',
      'L-J-K-l- J---K--- X-L-J--- K---S-X- J-k-J-L- J-X-L-K- K-J-B--- L---X-j- J-J-L--- K-S---X- L-J-K-j- L---K-B- --k--J-- L-X-S-K- L---J-l- X-J-K-L- K-B-J--- j-X-L-K- J-L-S-X-',
      'J---K-L- J-k-J-L- X---J--- L-K-L-S- -LL-j-KJ --B-K--- X-J-j-L- -K--J-L- J-S-X-L- J-K-l--- K-L-JK-- L-B---X- --JL--K- l-X-S-J- K-l-L-X- J--KL-k- L---B-J- K-J-X-j- --------',
      'L---k-JL --J-J-KL -B--j-L- K-X-K-J- --JJ-k-L L-K-S-JK --J-l-X- K-LJ-KJK --L-X-JJ L-K-JK-l --J-X-S- L-l-K-X- J-B-KL-- X-J-k-K- J-JK-LJ- S-B---l- k-J-X-L- JK---L-J K--X-JL- X-S-K--- j-J--KL- L-B-J-k- X-K-S-K- JK---l--',
      'K-j-L-JK --LKJ-JL K-B-J-j- X-S-L-K- J-K-X-KJ J-KK-LJ- --KL-j-J -LK-B-X- JL-KJ-LL k-JK-l-- X-S-X-L- J-l-KL-J K-JL--k- X-k-L-B- KJ-L-l-J K--X-J-- L-KJ-KL- X-j-S-B- K-JJ-LK- J-l-KJ-- LJ-k-LK- J-X-B-X- j-KL-S-K -JL-KL-- X---j-K-',
      'K--JL-J- KLK-JJL- K-l-J-X- LJ-k-S-J J-B-L-KJ J-KK-LJ- KL-j-X-L k-JLJ-K- JL-KJ-LL K-JK-S-- X-k-L-B- l-J-X-J- KL-JL-k- J-l-KJ-X --j-S-X- B-J-l-K- L-KJ-KL- J-X-k-B- LJ-k-J-- S-LK-JL- X-j-X-K- LJ-B-LK- J-l-KL-- --------'
    ]
  };
  const campaigns=[
    {id:'ren',name:'The Last Lantern',map:'overworld',order:[0,1,2],
      goal:'Free the villagers trapped inside their festival lanterns.',
      victory:'Dawn breaks',outcome:'The bell rings at dawn. The fallen can rest at last.',
      roads:chapters},
    {id:'yuki',name:'The Stolen Tide',map:'map_yuki',order:[2,1,0],
      goal:'Find the red-sailed fleet that vanished in a frozen tide.',
      victory:'The ice breaks',outcome:'The fleet comes home on the first tide of spring.',
      bosses:['Pearl Diver','Dragon of the Deep'],levels:[
        ['Coral Harbor','gulls','A shell carries your mother’s voice.'],
        ['Glasswater Cave','bubbles','The fish are frozen in midstream.'],
        ['The Blind Beacon','squall','Follow the light beneath the waves.'],
        ['Whalebone Pass','flurries','Listen for a song under the ice.'],
        ['The Still Fleet','aurora','Find the ship with the patched sail.'],
        ['Palace of Tides','vortex','Cut the cage. Return the sea to the moon.']
      ]},
    {id:'daigo',name:'The Iron Heart',map:'map_daigo',order:[1,2,0],
      goal:'Follow a brass sparrow to the forge where your son is held.',
      victory:'The wheels turn',outcome:'Water returns to the terraces. The forge is yours again.',
      bosses:['Bronze Warden','Iron Sovereign'],levels:[
        ['Golden Terraces','chaff','The last wheel has stopped turning.'],
        ['Copper Hollow','dust','A small hammer taps out a warning.'],
        ['Bronze Foundry','slag','There is a boy behind the bronze.'],
        ['The Frayed Span','gust','Cross before the last rope snaps.'],
        ['The Rising Crags','cinders','Even the mountain is coming apart.'],
        ['Forge of Kings','molten','Break the crown before it takes another smith.']
      ]},
    {id:'aya',name:'The Paper Moon',map:'map_aya',order:[2,0,1],
      goal:'Steal back your brother’s shadow from a theatre of spirits.',
      victory:'Curtain call',outcome:'Two shadows walk the road home beneath a paper moon.',
      bosses:['Mask Weaver','Lady of the Eclipse'],levels:[
        ['Wisteria Walk','blossom','A shadow dances without a body.'],
        ['Foxfire Shrine','foxfire','Show the foxes your ticket.'],
        ['The Empty Stage','confetti','The audience has forgotten its faces.'],
        ['Mirror Lake','mirror','Step into the sky beneath your feet.'],
        ['City of Cranes','paper','Read the folds. Follow the flock.'],
        ['Court of the Moon','eclipse','Sever the silver threads.']
      ]}
  ];
  for(const route of campaigns.slice(1)){
    route.roads=route.levels.map(([name,weather,story],i)=>{
      const base=chapters[i];
      return {...base,name,weather,story,scene:route.id+(i+1),bars:arrangements[route.id][i].split(' '),
        boss:base.boss&&{...base.boss,name:route.bosses[i===2?0:1]}};
    });
    delete route.levels;
  }
  // The storm road has its own eight-beat phrases. A digit marks an
  // alternating pair on the same enemy. The second stroke falls on the &.
  const links={1:'JL',2:'LJ',3:'JK',4:'KL',5:'LK',6:'KJ'};
  const stormRoads=[
    ['Heaven’s Stair',156,'heaven','Two symbols. Strike left to right, half a beat apart.',[
      'J-K-L-J-','1---2---','J-L-3-K-','4---X-J-','K-JL-LK-','S-1-J-k-','L-2-B-J-',
      'j-K-L-JK','L-4-X-k-','J-LK-5-J','L-S-JK-L','l-J-6-B-','LJ-K-L-J','K-1-J-2-',
      'X-JK-L-j','--4-LJ-K','B-J-L-k-','LK-J-5-S','-L-K-J-l','-X-KJ-1-','K-L-J-LK',
      'J-2-B-6-','J-K-LK-j','--4-K-L-','X-5-J-LK','S-1-K-J-','2-B-l-K-','JL-K-3-L'
    ]],
    ['Stormbreak Isles',162,'tempest','Ride the storm between lightning strikes.',[
      'LK-j-3-J','K-2-S-L-','J-k-LK-J','B-1-J-6-','LJ-K-4-X','-L-JK-l-','2-K-J-LK',
      'X-6-J-K-','l-K-3-LJ','S-K-LJ-k','-2-J-LK-','1-L-B-4-','J-KL-JK-','L-j-X-2-',
      'KJ-L-K-6','-L-B-j-K','L-K-S-5-','J-4-L-JK','L-2-k-X-','LJ-K-1-K','J-6-S-l-',
      'K-L-JK-L','B-2-J-LK','J-3-K-5-','L-k-1-JK','L-J-X-4-','K-LJ-JL-','6-K-2-B-','JLK-L-1-'
    ]],
    ['Sunken Stars',168,'shards','Take back the star from its keeper.',[
      'J-5-K-LJ','K-3-X-l-','LK-J-4-K','J-S-2-JL','K-1-J-KL','B-5-L-JK','L-3-k-LJ',
      'X-JK-2-J','LK-L-j-K','L-6-S-1-','KL-J-4-K','L-2-B-j-','LJK-L-5-','J-k-1-LK',
      'X-6-JL-K','J-L-3-JK','L-S-5-KL','J-2-l-KJ','L-B-1-K-','4-L-JK-L','J-k-X-2-',
      'L-JK-1-J','2-KL-S-J','K-5-B-JL','K-3-J-6-','J-LK-LJ-','--------'
    ],{kind:10,name:'Keeper of the North Star',hp:20},['1-K-2-LJ','K-4-J-LK','3-L-6-JK','L-2-K-J-']],
    ['Sea of Suns',174,'solar','Only a blade of light can cut the sun loose.',[
      'JK-1-K-L','J-2-B-3-','LK-J-4-K','L-S-5-JK','L-1-K-2-','X-KL-J-k','-LJ-3-KL','J-6-S-1-',
      'KL-J-4-L','JK-2-J-K','B-L-5-JL','K-3-X-K-','LJK-6-LJ','K-j-L-4-','2-J-1-KL','S-5-L-JK',
      'LJ-4-KJ-','B-K-1-JL','K-6-X-2-','L-JK-L-j','-3-JL-5-','K-LJ-S-K','J-2-4-LJ','K-l-JK-L',
      'X-J-6-KL','J-3-B-1-','KL-j-J-K','L-4-S-2-','L-JK-5-L','K-6-J-LJ','X-1-K-2-','JK-L-3-K'
    ]],
    ['The Serpent’s Spine',180,'scales','Three perfect pairs call down a ward.',[
      '1-KL-6-J','LK-3-S-K','J-5-2-JL','K-X-4-KJ','L-k-JL-K','J-L-1-B-','5-JK-L-6','-JK-L-3-',
      'X-K-2-LJ','K-4-6-KL','J-S-1-LK','JLK-5-JK','L-3-B-4-','J-2-KL-J','6-J-1-LK','S-3-K-JL',
      'K-2-5-KJ','L-X-6-JL','K-j-K-4-','1-LJ-3-K','L-B-5-KJ','LJ-6-JLK','-2-1-S-K','L-4-K-JL',
      'K-X-3-LK','J-6-5-KL','J-LK-j-K','LJ-1-B-4','-KL-2-LJ','K-3-S-5-','1-JK-6-L','J-2-4-KL','JLK-1-L-'
    ]],
    ['Crown of Infinity',188,'crown','Strike the last star before the heavens close.',[
      'JL-6-3-K','L-1-X-JK','L-5-2-JL','K-S-4-LJ','K-6-JLK-','1-JK-5-B','-3-L-2-K','LJ-4-JLK',
      '-6-X-1-L','KJ-5-J-L','2-K-LJ-4','-B-3-LK-','JLK-6-JK','L-1-S-2-','4-J-5-KL','J-3-6-JL',
      'K-X-2-LJ','K-4-JL-1','-LK-5-B-','2-KJ-6-L','JK-3-LJK','-4-S-1-L','KJ-2-5-J','LK-6-X-K',
      'L-3-1-LJ','K-5-4-KJ','L-2-B-6-','JK-1-LJK','-3-2-K-L','--------'
    ],{kind:3,name:'Lord of the Firmament',hp:26},['1-KJ-4-L','K-2-3-LJ','K-6-5-JL','K-1-2-4-','LJ-K-6-J']]
  ];
  const skyHero=heroes.length;
  heroes.push({name:'Sora',title:'The storm bearer',color:'#65f8ff'});
  campaigns.push({id:'sora',name:'The Storm Beyond',ultra:true,map:'map_sora',order:[0,1,2],
    goal:'Cross the heavens with twin blades. Free the dragon that carries the dawn.',
    victory:'The heavens open',outcome:'The stars are moving again. The dragon is free.',
    roads:stormRoads.map(([name,bpm,weather,story,bars,boss,duel],i)=>
      ({name,bpm,weather,story,bars,boss,duel,scene:'sora'+(i+1)}))});
  const specials={
    X:{name:'Jump',icon:'jump',color:'#8cf0ad',bg:'#086345'},
    S:{name:'Slide',icon:'slide',color:'#75efd9',bg:'#05625f'},
    B:{name:'Burst',icon:'burst',color:'#e1a4ff',bg:'#662c91'}
  };
  const rivals=[
    'Straw hat','Shinobi','Red oni','Lord of Ash','Fox duelist',
    'Jade guardian','Crow tengu','Bone lancer','Frost ogre','Moon dancer','Keeper of Twelve Lamps'
  ];
  // The first lesson always uses the first three foes in the local cast. Each new
  // road changes the line-up while keeping the lane, key, and color stable.
  const lineups=[
    [[0,0,4,0,4],[2,2,5,2],[1,1,6,1]],
    [[4,7,0],[5,2],[6,1,6,9]],
    [[4,0,4,7],[5,2],[9,6,9,1]],
    [[7,4,0],[8,5,8,2],[9,1,6]],
    [[7,0,7,4],[2,5,8],[6,1,9]],
    [[4,7,0],[8,2,5],[9,1,6]]
  ];
  function sequence(bars,start,level,hero,boss=false) {
    const notes=[],counts=[0,0,0];
    let logs=0;
    for(const [i,c] of [...bars.join('')].entries()){
      if(c==='-')continue;
      const special=specials[c]?c:null;
      const pair=links[c];
      const key='JKL'.indexOf(pair?pair[0]:c.toUpperCase());
      const move=special?3:key<0?-1:level===0&&start+i<=58?key:campaigns[hero].order[key];
      if(move<0)throw new Error('Unknown beat '+c);
      const double=!!pair||c!==c.toUpperCase();
      const lane=special?0:move===1?(counts[1]%2?.55:-.55):(move===0?-1:1)*(.82+notes.length%3*.09);
      const pool=lineups[level][move];
      const kind=special?(c==='X'?(logs++%2?'barricade':'log'):c==='S'?'sweep':'ward'):
        boss?campaigns[hero].roads[level].boss.kind:pool[counts[move]++%pool.length];
      const note={at:start+i,move,lane,kind,boss,special,part:double?1:0};
      if(pair)note.follow='JKL'.indexOf(pair[1]);
      notes.push(note);
      if(double)notes.push({...note,move:note.follow??move,at:note.at+.5,part:2});
    }
    return notes;
  }
  const lessons=[
    {at:8,hint:'Slash the first foe'},
    {at:16,hint:'Break the heavy armor'},
    {at:24,hint:'Parry the ambush'},
    {at:32,hint:'Jump the barrier'},
    {at:36,hint:'Jump the barricade'},
    {at:40,hint:'Slide under the blade'},
    {at:44,hint:'Burst through the seal'},
    {at:48,hint:'Strike twice on ×2'},
    {at:52,hint:'Two hits, half a beat apart'}
  ];

  const comboStep=10;
  // Measure residual delay after the playback clock's own compensation.
  // Skip duplicate taps, allow missed beats, and reject inconsistent trials.
  class BeatCheck {
    period=750;
    count=16;
    taps=[];
    last=-1;
    tap(ms){
      const beat=Math.round(ms/this.period);
      if(beat<=this.last||beat>=this.count||this.taps.length===8)return false;
      this.last=beat;
      this.taps.push(ms-beat*this.period);
      return true;
    }
    get result(){
      if(this.taps.length<8)return null;
      const sorted=this.taps.slice().sort((a,b)=>a-b);
      const median=(sorted[3]+sorted[4])/2;
      if(sorted.filter(x=>Math.abs(x-median)<=60).length<6)return null;
      return Math.max(-180,Math.min(320,Math.round(median/5)*5))||0;
    }
  }
  // Accuracy describes execution alone, independent of blessings, carried
  // combos or whether a ward absorbed the damage. Never round a miss up to 100%.
  function chapterGrade(perfect,good,miss){
    const total=perfect+good+miss;
    const accuracy=total?Math.floor((1000*perfect+700*good)/total)/10:0;
    const grade=accuracy===100?'S+':accuracy>=95?'S':accuracy>=90?'A':accuracy>=80?'B':accuracy>=70?'C':'D';
    return {perfect,good,miss,accuracy,grade};
  }
  const saveFields=['max','hp','window','bonus','wards','score','combo','best',
    'perfect','good','miss','cuts','total','jumps','slides','bursts','doubles'];
  class Run {
    constructor(hero,practice=false,startLevel=0,checkpoint=false) {
      this.hero=hero;
      this.mode=practice?'practice':checkpoint?'checkpoint':'ranked';
      this.practice=this.mode==='practice';
      this.guardReady=false;
      this.level=this.practice?startLevel:0;
      this.ultra=hero===skyHero;
      this.max=this.hp=this.ultra?5:7;
      this.window=this.ultra?62:90;
      this.bellBonus=0;
      this.bonus=1;
      this.wards=this.score=this.combo=this.best=0;
      this.perfect=this.good=this.miss=this.cuts=this.total=this.jumps=0;
      this.slides=this.bursts=this.doubles=0;
      this.begin();
    }
    begin(){
      this.campaign=campaigns[this.hero];
      const chapter=this.chapter=this.campaign.roads[this.level];
      this.bpm=chapter.bpm;
      this.notes=sequence(chapter.bars,8,this.level,this.hero);
      this.firstStrike=null;
      this.formCounts=[0,0,0];
      this.arcs=0;
      this.bossAt=chapter.duel?8+chapter.bars.join('').length:Infinity;
      this.boss=chapter.boss;
      this.bossHP=this.boss?.hp||0;
      if(chapter.duel)this.notes.push(...sequence(chapter.duel,this.bossAt,this.level,this.hero,true));
      this.index=0;
      this.endAt=this.lastInput=-100;
      this.bossShown=false;
      this.end=null;
      this.events=[];
      this.statsAtStart={perfect:this.perfect,good:this.good,miss:this.miss,score:this.score};
      this.chapterStreak=this.chapterBest=0;
      this.mark=null;
      this.history='';
    }
    get ranked(){return this.mode==='ranked'}
    get report(){
      const start=this.statsAtStart;
      return {...chapterGrade(this.perfect-start.perfect,this.good-start.good,this.miss-start.miss),
        points:this.score-start.score,combo:this.chapterBest};
    }
    get bellfire(){return this.combo>=2*comboStep?2:this.combo>=comboStep?1.5:1}
    get exitSeconds(){return this.end==='defeat'?4.45:3.2}
    get checkpointEarned(){
      return this.mode==='checkpoint'&&(this.end==='rest'||this.cleared)&&this.bossHP===0;
    }
    // Capture the clear immediately. Store the blessing separately so a
    // return to this road always applies its bonuses exactly once.
    checkpoint(blessing=null){
      if(!this.checkpointEarned||blessing!==null&&!this.choices.includes(blessing))return null;
      return {version:2,balanced:true,level:this.level,hero:this.hero,blessing,statsAtStart:this.statsAtStart.perfect,
        state:{...Object.fromEntries(saveFields.map(k=>[k,this[k]])),guardReady:this.guardReady,bellBonus:this.bellBonus}};
    }
    static restore(data){
      const level=data?.version===1?2:data?.level;
      if(![1,2].includes(data?.version)||!Number.isInteger(level)||!chapters[level]||
        !Number.isInteger(data.hero)||!heroes[data.hero]||
        !data.state||!Number.isFinite(data.statsAtStart)||
        !saveFields.every(k=>Number.isFinite(data.state[k])&&data.state[k]>=0))return null;
      const s=data.state;
      if(s.hp<1||s.max>12||s.hp>s.max||s.combo>s.best)return null;
      const r=new Run(data.hero,false,0,true);
      Object.assign(r,Object.fromEntries(saveFields.map(k=>[k,s[k]])));
      // Normalize the old innate bonuses once. Retain all earned blessings,
      // scores and earlier unlocks, including the retired extra life slot.
      if(!data.balanced){
        if(r.hero===1&&r.window>=117)r.window-=27;
        if(r.hero===2&&r.max>=9)r.max-=2;
      }
      // Each old Temple bell added .5 to charge. Convert earned bells only,
      // excluding Aya's original .3 bonus and any unspent automatic strikes.
      const base=!data.balanced&&r.hero===3?1.3:1;
      const bells=Number.isFinite(s.charge)?Math.max(0,Math.round((s.charge-base)*2)):0;
      r.bellBonus=s.bellBonus??bells*200;
      if(![0,200,400,600].includes(r.bellBonus))return null;
      // Old checkpoints have a combo but no record of spending its guard.
      r.guardReady=r.combo>=2*comboStep&&s.guardReady!==false;
      // Older saves stored the extra life slot as an unapplied choice.
      if(data.version===1&&data.blessing===0){
        r.hp=r.max=Math.min(12,r.max+1);
        r.level=3;
        r.begin();
        return r;
      }
      r.level=level;
      r.begin();
      r.statsAtStart.perfect=data.statsAtStart;
      r.bossHP=0;
      r.index=r.notes.length;
      r.finish(r.limit,level===chapters.length-1?'victory':'rest');
      if(data.blessing!==null&&!r.advance(data.blessing))return null;
      return r;
    }
    get next(){return this.notes[this.index]}
    get mult(){return 1+Math.min(4,Math.floor(this.combo/8))}
    get limit(){return this.notes[this.notes.length-1].at}
    get cleared(){return this.end==='victory'}
    get choices(){return [[4,1,2],[3,4,1],[4,2,3],[4,1,3],[3,2,1]][this.level]||[]}
    get obstacles(){return this.jumps+this.slides+this.bursts}
    advance(id){
      if(!this.choices.includes(id)||this.end!=='rest')return false;
      blessings[id].apply(this);
      this.level++;
      this.begin();
      return true;
    }
    event(type,at,data){this.events.push({type,at,...data})}
    finish(at,result){
      this.endAt=at;
      this.end=result;
      if(result==='rest'||result==='victory')this.hp=this.max;
    }
    step(beat){
      if(this.end)return;
      if(!this.bossShown&&beat>=this.bossAt-7.8){
        this.event('boss',beat);
        this.bossShown=true;
      }
      while(!this.end&&this.next){
        const note=this.next;
        const deadline=note.at+(note.part===1?.25:.5);
        if(beat<=deadline)break;
        this.resolve(note,deadline,'miss');
      }
    }
    input(id,beat){
      this.step(beat);
      if(this.end)return;
      if(!moves[id]||beat-this.lastInput<.20)return;
      this.lastInput=beat;
      const note=this.next;
      const diff=beat-note.at;
      const early=diff<(note.part===2?-.25:-.5);
      if(early||id!==note.move){
        // Only ranked play commits the first in-window move. Swings between
        // cues and hardware key repeats never consume an upcoming attack.
        if(!early&&this.ranked){
          this.resolve(note,beat,'miss');
          return;
        }
        this.event('swing',beat,{move:id,wrong:!early,special:id===3?note.special||'X':null});
        return;
      }
      const ms=diff*60000/this.bpm;
      this.resolve(note,beat,Math.abs(ms)<=this.window?'perfect':'good',ms);
    }
    resolve(note,beat,quality,ms=0){
      this.total++;
      this.index++;
      const missed=quality==='miss',perfect=quality==='perfect';
      const first=note.part===2?this.firstStrike:null;
      const twin=!!first&&!first.missed&&!missed;
      // A double is one opponent. Missing both hits costs at most one life.
      const paid=!!first?.missed;
      if(note.follow!=null&&!perfect)this.arcs=0;
      if(note.part===1)this.firstStrike={missed,perfect};
      else this.firstStrike=null;
      const signature=twin&&first.perfect&&perfect;
      const arc=signature&&note.follow!=null;
      let points=0,chain='',blocked=false,healed=false;
      if(missed){
        this.miss++;
        if(paid)blocked=first.blocked;
        else if(this.guardReady||this.wards){
          if(this.guardReady)this.guardReady=false;
          else this.wards--;
          blocked=true;
        }else{
          if(!this.practice&&(this.ultra||!(this.level===0&&note.at<=52.5)))this.hp--;
          this.combo=0;
          this.chapterStreak=0;
          this.history='';
        }
      }else{
        this.combo++;
        this.chapterBest=Math.max(this.chapterBest,++this.chapterStreak);
        this.best=Math.max(this.best,this.combo);
        if(this.combo===2*comboStep)this.guardReady=true;
        if(this.combo%comboStep===0)this.event('ignite',beat,{level:this.bellfire,combo:this.combo});
        this[quality]++;
        this.history=(this.history+moves[note.move].id).slice(-3);
        if(twin){
          if(arc){
            this.arcs++;
            if(this.arcs===3){this.arcs=0;this.wards=Math.max(1,this.wards)}
          }
          chain=arc?(this.arcs?'Arc Flash '+this.arcs+'/3':'Storm Ward'):
            note.follow!=null?'Crosscut':['Twin Fang','Iron Split','Echo Guard'][note.move];
          this.doubles++;
        }else if(!note.special&&!note.part&&!(this.combo%3)){
          const distinct=new Set(this.history).size;
          chain=distinct===3?'Three Heavens':distinct===1?'Falling Rain':note.move===2?'Mirror Fang':note.move===1?'Stone Bell Cut':'Crescent Wind';
        }
        const base=perfect?375+this.bellBonus:160;
        points=Math.round((base+(arc?450:twin?200:chain?100:0))*this.mult*this.bonus*this.bellfire*(note.boss?1.5:1));
        this.score+=points;
        if(note.boss)this.bossHP--;
        if(note.special==='X')this.jumps++;
        else if(note.special==='S')this.slides++;
        else if(note.special==='B')this.bursts++;
        else if(note.boss?!this.bossHP:note.part!==1)this.cuts++;
        if(this.combo%(this.ultra?32:16)===0&&this.hp<this.max){this.hp++;healed=true}
      }
      if(note.part===1)this.firstStrike.blocked=blocked;
      // Choose a different set of footwork and blade paths for each attack.
      const patterns=[['slash','thrust','reverse'],['heavy','kick','cleave'],['guard','riposte','vault']];
      const {move,special,part}=note;
      const form=special?specials[special].name.toLowerCase():
        part===1?['quick','jab','catch'][move]:
        arc?'spin':part===2?['reverse','kick','thrust'][move]:
        chain?['spin','vault','cleave'][Math.floor(this.combo/3)%3]:
        patterns[move][(this.formCounts[move]++)%3];
      this.event('cut',beat,{note,quality,ms,points,form,special,chain,twin,arc,signature,blocked,healed,combo:this.combo});
      if(!this.hp){this.finish(beat,'defeat');return}
      if(note.boss&&!this.bossHP){
        this.score+=this.level===2?2500:5000;
        this.finish(beat,this.level===chapters.length-1?'victory':'rest');
      }else if(!this.next){
        if(note.boss){
          this.notes.push(...sequence(this.chapter.duel,note.at+5,this.level,this.hero,true));
        }else this.finish(beat,'rest');
      }
    }
  }

  // The snapshot at index i is the reward for clearing chapter i. Entering
  // a road reads only its predecessor, never the furthest run's bonuses.
  class Journey {
    constructor(hero,data){
      this.hero=hero;
      this.stops=chapters.map(()=>null);
      this.pending=0;
      if(data?.hero!==hero)return;
      if(data.version===1){
        // The original game only wrote a checkpoint after chapter III.
        if(Run.restore(data))this.stops[2]=data;
        return;
      }
      if(data.version!==2||!Array.isArray(data.stops))return;
      for(let i=0;i<chapters.length;i++){
        const cp=data.stops[i];
        if(cp?.hero===hero&&(cp.version===1?i===2:cp.level===i)&&Run.restore(cp))this.stops[i]=cp;
      }
      if(data.pending===this.cleared)this.pending=this.cleared;
    }
    get cleared(){return this.stops.findLastIndex(Boolean)+1}
    get furthest(){return Math.min(this.cleared,chapters.length-1)}
    canEnter(level){return Number.isInteger(level)&&level>=0&&level<=this.furthest}
    start(level){
      if(!this.canEnter(level))return null;
      const previous=this.stops[level-1];
      if(previous)return Run.restore(previous);
      // Chapter I, or an early road unlocked by a legacy chapter III save.
      const r=new Run(this.hero,false,0,true);
      if(level){r.level=level;r.begin()}
      return r;
    }
    capture(run,blessing=null){
      if(run.hero!==this.hero||!this.canEnter(run.level))return false;
      const cp=run.checkpoint(blessing);
      if(!cp)return false;
      if(run.level===this.cleared)this.pending=run.level+1;
      this.stops[run.level]=cp;
      return true;
    }
    toJSON(){return {version:2,hero:this.hero,stops:this.stops,pending:this.pending}}
  }

  // After the last judgement there are no more inputs to sync to the song.
  // Start on the first rendered frame. Never let a dropped frame consume
  // the windup, impact or recovery, even on the fastest road.
  class ChapterExit {
    constructor(run,action,duration,impact){
      this.start=run.endAt;
      this.rate=run.bpm/60;
      this.total=run.exitSeconds;
      this.duration=duration;
      this.impact=impact;
      this.contact=impact?Math.max(.14,impact/this.rate):0;
      this.recovery=action.quality==='miss'?.72:action.note.boss?1.08:.93;
      this.elapsed=0;
    }
    get departure(){
      return Math.max(0,(this.elapsed-this.recovery)/(this.total-this.recovery));
    }
    get done(){return this.elapsed>=this.total}
    step(timestamp){
      const dt=Math.max(0,(timestamp-(this.previous??timestamp))*.001);
      this.previous=timestamp;
      this.elapsed=Math.min(this.total,this.elapsed+Math.min(dt,this.elapsed<this.recovery?.05:.1));
      const t=this.elapsed;
      if(t<this.contact)return this.start+this.impact*t/this.contact;
      if(t>=this.recovery)return this.start+this.duration+(t-this.recovery)*this.rate;
      // Let the blade carry through contact in slow motion, then accelerate
      // into the first stride. No held cel or wait for the next music beat.
      const u=(t-this.contact)/(this.recovery-this.contact);
      return this.start+this.impact+(this.duration-this.impact)*u*(.48+.52*u);
    }
  }
  window.Yoribane={heroes,skyHero,moves,specials,rivals,chapters,campaigns,blessings,defaults,bind,validKeys,keyLabel,corners,padArrow,lessons,comboStep,chapterGrade,BeatCheck,Run,Journey,ChapterExit};
})();
