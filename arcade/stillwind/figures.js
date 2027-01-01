// The story rings use the same points for the route, the dragon and its wake.
// Sample each cubic by distance so the dragon doesn't race through steep turns.
const Figures=(()=>{
  function trace(duration,segments){
    const samples=[{x:0,y:0,d:0}];
    for(const [a,b,c,d,x,y] of segments){
      const p=samples.at(-1);
      for(let i=1;i<=64;i++){
        const t=i/64,k=1-t,prev=samples.at(-1);
        const u=k**3*p.x+3*k*k*t*a+3*k*t*t*c+t**3*x;
        const v=k**3*p.y+3*k*k*t*b+3*k*t*t*d+t**3*y;
        samples.push({x:u,y:v,d:prev.d+Math.hypot(u-prev.x,v-prev.y)});
      }
    }
    const end=samples.at(-1),count=Math.ceil(end.d/5);
    let i=1;
    const dots=Array.from({length:count+1},(_,j)=>{
      const distance=end.d*(j/count);
      while(samples[i].d<distance)i++;
      const p=samples[i-1],q=samples[i],f=(distance-p.d)/(q.d-p.d);
      return {x:p.x+f*(q.x-p.x),y:p.y+f*(q.y-p.y)};
    });
    for(const [i,pt] of dots.entries()){
      const a=dots[i-1]||pt,b=dots[i+1]||pt;
      const length=Math.hypot(b.x-a.x,b.y-a.y);
      pt.nx=(a.y-b.y)/length;pt.ny=(b.x-a.x)/length;
    }
    function point(t){
      const u=count*t,j=Math.min(count-1,Math.floor(u));
      const a=dots[j],b=dots[j+1];
      return {x:a.x+(b.x-a.x)*(u-j),y:a.y+(b.y-a.y)*(u-j)};
    }
    return {dots,point,duration,end};
  }

  const paths={
    // Two joined loops, with the second moon a little higher.
    loop:trace(4.15,[
      [119,0,283,-42,283,-173],
      [283,-244,232,-294,163,-294],
      [88,-294,40,-243,40,-173],
      [40,-80,137,-43,284,-43],
      [443,-43,549,-105,549,-205],
      [549,-281,492,-332,425,-332],
      [354,-332,303,-275,303,-205],
      [303,-66,498,0,610,0]
    ]),
    // A long climb to the sun, a turn over its crown, then a gliding descent.
    rise:trace(3.48,[
      [144,0,175,-60,292,-108],
      [384,-146,445,-177,445,-251],
      [445,-331,381,-378,310,-378],
      [236,-378,175,-327,175,-251],
      [175,-177,238,-146,328,-108],
      [449,-57,469,0,620,0]
    ]),
    // Skim the surface, roll down beneath a wave and rise through its spray.
    dive:trace(3.65,[
      [155,0,91,345,295,345],
      [387,345,451,280,451,196],
      [451,118,400,68,325,68],
      [251,68,201,119,201,188],
      [201,270,283,298,346,298],
      [520,298,476,0,626,0]
    ])
  };

  function touched(g,p){
    return !!paths[g?.kind]&&Math.hypot(p.x-g.x,p.y-g.y)<=112;
  }
  function start(g,p){
    const path=paths[g.kind];
    const dx=p.x-g.x,dy=p.y-g.y,lead=Math.hypot(dx,dy)/420;
    const grip=lead*.29;
    return {gate:g,kind:g.kind,x:g.x,y:g.y,face:1,elapsed:0,progress:0,
      dx,dy,ax:dx+p.vx*grip,ay:dy+p.vy*grip,lead,duration:lead+path.duration};
  }
  function step(f,dt){
    f.elapsed=Math.min(f.duration,f.elapsed+dt);
    if(f.elapsed<f.lead){
      // Inherit the incoming velocity, then leave the center pointing right.
      const u=f.elapsed/f.lead,k=1-u;
      return {x:k**3*f.dx+3*k*k*u*f.ax-330*k*u*u*f.lead,
        y:k**3*f.dy+3*k*k*u*f.ay};
    }
    const t=(f.elapsed-f.lead)/(f.duration-f.lead);
    f.progress=t-.19*Math.sin(2*Math.PI*t)/(2*Math.PI);
    return paths[f.kind].point(f.progress);
  }
  return {paths,touched,start,step};
})();
if(typeof module!=='undefined')module.exports=Figures;
