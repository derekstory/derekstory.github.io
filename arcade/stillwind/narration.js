// Stable file keys let the portable build and the source game use the same readings.
const Narration=(()=>{
  const dialogue=[
    ["line0-0","line0-2"],
    ["line1-0","line1-2"],
    [],
    ["line3-0","line3-2"],
    [],
    ["line5-0","line5-2"],
    [],
    [],
    ["line8-0","line8-2"],
    ["line9-0","line9-2"],
    ["line10-0","line10-2"],
    ["line11-0","line11-2"],
    ["line12-0","line12-2"],
    [],
    ["line14-0","line14-2"],
    ["line15-0","line15-2"],
    ["line16-0","line16-1","line16-2"],
    ["line17-1"],
    ["line18-0","line18-1","line18-2"],
    ["line19-1"],
    ["line20-1"],
    ["line21-0","line21-1","line21-2"],
    ["line22-0","line22-1","line22-2"],
    ["line23-0","line23-1","line23-2","line23-3"]
  ];
  function line(i,j){
    const key='line'+i+'-'+j;
    return dialogue[i].includes(key)?key:null;
  }
  function journal(i,save){
    const list=['sky'+i,i];
    if(save.wins[i])list.push(...dialogue[i],i===23?24:'close'+i);
    if(save.cranes[i])list.push('memory'+i);
    return list;
  }
  // Only story passages, bedtime and guided breaths have a voice.
  // The player and the portable build share this list.
  const bedtime={
    0:'drift0',49:'drift49',89:'drift89',131:'drift131',166:'drift166',
    213:'drift213',253:'drift253',271:'drift271',284:'menu9'
  };
  const ending=['menu14',24];
  const {names}=typeof module!=='undefined'?require('./looks.js'):DragonLooks;
  const sleepy=name=>'sleep'+(names.includes(name)?name:'Dragon');
  const clips=new Set(['rest0','rest1','rest2','rest3',...Object.values(bedtime),...ending.map(String),
    ...names.map(sleepy),'sleepDragon','sleepHome']);
  dialogue.forEach((lines,i)=>{
    clips.add(String(i));
    clips.add('sky'+i);
    clips.add('memory'+i);
    if(i<dialogue.length-1)clips.add('close'+i);
    for(const id of lines)clips.add(id);
  });
  function has(key){
    return clips.has(String(key))&&(!globalThis.spoken||Object.hasOwn(globalThis.spoken,key));
  }
  return {dialogue,line,journal,bedtime,sleepy,ending,has};
})();
if(typeof module!=='undefined')module.exports=Narration;
