// Nine encounters along Nao's route. A visitor or a lotus can also appear in
// the original valleys. The world supplies the same aim point to touch and keys.
const Celestial=(()=>{
  const {sin,cos,PI}=Math, tau=2*PI;
  const labels={
    shell:['Fit the sea glass','Choose the shape that fits the hole','The mirror is whole again.'],
    net:['Loosen the net','Fly through the knots to free the jellyfish','They’re swimming free.'],
    weave:['Collect the northern lights','Touch one star on each ribbon','Three colors in your mane.'],
    dew:['Bring dew to the trees','Carry a dewdrop to the silver branches','The orchard is awake.'],
    twins:['String the stars','Join stars with the same number of points','A bridge across the night.'],
    orbit:['Trace the eclipse','Follow the light around the sun','A thread of sunlight.'],
    post:['Lift the kites','Fly up from each letter to its kite','All the letters are on their way.'],
    prism:['Light the beacon','Turn the glass to join the rays of light','Six boats can see the shore.'],
    seed:['Plant the garden','Rest over each seed until it sprouts','A home for the next traveler.']
  };
  const boards=['shell','twins','prism'],kinds=Object.keys(labels);
  const spot=(e,i)=>({x:e.g.x+(i%3-1)*220,y:e.g.y+(e.g.kind==='twins'?(i<3?-177:-17):-55)});
  function start(e){
    const {g}=e,k=g.kind,late=g.index>16;
    if(boards.includes(k)){
      e.found=[];e.first=-1;
      e.order=late?[2,0,1]:[1,2,0];
      if(k==='twins')e.order.push(...(late?[1,2,0]:[0,1,2]));
      if(k==='prism')e.angles=late?[2,3,1]:[3,1,2];
      return;
    }
    const sets={
      net:[[0,0],[340,-190],[680,60],[1020,-170],[1360,20]],
      weave:[[0,0],[730,-220],[1550,120]],
      dew:[[0,0],[485,180],[915,-150],[1430,110]],
      post:[[0,0],[20,-360],[600,10],[620,-410],[1190,50],[1210,-320]],
      seed:[[0,0],[440,130],[870,-110],[1270,0]],
      orbit:Array.from({length:13},(_,i)=>[420-330*cos(i*tau/12),-330*sin(i*tau/12)])
    };
    e.path=sets[k].map(([x,y])=>({x:x+g.x,y:g.y+y*(late&&k!=='post'?-1:1)}));
    e.aim=e.path[0];
  }
  function done(e){e.phase='admire';e.clock=0}
  function choose(e,i){
    const k=e.g.kind;
    e.noticeTime=0;
    if(k==='twins'){
      if(e.first===i){e.first=-1;return}
      if(e.first===-1){e.first=i;return}
      if(e.order[i]!==e.order[e.first]){
        e.first=i;e.notice='Count the tips of the star';e.noticeTime=3;return;
      }
      e.found.push(e.first,i);e.first=-1;
    }
    if(k==='shell'){
      if(e.order[i]!==e.n){
        e.notice='Look at the edges of the hole';e.noticeTime=3;return;
      }
      e.found.push(i);
    }
    if(k==='prism'){
      e.angles[i]=(e.angles[i]+1)%4;
      if(e.angles[i])return;
      e.found.push(i);
    }
    e.burst=spot(e,i);if(++e.n===3)done(e);
  }
  function tick(e,p,dt,near){
    const k=e.g.kind;
    if(boards.includes(k)){
      if(near<175)e.phase='choose';
      return;
    }
    if(Math.hypot(p.x-e.aim.x,p.y-e.aim.y)>135+e.help*6)return;
    if(k==='seed'){
      if(Math.hypot(p.vx,p.vy)>140)return;
      e.hold+=dt;if(e.hold<.85)return;
    }
    e.burst=e.aim;e.hold=0;e.phase='collect';
    if(++e.n===e.path.length)done(e);else e.aim=e.path[e.n];
  }
  function status(e,touch){
    const k=e.g.kind,[task,how,thanks]=labels[k],board=boards.includes(k);
    let hint=e.phase==='admire'?thanks:e.noticeTime>0?e.notice:board&&e.phase==='seek'?'Visit the glowing disc':how;
    if(!touch&&e.phase==='choose')hint+=k==='twins'?'　·　1–6':'　·　1–3';
    return {task,hint,meter:e.n+' / '+(board?3:e.path.length)};
  }
  function line(c,a,b,color,width=3){
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function disk(v,x,y,r,color,fill='#0c2346ee'){
    const c=v.c;c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();v.ring(x,y,r,color,2.8);
  }
  function gem(c,x,y,n,r,col,star=false){
    c.beginPath();
    for(let i=0;i<n*(star?2:1);i++){
      const a=i*tau/(star?2*n:n),d=star&&i%2?r*.48:r;
      c.lineTo(x+d*sin(a),y-d*cos(a));
    }
    c.closePath();
    if(col==='#102343'){c.fillStyle=col;c.fill()}
    else{
      const grad=c.createLinearGradient(x-r*.4,y-r,x+r*.4,y+r);
      for(const [u,color] of [[0,'#fff8cd'],[.28,col],[.72,col],[1,'#6356a3']])grad.addColorStop(u,color);
      c.fillStyle=grad;c.fill();c.save();c.clip();
      for(let i=0;i<n;i++){
        const a=i*tau/n;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+r*sin(a),y-r*cos(a));c.lineTo(x+r*sin(a+.58),y-r*cos(a+.58));
        c.fillStyle=i%2?'#20195c35':'#ffffff5c';c.fill();
      }
      c.restore();return;
    }
  }
  const colors=['#7affce','#95d6ff','#ffbbf8'];
  function board(v,e){
    const {g,age:t}=e,{x,y,kind:k}=g,c=v.c,green='#83ffef';
    if(e.phase==='seek'){
      v.glow(x,y,158,'#ffefa9',.7);disk(v,x,y,79,'#fff7c5');
      gem(c,x,y,k==='prism'?3:6,54,'#75b6de',k==='twins');v.star(x,y,22);return;
    }
    if(k==='shell'){
      disk(v,x,y-210,61,'#fff7c9','#68acc2');
      if(e.n<3)gem(c,x,y-210,3+e.n,45,'#102343');
      else v.star(x,y-210,40);
    }
    if(k==='twins')for(let j=0;j<e.found.length;j+=2)line(c,spot(e,e.found[j]),spot(e,e.found[j+1]),green,5);
    if(k==='prism'){
      line(c,{x:x-355,y:y-55},{x:x+355,y:y-55},'#fff4bb9a',2);
      line(c,{x:x-355,y:y-55},{x:x-288,y:y-55},'#fff6b5',9);
      v.star(x-349,y-55,18);v.star(x+354,y-55,e.n===3?38:16);
    }
    for(let i=0;i<e.order.length;i++){
      const p=spot(e,i),on=e.found.includes(i);
      const col=on?green:e.first===i?'#ffd15a':'#ffedc0';
      v.glow(p.x,p.y,91,col,.48);disk(v,p.x,p.y,63,col);
      if(k==='twins')gem(c,p.x,p.y,e.order[i]+4,44,colors[e.order[i]],true);
      if(k==='shell'&&!on)gem(c,p.x,p.y,e.order[i]+3,42,colors[e.order[i]]);
      if(k==='prism'){
        const a=e.angles[i]*PI/4;
        gem(c,p.x,p.y,6,53,on?'#197581':'#475e98');
        line(c,{x:p.x-64*cos(a),y:p.y-64*sin(a)},{x:p.x+64*cos(a),y:p.y+64*sin(a)},on?'#ffffcb':'#ffe0a5',8);
        if(on)line(c,{x:p.x+64,y:p.y},{x:p.x+(i<2?156:128),y:p.y},'#fff8b7',7);
      }
      disk(v,p.x,p.y+54,22,col);c.fillStyle=col;c.font='bold 26px Georgia';c.textAlign='center';c.fillText(on?'✓':i+1,p.x,p.y+63);
    }
  }
  function gift(c,index,x,y,width,angle=0){
    const image=art.gifts;
    if(!image.naturalWidth)return;
    const w=image.naturalWidth*.5,h=image.naturalHeight*.5;
    c.save();c.translate(x,y);c.rotate(angle);
    c.drawImage(image,index%2*w,index>1?h:0,w,h,-width/2,-width/2,width,width);c.restore();
  }
  function draw(v,s,e){
    const {g,path,age:t}=e,{kind:k,x,y}=g,c=v.c;
    if(boards.includes(k)){board(v,e);return}
    if(k==='orbit'){
      v.glow(x+420,y,357,'#ffad55',1);
      disk(v,x+420,y,218,'#ffd796','#160f32ed');
      v.ring(x+420,y,330,'#fff9d393',2);
    }
    for(let i=0;i<path.length;i++){
      const p=path[i],active=e.n===i,on=e.n>i;
      if(i&&k==='orbit'&&i<=e.n)line(c,path[i-1],p,'#ffdd7a',6);
      c.save();c.translate(p.x,p.y);
      if(k==='weave'){
        c.beginPath();
        for(let j=-420;j<=420;j+=12)c.lineTo(70*sin(j*.008+t)+j*.33,j);
        c.lineWidth=on?8:55;c.strokeStyle=colors[i]+'66';c.stroke();
        gem(c,0,0,6,56,colors[i],true);
        if(on&&e.phase!=='admire'){
          const a=s.player.joints[8+i*3];v.star(a.x-p.x,a.y-p.y-29,17,colors[i]);
        }
      }
      if(k==='net'){
        c.translate(0,on?-100-40*sin(t):0);
        gift(c,0,0,0,174+9*sin(t*1.7+i),.13*sin(t+i));
        if(!on)for(let j=-2;j<=2;j++){
          line(c,{x:-72,y:21*j-26},{x:72,y:21*j+25},'#9b693f');
          line(c,{x:-72,y:21*j+25},{x:72,y:21*j-26},'#f4c184');
        }
      }
      if(k==='dew'){
        if(i%2){
          c.globalAlpha=on?1:.68;
          gift(c,1,0,62,on?255:213);
          c.globalAlpha=1;
        }else if(!on)disk(v,0,0,39,'#cdffff','#62deffad');
        if(i%2&&active)disk(v,s.player.x-p.x,s.player.y-p.y-68,21,'#dff','#8deaffbb');
      }
      if(k==='post'){
        if(i%2){
          const a=on?-90:0;
          gift(c,2,0,a+sin(i+t)*12,185,.14*sin(i+t*.64));
        }else if(!on){
          c.fillStyle='#ffe8bc';c.fillRect(-48,-30,96,60);
          for(let j of [-1,1])line(c,{x:j*46,y:-28},{x:0,y:9},'#b87754');
          disk(v,0,8,9,'#ffe39a','#c34348');
        }
      }
      if(k==='seed'){
        v.isle({x:0,y:82,width:255,art:2},s,false,true);
        if(on)gift(c,3,0,16,152,.04*sin(t));
        else v.leaf(0,0,t,false);
      }
      if(active){
        v.glow(0,0,111,'#ffc470',.62);v.ring(0,0,76+4*sin(3*t),'#ffedac',4);
        if(k==='seed')v.ring(0,0,80,'#96ffe4',9,Math.min(1,e.hold/.85));
      }
      if(k==='orbit'||active)v.star(0,0,active?26:13,on?'#81ffdd':'#fff0ac');
      c.restore();
    }
  }
  return {start,tick,choose,status,draw,boards,kinds,gift};
})();
if(typeof module!=='undefined')module.exports=Celestial;
