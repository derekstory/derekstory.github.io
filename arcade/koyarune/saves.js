'use strict';
function SaveSlots(read,storage){
  // Keep the same internal keys across the title and URL change. All three
  // slots, including the active selection, belong to the same site origin.
  // Slot 1 keeps the original autosave key. Only a missing key may fall
  // back to the five-sky edition, so clearing a slot stores JSON null.
  const keys=['stillwind.ginkgo.2','stillwind.ginkgo.2.slot2','stillwind.ginkgo.2.slot3'];
  const last='stillwind.activeSlot';
  const pending=new Map();
  if(storage===undefined){
    try{storage=window.localStorage}catch{storage=null}
  }
  function get(key){
    if(pending.has(key))return pending.get(key);
    try{return storage?.getItem(key)??null}catch{storage=null;return null}
  }
  function put(key,value){
    if(storage){
      try{storage.setItem(key,value);pending.delete(key);return true}
      catch{/* Keep this slot playable when the browser refuses writes. */}
    }
    pending.set(key,value);
    return false;
  }
  function keyFor(i){
    if(!Number.isInteger(i)||i<0||i>=keys.length)throw new RangeError('Unknown save slot');
    return keys[i];
  }
  function load(i){
    const raw=get(keyFor(i))??(i===0?get('stillwind.ginkgo.1'):null);
    let data;
    try{data=JSON.parse(raw)}catch{}
    return read(data);
  }
  const remembered=Number(get(last))-1;
  let active=Number.isInteger(remembered)&&keys[remembered]?remembered:0;
  // The game and score both retain this reference across slot changes.
  const save=load(active);
  function select(i){
    if(i===active)return;
    Object.assign(save,load(i));
    active=i;
    put(last,String(i+1));
  }
  function clear(i){
    put(keyFor(i),'null');
    if(i===active)Object.assign(save,read(null));
  }
  function occupied(record){
    return !!(record.dragon||record.open||record.level||record.index||record.lights||
      record.rests||record.finished||[record.wins,record.cranes,record.bloom,record.perfect].some(flags=>flags.some(Boolean)));
  }
  return {save,select,clear,occupied,
    get active(){return active},
    get failed(){return !storage||pending.size>0},
    list:()=>keys.map((_,i)=>i===active?save:load(i)),
    persist:()=>put(keys[active],JSON.stringify(save))
  };
}
if(typeof module!=='undefined')module.exports=SaveSlots;
