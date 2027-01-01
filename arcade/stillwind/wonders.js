// The last seven skies each have their own rule. No action erases a discovery.
const Wonders=(()=>{
  const {sin,cos}=Math;
  const sky=typeof module!=='undefined'?require('./celestial.js'):Celestial;
  const kinds=[...sky.kinds,'rain','pairs','meadow','wind','stones','stars','sail'];
  const puzzles=[...sky.boards,'pairs','wind','stones'];
  const labels={
    rain:['Water the shrine garden','Fly to the little cloud','Guide your cloud over the stone bowl'],
    pairs:['Find the reflections','Visit the mirror','Choose two pictures that match'],
    meadow:['Wake the flowers','Sweep through the golden buds','Visit any buds still glowing gold'],
    wind:['Turn the windmills','Meet the windmills','Turn each arrow toward its star'],
    stones:['Build a tiny tower','Find the jade stones','Choose the biggest stone left'],
    stars:['Draw a sky whale','Touch the bright stars','Light the remaining stars in any order'],
    sail:['Bring the wind to Nao','Fly to the red sail','Rest with the dragon']
  };
  const whale=[[0,0],[251,125],[553,70],[883,-130],[1260,-178],[1490,-67],[1580,110],[1290,244],[898,269],[520,218],[241,153],[0,287]];
  function start(e){
    const {g}=e,k=g.kind,second=g.index>15;
    if(sky.kinds.includes(k)){sky.start(e);return}
    if(k==='rain')e.basin={x:g.x+g.span,y:g.y+150};
    if(k==='pairs'){
      e.tiles=second?['lamp','wings','fish','wings','fish','lamp']:['fish','bell','lamp','lamp','fish','bell'];
      e.first=-1;e.found=[];
    }
    if(k==='wind'){e.arrows=second?[1,3,0]:[3,1,0];e.targets=second?[3,0,1]:[0,3,2]}
    if(k==='stones'){e.stones=second?[2,3,1]:[1,3,2];e.found=[]}
    if(k==='stars'||k==='meadow'){
      const xy=k==='stars'?whale:Array.from({length:11},(_,i)=>[125*i,85*Math.sin(i*.58)]);
      e.dots=xy.map(([x,y])=>({x:g.x+x,y:g.y+(second?-1:1)*y,on:false}));
      if(k==='stars')e.dots.splice(10,1);
    }
  }
  function buttons(e){return ['pairs','twins'].includes(e.g.kind)?6:3}
  function pos(e,i){
    const two=buttons(e)===6;
    return {x:e.g.x+(i%3-1)*222,y:e.g.y+(two?(i<3?-181:-24):-90)};
  }
  function tap(e,a){
    for(let i=0;i<buttons(e);i++){
      const p=pos(e,i);
      if(Math.hypot(a.x-p.x,a.y-p.y)<(buttons(e)===6?79:103))return i+1;
    }
    return 0;
  }
  function choose(e,value){
    const i=value-1,k=e.g.kind;
    if(e.phase!=='choose'||i<0||i>=buttons(e)||e.found?.includes(i))return;
    if(sky.boards.includes(k)){sky.choose(e,i);return}
    e.noticeTime=0;
    if(k==='pairs'){
      if(e.first===i){e.first=-1;return}
      if(e.first<0){e.first=i;return}
      if(e.tiles[e.first]!==e.tiles[i]){
        e.first=i;e.notice='Look for its twin';e.noticeTime=2;return;
      }
      e.found.push(i,e.first);e.first=-1;e.n++;
    }
    if(k==='stones'){
      if(e.stones[i]!==3-e.n){
        e.notice='A bigger stone can go underneath';e.noticeTime=2;return;
      }
      e.found.push(i);e.n++;
    }
    if(k==='wind'){
      if(e.arrows[i]===e.targets[i])return;
      e.arrows[i]=(e.arrows[i]+1)%4;
      if(e.arrows[i]===e.targets[i])e.n++;
    }
    e.burst=pos(e,i);
    if(e.n===3){e.phase='admire';e.clock=0}
  }
  function tick(e,p,dt,near){
    const {g}=e,k=g.kind;
    if(e.phase==='admire'){
      if((e.clock+=dt)>1.5)e.done=true;
      return;
    }
    if(sky.kinds.includes(k)){sky.tick(e,p,dt,near);return}
    if(puzzles.includes(k)&&near<166)e.phase='choose';
    if(k==='rain'){
      if(e.phase==='seek'&&near<140){e.phase='carry';e.aim=e.basin;e.burst=g}
      if(e.phase==='carry'&&Math.hypot(e.basin.x-p.x,e.basin.y-p.y)<155){
        e.n=Math.min(1,e.n+dt*.85);
        if(e.n>=1)e.done=true;
      }
    }
    if(e.dots){
      let best=Infinity;
      for(const d of e.dots){
        if(d.on)continue;
        const dist=Math.hypot(p.x-d.x,p.y-d.y);
        if(dist<(k==='meadow'?145:122)+e.help*9){
          d.on=true;e.burst=d;e.n++;e.phase='gather';
        }else if(dist<best){best=dist;e.aim=d}
      }
      if(e.n===e.dots.length){e.phase='admire';e.clock=0}
    }
    if(k==='sail'&&near<175&&e.phase==='seek'){e.phase='wind';e.finale=true}
  }
  function status(e,touch){
    const {g,n}=e,k=g.kind,words=labels[k];
    if(sky.kinds.includes(k))return sky.status(e,touch);
    let meter=e.dots?n+' / '+e.dots.length:puzzles.includes(k)?n+' / 3':'';
    let hint=words[e.phase==='seek'?1:2];
    if(e.phase==='choose'&&!touch)hint+='　·　'+(k==='pairs'?'1–6':'1–3');
    if(e.phase==='admire')hint={pairs:'Every treasure has a twin.',wind:'A breeze at last.',stars:'The sky remembers the way.',meadow:'A whole field of little suns.',stones:'A little stillness.'}[k];
    return {task:words[0],hint:e.noticeTime>0?e.notice:hint,meter};
  }
  const crops={cloud:[10,78,478,385],pool:[489,100,562,347],fan:[1092,0,427,502],boat:[9,513,503,483],whale:[505,576,561,381],jade:[1092,631,420,299]};
  function sprite(c,name,x,y,w,angle=0){
    if(!art.voyage.naturalWidth)return;
    const a=crops[name],h=w*a[3]/a[2];
    c.save();c.translate(x,y);c.rotate(angle);c.drawImage(art.voyage,...a,-w/2,-h/2,w,h);c.restore();
  }
  function badge(v,x,y,n,on){
    const c=v.c;c.beginPath();c.arc(x,y,23,0,TAU);c.fillStyle='#061734ed';c.fill();
    v.ring(x,y,23,on?'#82ffe3':'#fff4c3',2);
    c.fillStyle='#fff5d9';c.font='bold 26px Georgia';c.textAlign='center';c.fillText(on?'✓':n,x,y+9);
  }
  function mill(v,x,y,a,b,t){
    const c=v.c,done=a===b;
    sprite(c,'fan',x,y+55,153);
    c.save();c.translate(x,y);
    v.glow(0,0,120,'#0d294e',.77);
    v.ring(0,0,79,'#ffd785',2);
    v.star(sin(b*Math.PI/2)*79,-cos(b*Math.PI/2)*79,18);
    c.rotate(done?t*1.4:a*Math.PI/2);
    for(let j=0;j<4;j++){
      c.beginPath();c.moveTo(0,-4);c.lineTo(-7,-60);c.lineTo(9,-65);c.lineTo(15,-24);c.closePath();
      c.fillStyle=done?'#84fff1':'#fffaf1aa';c.fill();c.strokeStyle='#55446c';c.lineWidth=2;c.stroke();
      c.rotate(Math.PI/2);
    }
    if(!done){
      c.beginPath();c.moveTo(0,-68);c.lineTo(-18,-33);c.lineTo(18,-33);c.closePath();
      c.fillStyle='#ffb840';c.fill();c.strokeStyle='#673907';c.stroke();
      c.beginPath();c.moveTo(0,0);c.lineTo(0,-38);c.lineWidth=9;c.strokeStyle='#faaf47';c.stroke();
    }
    v.star(0,0,10);c.restore();
  }
  function puzzle(v,e){
    const c=v.c,{x,y,kind:k}=e.g;
    if(e.phase==='seek'){
      v.glow(x,y,153,'#ffcf7c',.85);v.ring(x,y,96,'#fff7bf',2);
      if(k==='wind')mill(v,x,y-25,1,1,e.age);
      if(k==='pairs'){Encounters.sprite(c,'fish',x,y-35,113);Encounters.sprite(c,'fish',x,y+35,113,Math.PI)}
      if(k==='stones')for(let i=0;i<3;i++)sprite(c,'jade',x,y+31-i*35,111-i*23);
      return;
    }
    for(let i=0;i<buttons(e);i++){
      const a=pos(e,i),on=k==='wind'?e.arrows[i]===e.targets[i]:e.found.includes(i);
      if(k==='wind')mill(v,a.x,a.y,e.arrows[i],e.targets[i],e.age);
      else{
        v.glow(a.x,a.y,111,'#011836',.95);
        c.beginPath();c.arc(a.x,a.y,61,0,TAU);c.fillStyle=on?'#169e99bb':'#0d214ed9';c.fill();
        const chosen=e.first===i;
        v.ring(a.x,a.y,61,on?'#89ffec':chosen?'#ffce58':'#ffe3ab',chosen?7:2);
        if(k==='pairs')Encounters.sprite(c,e.tiles[i],a.x,a.y-6,e.tiles[i]==='bell'||e.tiles[i]==='lamp'?55:90);
        if(k==='stones'&&!on)sprite(c,'jade',a.x,a.y-5,e.stones[i]*33);
      }
      badge(v,a.x,a.y+(k==='wind'?96:54),i+1,on);
    }
    if(k==='stones')e.found.forEach((idx,i)=>sprite(c,'jade',x,y-192-i*38,112-i*30));
  }
  function draw(v,s,e){
    const {c}=v,{g,age:t}=e,{x,y,kind:k}=g;
    if(sky.kinds.includes(k)){sky.draw(v,s,e);return}
    if(puzzles.includes(k))puzzle(v,e);
    if(k==='rain'){
      const b=e.basin,carry=e.phase==='carry';
      const cx=carry?s.player.x:x,cy=carry?s.player.y-146:y;
      sprite(c,'pool',b.x,b.y+113,233);
      v.glow(b.x,b.y+87,124,'#58edff',.4+.55*e.n);
      if(carry){
        v.ring(b.x,b.y,100,'#ffefb2',3);
        v.ring(b.x,b.y,100,'#94ffed',8,e.n);
        for(let i=0;i<18;i++){
          const yy=cy+52+(i*33+t*157)%173;
          v.star(cx+Math.sin(i*5)*62,yy,4,'#bdf9ff');
        }
      }else v.ring(x,y,114,'#fff3b4',3);
      sprite(c,'cloud',cx,cy+8*sin(t),196);
    }
    if(k==='meadow'){
      for(const d of e.dots){
        if(d.on)Sanctuary.item(c,'flowers',d.x,d.y+85,161);
        else{
          v.glow(d.x,d.y,74,'#ffb33c',.81);v.star(d.x,d.y,18);
          v.ring(d.x,d.y,39,'#fff3c1',2);
        }
      }
    }
    if(k==='stars'){
      const path=[0,1,2,3,4,5,6,7,8,9,1,10,0];
      c.lineWidth=3;
      for(let i=1;i<path.length;i++){
        const a=e.dots[path[i-1]],b=e.dots[path[i]];
        c.strokeStyle=a.on&&b.on?'#fff8af':'#eaffffaa';
        c.setLineDash(a.on&&b.on?[]:[5,11]);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
      }
      c.setLineDash([]);
      for(const d of e.dots){
        v.glow(d.x,d.y,74,d.on?'#79d8ff':'#704775',.87);
        v.star(d.x,d.y,d.on?11:19,d.on?'#bcffff':'#ffed8c');
        if(!d.on)v.ring(d.x,d.y,41,'#fffab7',2);
      }
      if(e.phase==='admire')sprite(c,'whale',s.player.x+120,s.player.y-110-44*e.clock,300,-.1);
    }
    if(k==='sail'){
      v.glow(x,y,248,'#ffcd81',.87);sprite(c,'boat',x,y+11*sin(t),310,.045*sin(t));
      v.star(x,y-179,20);
    }
  }
  return {kinds,puzzles,start,tick,choose,buttons,tap,status,draw,sprite};
})();
if(typeof module!=='undefined')module.exports=Wonders;
