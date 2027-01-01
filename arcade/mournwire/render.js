// Mournwire's WebGL renderer. Geometry uses the simulation's four-metre grid.
// A reflected second view supplies the rippling surface of the flood.
const Lantern = (() => {
  const vertex=`#version 300 es
    precision highp float;
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 color;
    layout(location=2) in vec3 uv;
    uniform vec3 eye;
    uniform vec4 view;
    uniform vec2 scale;
    uniform float mirror;
    out vec3 pos, paint, tex;
    void main(){
      pos=position; paint=color; tex=uv;
      vec3 p=position;
      p.y*=mirror;
      p-=eye;
      float x=dot(p.xz,view.yx);
      float z=dot(p.xz,vec2(view.x,-view.y));
      float y=p.y*view.w-z*view.z;
      z=z*view.w+p.y*view.z;
      gl_Position=vec4(x*scale.x,y*scale.y,1.001*z-.036,z);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec3 pos,paint,tex;
    uniform vec3 eye,fog,accent,front;
    uniform vec3 lightPos[10],lightCol[10];
    uniform vec2 resolution;
    uniform float clock,mirror,lamplight,darkness,exposure,shock;
    uniform sampler2D wall,glass,vista,reflection,grain,booth,dial,bank;
    uniform sampler2D ear,doll,hound,moth,diver,mother;
    out vec4 pixel;
    vec4 sampleArt(int t,vec2 uv){
      if(t==1)return texture(wall,uv);
      if(t==2)return texture(glass,uv);
      if(t==3)return texture(vista,uv);
      if(t==8)return texture(booth,uv);
      if(t==9)return texture(dial,uv);
      if(t==16)return texture(bank,uv);
      if(t==10)return texture(ear,uv);
      if(t==11)return texture(doll,uv);
      if(t==12)return texture(hound,uv);
      if(t==13)return texture(moth,uv);
      if(t==14)return texture(diver,uv);
      return texture(mother,uv);
    }
    void main(){
      int type=int(tex.z+.5);
      vec2 uv=tex.xy;
      vec3 ray=pos-eye;
      float d=length(ray);
      vec3 dir=ray/max(.001,d);
      float fogLevel=1.-exp(-.044*d*d);
      vec3 mist=fog*(.39+.59*smoothstep(-.6,1.8,pos.y));
      float alpha=1.;
      vec3 rgb=paint;
      float noise=texture(grain,(gl_FragCoord.xy+clock*vec2(331.,197.))/256.).r;
      float grit=texture(grain,vec2(pos.x+pos.z,pos.y-pos.z)*.41).r;
      if(type==3){
        vec3 sky=sampleArt(3,uv).rgb;
        rgb=sky*paint*darkness+fog*.11;
      }else if(type==6||type==7){
        float r=length(uv-.5)*2.;
        if(r>1.)discard;
        alpha=type==6?pow(1.-r,3.):(1.-smoothstep(.2,1.,r));
        rgb*=1.-fogLevel*.83;
      }else{
        if(type==1||type==2||type>=8){
          vec4 art=sampleArt(type,uv);
          if(art.a<.52)discard;
          rgb*=art.rgb;
        }
        vec3 norm=normalize(cross(dFdx(pos),dFdy(pos)));
        if(dot(norm,dir)>0.)norm=-norm;
        float beam=smoothstep(.74,.99,dot(dir,front));
        float lamp=(.32+beam*1.7)*lamplight/(1.+d*d*1.1);
        vec3 lights=darkness*(vec3(.14,.14,.19)+fog*.26+vec3(.105)*abs(norm.x))+
          vec3(.57,.84,.89)*lamp;
        vec3 glint=vec3(0.);
        for(int i=0;i<10;i++){
          vec3 delta=lightPos[i]-pos;
          float r2=dot(delta,delta);
          vec3 l=delta*inversesqrt(.001+r2);
          float spread=max(0.,1.-r2*.12)/(1.+r2*4.);
          vec3 light=lightCol[i]*spread;
          lights+=light*(.25+max(dot(norm,l),0.));
          glint+=light*pow(max(dot(norm,normalize(l-dir)),0.),26.)*.65;
        }
        if(type==4){
          vec2 st=pos.xz*4.;
          vec2 f=abs(fract(st)-.5);
          float tile=smoothstep(.47,.499,max(f.x,f.y));
          float check=mod(floor(st.x)+floor(st.y),2.);
          float seam=(1.-smoothstep(.0,.013,abs(max(f.x,f.y)-.42)));
          float ripple=texture(grain,st*vec2(.002,.023)+clock*.007).r-.5;
          vec2 ofs=vec2(.009,.028)*(ripple+.32*sin(st.y*12.+clock*2.+st.x*3.));
          vec3 refl=texture(reflection,gl_FragCoord.xy/resolution+ofs).rgb;
          rgb=(paint*(.65+.48*check)+accent*seam*.09)*lights*(1.-tile*.72)
              +refl*(.32+.37*pow(1.-abs(dir.y),3.))*(1.-.3*tile)+glint;
          rgb+=shock*vec3(.65,.05,.01)*(.2+tile+.3*sin(30.*length(ray)+clock*6.));
          fogLevel*=.65;
        }else if(type==5){
          rgb*=.94+.06*sin(clock*6.+pos.y*3.);
        }else if(type==2){
          rgb*=darkness*(.76+grit*.28);
        }else if(type==8||type==9){
          rgb*=min(1.1,.72+.22*lights.g);
        }else if(type==16){
          rgb*=min(vec3(1.5),lights+.25*darkness);
        }else if(type>=10){
          rgb*=vec3(.87)+lights*.35;
          fogLevel*=.72;
        }else{
          rgb=rgb*lights*(.77+.35*grit)+glint*.46;
          rgb*=.69+.31*smoothstep(0.,.13,pos.y);
        }
        rgb=mix(rgb,mist*darkness,fogLevel);
      }
      rgb=rgb*exposure+(noise-.5)*.023;
      pixel=vec4(rgb,alpha);
    }`;
  const rgb=hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const mul=(c,k)=>c.map(v=>v*k);
  const brass=rgb('ba7941'),black=rgb('191524'),ivory=rgb('ffdc96'),cyan=rgb('42ffec'),
        iron=rgb('354354'),red=rgb('ff2920'),gold=rgb('ffb436'),purple=rgb('ef70ff');
  const tau=Math.PI*2, sin=Math.sin,cos=Math.cos;
  const art=['wall','window','harbor','orchard','furnace','abyss','choir','ear','doll','hound','moth','diver','mother'];
  const ghosts=art.slice(7);
  const details=['booth','dial','bank'];
  class Mesh {
    constructor(){this.v=[]}
    quad(a,b,c,d,t,col,u=1,v=1) {
      const p=this.v;
      p.push(...a,...col,0,0,t,...b,...col,u,0,t,...c,...col,u,v,t,
             ...c,...col,u,v,t,...d,...col,0,v,t,...a,...col,0,0,t);
    }
    panel(x,y,z,w,h,a,t,col){
      const dx=cos(a)*w/2,dz=sin(a)*w/2;
      this.quad([x-dx,y+h,z-dz],[x+dx,y+h,z+dz],[x+dx,y,z+dz],[x-dx,y,z-dz],t,col);
    }
    post(x,y,z,r,h,col,t=0,sides=6,top=r){
      for(let i=0;i<sides;i++){
        const a=tau*i/sides,b=tau*(i+1)/sides;
        this.quad([x+top*cos(a),y+h,z+top*sin(a)],[x+top*cos(b),y+h,z+top*sin(b)],
          [x+r*cos(b),y,z+r*sin(b)],[x+r*cos(a),y,z+r*sin(a)],t,col);
      }
    }
    // A crossed pair of ribbons holds a wire's profile from all angles.
    wire(a,b,r,col,t=0){
      const [x,y,z]=a,[X,Y,Z]=b;
      this.quad([x,y+r,z],[X,Y+r,Z],[X,Y-r,Z],[x,y-r,z],t,col);
      const dx=Math.abs(x-X)>Math.abs(z-Z)?0:r,dz=dx?0:r;
      this.quad([x-dx,y,z-dz],[X-dx,Y,Z-dz],[X+dx,Y,Z+dz],[x+dx,y,z+dz],t,col);
    }
    ring(x,y,z,r,col,t=5,thick=.01,sides=24){
      for(let i=0;i<sides;i++){
        const a=tau*i/sides,b=tau*(i+1)/sides;
        const pt=(a,k)=>[x+cos(a)*k,y,z+sin(a)*k];
        this.quad(pt(a,r),pt(b,r),pt(b,r-thick),pt(a,r-thick),t,col);
      }
    }
  }
  function build(g) {
    const m=g.map,base=new Mesh(),lights=[],rand=Exchange.random(g.index+8264);
    const accent=rgb(g.place[3]),style=g.place[4],n=m.n;
    const lofty=['chapel','spire','arcade'].includes(style),woods=style==='grove',factory=['pipes','foundry','works'].includes(style);
    const ceiling=lofty?2.8:factory?1.7:2.2;
    const walls=mul(rgb(g.place[2]),1.6).map(v=>v+.57);
    const glow=(x,y,z,col,size=.55)=>lights.push({x,y,z,col,size});
    function light(x,y,z){
      base.post(x,y-.04,z,.045,.04,brass);
      base.post(x,y,z,.029,.17,ivory,5);
      base.post(x,y+.17,z,.044,.06,brass,0,6,.008);
      glow(x,y+.07,z,accent);
    }
    function column(x,z,h) {
      base.post(x,0,z,.09,h,woods?black:iron,0,8,.061);
      for(let y of [.02,.17,h-.13,h-.05])base.post(x,y,z,.104,.032,brass,0,8);
      for(let j=0;j<4;j++)base.post(x+cos(j*1.57)*.071,.19,z+sin(j*1.57)*.071,.009,h-.32,brass,0,4);
      if(woods){
        for(let k=0;k<6;k++){
          const end=[x+rand()*1.5-.75,h+rand()*.55,z+rand()*1.5-.75];
          base.wire([x,h*.5,z],end,.043,black);
          base.wire(end,[end[0],h*.69,end[2]],.005,black);
          base.post(end[0],h*.69,end[2],.035,.09,rand()>.5?gold:red,5,5,.01);
        }
      }
    }
    // Cross the visible halls with pointed arches and slack communications lines.
    function arch(x,z,axis,height) {
      const pos=(u,v,w=0)=>axis?[x+w,v,z+u]:[x+u,v,z+w];
      for(let j=0;j<10;j++){
        const point=(t,r)=>pos(cos(t)*r,height+sin(t)*r*1.4);
        const a=Math.PI*j/10,b=Math.PI*(j+1)/10;
        base.quad(point(a,.48),point(b,.48),point(b,.54),point(a,.54),0,brass);
        base.wire(point(a,.455),point(b,.455),.008,accent,5);
      }
    }
    const corners=new Set();
    for(const i of m.open){
      const {x,z}=m.center(i),ix=Math.floor(x),iz=Math.floor(z);
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2,X=Math.round(sin(a)),Z=-Math.round(cos(a));
        if(m.cells[i+X+Z*n])continue;
        const cx=x+X*.5,cz=z+Z*.5;
        const outside=cx===1||cz===1||cx===n-1||cz===n-1;
        const fence=outside||style==='piers'&&rand()<.38;
        const stained=!fence&&rand()<(lofty?.37:.13);
        const h=fence?.23:stained?1.69:factory?1.18:1.03;
        const panel=!fence&&!stained&&((!factory&&(i+j+g.index)%3===0)||style==='works');
        base.panel(cx,0,cz,1,h,a,stained?2:panel?16:1,stained?[.94,.82,.74]:panel?[1.05,1,1]:walls);
        for(const y of [.04,h-.025]){
          base.wire([cx-cos(a)*.5,y,cz-sin(a)*.5],[cx+cos(a)*.5,y,cz+sin(a)*.5],.016,brass);
        }
        if(fence){
          for(let k=-3;k<=3;k++)base.post(cx+cos(a)*k/7,.2,cz+sin(a)*k/7,.008,.17,brass,0,4);
          base.wire([cx-cos(a)*.5,.37,cz-sin(a)*.5],[cx+cos(a)*.5,.37,cz+sin(a)*.5],.012,brass);
        }else if(factory&&!stained){
          for(let k=-1;k<=1;k++){
            const px=cx+cos(a)*k*.14-X*.042,pz=cz+sin(a)*k*.14-Z*.042;
            base.post(px,0,pz,.05,ceiling+.6,k?brass:iron,0,6);
            base.post(px,.39,pz,.059,.033,accent,5);
          }
        }else if(!stained&&!panel&&rand()<.32){
          for(let row=0;row<3;row++)for(let k=-3;k<=3;k++)
            base.panel(cx+cos(a)*k*.10-X*.006,.24+row*.07,cz+sin(a)*k*.10-Z*.006,.033,.016,a,5,rand()>.35?accent:iron);
        }
        if(rand()<.25)light(cx-X*.065,.53,cz-Z*.065);
        for(let k of [-.5,.5]){
          const xx=Math.round(cx+cos(a)*k),zz=Math.round(cz+sin(a)*k),key=xx+zz*n;
          if(corners.has(key))continue;
          corners.add(key);
          if(rand()<.51||fence)column(xx,zz,ceiling*(.75+rand()*.6));
          else base.post(xx,0,zz,.062,1.65,brass,0,5,.038);
        }
      }
      if(ix%3===1&&iz%3===1){
        if(lofty){
          const y=1.81+rand()*.51;
          base.post(x,y,z,.011,1.5,black);
          base.post(x,y-.21,z,.095,.23,brass,0,8,.009);
          for(let j=0;j<8;j++){
            const dx=sin(j*tau/8),dz=cos(j*tau/8);
            base.wire([x,y-.17,z],[x+.24*dx,y-.31,z+.24*dz],.014,brass);
            base.post(x+.24*dx,y-.31,z+.24*dz,.018,.096,ivory,5,4,.006);
          }
          base.ring(x,y-.305,z,.251,brass,0,.023,8);
          glow(x,y-.25,z,accent,.89);
        }
        const height=ceiling*.72+rand()*.5;
        // Wires wind overhead between towers. A low arc frames the entry.
        for(let k=0;k<5;k++){
          let prev;
          const sag=.18+rand()*.64;
          for(let j=0;j<=9;j++){
            const t=j/9,pt=[x+(k%2?t*3:k*.05),height+.55-sag*sin(t*Math.PI),z+(k%2?k*.03:t*3)];
            if(prev)base.wire(prev,pt,k===0?.026:.012,k===3?brass:black);
            prev=pt;
          }
        }
        if(factory||style==='ward'){
          base.wire([x,height,z],[x,.97,z],.008,black);
          base.post(x,.82,z,.11,.16,brass,0,8,.03);
          base.post(x,.8,z,.075,.025,accent,5);
          glow(x,.8,z,accent,.78);
        }
      }
      if((ix+iz)%3===0&&m.cells[i+n]&&(lofty||style==='ward')&&(ix!==(m.n>>1)||iz<m.n-6)){
        arch(x,z+.5,false,1.05);
        for(let offset of [-.5,.5]){
          base.post(x+offset,0,z+.5,.038,1.07,brass,0,6);
          base.post(x+offset,1.02,z+.5,.063,.04,accent,5,6);
        }
      }
      if(style==='piers'&&ix%4===0&&iz%3===0){
        base.post(x,.95,z,.018,1.55,brass);
        base.panel(x+.21,1.31,z,.39,.84,0,1,[1.6,.22,.21]);
      }
    }
    const start=m.center(m.start);
    for(let k=1;m.entryWidth&&k<m.depth;k+=2){
      for(let s of [-1,1]){
        column(start.x+s*1.47,start.z-k+.5,ceiling+.6);
        light(start.x+s*1.32,.59,start.z-k+.5);
      }
      // The whole three-bay entrance span.
      for(let j=0;j<16;j++){
        const v=(t,r)=>[start.x+cos(t)*r,1.08+sin(t)*r,start.z-k+.5];
        const a=Math.PI*j/16,b=Math.PI*(j+1)/16;
        base.quad(v(a,1.44),v(b,1.44),v(b,1.56),v(a,1.56),0,brass);
        base.wire(v(a,1.412),v(b,1.412),.008,accent,5);
      }
    }
    return {base,lights};
  }
  function objects(g,time,solid,glow,lights) {
    const m=g.map,p=g.p;
    const near=i=>Exchange.dist(p,m.center(i))<7;
    const shine=(x,y,z,col,size,power=1)=>{
      lights.push({x,y,z,col:mul(col,power),size});
      glow.panel(x,y-size/2,z,size,size,p.yaw,6,col);
    };
    for(const i of m.booths){
      if(!near(i))continue;
      const {x,z}=m.fixture(i);
      solid.post(x,0,z,.197,.046,brass,0,8);
      solid.post(x,.046,z,.173,.54,[1.28,1.14,1],8,8);
      solid.post(x,.57,z,.202,.12,[1,.75,.63],1,8,.074);
      solid.post(x,.555,z,.18,.02,brass,0,8,.205);
      solid.post(x,.047,z,.183,.012,brass,0,8,.181);
      solid.post(x,.69,z,.068,.17,brass,0,8,0);
      for(let k=0;k<8;k++){
        const a=tau*k/8,dx=.173*cos(a),dz=.173*sin(a);
        solid.post(x+dx,.04,z+dz,.016,.56,black,0,4);
        solid.post(x+dx,.52,z+dz,.018,.075,brass,0,4);
        solid.post(x+dx*1.1,.14,z+dz*1.1,.004,.34,ivory,5,4);
      }
      solid.ring(x,.016,z,.24,red,5,.009,12);

      shine(x,.83,z,red,.82,2);
    }
    for(const i of m.pools)if(near(i)){
      const {x,z}=m.center(i);
      solid.ring(x,.011,z,.43,cyan,5,.022,16);
      shine(x,.07,z,cyan,.8);
    }
    for(const [idx,i] of [...m.relays,m.voice,m.lift].entries()){
      if(!near(i))continue;
      const {x,z}=m.fixture(i),lift=i===m.lift,voice=i===m.voice;
      const active=lift?Exchange.ready(g):voice?!Exchange.hasVoice(g):idx===g.step;
      const c=!active?iron:voice?purple:lift?cyan:gold;
      if(lift){
        solid.post(x,0,z,.239,.88,active?[.52,1,1.24]:[.27,.41,.54],1,8);
        for(let j=0;j<8;j++){
          const a=tau*j/8;
          solid.post(x+cos(a)*.25,0,z+sin(a)*.25,.013,.9,c,5,4);
        }
        solid.post(x,.88,z,.26,.09,brass,0,8,.05);
        solid.post(x,.94,z,.05,2,c,5,6);
        solid.panel(x,.58,z,.21,.26,p.yaw,2,[1,1,1]);
      }else{
        solid.post(x,0,z,.141,.074,brass,0,8,.096);
        solid.post(x,.072,z,.083,.224,[1,.8,.7],1,8,.068);
        solid.post(x,.26,z,.073,.067,brass,0,8,.132);
        solid.post(x,.32,z,.118,.037,c,5,8);
        solid.post(x,.35,z,.12,.08,black,0,8,.084);
        solid.post(x,.426,z,.078,.008,brass);
        // Receiver, curved mouthpieces and coil.
        const angle=Exchange.heading(p,{x,z}),s=sin(angle),u=cos(angle);
        const face=(k,v)=>[x+u*k-s*(.121-v*.04),.316+v*.114,z+s*k+u*(.121-v*.04)];
        solid.quad(face(-.061,1),face(.061,1),face(.061,0),face(-.061,0),9,[1,1,1]);
        const foot=(k,v)=>[x+u*k-s*(.103-v*.03),.263+v*.062,z+s*k+u*(.103-v*.03)];
        solid.quad(foot(-.052,1),foot(.052,1),foot(.052,0),foot(-.052,0),1,[.54,.43,.28]);
        const pt=(k,y)=>[x+u*k,y,z+s*k];
        solid.wire(pt(-.096,.493),pt(.096,.493),.018,mul(c,.78),0);
        solid.wire(pt(-.081,.508),pt(.081,.508),.003,c,5);
        for(let k of [-.096,.096]){
          solid.post(x+u*k,.435,z+s*k,.044,.071,mul(c,.9),0,12,.025);
          solid.post(x+u*k,.435,z+s*k,.045,.012,brass,0,12);
          solid.post(x+u*k,.454,z+s*k,.042,.005,c,5,12);
        }
        solid.wire(pt(-.11,.47),pt(-.14,.19),.007,black);
        solid.wire(pt(-.14,.19),pt(0,.3),.007,black);
      }
      if(active){
        const y=(lift?1.04:.72)+sin(time*2.8)*.034;
        const point=(u,v)=>[x+cos(p.yaw)*u,y+v,z+sin(p.yaw)*u];
        for(let k=0;k<4;k++)solid.wire(point(cos(k*Math.PI/2)*.075,sin(k*Math.PI/2)*.104),
          point(cos((k+1)*Math.PI/2)*.075,sin((k+1)*Math.PI/2)*.104),.01,c,5);
        solid.ring(x,.013,z,.27+sin(time*2)*.03,c);
        shine(x,y,z,c,.69,1.6);
        shine(x,.16,z,c,.45,1.4);
      }
    }
    if(g.lure){
      const {x,z}=g.lure;
      solid.ring(x,.035,z,.12+(time%1)*.58,cyan);
      shine(x,.27,z,cyan,.87,2);
    }
    for(const e of g.enemies){
      const {x,z,kind}=e;
      const id=ghosts.indexOf(kind);
      if(e.flare){
        const f=e.flare;
        solid.ring(f.x,.032,f.z,.36,red,5,.036);
        for(let j=0;j<8;j++)solid.wire([f.x+sin(j)*.24,.02,f.z+cos(j)*.24],[f.x+sin(j+time)*.2,.56+sin(time*9+j)*.27,f.z+cos(j)*.24],.012,red,5);
        shine(f.x,.34,f.z,red,1.3,3);
      }
      if(Exchange.dist(e,p)>8)continue;
      const bob=sin(time*(e.lock?10:4)+id)*.015;
      const h=[.68,.69,.375,.77,.68,.96][id],w=h*[.667,.667,.95,.665,.665,.665][id];
      const a=Exchange.heading(p,e);
      const y=(id===1||id===3||id===5?.11:.022)+bob;
      solid.panel(x,y,z,w,h,a,10+id,[1,1,1]);
      const c=e.seen&&id===1?cyan:e.wind>0?ivory:red;
      lights.push({x,y:y+.19,z,col:mul(c,2),size:.6});
      glow.panel(x,y,z,.9,.9,a,6,mul(c,.38));
      if(e.wind>0)for(let j=1;j<8;j++)solid.ring(x+e.dx*j*.5,.01,z+e.dz*j*.5,.065,red,5,.03,6);
      // Wires dragging across the surface form a wake behind each ghost.
      for(let j=0;j<6;j++){
        const b=j*1.047+sin(time+j)*.33;
        const mid=[x+sin(b)*.17,y*.5+.035,z+cos(b)*.17];
        solid.wire([x,y+.14,z],mid,.008,black);
        solid.wire(mid,[x+sin(b+.4)*.31,.014,z+cos(b+.4)*.31],.005,j===1?c:black,j===1?5:0);
      }
    }
    // Animated dash of current follows a walkable route around corners.
    if(g.hazard!=='static'&&(g.line[2]!=='static'||g.lamp)){
      const path=g.guide,c=g.trackVoice?purple:g.step<m.relays.length?ivory:cyan;
      for(let i=0;i<Math.min(path.length-1,6);i++){
        const a=i===0?p:m.center(path[i]),b=m.center(path[i+1]);
        for(let j=0;j<5;j++){
          const f=(j+(time*1.9)%1)/5;
          const x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f;
          if(Exchange.dist(p,{x,z})<.28)continue;
          const y=.03+.014*sin(time*3+j);
          solid.wire([x,y,z],[x+(b.x-a.x)*.102,y,z+(b.z-a.z)*.102],.007,c,5);
          glow.panel(x,y-.052,z,.104,.104,p.yaw,6,c);
        }
      }
    }
    const dust=Exchange.random(293);
    for(let k=0;k<190;k++){
      const x=Math.floor(p.x)+dust()*7-3,z=Math.floor(p.z)+dust()*7-3;
      const y=(dust()*1.7+time*(.03+dust()*.039))%1.7;
      const w=.003+dust()*.012;
      glow.panel(x+sin(time*.44+k)*.09,y,z,w,w,p.yaw,7,k%2?ivory:cyan);
    }
  }

  async function create(canvas) {
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:true});
    if(!gl)throw Error('WebGL 2 is unavailable. Enable hardware acceleration to play.');
    const program=gl.createProgram();
    function compile(type,src){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,src);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);
    }
    compile(gl.VERTEX_SHADER,vertex);compile(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const u={};
    for(const key of ['eye','view','front','scale','exposure','shock','mirror','fog','accent','resolution','clock','lamplight','darkness','lightPos','lightCol'])
      u[key]=gl.getUniformLocation(program,key);
    const textures={};
    function load(key,img,wrap=false){
      const t=gl.createTexture();textures[key]=t;
      gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      gl.generateMipmap(gl.TEXTURE_2D);
      if(!wrap)for(let q of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,q,gl.CLAMP_TO_EDGE);
    }
    await Promise.all([...art,...details].map(async key=>{
      const img=new Image();img.src='art/'+key+'.webp';await img.decode();load(key,img);
    }));
    const noise=new ImageData(256,256);
    for(let i=0;i<noise.data.length;i+=4){noise.data[i]=Math.random()*255;noise.data[i+3]=255}
    load('grain',noise,true);
    const slots=['wall','glass','vista','reflection','grain',...ghosts,...details];
    function select(slot,key){
      const i=slots.indexOf(slot);
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,textures[key]);
      gl.uniform1i(gl.getUniformLocation(program,slot),i);
    }
    for(const key of ['wall','grain',...ghosts,...details])select(key,key);
    select('glass','window');
    const framebuffer=gl.createFramebuffer(),depth=gl.createRenderbuffer();
    textures.reflection=gl.createTexture();
    let w=0,h=0,rw,rh,base,lights;
    function size(){
      const factor=Math.min(devicePixelRatio||1,1600/innerWidth,1080/innerHeight,1.65);
      const width=Math.round(innerWidth*factor),height=Math.round(innerHeight*factor);
      if(width===w&&height===h)return;
      canvas.width=w=width;canvas.height=h=height;
      rw=Math.ceil(w*.48);rh=Math.ceil(h*.48);
      select('reflection','reflection');
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,rw,rh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      for(let key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,textures.reflection,0);
      gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,rw,rh);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    }
    function buffer(){
      const vbo=gl.createBuffer(),vao=gl.createVertexArray();
      gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
      for(let i=0;i<3;i++){
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12);
      }
      let length=0;
      return {
        set(mesh,fixed=false){
          gl.bindBuffer(gl.ARRAY_BUFFER,vbo);length=mesh.v.length/9;
          gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.v),fixed?gl.STATIC_DRAW:gl.DYNAMIC_DRAW);
        },
        draw(){gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,length)}
      };
    }
    const city=buffer(),ground=buffer(),dynamic=buffer(),bloom=buffer();
    gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
    function enter(g){
      ({base,lights}=build(g));city.set(base,true);base=null;
      select('vista',g.place[1]);
      const floor=new Mesh(),s=g.map.n;
      floor.quad([0,0,0],[s,0,0],[s,0,s],[0,0,s],4,rgb('233245'));
      ground.set(floor,true);
    }
    function draw(g,t,settings){
      size();
      const {p}=g,aspect=w/h;
      const scale=Math.min(1.48,Math.max(1,aspect*1.51))*(g.running?.94:1);
      const eyeHeight=(g.crouch?.24:.391)+(settings.motion&&g.moving?sin(g.steps*Math.PI)*.014:0);
      const dark=g.hazard==='blackout'?.105:1;
      g.fov=Math.atan(aspect/scale);
      gl.uniform2f(u.resolution,w,h);gl.uniform2f(u.scale,scale/aspect,scale);
      gl.uniform3f(u.eye,p.x,eyeHeight,p.z);
      gl.uniform4f(u.view,sin(p.yaw),cos(p.yaw),sin(p.pitch),cos(p.pitch));
      gl.uniform3f(u.front,sin(p.yaw)*cos(p.pitch),sin(p.pitch),-cos(p.yaw)*cos(p.pitch));
      gl.uniform3fv(u.fog,rgb(g.place[2]));gl.uniform3fv(u.accent,rgb(g.place[3]));
      gl.uniform1f(u.clock,t);gl.uniform1f(u.lamplight,g.lamp&&!g.hidden?1:.08);
      gl.uniform1f(u.darkness,dark);gl.uniform1f(u.exposure,settings.brightness);
      gl.uniform1f(u.shock,g.hazard==='surge'?1:0);
      const mesh=new Mesh(),glows=new Mesh();
      const lamps=lights.filter(l=>Exchange.dist(l,p)<5);
      for(const l of lamps)glows.panel(l.x,l.y-l.size/2,l.z,l.size,l.size,p.yaw,6,l.col);
      objects(g,t,mesh,glows,lamps);
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2;
        mesh.panel(p.x+sin(a)*14,-2.4,p.z-cos(a)*14,28,15.75,a,3,[.87,.87,.87]);
      }
      lamps.sort((a,b)=>Exchange.dist(p,a)-Exchange.dist(p,b));
      const xyz=new Float32Array(30),cols=new Float32Array(30);
      lamps.slice(0,10).forEach((l,i)=>{
        xyz.set([l.x,l.y,l.z],i*3);cols.set(mul(l.col,(1.66+sin(t*3+i)*.09)*dark),i*3);
      });
      gl.uniform3fv(u.lightPos,xyz);gl.uniform3fv(u.lightCol,cols);
      dynamic.set(mesh);bloom.set(glows);
      gl.clearColor(.018,.025,.043,1);
      for(const reflected of [true,false]){
        gl.bindFramebuffer(gl.FRAMEBUFFER,reflected?framebuffer:null);
        gl.viewport(0,0,reflected?rw:w,reflected?rh:h);
        select('reflection',reflected?'grain':'reflection');
        gl.uniform1f(u.mirror,reflected?-1:1);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        if(!reflected)ground.draw();
        city.draw();dynamic.draw();
        gl.depthMask(false);gl.enable(gl.BLEND);bloom.draw();
        gl.disable(gl.BLEND);gl.depthMask(true);
      }
    }
    return {enter,draw};
  }
  return {create};
})();
