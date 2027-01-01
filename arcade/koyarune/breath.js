// The dragon is the guide. Neither the microphone nor a player's timing is used
// to measure a breath. Every complete animation gives the same gift.
const Breath=(()=>{
  const gifts=[
    'A cherry tree is waiting for spring.',
    'Your cherry tree is in bloom.',
    'A waterfall now runs from the pond.',
    'A little dragon has come to sleep by your tree.',
    'A glass bell is singing in the branches.',
    'The lanterns in your pavilion are lit.'
  ];
  const level=save=>Math.min(5,save.rests+Math.floor(save.wins.filter(Boolean).length/4));
  function create(save,place,day=false){
    return {place,day,light:day?1:0,phase:'idle',clock:0,time:0,round:0,amount:0,
      stage:level(save),growth:level(save),waves:[],effects:{},
      hide:false,paused:false,message:'',until:0,zoom:0,wind:0};
  }
  const active=q=>['settle','in','out'].includes(q.phase);
  const ease=t=>t*t*(3-2*t);
  function start(q){
    Object.assign(q,{phase:'settle',clock:0,round:0,complete:false,amount:0,
      day:false,hide:false,message:'',until:0,paused:false,waves:[],effects:{}});
  }
  function inhale(q){
    q.phase='in';q.clock=0;q.wind=1;
  }
  function exhale(q){
    q.phase='out';q.clock=0;q.top=q.amount;
    q.wind=-1;q.waves.push({age:0,round:q.round%3});
  }
  function tick(q,dt,save){
    if(q.paused)return false;
    q.clock+=dt;q.time+=dt;
    q.zoom+=((active(q)?1:0)-q.zoom)*(1-Math.exp(-dt*1.7));
    q.waves=q.waves.filter(w=>(w.age+=dt)<4.2);
    // Light follows the expanding waves. A new session begins under the stars.
    const opening=q.phase==='out'?ease(Math.min(1,q.clock/2.3)):0;
    const day=active(q)?Math.min(1,(q.round+opening)/3):q.day?1:0;
    q.light+=(day-q.light)*(1-Math.exp(-dt*2.4));
    q.growth+=(q.stage-q.growth)*(1-Math.exp(-dt*2));
    if(q.phase==='settle'&&q.clock>=(q.finale?5.3:3.65))inhale(q);
    if(q.phase==='in'){
      q.amount=ease(Math.min(1,q.clock/3));
      if(q.clock>=3)exhale(q);
    }else if(q.phase==='out'){
      const t=Math.min(1,q.clock/4);
      q.amount=q.top*(1-ease(t));
      if(t>=1){
        // Breathing never stops at the reward. Only the guide and counter end.
        inhale(q);
        if(!q.complete&&++q.round===3){
          q.complete=true;q.day=true;
          const previous=q.stage;
          save.rests=Math.min(5,save.rests+1);
          if(q.place!==null)save.bloom[q.place]=save.perfect[q.place]=true;
          q.stage=level(save);
          q.message=q.stage>previous?gifts[q.stage]:'The sky is quiet. Stay as long as you like.';
          return true;
        }
      }
    }
    return false;
  }
  return {create,start,active,tick,level,gifts,ease};
})();
if(typeof module!=='undefined')module.exports=Breath;
