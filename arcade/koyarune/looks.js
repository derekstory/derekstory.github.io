// The creator, the save reader and the illustrated dragon share these choices.
const DragonLooks=(()=>{
  const names=['Aoi','Ren','Hana','Kiri','Jun','Lumi','Nori','Koa','Mika','Suki','Yuki','Haru','Mei','Rei','Yori','Kai'];
  // Spirit, portrait, sleeping portrait, title, sky
  const types=[
    ['Aoi','head','dreaming','Mist over water','moonrise'],
    ['Ren','ember','emberRest','The last ember','eclipse'],
    ['Hana','bloom','bloomRest','Petals at dawn','sunrise']
  ];
  // Scales, shade, highlight, mane, crest, outline, belly
  const natural=[
    ['#dce5fd','#879dd2','#fffdfa','#72cce7','#b4fbff','#364e85','#f6dbaf'],
    ['#384894','#1e2353','#7084e4','#483588','#f59b56','#171741','#ecad60'],
    ['#ffcadd','#c888ae','#fff4e8','#e879ad','#ffbfce','#893c71','#fbd5ba']
  ];
  const colors=['Original','Jade','Ocean','Iris','Berry','Sunset'];
  const coats=[
    null,
    ['#5adcc0','#198d95','#c5ffdc','#168577','#98ffbe','#0c4655','#ffe5a9'],
    ['#4aaafa','#3351a5','#b9f8ff','#2a5dd5','#70fbff','#192e71','#ffe3b4'],
    ['#ab81fa','#6e47af','#ecd9ff','#6c3fc2','#faaaff','#462867','#f5dfbf'],
    ['#f4649e','#b22f62','#ffd0d3','#c12167','#ffab81','#6b244f','#ffdea4'],
    ['#ffac4a','#d05925','#ffe494','#ef5230','#ffde67','#7c342d','#ffe8b4']
  ];
  const palette=({type=0,color=0}={})=>coats[color]||natural[type];
  const silks=['Vermilion','Lagoon','Honey','Lilac','Ice','Rose'];
  const ribbons=['#ed394c','#2fdabf','#ffd468','#b381ff','#9cdfff','#ff81c5'];
  const marks=['Pearl','Stars','Moons','Bloom','Hearts','Stripes'];
  // One set of outlines for the buttons and the marks along the dragon's back.
  const motifs=[
    'M0 -6A6 6 0 1 1 0 6A6 6 0 1 1 0 -6',
    'M0 -10Q1 -2 9 0Q1 2 0 10Q-1 2 -9 0Q-1 -2 0 -10Z',
    'M4 -8A9 9 0 1 0 7 6Q-5 6 4 -8Z',
    'M0 -3C-9 -14 9 -14 0 -3C11 -11 14 2 3 1C15 8 0 15 0 4C0 15 -15 8 -3 1C-14 2 -11 -11 0 -3Z',
    'M0 8C-18 -4 -6 -13 0 -5C6 -13 18 -4 0 8Z',
    'M-9 -9L-3 -6L1 9L-5 6ZM0 -9L6 -6L10 9L4 6Z'
  ];
  const tails=['Plume','Comet','Fan','Lotus'];
  const valid=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length?n:0;
  function profile(raw={}){
    const type=valid(raw.type,types);
    return {type,name:names.includes(raw.name)?raw.name:types[type][0],
      color:valid(raw.color,colors),silk:valid(raw.silk,silks),
      mark:valid(raw.mark,marks),tail:valid(raw.tail,tails)};
  }
  return {types,names,colors,palette,silks,ribbons,marks,motifs,tails,profile};
})();
if(typeof module!=='undefined')module.exports=DragonLooks;
