// Checkpoint progress and the ranked table live in different storage keys.
// A ranked attempt has no restorable state, even between stages.
const Runs=(()=>{
  const valid=n=>Number.isSafeInteger(n) && n>=0;
  const known=(heroes,name)=>heroes.some(hero=>hero.name===name);
  const playerName=value=>(typeof value==='string' && value.trim().slice(0,14)) || 'Player 1';

  function restore(data,heroes,count){
    const saved={best:0,stage:0,score:0,stops:[0],cleared:false,muted:false,hero:null};
    if(!data || !valid(data.best))return saved;
    saved.best=data.best;
    saved.muted=!!data.muted;
    saved.bindings=data.bindings;
    if(known(heroes,data.hero))saved.hero=data.hero;
    if(valid(data.stage) && data.stage<count && valid(data.score) && data.score<=data.best){
      saved.stage=data.stage;
      saved.score=data.stage?data.score:0;
      saved.cleared=data.cleared===true && data.stage===count-1;
      // Older saves know the latest starting score only.
      for(let i=1;i<data.stage;i++){
        const value=data.stops?.[i];
        saved.stops[i]=valid(value) && value<=data.best?value:0;
      }
      saved.stops[saved.stage]=saved.score;
    }
    return saved;
  }

  function launch(saved,game,fresh){
    if(game.ranked)return;
    if(fresh)Object.assign(saved,{stage:0,score:0,stops:[0],cleared:false});
    saved.hero=game.hero.name;
  }

  function checkpoint(saved,game,count){
    if(game.ranked || game.state!=='clear')return;
    const next=game.stage+1;
    if(next===count)saved.cleared=true;
    else {
      // Replaying a stage never re-locks a later one or lowers a saved score.
      saved.stops[next]=Math.max(saved.stops[next]||0,game.score);
      saved.stage=Math.max(saved.stage,next);
      saved.score=saved.stops[saved.stage];
    }
  }

  function top(entries){
    return entries.sort((a,b)=>b.score-a.score).slice(0,100);
  }

  function board(data,heroes,count){
    const entries=Array.isArray(data?.entries)?data.entries:[];
    const ranked=entries.filter(e=>e?.ranked===true && known(heroes,e.hero) &&
      valid(e.score) && valid(e.stage) && e.stage<count && typeof e.cleared==='boolean' &&
      (!e.cleared || e.stage===count-1));
    return {name:playerName(data?.name),entries:top(ranked.map(e=>({...e,name:playerName(e.name)})))};
  }

  function record(table,game,count){
    const cleared=game.state==='clear' && game.stage===count-1;
    if(!game.ranked || (!cleared && game.state!=='lost'))return null;
    if(game.entry)return game.entry;
    game.entry={ranked:true,name:table.name,score:game.score,hero:game.hero.name,stage:game.stage,cleared};
    table.entries=top([game.entry,...table.entries]);
    return game.entry;
  }
  return {restore,launch,checkpoint,board,record,playerName};
})();
if(typeof module!=='undefined')module.exports=Runs;
