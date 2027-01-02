// Articulated riders in board-local metres. +X follows the nose, +Y points
// away from the snow, +Z points out of the rider's back before twisting.
function makeRider(size=540) {
  const canvas=document.createElement('canvas'),scaleFactor=size/360;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(size,size);
  const pixels=new Uint32Array(image.data.buffer),depth=new Float32Array(size*size);
  const {sin,cos,min,max,abs,floor,ceil,PI,sqrt}=Math,turn=2*PI;
  const add=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]];
  const scale=(p,k)=>[p[0]*k,p[1]*k,p[2]*k];
  const mix=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];
  const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
  const unit=p=>scale(p,1/(Math.hypot(...p)||1));
  const yaw=([x,y,z],a)=>[x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)];
  const pitch=([x,y,z],a)=>[x,y*cos(a)-z*sin(a),z*cos(a)+y*sin(a)];
  const roll=([x,y,z],a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z];
  const ink=0x0c1326,white=0xf4f7ff,metal=0x8298ad;
  const colors=Snow.riders.map(row=>row.slice(1).map(c=>parseInt(c.slice(1),16)));
  const bases=Snow.boards.map(b=>parseInt(b[2].slice(1),16));
  const pants=[0x22293f,0x53344f,0x152730,0x292433,0x24213e,0x191b29,0x22334a,0x23282b,0x28193c,0x212849];
  let project,night;
  function shade(color,k,rim) {
    // Amber key, cool skylight and a fine blue edge on backlit cloth.
    const r=(color>>16)*k+rim*.74;
    const g=((color>>8)&255)*(k*.96+.035)+rim;
    const b=(color&255)*(k*.79+.2)+rim*1.3+max(0,1-k)*17;
    return 0xff000000|(min(255,b)<<16)|(min(255,g)<<8)|min(255,r);
  }
  function triangle(a,b,c,color) {
    const x0=max(1,ceil(min(a[0],b[0],c[0]))),x1=min(size-2,floor(max(a[0],b[0],c[0])));
    const y0=max(1,ceil(min(a[1],b[1],c[1]))),y1=min(size-2,floor(max(a[1],b[1],c[1])));
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,det=ux*vy-uy*vx;
    if(abs(det)<.001)return;
    const inv=Math.sign(det)/sqrt(nx*nx+ny*ny+det*det);
    const light=(-ny*.81-nx*.49+det*.28)*inv;
    const k=light<-.36?.51:light<.16?.73+light*.18:.9+light*.31;
    const rim=max(0,.42-inv*det)*(night?138:79)+max(0,light-.61)*36;
    const rgba=shade(color,k*(night?.9:1),rim);
    const dx=vy/det,ex=-uy/det;
    for(let y=y0;y<=y1;y++) {
      let d=(x0-a[0])*dx-(y-a[1])*vx/det,e=(x0-a[0])*ex+(y-a[1])*ux/det;
      for(let x=x0,i=y*size+x0;x<=x1;x++,i++,d+=dx,e+=ex){
        if(d<-.0001||e<-.0001||d+e>1.0001)continue;
        const z=a[2]+uz*d+vz*e;
        if(z>depth[i]){pixels[i]=rgba;depth[i]=z}
      }
    }
  }
  function face(c,...pts) {
    const p=pts.map(project);
    for(let i=2;i<p.length;i++)triangle(p[0],p[i-1],p[i],c);
  }
  function loft(point,rows,n=10) {
    let prev;
    for(const [h,w,d,c,offset=0] of rows){
      const row=[];
      for(let i=0;i<n;i++){
        const a=i*turn/n;
        row.push(project(point(cos(a)*w,h,sin(a)*d+offset)));
      }
      if(prev)for(let i=0,j=n-1;i<n;j=i++){
        triangle(prev[j],row[j],row[i],c);
        triangle(prev[j],row[i],prev[i],c);
      }
      prev=row;
    }
  }
  function oval(p,w,h,d,c,rot=0){
    loft((x,y,z)=>add(p,yaw([x,y,z],rot)),[[-h,0,0],[-h*.72,.72*w,.72*d,c],[-h*.32,.96*w,.96*d,c],[.21*h,w,d,c],[.68*h,.75*w,.75*d,c],[h,0,0,c]]);
  }
  function sleeve(a,b,rows,n=10){
    const axis=unit(add(b,scale(a,-1)));
    const x=unit(cross(axis,abs(axis[2])<.85?[0,0,1]:[1,0,0])),z=cross(axis,x);
    loft((i,t,j)=>add(mix(a,b,t),add(scale(x,i),scale(z,j))),rows,n);
  }
  const pipe=(a,b,w,v,c,n=7)=>sleeve(a,b,[[0,0,0],[0,w,w,c],[1,v,v,c],[1,0,0,c]],n);
  function board(c,deck) {
    const shape=[[-.929,0,.096],[-.908,.087,.079],[-.854,.144,.05],[-.759,.16,.022],[-.466,.15,.014],
      [0,.14,.02],[.466,.15,.014],[.759,.16,.022],[.854,.144,.05],[.908,.087,.079],[.929,0,.096]];
    for(let i=1;i<shape.length;i++){
      const [x,w,h]=shape[i-1],[X,W,H]=shape[i];
      for(const s of [-1,1]){
        face(ink,[x,h,w*s],[X,H,W*s],[X,H-.025,W*s],[x,h-.025,w*s]);
        face(metal,[x,h-.024,w*s],[X,H-.024,W*s],[X,H-.031,W*s],[x,h-.031,w*s]);
        face((i===4||i===7)?ink:c,[x,h,0],[X,H,0],[X,H,W*s],[x,h,w*s]);
        face(i===2||i===9?white:c,[x,h-.031,0],[X,H-.031,0],[X,H-.031,W*s],[x,h-.031,w*s]);
      }
    }
    for(let i=-4;i<=4;i++){
      const x=i*.144,j=(deck+i)%3;
      face(j===1?white:ink,[x-.102,-.019,-.14],[x-.03,-.019,-.14],[x+.104,-.019,.14],[x+.069,-.019,.14]);
    }
    for(const s of [-1,1])for(let i=0;i<4;i++){
      const x=s*(.54+i*.06);
      face(i===0?white:c,[x,.024,-.15],[x+.037,.024,-.15],[x-.069,.024,.15],[x-.085,.024,.15]);
    }
    face(ink,[-.235,.025,.108],[.026,.025,-.121],[-.014,.025,.056],[.23,.025,-.09]);
  }
  return function draw(out,x,y,height,id,deck,pose){
    const [shell,trim,hair,skin]=colors[id],base=bases[deck],pant=pants[id];
    const {t,lean,air,rail,crash=0,squash=0,lip=0,speed=42,tumble=0,cut=0,celebrate=0}=pose;
    night=pose.night;
    const j=air?.trick,key=j?.key;
    const phase=j?j.t/j.len:0,angle=turn*(phase-.055*sin(turn*phase));
    const tuck=j?sin(PI*phase):0,side=j?.dir||1;
    // Hold contact in the middle of the pose, then release before touchdown.
    const target=Snow.tricks[key]?.[2],grip=target?min(1,tuck*1.47)**2:0;
    const [handSide,gx,gz]=target||[0,0,0];
    const shift=key==='shifty'?tuck*side:0,method=key==='method'?grip:0;
    const tweak=grip*handSide,tip=abs(gx)>.8?tweak:0;
    const reveal=key==='indy'?2.3*grip:key==='nose'?-.62*grip:tweak*.62;
    const twist=({spin:1,cork:2,misty:1,rodeo:1,seven:2}[key]||0)*angle*side+shift*1.49+reveal;
    const flip=({front:-1,back:1,cork:-1,rodeo:1,misty:-1}[key]||0)*angle;
    const barrel=key==='wildcat'?-angle:key==='lincoln'?angle:0;
    const bank=air?sin(PI*air.t/air.duration):0;
    const rot=rail?.09:(.91-lean*.47-.46*bank+.065*sin(t*3.7+id))*(1-cut)+cut*3.39;
    const weight=abs(lean),pace=min(1,speed/45);
    const load=.11*weight+.17*tuck+.16*squash+.05*lip+.062*pace+.075*grip;
    const style=cos(id*2.44),balance=sin(t*3.2+id)*.053;
    const hip=[-.146+lean*.074+.136*grip+.106*tip,.726+style*.016+.019*sin(t*8.5+id)-load,.082+.075*lean-.08*grip];
    const bodyYaw=-.155+style*.16+lean*.22-.28*bank-shift*1.9-tweak*.46;
    const bend=(-.377-.29*pace-.34*lean+balance)*(1-grip)*(1-.78*cut)-tip*.98-tweak*.14;
    const fold=(-.215-.23*tuck-.12*weight)*(1-grip)+Math.sign(gz)*.77*grip;
    const body=(x,y,z)=>add(hip,roll(pitch(yaw([x,y,z],bodyYaw),fold),bend));
    const head=body(.033,.741,-.089);
    const gaze=(-rot-1.115+.27*lean+.22*bank+balance-shift*1.43-tweak*.55)*(1-cut)-.49*cut;
    const hat=(x,y,z)=>add(head,yaw(pitch([x,y,z],-.045),gaze));
    project=p=>{
      let q=add(p,[0,-.78,0]);
      q=yaw(pitch(q,lean*.24),rot+twist);
      const cant=target?-.09*tweak-.72*tip-.57*method+(key==='indy'?.31*grip:0):(key==='misty'?-.94:.37)*tuck*side;
      q=roll(pitch(q,flip+.15*bank+.27*lip+method*1.09+tumble*.72),
        lean*.095+cant+crash*1.54+barrel+tumble);
      q=pitch(q,.315);
      return [size/2+q[0]*133*scaleFactor,size/2-q[1]*133*scaleFactor,q[2]*133*scaleFactor];
    };
    depth.fill(-999);pixels.fill(0);
    board(base,deck);
    for(const s of [-1,1]){
      const a=[s*.335,.13,.007],k=[s*(.34+.074*load)+.114,.451-.31*load,-.18-.25*load-.044*s];
      const thigh=add(hip,[s*.106,.002,0]);
      sleeve(thigh,k,[[-.1,0,0],[0,.129,.131,pant],[.24,.137,.134,pant],[.63,.12,.103,pant],
        [.79,.127,.108,pant],[.97,.106,.108,pant],[1.08,.078,.08,pant],[1.12,0,0,pant]]);
      sleeve(k,a,[[-.19,0,0],[-.09,.106,.099,pant],[.02,.12,.117,pant],[.12,.115,.109,pant],
        [.23,.127,.121,pant],[.26,.117,.116,ink],[.56,.112,.108,pant],[.68,.119,.119,pant],
        [.71,.108,.11,pant],[.81,.122,.112,pant],[.89,.117,.11,ink],[.95,0,0,ink]]);
      const pocket=mix(thigh,k,.55);
      const seam=add(pocket,[s*.114,0,.036]);
      pipe(add(seam,[0,-.055,-.04]),add(seam,[0,.069,.041]),.035,.044,ink);
      pipe(add(seam,[s*.029,.057,.009]),add(seam,[s*.03,.057,.058]),.008,.008,shell);
      const boot=(x,y,z)=>add([a[0],0,0],yaw([x,y,z],-s*.29));
      loft(boot,[[.023,0,0],[.026,.108,.166,ink,-.014],[.05,.107,.167,white,-.014],[.072,.103,.163,ink,-.014],
        [.118,.092,.144,ink,-.02],[.157,.093,.111,ink],[.202,.092,.105,metal],[.216,0,0,ink]]);
      for(const z of [-.096,.015])pipe(boot(-.095,.068,z),boot(.095,.068,z),.044,.04,ink);
      loft(boot,[[.045,.099,.037,ink,.111],[.096,.106,.046,base,.111],[.178,.088,.038,ink,.11],
        [.219,.068,.026,trim,.112],[.238,0,0,ink,.112]],8);
    }
    // Tailored shell with folded waist, vent, shoulder yoke and a raised hood.
    loft(body,[[-.127,0,0],[-.111,.223,.159,ink],[-.084,.239,.167,ink],[-.018,.255,.166,shell],
      [.002,.249,.166,shell],[.022,.235,.155,shell],[.055,.245,.165,shell],[.128,.206,.148,shell],
      [.242,.186,.145,shell],[.35,.211,.153,shell],[.462,.247,.16,shell],[.513,.248,.145,shell],
      [.549,.212,.122,ink],[.587,.104,.094,ink],[.594,0,0,ink]],16);
    for(const s of [-1,1]){
      face(ink,body(s*.218,-.076,.092),body(s*.226,.056,.074),body(s*.174,.32,.077),body(s*.152,.011,.134));
      face(white,body(s*.158,.17,.09),body(s*.17,.31,.099),body(s*.211,.411,.081));
      face(ink,body(s*.185,.47,.123),body(s*.19,.502,.109),body(0,.41,.163),body(0,.375,.165));
      pipe(body(s*.011,-.087,-.17),body(s*.011,.48,-.163),.007,.007,ink,4);
    }
    face(white,body(.096,.35,.166),body(-.081,.192,.155),body(.021,.196,.16));
    face(white,body(-.009,.23,.162),body(.071,.239,.162),body(-.092,.072,.161));
    for(let i=0;i<3;i++)pipe(body(-.112+.012*i,-.045,.162),body(.093+.015*i,-.045+.011*i,.17),.004,.004,i===0?ink:trim,4);
    loft(body,[[.386,0,0,ink,.145],[.45,.153,.086,trim,.137],[.521,.198,.137,trim,.104],
      [.58,.178,.153,trim,.064],[.593,.154,.149,ink,.065],[.554,0,0,ink,.08]],14);
    loft(body,[[.52,.123,.131],[.58,.142,.134,trim],[.649,.125,.117,ink],[.68,0,0,ink]]);
    for(const s of [-1,1]){
      const shoulder=body(s*.217,.471,0);
      const elbow=body(s*.455,.221+s*lean*.2+.209*s+.065*bank,.051-s*.102);
      const reach=body(s*.687,.105+s*lean*.22+.085*sin(t*5+s+id)+.27*bank+.311*s+.13*style,-.014-s*.11);
      const hold=s===handSide?grip:0;
      const out=add(reach,[s*.09*grip,.315*grip+.14*abs(shift),0]);
      const punch=celebrate*(s===1?1:.29);
      const hand=mix(mix(out,[gx,.058,gz],hold),body(s*.55,.992+.044*sin(t*10),-.09),punch);
      const middle=mix(shoulder,hand,.5);
      const arm=mix(mix(elbow,add(middle,[s*.133,.035,gz<0?-.175:.175]),hold),body(s*.466,.67,-.1),punch);
      sleeve(shoulder,arm,[[-.22,0,0],[-.13,.082,.082,shell],[.13,.108,.105,shell],[.3,.096,.099,shell],
        [.4,.101,.097,shell],[.47,.099,.096,white],[.52,.095,.093,ink],[.73,.091,.087,shell],
        [.89,.098,.092,shell],[1.05,.084,.087,shell],[1.1,0,0,shell]]);
      sleeve(arm,hand,[[-.13,0,0],[0,.087,.088,shell],[.29,.089,.087,shell],[.53,.077,.081,shell],[.62,.082,.085,shell],
        [.67,.075,.079,shell],[.7,.078,.08,trim],[.79,.072,.072,ink],[.9,.067,.07,ink],[1,0,0,ink]]);
      oval(arm,.088,.086,.088,shell);
      const glove=add(hand,scale(unit(add(hand,scale(arm,-1))),.074));
      sleeve(mix(arm,hand,.8),glove,[[0,.061,.065],[.5,.067,.071,ink],[.85,.055,.064,ink],[1.21,.04,.052,ink],[1.32,0,0,ink]],8);
      oval(add(hand,[.018*s,.031,-.045]),.032,.029,.05,ink);
      pipe(add(hand,[0,.026,.055]),add(glove,[0,.016,.053]),.019,.014,trim);
    }
    // Twin cloth tails carry the apparent wind and turn out of the carve.
    const flow=(u,r)=>add(body(0,.56,.184),[
      -u*(.28+.26*lean+.15*r+.042*sin(u*6+t*9)),
      u*(.093+.069*sin(t*12-u*7+r*1.8)),
      u*min(.69,.21+speed*.009)]);
    if(id===0||id===2||id===5)for(const r of [0,1])for(let i=0;i<9;i++){
      const u=i/9*(1-r*.26),a=flow(u,r),b=flow(u+(1-r*.26)/9,r);
      const edge=q=>add(q,[.017,-.049-.014*cos(t*9-u*4),.022]);
      face(i===7?white:trim,a,b,edge(b),edge(a));
    }
    loft(hat,[[-.155,0,0],[-.126,.067,.082,id===5?ink:skin,-.032],[-.04,.104,.117,id===5?ink:skin,-.016],
      [.075,.107,.115,skin],[.119,0,0,skin]],12);
    const cap=id===1?white:id===5?ink:hair;
    loft(hat,[[-.077,.115,.105,hair,.049],[.005,.142,.139,cap,.019],[.096,.133,.131,cap,.016],
      [.144,.106,.109,cap,.016],[.172,.062,.073,cap,.019],[.18,0,0,cap]],14);
    // Locks taper independently over the goggle strap, beanie and collar.
    for(let i=0;i<17;i++){
      const a=i*.343-1.03,dx=cos(a)*.105,dz=sin(a)*.109;
      const length=.079+.083*sin(i*17),fly=.048*sin(t*11+i);
      const start=hat(dx,.096,dz),mid=hat(dx*1.28-.012,-.019,dz*1.29+.032);
      const tip=hat(dx*1.54-.064+fly,-length,dz*1.52+.121+.075*sin(i*29));
      pipe(start,mid,.032,.036,hair,5);pipe(mid,tip,.036,.001,hair,5);
      if(id===1||id===4){
        const q=hat(dx*1.72-.179+fly,-length-.108,dz*1.51+.409+.03*cos(t*10+i));
        pipe(mid,q,.035,.005,hair,6);
      }
    }
    for(const s of [-1,1]){
      if(id===8)for(let n=0;n<4;n++){
        const start=hat(.035*s,.129,.07),mid=hat(s*(.067+n*.012),.2,.235);
        const tip=hat(s*(.11+n*.027),-.03+.068*sin(t*8+n),.45+n*.032);
        pipe(start,mid,.038,.031,hair,6);pipe(mid,tip,.031,.011,hair,6);
      }
      if(id===1)pipe(hat(s*.079,.122,0),hat(s*.113,.223,.012),.052,0,white,5);
      if(id===3)for(let i=0;i<5;i++)pipe(hat(s*.044,.121,i*.024),hat(s*(.15+i*.009),.068,.121+i*.038),.031,.021,hair);
    }
    loft(hat,[[.025,.152,.157],[.033,.154,.159,ink],[.066,.155,.16,trim],[.084,.153,.156,ink]],16);
    oval(hat(0,.017,-.12),.143,.075,.073,ink,gaze);
    oval(hat(0,.021,-.133),.135,.059,.069,id===0?0xff7821:trim,gaze);
    oval(hat(0,.032,-.142),.131,.038,.066,id===0?0xffb423:metal,gaze);
    pipe(hat(.07,.042,-.205),hat(.12,.034,-.169),.006,.007,white);
    pipe(hat(-.074,.052,-.166),hat(.052,.047,-.19),.003,.007,white);
    // Fine silhouette. Preserve the lighting on interior cloth folds.
    for(let i=size+1;i<depth.length-size-1;i++){
      if(depth[i]===-999)continue;
      const delta=depth[i]-min(depth[i+1],depth[i-1],depth[i+size],depth[i-size]);
      if(delta>32*scaleFactor)pixels[i]=0xff27150d;
    }
    ctx.putImageData(image,0,0);
    const w=height*360/209;
    out.drawImage(canvas,x-w/2,y-w*.78,w,w);
  };
}
