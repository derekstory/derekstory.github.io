// Small orthographic 3D renderer for the riders. A depth buffer keeps board grabs,
// clothing, hair and crossed limbs in order through multi-axis rotations.
function makeRider(size=360) {
  const canvas=document.createElement('canvas'),scaleFactor=size/360;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  const image=ctx.createImageData(size,size);
  const pixels=new Uint32Array(image.data.buffer),depth=new Float32Array(size*size);
  const {sin,cos,min,max,floor,ceil,PI}=Math,turn=2*PI;
  const add=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]];
  const scale=(p,k)=>[p[0]*k,p[1]*k,p[2]*k];
  const mix=(a,b,u)=>add(scale(a,1-u),scale(b,u));
  const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
  const unit=p=>scale(p,1/(Math.hypot(...p)||1));
  const yaw=([x,y,z],a)=>[x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)];
  const pitch=([x,y,z],a)=>[x,y*cos(a)-z*sin(a),z*cos(a)+y*sin(a)];
  const roll=([x,y,z],a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z];
  const ink=0x0a1230,white=0xf8ffff,pants=0x242e56;
  function rgb(c,k) {
    const b=min(255,(c&255)*k+(k<1?15:0));
    return 0xff000000|(b<<16)|(min(255,((c>>8)&255)*k)<<8)|min(255,(c>>16)*k);
  }
  function triangle(a,b,c,color) {
    const x0=max(1,ceil(min(a[0],b[0],c[0]))),x1=min(size-2,floor(max(a[0],b[0],c[0])));
    const y0=max(1,ceil(min(a[1],b[1],c[1]))),y1=min(size-2,floor(max(a[1],b[1],c[1])));
    const u=add(b,scale(a,-1)),v=add(c,scale(a,-1));
    const normal=cross(u,v),det=normal[2];
    if(Math.abs(det)<.001)return;
    const light=(-normal[1]*.86-normal[0]*.42+normal[2]*.25)*Math.sign(det)/Math.hypot(...normal);
    const rgba=rgb(color,light<-.47?.52:light<.13?.77:light<.65?1:1.23);
    const dx=v[1]/det,ex=-u[1]/det;
    for(let y=y0;y<=y1;y++) {
      let d=(x0-a[0])*dx-(y-a[1])*v[0]/det,e=(x0-a[0])*ex+(y-a[1])*u[0]/det;
      for(let x=x0,i=y*size+x0;x<=x1;x++,i++,d+=dx,e+=ex){
        if(d<-.0001||e<-.0001||d+e>1.0001)continue;
        const z=a[2]+u[2]*d+v[2]*e;
        if(z>depth[i]){pixels[i]=rgba;depth[i]=z}
      }
    }
  }
  let project;
  function face(c,...pts) {
    const p=pts.map(project);
    for(let i=2;i<p.length;i++)triangle(p[0],p[i-1],p[i],c);
  }
  // Extrude an arbitrary profile of rings along a local frame.
  function loft(point,rows,n=10) {
    let prev;
    for(const [h,w,d,c] of rows){
      const row=[];
      for(let i=0;i<n;i++)row.push(project(point(cos(i*turn/n)*w,h,sin(i*turn/n)*d)));
      if(prev)for(let i=0,j=n-1;i<n;j=i++){
        triangle(prev[j],row[j],row[i],c);
        triangle(prev[j],row[i],prev[i],c);
      }
      prev=row;
    }
  }
  function oval(p,w,h,d,c,rot=0){
    loft((x,y,z)=>add(p,yaw([x,y,z],rot)),[[-h,0,0],[-h*.55,.88*w,.88*d,c],[.18*h,w,d,c],[.75*h,.79*w,.79*d,c],[h,0,0,c]]);
  }
  function pipe(a,b,w,v,c,n=8){
    const axis=unit(add(b,scale(a,-1)));
    const x=unit(cross(axis,Math.abs(axis[2])<.85?[0,0,1]:[1,0,0])),z=cross(axis,x);
    loft((i,t,j)=>add(mix(a,b,t),add(scale(x,i),scale(z,j))),[[0,0,0],[0,w,w,c],[1,v,v,c],[1,0,0,c]],n);
  }
  function board(c) {
    const shape=[[-1.09,.08,.145],[-1.04,.17,.105],[-.89,.197,.036],[-.45,.169,.021],[.45,.169,.021],[.89,.197,.036],[1.04,.17,.105],[1.09,.08,.145]];
    for(let i=1;i<shape.length;i++){
      const [x,w,h]=shape[i-1],[X,W,H]=shape[i];
      for(const s of [-1,1]){
        face(ink,[x,h,w*s],[X,H,W*s],[X,H-.055,W*s],[x,h-.055,w*s]);
        face(i===3||i===5?ink:c,[x,h,0],[X,H,0],[X,H,W*s],[x,h,w*s]);
        face(c,[x,h-.055,0],[X,H-.055,0],[X,H-.055,W*s],[x,h-.055,w*s]);
      }
    }
    for(let i=-3;i<=3;i++){
      let x=i*.2;
      face(ink,[x-.11,-.05,-.16],[x+.01,-.05,-.16],[x+.11,-.05,.16],[x-.01,-.05,.16]);
    }
    face(c,[-.43,.026,0],[.14,.026,-.155],[.02,.026,-.01],[.42,.026,0],[-.12,.026,.15],[0,.026,.01]);
  }
  return function draw(out,x,y,height,id,deck,pose){
    const [shell,trim,hair,skin]=Snow.riders[id].slice(1).map(c=>parseInt(c.slice(1),16));
    const base=parseInt(Snow.boards[deck][2].slice(1),16);
    const {t,lean,air,rail,crash=0,squash=0}=pose;
    const j=air?.trick;
    const phase=j?j.t/j.len:0,angle=turn*(phase-.035*sin(turn*phase));
    const tuck=j?sin(PI*phase):0,side=j?.dir||1;
    const twist=j?({spin:1,cork:2,misty:1,rodeo:1}[j.key]||0)*angle*side:0;
    const flip=j?({front:-1,back:1,cork:-1,rodeo:1,misty:-1}[j.key]||0)*angle:0;
    const bank=(air?.t||0)>0?sin(PI*air.t/air.duration):0;
    const slope=-.06-lean*.12;
    const rot=rail?.14:1.06-lean*.46-.42*bank;
    const balance=sin(t*5)*.032;
    const knee=.67+.022*sin(t*9)-.09*Math.abs(lean)-.15*tuck-.16*squash;
    const hip=[-.08,knee,.09];
    const bodyYaw=-.49+lean*.22;
    const body=(x,y,z)=>add(hip,roll(pitch(yaw([x,y,z],bodyYaw),-.35-.25*tuck),-.14-.39*lean+balance));
    const head=body(.035,.773,-.017);
    const hat=(x,y,z)=>add(head,yaw([x,y,z],-rot-.16+lean*.21));
    project=p=>{
      let q=add(p,[0,-.76,0]);
      q=yaw(roll(q,rail?0:slope),rot+twist);
      q=roll(pitch(q,flip+.17*bank),lean*.08+(j?.key==="misty"?-.94:.37)*tuck*side+crash*1.5);
      q=pitch(q,.24);
      return [size/2+q[0]*133*scaleFactor,size/2-q[1]*133*scaleFactor,q[2]*133*scaleFactor];
    };
    depth.fill(-999);pixels.fill(0);
    board(base);
    for(const s of [-1,1]){
      const ankle=[s*.387,.19,0],k=[s*.412,knee*.58+.127,-.208-.085*tuck];
      const thigh=add(hip,[s*.135,0,0]);
      pipe(thigh,k,.181,.147,pants);
      oval(k,.158,.135,.15,pants);
      pipe(k,ankle,.145,.164,pants);
      pipe(mix(ankle,k,.17),mix(ankle,k,.32),.172,.165,shell);
      oval([ankle[0],.122,-.036],.125,.122,.206,ink,-s*.21);
      pipe([ankle[0],.16,.126],[ankle[0],.135,-.151],.085,.084,white);
      pipe([ankle[0],.19,.12],[ankle[0],.169,-.14],.058,.06,ink);
    }
    loft(body,[[-.11,0,0],[-.105,.26,.204,ink],[-.06,.29,.223,ink],[.021,.29,.226,shell],
      [.071,.278,.224,white],[.21,.26,.203,shell],[.44,.288,.202,shell],[.52,.242,.169,ink],[.53,0,0,shell]],12);
    // Jagged bolt patch across the back of the jacket.
    face(trim,body(.08,.426,.21),body(-.13,.226,.23),body(.028,.226,.23));
    face(trim,body(-.025,.277,.23),body(.119,.277,.219),body(-.08,.102,.243));
    oval(body(0,.54,.072),.31,.147,.269,trim,bodyYaw);
    oval(body(0,.595,.032),.237,.118,.215,ink);
    for(const s of [-1,1]){
      const arm=body(s*.24,.437,0),elbow=body(s*.484,.257+s*lean*.148,-.035);
      const reach=body(s*.72,.193+s*lean*.23+.07*sin(t*6+s)+.16*bank,-.181);
      const hand=mix(reach,[s*.679,.081,-.158],s===side?tuck:0);
      oval(arm,.145,.142,.144,shell);
      pipe(arm,elbow,.141,.108,shell);
      pipe(mix(arm,elbow,.44),mix(arm,elbow,.64),.137,.13,white);
      oval(elbow,.116,.114,.116,shell);
      pipe(elbow,hand,.119,.083,shell);
      pipe(mix(elbow,hand,.63),mix(elbow,hand,.87),.106,.095,ink);
      oval(hand,.094,.107,.106,ink);
      oval(add(hand,[.025*s,.034,.038]),.069,.068,.083,trim);
    }
    // Scarf trails in the direction of travel.
    let prev=body(-.11,.56,.26);
    for(let i=1;i<=7;i++){
      const q=i/7,tip=body(-.11-q*(.55+lean*.5),.56+q*(.094+.108*sin(t*12-q*5)),.26+.415*q);
      face(trim,prev,tip,add(tip,[0,-.097,0]),add(prev,[0,-.097,0]));
      prev=tip;
    }
    oval(head,.207,.222,.203,id===5?ink:skin);
    const cap=id===1?white:id===5?ink:hair;
    oval(hat(0,.065,.03),.237,.218,.236,cap);
    for(let i=0;i<11;i++){
      const p=i*.48-.7,dx=cos(p)*.184,dz=sin(p)*.169;
      pipe(hat(dx,.122,dz),hat(dx*1.34-.073,-.127+.043*sin(i*12+t*4),dz*1.33+.096),.08,.004,hair,5);
    }
    for(const s of [-1,1]){
      if(id===1)pipe(hat(s*.138,.185,0),hat(s*.19,.356,.026),.089,0,white,5);
      if(id===4||id===1)pipe(hat(s*.165,.04,.09),hat(s*.323,-.231,.49+.067*sin(t*8+s)),.082,.036,hair);
      if(id===3)for(let i=0;i<4;i++)pipe(hat(s*.122,.183,i*.05),hat(s*(.18+i*.02),.09,.23+i*.045),.058,.034,shell);
    }
    loft(hat,[[.022,.251,.253],[.054,.254,.258,ink],[.107,.254,.256,trim],[.123,.247,.25,ink]]);
    oval(hat(0,.011,-.149),.226,.112,.129,ink,-rot);
    oval(hat(0,.021,-.174),.208,.085,.122,id===0?0xff6b11:trim,-rot);
    pipe(hat(-.11,.059,-.275),hat(.05,.062,-.302),.009,.014,white);
    // Ink contour and depth creases.
    for(let i=size+1;i<depth.length-size-1;i++){
      if(depth[i]===-999)continue;
      const delta=depth[i]-min(depth[i+1],depth[i-1],depth[i+size],depth[i-size]);
      if(delta>25*scaleFactor)pixels[i]=0xff2b1006;
    }
    ctx.putImageData(image,0,0);
    const w=height*360/210;
    out.drawImage(canvas,x-w/2,y-w*.78,w,w);
  };
}
