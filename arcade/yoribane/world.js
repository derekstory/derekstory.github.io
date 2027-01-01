// Route coordinates use the original 1672 × 941 painting. The camera projects
// the path, the warrior and the interactive seals through the same transform.
(() => {
  'use strict';
  const paintings=[];
  const routes=[
    {
      tint:'#ffc66f',glow:'#ed7e22',bead:'#ffe5a7',
      sites:[[277,616],[510,358],[748,646],[984,279],[1228,555],[1470,281]],
      lights:[[201,562,'#ff9430'],[373,376,'#4ffcff'],[761,558,'#ff9e2c'],[974,198,'#99cdfb'],[1295,469,'#ff540a'],[1508,122,'#ef2571']],
      paths:[
        [[366,581],[374,508],[452,465],[495,416]],
        [[601,380],[668,425],[618,489],[578,560],[646,611]],
        [[855,638],[949,595],[963,504],[895,437],[933,353]],
        [[1086,295],[1135,354],[1078,416],[1057,488],[1143,545]],
        [[1319,534],[1382,473],[1350,386],[1408,325]]
      ]
    },{
      tint:'#69eafa',glow:'#1fbacf',bead:'#bcfff6',
      sites:[[227,609],[468,355],[686,547],[946,333],[1203,613],[1444,336]],
      lights:[[143,498,'#ff8657'],[471,298,'#36ffff'],[685,419,'#ffab31'],[893,259,'#8cfcff'],[1200,491,'#5bceff'],[1435,252,'#44ffbb']],
      paths:[
        [[326,580],[364,518],[330,444],[372,386]],
        [[559,359],[589,408],[554,493],[596,538]],
        [[792,522],[846,460],[821,406],[869,359]],
        [[1045,358],[1109,437],[1081,522],[1119,590]],
        [[1308,584],[1355,508],[1329,444],[1366,382]]
      ]
    },{
      tint:'#ff9245',glow:'#ff5220',bead:'#ffdf8b',
      sites:[[226,380],[451,616],[709,394],[936,517],[1146,342],[1410,551]],
      lights:[[226,318,'#ffba55'],[453,548,'#ff5d31'],[668,290,'#ffaa43'],[913,475,'#ff421e'],[1130,235,'#ff4030'],[1390,440,'#ffa43c']],
      paths:[
        [[316,406],[350,479],[303,562],[356,604]],
        [[554,609],[626,558],[590,486],[620,426]],
        [[782,386],[824,415],[841,487],[886,513]],
        [[1016,505],[1056,464],[1045,402],[1088,356]],
        [[1246,339],[1292,383],[1263,476],[1323,531]]
      ]
    },{
      tint:'#e294ff',glow:'#c249ff',bead:'#fff1fa',
      sites:[[216,614],[454,371],[694,568],[940,361],[1214,597],[1440,258]],
      lights:[[202,525,'#ff95cf'],[455,292,'#49ffbb'],[688,458,'#ffb551'],[938,296,'#82d4ff'],[1180,439,'#ffd3f7'],[1448,129,'#be81ff']],
      paths:[
        [[315,610],[371,553],[335,464],[365,404]],
        [[550,378],[574,436],[542,499],[590,549]],
        [[789,538],[813,478],[793,417],[848,371]],
        [[1020,372],[1061,425],[1047,507],[1123,571]],
        [[1310,561],[1357,477],[1308,407],[1322,320]]
      ]
    },{
      tint:'#89ffff',glow:'#4ee5fe',bead:'#ffeaa1',
      sites:[[215,605],[454,357],[684,614],[933,352],[1183,606],[1444,341]],
      lights:[[212,482,'#ffa526'],[460,236,'#9c77ff'],[701,461,'#ff86ff'],[932,202,'#ff5228'],[1180,465,'#06ffc3'],[1446,121,'#ffdb5c']],
      paths:[
        [[310,580],[367,543],[333,451],[378,397]],
        [[540,389],[583,438],[553,521],[615,580]],
        [[787,608],[846,534],[810,456],[861,382]],
        [[1026,372],[1097,442],[1060,533],[1107,587]],
        [[1274,569],[1343,474],[1314,393],[1383,356]]
      ]
    }
  ];
  for(const route of routes)route.roads=route.paths.map((points,i)=>[route.sites[i],...points,route.sites[i+1]]);
  const {PI,sin,cos,min,max,floor}=Math;
  const clamp=(n,lo=0,hi=1)=>max(lo,min(hi,n));
  const ease=t=>clamp(t)**2*(3-2*clamp(t));
  const mix=(a,b,t)=>a+(b-a)*t;
  // A continuous spline lets the player turn around partway along a route.
  function onRoute(roads,pos){
    const i=clamp(floor(pos),0,roads.length-1);
    const route=roads[i],v=clamp(pos-i)*(route.length-1),k=floor(v),t=v-k;
    const get=(n,d)=>route[clamp(k+n,0,route.length-1)][d];
    return [0,1].map(d=>{
      const a=get(-1,d),b=get(0,d),c=get(1,d),e=get(2,d);
      return b+.5*t*((c-a)+t*((2*a-5*b+4*c-e)+t*(3*b-a-3*c+e)));
    });
  }
  function light(x,px,py,r,col){
    const g=x.createRadialGradient(px,py,0,px,py,r);
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
    x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2);
  }
  function dot(x,px,py,r,color){
    x.beginPath();x.arc(px,py,r,0,PI*2);x.fillStyle=color;x.fill();
  }
  class Overworld {
    constructor({canvas,pins,hero,open,from,to,pending,flash,update,unlocked}){
      this.canvas=canvas;
      this.x=canvas.getContext('2d',{alpha:false});
      this.pins=pins;
      this.hero=hero;
      this.route=routes[hero];
      if(!paintings[hero]){
        const file='assets/art/'+Yoribane.campaigns[hero].map+'.webp';
        paintings[hero]=new Image();
        paintings[hero].src=window.embeddedArt?.[file]||file;
      }
      this.art=paintings[hero];
      this.update=update;
      this.unlocked=unlocked;
      this.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.lights=flash&&!this.reduce;
      this.open=open;
      this.pending=pending;
      this.position=this.target=pending?pending-1:from;
      this.time=0;
      this.burstAt=-10;
      this.facingLeft=false;
      if(!pending&&from!==to)this.travel(to);
      else this.update(this);
    }
    get moving(){return !!this.trip}
    get busy(){return !!this.pending||this.moving}
    get visibleThrough(){return this.pending?this.pending-1:this.open}
    travel(to,unlocked=false){
      if(this.pending||to<0||to>this.open||!Number.isInteger(to))return;
      this.target=to;
      const distance=Math.abs(to-this.position);
      if(this.reduce||distance<.01){
        this.trip=null;this.position=to;
      }else{
        this.facingLeft=this.position>to;
        this.trip={from:this.position,start:this.time,unlocked,duration:unlocked?1.12:.36+.32*distance};
      }
      this.update(this);
    }
    reveal(){
      const index=this.pending;
      this.pending=0;
      this.burstAt=this.time;
      this.burstSite=min(index,this.route.sites.length-1);
      Sound.play('saved');
      this.unlocked(index);
      this.travel(this.burstSite,true);
    }
    skip(){
      if(this.pending)this.reveal();
      this.position=this.target;
      this.trip=null;
      this.update(this);
    }
    tick(stamp){
      const dt=clamp((stamp-(this.lastFrame??stamp))/1000,0,.065);
      this.lastFrame=stamp;
      if(!this.art.naturalWidth)return;
      this.time+=dt;
      if(this.pending&&(this.reduce||this.time>(this.pending===this.route.sites.length?.75:1.47)))this.reveal();
      if(this.trip){
        const p=(this.time-this.trip.start)/this.trip.duration;
        this.position=mix(this.trip.from,this.target,ease(p));
        if(p>=1){
          this.trip=null;
          this.position=this.target;
          Sound.play('select');
          this.update(this);
        }
      }
      this.draw();
    }
    draw(){
      const c=this.canvas,x=this.x,art=this.art;
      const {sites,lights,roads,tint,glow,bead}=this.route;
      const point=pos=>onRoute(roads,pos);
      const w=c.clientWidth,h=c.clientHeight;
      if(!w||!h)return;
      const ratio=min(devicePixelRatio||1,1.6);
      const width=Math.round(w*ratio),height=Math.round(h*ratio);
      if(c.width!==width||c.height!==height){c.width=width;c.height=height}
      x.setTransform(width/w,0,0,height/h,0,0);
      const tall=w<=h,unit=clamp(min(w/1280,h/770),.65,1.9);
      const t=this.reduce?0:this.time;
      const sweeping=this.pending>0&&this.pending<sites.length;
      const amount=sweeping?ease((t-.2)/1.24):0;
      const front=this.visibleThrough+amount;
      // In portrait, frame both ends of a newly lit road so the warrior
      // stays visible as the seal opens. Settle on the destination on arrival.
      const wide=sweeping?ease(t/1.08):this.trip?.unlocked?1-ease((t-this.trip.start)/this.trip.duration):0;
      let [cx,cy]=point(this.position);
      if(tall&&wide>0){
        const end=sweeping?this.pending:this.target;
        const [a,b]=sites[end-1],[c,d]=sites[end];
        cx=mix(cx,(a+c)*.5,wide);
        cy=mix(cy,(b+d)*.5,wide);
      }
      const dw=tall?max(w,h*(1.57-.17*wide)):w;
      const dh=tall?h*(.94-.10*wide):max(h*.95,w/2.32);
      const left=clamp(w*.5-dw*cx/1672,w-dw,0);
      const top=tall?clamp(h*(.425-.06*wide)-dh*cy/941,-.19*h,.065*h):h*.02-(dh-h*.95)*.38;
      const project=([a,b])=>[left+a*dw/1672,top+b*dh/941];
      const xy=v=>project(point(v));
      x.fillStyle='#080a15';x.fillRect(0,0,w,h);
      x.drawImage(art,left,top,dw,dh);
      // A veil of ink over unexplored ground recedes with the traveling light.
      const [edge]=xy(front);
      const shade=x.createLinearGradient(edge-dw*.035,0,edge+dw*.152,0);
      shade.addColorStop(0,'#05081700');shade.addColorStop(1,'#07091c92');
      x.fillStyle=shade;x.fillRect(0,0,w,h);
      x.save();x.globalCompositeOperation='lighter';
      for(const [i,[a,b,col]] of lights.entries()){
        const [xx,yy]=project([a,b]);
        x.globalAlpha=(.28+.13*sin(t*2.1+i))*(i<=front?1:.22);
        light(x,xx,yy,dh*.115,col+'d0');
      }
      x.restore();
      for(let i=0;i<roads.length;i++){
        const samples=60;
        x.save();x.lineCap=x.lineJoin='round';
        x.beginPath();
        for(let k=0;k<=samples;k++)x.lineTo(...xy(i+k/samples));
        x.strokeStyle='#07071598';x.lineWidth=6*unit;x.stroke();
        const active=clamp(front-i);
        if(active>0){
          x.beginPath();
          for(let k=0;k<samples*active;k++)x.lineTo(...xy(i+k/samples));
          x.lineTo(...xy(i+active));
          x.lineWidth=2.5*unit;x.strokeStyle=tint;
          x.shadowColor=glow;x.shadowBlur=6*unit;x.stroke();x.shadowBlur=0;
        }
        for(let k=1;k<19;k++){
          const v=i+k/19,[xx,yy]=xy(v),lit=v<=front;
          const r=unit*(lit?3.4:2.45);
          dot(x,xx,yy,r+1.25,'#0a0714c4');
          dot(x,xx,yy,r,lit?bead:'#c7c5ccab');
        }
        x.restore();
      }
      const pulse=sin(t*3.3);
      const base=tall?clamp(w*.115,39,56):clamp(42*unit,32,77);
      for(let i=0;i<this.pins.length;i++){
        const [xx,yy]=project(sites[i]);
        const pin=this.pins[i];
        pin.style.left=xx+'px';pin.style.top=yy+'px';
        pin.style.visibility=tall&&(xx<23||xx>w-23||yy<max(84,h*.155)||yy>h*.56)?'hidden':'visible';
        if(i===this.target&&!this.busy){
          light(x,xx,yy,base*(1.5+pulse*.15),glow+'8c');
          x.beginPath();x.arc(xx,yy,base*(.71+.045*pulse),0,2*PI);
          x.lineWidth=1.3;x.strokeStyle=bead+'ce';x.stroke();
        }
      }
      if(sweeping&&amount>0){
        x.save();x.globalCompositeOperation='lighter';
        for(let i=0;i<26;i++){
          const p=i/26,[xx,yy]=xy(max(this.visibleThrough,front-p*.21));
          x.globalAlpha=1-p;
          dot(x,xx,yy,unit*5*(1-p),tint);
          if(this.lights)dot(x,xx+sin(i*48)*p*30,yy+cos(i*9)*p*46,2*unit,bead);
        }
        x.globalAlpha=1;light(x,...xy(front),47*unit,tint+'ff');x.restore();
      }
      const u=clamp((this.time-this.burstAt)/1.35);
      if(u<1&&!this.reduce){
        const [xx,yy]=project(sites[this.burstSite]);
        x.save();x.globalCompositeOperation='lighter';
        const radius=base*(.55+2.9*(1-(1-u)**3));
        x.globalAlpha=(1-u)**2;
        light(x,xx,yy,2.8*base,tint+(this.lights?'ee':'66'));
        x.strokeStyle=bead;x.lineWidth=(1-u)*4;
        x.beginPath();x.arc(xx,yy,radius,0,2*PI);x.stroke();
        if(this.lights)for(let k=0;k<48;k++){
          const ang=k*2.4,len=radius*(1.07+.42*sin(k*7));
          dot(x,xx+cos(ang)*len,yy+sin(ang)*len+u*u*72,(1-u)*(2+k%4)*unit,tint);
        }
        x.restore();
      }
      const [px,py]=xy(this.position);
      const stride=this.moving?1:0;
      const size=min(h*.142,base*(tall?1.83:2.12));
      const foot=py-base*.51;
      x.save();
      x.translate(px,foot);
      x.save();x.scale(1,.2);light(x,0,0,size*.6,'#090816fa');x.restore();
      light(x,0,-size*.41,size*.88,bead+'82');
      x.shadowColor='#060516';x.shadowBlur=4;x.shadowOffsetY=2;
      Fighters.draw(x,true,this.hero,0,0,size,stride?'run':'idle',stride?(t*3.4)%1:(t*.42)%1,this.facingLeft);
      x.restore();
      if(this.lights){
        x.save();x.globalCompositeOperation='lighter';
        if(this.hero===Yoribane.skyHero){
          x.translate(px,foot-size*.46);
          for(let i=0;i<3;i++){
            x.rotate(PI/3);
            x.beginPath();x.ellipse(0,0,size*.68,size*.18,t*.33,0,PI*2);
            x.lineWidth=1.6;x.strokeStyle=i?'#ffc15390':'#75fbffe0';x.stroke();
          }
          x.restore();x.save();x.globalCompositeOperation='lighter';
        }
        for(let i=0;i<52;i++){
          const xx=w*((i*.618+t*.013)%1),yy=h*(1-((i*.371+t*.054)%1));
          x.globalAlpha=.39+.32*sin(t*2+i);
          dot(x,xx,yy,(1+i%3)*.64*unit,bead);
        }
        x.restore();
      }
    }
  }
  window.Overworld=Overworld;
})();
