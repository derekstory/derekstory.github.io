// Each action has two keyboard slots and one Gamepad API button. Menu
// navigation stays fixed so changing a binding can never lock out the pilot.
const Devices=(()=>{
  const actions={
    up:['Fly up','ArrowUp','KeyW',12],
    down:['Fly down','ArrowDown','KeyS',13],
    left:['Fly left','ArrowLeft','KeyA',14],
    right:['Fly right','ArrowRight','KeyD',15],
    fire:['Fire','Space','',0],
    special:['Special','ShiftLeft','ShiftRight',2],
    cycle:['Next special','Enter','NumpadEnter',3],
    boost:['Boost','KeyB','',5],
    pause:['Pause','KeyP','Escape',9],
    mute:['Sound','KeyM','',8],
    full:['Fullscreen','KeyF','',null]
  };
  const buttons=['A / ×','B / ○','X / □','Y / △','LB','RB','LT','RT','Select','Start','L3','R3','D-pad ↑','D-pad ↓','D-pad ←','D-pad →','Home'];
  const names={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',ShiftLeft:'L Shift',ShiftRight:'R Shift',
    ControlLeft:'L Ctrl',ControlRight:'R Ctrl',NumpadEnter:'Num Enter',Escape:'Esc'};
  const label=code=>typeof code==='number'?(buttons[code]||'Btn '+code):
    code?(names[code]||code.replace(/^(Key|Digit)/,'')):'—';
  const ids=Object.keys(actions);
  const validKey=code=>typeof code==='string' && code!=='Unidentified' && /^[a-zA-Z0-9]{1,40}$/.test(code);
  const validButton=code=>Number.isInteger(code) && code>=0 && code<128;
  function bindings(saved){
    const map={};
    function reset(){
      for(const id of ids)map[id]=actions[id].slice(1);
    }
    reset();
    if(saved && ids.every(id=>{
      const row=saved[id];
      return Array.isArray(row) && row.length===3 && validKey(row[0]) &&
        (row[1]===''||validKey(row[1])) && (row[2]===null||validButton(row[2]));
    })){
      const used=ids.flatMap(id=>saved[id]).filter(code=>code!==''&&code!==null);
      if(new Set(used).size===used.length)for(const id of ids)map[id]=saved[id].slice();
    }
    const action=code=>code!=='' && code!==null && ids.find(id=>map[id].includes(code));
    function assign(id,slot,code){
      if(!(slot===2?validButton(code):validKey(code)))return false;
      const other=action(code);
      // Swap occupied bindings instead of silently disabling the other action.
      if(other){
        const index=map[other].indexOf(code);
        if(index===0 && !map[id][slot] && other!==id)return false;
        map[other][index]=map[id][slot];
      }
      map[id][slot]=code;
      if(!map[id][0]){map[id][0]=map[id][1];map[id][1]='';}
      return true;
    }
    return {map,reset,action,assign,key:id=>label(map[id][0])};
  }
  function poll(onButton,onStick,onConnect){
    let current=null,held=new Set(),axis=null;
    return ()=>{
      if(!navigator.getGamepads)return;
      let list;
      try{list=navigator.getGamepads();}catch{return;}
      const pad=list[current] || Array.from(list).find(p=>p?.connected);
      if(current!==(pad?.index??null)){
        held.clear();axis=null;
        current=pad?.index??null;
        onConnect(pad?.id||'');
      }
      if(!pad)return;
      pad.buttons.forEach((button,i)=>{
        if(button.pressed===held.has(i))return;
        if(button.pressed)held.add(i);else held.delete(i);
        onButton(i,button.pressed);
      });
      const [x=0,y=0]=pad.axes;
      const moving=Math.hypot(x,y)>(axis ? .2 : .3);
      const next=moving?(Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up')):null;
      onStick(moving?[x,y]:null,next,axis);
      axis=next;
    };
  }
  return {actions,bindings,label,poll};
})();
if(typeof module!=='undefined')module.exports=Devices;
