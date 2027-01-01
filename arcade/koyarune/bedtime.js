// The parent chooses a duration for this visit only. Animation clocks can
// pause or slow down, so compare to a real deadline even after a hidden tab.
const Bedtime=(()=>{
  const minutes=[0,10,15,20];
  function timer(duration,now){
    if(!minutes.includes(duration)||!duration)return null;
    const end=now+duration*60000;
    let warned=false;
    return {end,check(time,visible){
      if(time>=end)return 'sleep';
      if(!warned&&visible&&end-time<=120000){
        warned=true;
        return 'warn';
      }
    }};
  }

  // Keep the active story goal and its unfinished work. Derive the world,
  // puzzle layouts, targets and animation state anew when the slot is opened.
  function bookmark(s,line){
    const {player,event:e,level,idx:index}=s;
    const {x,y}=s.trick?.gate||player;
    const spot={level,index,x,y};
    if(s.mode==='talk')spot.line=line;
    if(e){
      spot.phase=e.phase;
      spot.n=e.n;
      spot.hold=e.hold;
      spot.first=e.first;
      spot.found=e.found?.slice();
      spot.angles=e.angles?.slice();
      spot.arrows=e.arrows?.slice();
      spot.caught=e.wings?.map(b=>b.caught);
      spot.lit=e.dots?.map(d=>d.on);
    }
    return spot;
  }
  function read(spot,level,index){
    if(!spot||spot.level!==level||spot.index!==index||
      !Number.isFinite(spot.x)||!Number.isFinite(spot.y))return null;
    const out={level,index,x:spot.x,y:spot.y};
    if(Number.isInteger(spot.line)&&spot.line>=0)out.line=spot.line;
    if(typeof spot.phase==='string'){
      out.phase=spot.phase.slice(0,10);
      out.n=Number.isFinite(spot.n)?Math.max(0,spot.n):0;
      out.hold=Number.isFinite(spot.hold)?Math.min(1,Math.max(0,spot.hold)):0;
      out.first=Number.isInteger(spot.first)?spot.first:-1;
      for(const k of ['found','angles','arrows','caught','lit']){
        if(Array.isArray(spot[k]))out[k]=spot[k].slice(0,16).map(v=>Number.isInteger(v)?v:!!v);
      }
    }
    return out;
  }
  function restore(e,spot){
    if(!e||!spot.phase)return;
    const {g}=e,k=g.kind;
    const count=max=>Number.isInteger(spot.n)?Math.min(spot.n,max):0;
    const flags=(items,list,key)=>{
      items.forEach((item,i)=>item[key]=!!list?.[i]);
      e.n=items.filter(item=>item[key]).length;
    };
    if(e.wings)flags(e.wings,spot.caught,'caught');
    if(e.dots)flags(e.dots,spot.lit,'on');
    if(e.path||g.nodes){
      const path=e.path||g.nodes;
      e.n=count(path.length-1);e.aim=path[e.n];
    }
    if(e.found){
      const size=e.tiles?.length||e.order?.length||3;
      const valid=i=>Number.isInteger(i)&&i>=0&&i<size;
      e.found=[...new Set(spot.found?.filter(valid))];
      if('first' in e)e.first=valid(spot.first)?spot.first:-1;
      e.n=count(3);
    }
    for(const field of ['arrows','angles']){
      const values=spot[field];
      if(e[field]&&values?.length===3&&values.every(v=>Number.isInteger(v)&&v>=0&&v<4)){
        e[field]=values.slice();e.n=count(3);
      }
    }
    e.hold=spot.hold;
    if(k==='koi'){
      e.n=Math.min(1,spot.n);
      e.aim={x:g.x+g.span*e.n,y:g.y+Math.sin(2*Math.PI*g.waves*e.n)*g.amplitude};
    }
    if(k==='rain'&&spot.phase==='carry'){e.aim=e.basin;e.n=Math.min(1,spot.n)}
    if(k==='echo'&&spot.phase==='answer'){
      e.n=count(e.sequence.length);
      e.done=e.n===e.sequence.length;
    }
    // Replay a demonstration or leap from its start. The red sail must
    // trigger its breathing scene again if bedtime came during the storm.
    const phases={
      choose:e.found||e.arrows,admire:e.found||e.arrows||e.path||e.dots,
      gather:e.dots,collect:e.path,swim:k==='koi',carry:k==='rain',
      answer:k==='echo',ready:k==='jump',run:g.nodes
    };
    if(Object.hasOwn(phases,spot.phase)&&phases[spot.phase])e.phase=spot.phase;
    if(k==='jump'&&spot.phase==='air')e.phase='ready';
  }
  return {minutes,timer,bookmark,read,restore};
})();
if(typeof module!=='undefined')module.exports=Bedtime;
