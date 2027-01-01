const Studio=(()=>{
  const {types,names,colors,silks,ribbons,marks,motifs,tails}=DragonLooks;
  const root=document.getElementById('studio');
  const pet=new Dragon(0,0);
  const get=id=>document.getElementById(id);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let draft,exit,named,original;
  function refresh(){
    root.querySelectorAll('[data-option]').forEach(b=>b.setAttribute('aria-pressed',draft[b.dataset.option]===+b.dataset.i));
    get('previewName').textContent=draft.name;
    get('previewTitle').textContent=types[draft.type][3];
    get('chosenName').value=draft.name;
    get('colorName').textContent=colors[draft.color];
    get('silkName').textContent=silks[draft.silk];
    get('markName').textContent=marks[draft.mark];
    const native=DragonLooks.palette({type:draft.type});
    get('originalCoat').style.background='linear-gradient(135deg,'+native[4]+','+native[0]+' 62%,'+native[3]+')';
    root.querySelectorAll('[data-era]').forEach(b=>b.setAttribute('aria-pressed',original===(b.dataset.era==='first')));
  }
  function choice(key,label,i){
    if(key==='type')return '<img alt="" id="look'+i+'">'+label;
    if(key==='silk')return '<i style="background:'+ribbons[i]+'"></i>';
    if(key==='color'){
      const [body,,,mane,crest]=DragonLooks.palette({color:i});
      return i?'<i style="background:linear-gradient(135deg,'+crest+','+body+' 62%,'+mane+')"></i>':'<i id="originalCoat"></i>';
    }
    if(key==='mark')return '<svg aria-hidden="true" viewBox="-12 -12 24 24"><path d="'+motifs[i]+'"/></svg>';
    return label;
  }
  function row(key,title,labels){
    const sub=['color','silk','mark'].includes(key)?'<small id="'+key+'Name"></small>':'';
    return '<div role="group" aria-label="'+title+'" class="choices '+key+'"><span>'+title+sub+'</span><div>'+labels.map((label,i)=>
      '<button type="button" data-option="'+key+'" data-i="'+i+'" aria-label="'+label+'" title="'+label+'">'+choice(key,label,i)+'</button>'
    ).join('')+'</div></div>';
  }
  function open(saved,done,first){
    draft=DragonLooks.profile(saved||{});
    named=draft.name!==types[draft.type][0];original=false;exit=done;
    const compare=Dragon.radiance>0;
    root.innerHTML='<button id="cancelDragon" class="simple"><svg><use href="#arrow"/></svg>Back</button>'+
      '<div class="skyModel"><div id="modelStage"></div>'+
      '<div class="eyebrow" id="previewTitle" '+(compare?'hidden':'')+'></div><h2 id="previewName"></h2>'+
      (compare?'<div class="eras" role="group" aria-label="Compare your dragon’s magic"><button data-era="first">First flight</button><button data-era="now">Now</button></div>':'')+'</div>'+
      '<form id="atelier"><div class="eyebrow">Stillwind　✦　Your companion</div><h2>Shape your dragon</h2>'+
      row('type','Spirit',types.map(t=>t[0]))+
      row('color','Color',colors)+row('mark','Pattern',marks)+
      row('silk','Silk',silks)+row('tail','Tail',tails)+
      '<div class="naming"><label for="chosenName">Name</label><select id="chosenName" aria-label="Choose a name">'+names.map(n=>'<option>'+n+'</option>').join('')+'</select></div>'+
      '<button type="submit" class="primary">'+(first?'Take flight':'Save changes')+'<svg><use href="#arrow"/></svg></button></form>';
    types.forEach((type,i)=>get('look'+i).src=art[type[1]].src);
    get('chosenName').onchange=e=>{draft.name=e.target.value;named=true;refresh()};
    get('cancelDragon').onclick=cancel;
    root.querySelectorAll('[data-era]').forEach(b=>b.onclick=()=>{original=b.dataset.era==='first';refresh()});
    get('atelier').onclick=ev=>{
      const b=ev.target.closest('[data-option]');
      if(!b)return;
      const key=b.dataset.option,i=+b.dataset.i;
      if(key==='type'&&!named)draft.name=types[i][0];
      draft[key]=i;refresh();
    };
    get('atelier').onsubmit=e=>{
      e.preventDefault();exit(DragonLooks.profile(draft));
    };
    refresh();
  }
  function cancel(){exit(null)}
  function draw(v,time){
    const {w,h,c,d}=v;
    const t=reduced.matches?0:time;
    const area=get('modelStage').getBoundingClientRect();
    const cx=area.x+area.width*.5,cy=area.y+area.height*.52;
    const unit=Math.min(area.width/535,area.height/(Dragon.radiance>.4?296:236));
    const spec=types[draft.type],im=art[spec[4]];
    c.setTransform(d,0,0,d,0,0);
    c.fillStyle='#061435';c.fillRect(0,0,w,h);
    if(im.naturalWidth){
      const size=Math.max(w/im.naturalWidth,h/im.naturalHeight);
      c.drawImage(im,(w-im.naturalWidth*size)/2,(h-im.naturalHeight*size)/2,im.naturalWidth*size,im.naturalHeight*size);
    }
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#04132b9c');g.addColorStop(.41,'#0714334d');g.addColorStop(1,'#02112ff7');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    v.particles(t*.24,true);
    if(unit<=0)return;
    c.save();c.translate(cx,cy);c.scale(unit,unit);
    v.glow(0,0,299,DragonLooks.palette(draft)[4],.26);
    const radius=Math.min(144,area.height*.428/unit);
    for(const r of [radius-6,radius])v.ring(0,0,r,'#ffdfa65e',.85);
    for(let i=0;i<36;i++){
      const a=i*Math.PI/18;
      v.star(radius*Math.cos(a),radius*Math.sin(a),i%9?1.6:7,'#ffda89');
    }
    pet.preview(t);
    pet.draw(c,art.head,.24*Math.sin(t*.62),Dragon.tint,draft,original?0:Dragon.radiance);
    c.restore();
  }
  return {open,cancel,draw};
})();
