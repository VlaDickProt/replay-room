'use strict';
const look=(()=>{
 const q=id=>document.getElementById(id),root=document.body,panel=q('design');
 const themes={
  brood:['Брудское','#0c090f','#24161e','#ff8790','#ffddd0','#a4082b','#df2346','web'],
  qutik:['Qutik','#0e0d10','#211d21','#ff8575','#ffcfad','#a12c27','#ce4733','stars'],
  eclipse:['Затмение','#130f0d','#28201b','#ffd479','#ffab85','#99612c','#eb872a','stars'],
  neon:['Неон','#100e1a','#231d35','#c0ff70','#ca9bff','#7844bf','#9873ff','web'],
  frost:['Зимняя ночь','#090b1e','#191e37','#a1eaff','#b5a0ff','#6276d5','#7684d5','snow stars'],
  lilac:['Космос','#100c1e','#231a36','#dab0ff','#fa9adb','#9957dd','#df82da','stars web'],
  jade:['Малахит','#061713','#122a26','#6bf2ca','#c4f89d','#14937d','#4acda6','web'],
  peach:['Закат','#1b0e16','#322028','#ffb18e','#ffdb89','#ae4752','#ff7a56','stars'],
  rose:['Сакура','#1b0e1e','#341f31','#ffaed1','#dda7ff','#b34d89','#ec86ae','snow'],
  basalt:['Графит','#0b0c0f','#1a1c20','#eceef2','#afb6c3','#49505c','#747b88','']
 };
 const switches=[['scenery','Фоновый пейзаж'],['blur','Размытие стекла'],['glow','Свечение'],['stars','Мерцающие звёзды'],['web','Паутинка за курсором'],['snow','Снег'],['motion','Анимации']];
 const fresh=id=>Object.fromEntries([['power',true],['amount',60],['radius',16],...switches.map(([key])=>[key,['motion','blur','glow','scenery'].includes(key)?id!=='basalt':themes[id][7].includes(key)])]);
 let state={theme:'brood',prefs:{}};
 try{let s=JSON.parse(localStorage.getItem('rr.appearance.v1'));if(s&&Object.hasOwn(themes,s.theme)&&s.prefs&&typeof s.prefs==='object')state=s}catch{}
 let opt,active={},palette,seed=5;
 let raf=0,tick=0,elapsed=0,w=0,h=0,mouse=null,night=[],snow=[],net=[];
 const canvas=q('weather'),sky=q('landscape'),ctx=canvas.getContext('2d'),g=sky.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const group=q('swatches');
 group.innerHTML=Object.entries(themes).map(([id,[name,bg,surface,a,b,c,d]])=>'<button data-palette="'+id+'" style="--tile:'+bg+';--one:'+a+';--two:'+b+';--three:'+c+';--four:'+d+'"><span class="sample"><i></i><i></i><i></i></span>'+name+'<span class="check">✓</span></button>').join('');
 const slider=(k,label,max)=>'<label class="sensitivity"><span>'+label+'</span><input id="'+k+'" type="range" min="1" max="'+max+'"><output id="out'+k+'"></output></label>';
 q('effects').innerHTML=switches.map(([k,label])=>'<label class="pref"><span>'+label+'</span><button type="button" aria-label="'+label+'" role="switch" id="'+k+'" class="toggle"></button></label>'+(k==='blur'?slider('radius','Сила',32):'')).join('')+slider('amount','Плотность',100);
 function save(){try{localStorage.setItem('rr.appearance.v1',JSON.stringify(state))}catch{}}
 function apply(){
  let id=state.theme;
  palette=themes[id];
  if(root.dataset.theme!==id)window.chrome?.webview?.postMessage('caption:palette:'+palette[1]+':'+palette[3]);
  opt=state.prefs[id]={...fresh(id),...state.prefs[id]};
  root.dataset.theme=id;
  ['base','bg','a','b','accent','haze'].forEach((key,j)=>root.style.setProperty('--'+key,palette[j+1]));
  for(let [k] of [['power'],...switches]){
   const b=q(k);b.setAttribute('aria-checked',String(!!opt[k]));b.disabled=k!=='power'&&!opt.power;
   active[k]=!!(opt.power&&opt[k]);root.classList.toggle('fx-'+k,active[k])
  }
  for(const k of ['amount','radius']){
   q(k).value=opt[k];q(k).disabled=!opt.power||(k==='radius'?!opt.blur:!(opt.stars||opt.web||opt.snow));
   q('out'+k).textContent=opt[k]+(k==='radius'?' px':'%')
  }
  const fallName=id==='rose'?'Лепестки':id==='qutik'?'Искры':'Снег';
  q('snow').setAttribute('aria-label',fallName);
  q('snow').previousElementSibling.lastChild.textContent=fallName;
  root.style.setProperty('--radius',opt.radius+'px');
  group.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.palette===id)));
  q('effects').classList.toggle('sleep',!opt.power);
  root.classList.toggle('quiet',!active.motion||reduced.matches);
  save();resize()
 }
 group.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const next=b.dataset.palette;
  // The Brood preset opens with its own artwork. Manual overrides remain possible.
  if(next==='brood'){
   if(root.dataset.scene!=='brood'){
    try{localStorage.setItem('rr.cover.beforeBrood',root.dataset.scene)}catch{}
    document.querySelector('[data-cover=brood]').click();
   }
  }else if(state.theme==='brood'&&root.dataset.scene==='brood'){
   let prior;
   try{prior=localStorage.getItem('rr.cover.beforeBrood')}catch{}
   const covers=[...document.querySelectorAll('#home [data-cover]')];
   (covers.find(c=>c.dataset.cover===prior&&prior!=='brood')||document.querySelector('[data-cover=qutik]')).click();
  }
  state.theme=next;apply()
 };
 for(let [k] of [['power'],...switches])q(k).onclick=()=>{opt[k]=!opt[k];apply()};
 for(let k of ['amount','radius'])q(k).oninput=e=>{opt[k]=Number(e.target.value);q('out'+k).textContent=opt[k]+(k==='radius'?' px':'%');if(k==='radius')root.style.setProperty('--radius',opt.radius+'px');else resetWeather();save()};
 q('resetlook').onclick=()=>{state.prefs[state.theme]=fresh(state.theme);apply()};
 panel.addEventListener('click',e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close()});
 function landscape(){
  g.clearRect(0,0,w,h);if(!active.scenery)return;
  seed=233;
  const [,bg,surface,a,b,accent,haze]=palette;
  const mist=g.createLinearGradient(0,0,0,h);
  mist.addColorStop(0,bg+'00');mist.addColorStop(.52,haze+'42');mist.addColorStop(.74,b+'62');mist.addColorStop(1,bg);
  g.fillStyle=mist;g.fillRect(0,0,w,h);
  if(active.glow)for(let band=0;band<3;band++){
   const height=h*(.28+band*.05);
   for(let x=0;x<w;x+=3){
    const t=x/w,level=height+h*(.07*Math.sin(t*8+band*.52)+.028*Math.sin(t*17+2)+.022*Math.sin(t*23+band));
    let grad=g.createLinearGradient(x,level-height,x,level+h*.15);
    let col=[a,b,haze][band];
    grad.addColorStop(0,col+'00');grad.addColorStop(.58,col+'35');grad.addColorStop(.7,col+'50');grad.addColorStop(1,col+'00');
    g.globalAlpha=(.28+rnd()*.16)*Math.pow(Math.sin(Math.PI*t),2);
    g.fillStyle=grad;g.fillRect(x,0,3,h*.75)
   }
  }
  g.globalAlpha=1;
  // Celestial detail is rasterised once with the landscape, never per frame.
  if(['qutik','eclipse','neon'].includes(state.theme)){
   const cx=w*.72,cy=h*.34,r=Math.min(w*.135,h*.183);
   if(active.glow){
    const halo=g.createRadialGradient(cx,cy,0,cx,cy,r*1.82);
    halo.addColorStop(0,a+'a0');halo.addColorStop(.52,haze+'75');halo.addColorStop(1,haze+'00');
    g.fillStyle=halo;g.fillRect(cx-2*r,cy-2*r,4*r,4*r)
   }
   g.save();g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.clip();
   if(state.theme==='eclipse'){
    g.fillStyle=a;g.fillRect(cx-r,cy-r,r*2,r*2);
    g.fillStyle=bg;g.beginPath();g.arc(cx-r*.033,cy-r*.034,r*.94,0,2*Math.PI);g.fill()
   }else{
    const disk=g.createLinearGradient(0,cy-r,0,cy+r);
    disk.addColorStop(0,state.theme==='neon'?a:'#f74227');disk.addColorStop(1,accent+'33');
    g.fillStyle=disk;g.fillRect(cx-r,cy-r,2*r,2*r);
    g.fillStyle=bg+'80';
    if(state.theme==='qutik'){g.translate(cx,cy);g.rotate(-.16);g.translate(-cx,-cy)}
    for(let i=0;i<9;i++)g.fillRect(cx-r,cy+r*(i*.15-.36),r*2,r*(.012+i*.009))
   }
   g.restore();
  }
  function poly(ps,color){
   g.beginPath();for(let [x,y] of ps)g.lineTo(x,y);g.closePath();g.fillStyle=color;g.fill()
  }
  function ridge(x0,y0,x1,y1,rough,pts){
   if(x1-x0<=3){pts.push([x0,y0]);return}
   let mid=(x1+x0)/2,level=(y0+y1)/2+(rnd()-.5)*rough;
   ridge(x0,y0,mid,level,rough*.63,pts);ridge(mid,level,x1,y1,rough*.63,pts)
  }
  let sets=[
   [.57,.43,.62,.51,.65,.58,.43,.55,.37,.48,.32,.6,.45],
   [.51,.64,.56,.67,.59,.65,.53,.61,.57,.67,.52,.45,.56],
   [.67,.59,.66,.76,.71,.76,.64,.58,.73,.68,.59,.71,.61],
   [.67,.73,.81,.82,.79,.77,.84,.72,.69,.74,.72,.63,.54],
   [.66,.78,.85,.86,.92,.89,.86,.87,.82,.8,.78,.68,.64]];
  sets.forEach((levels,l)=>{
   let list=[];for(let i=0;i<levels.length-1;i++)ridge(i*w/12,h*levels[i],(i+1)*w/12,h*levels[i+1],h*.085,list);
   list.push([w,levels.at(-1)*h]);
   let grad=g.createLinearGradient(0,h*(.34+l*.068),0,h*(.74+l*.07));grad.addColorStop(0,[accent,accent,surface,surface,bg][l]);grad.addColorStop(1,[b,haze,accent,bg,bg][l]);
   g.globalAlpha=[.53,.76,.92,1,1][l];poly([...list,[w,h],[0,h]],grad);
   if(l<3)for(let j=1;j<list.length;j++){
    let [x,y]=list[j],prior=list[j-1];if(y<=prior[1])continue;
    let length=h*(.025+rnd()*.085);
    poly([prior,[x,y],[x-length*.65,y+length]],a+(state.theme==='frost'?'30':'16'))
   }
   if(l>=3){
    g.fillStyle=l===4?bg:surface;
    for(let [x,y] of list){
     if(rnd()>.7)continue;
     let size=(.016+rnd()**3*.087)*h*(l===4?1.45:.66),r=size*.17;
     g.beginPath();g.moveTo(x,y-size);
     for(const side of [1,-1]){
      g.moveTo(x,y-size);
      for(let j=1;j<10;j++){let v=j/9;g.lineTo(x+side*r*v*(.75+rnd()*.55),y-size+size*v);g.lineTo(x+side*r*v*.32,y-size+size*v*.93)}
      g.lineTo(x,y+size*.1);g.closePath()
     }g.fill()
    }
   }
   g.globalAlpha=1
  });
  const soft=g.createLinearGradient(0,h*.53,0,h);soft.addColorStop(0,bg+'00');soft.addColorStop(1,bg+'da');g.fillStyle=soft;g.fillRect(0,0,w,h)
 }
 function resetWeather(){
  seed=717;
  const count=Math.max(.2,Math.min(1.7,w*h/1450000))*opt.amount/60;
  const particles=(n,cap)=>Array.from({length:Math.min(cap,Math.ceil(n*count))},()=>({x:rnd()*w,y:rnd()*h,r:rnd(),p:rnd()*6.28}));
  night=particles(210,480);snow=particles(108,235);net=particles(84,140);restart()
 }
 // Silk fans anchored to the corners. The cursor gently pulls nearby strands.
 function silk(x,y,sx,sy,r,t){
  const live=active.motion&&!reduced.matches&&mouse;
  const count=7, rings=3+Math.round(opt.amount/13);
  const point=(i,j)=>{
   let angle=i*Math.PI/(2*count)+.039*Math.sin(i*9.36);
   let d=r*((j/rings)**1.35)*(1+.045*Math.cos(i*3+j));
   let u=x+sx*d*Math.cos(angle),v=y+sy*d*Math.sin(angle);
   if(live){
    const dx=mouse[0]-u,dy=mouse[1]-v,p=.17*Math.exp(-(dx*dx+dy*dy)/12500);
    u+=dx*p;v+=dy*p
   }
   return [u,v]
  };
  ctx.save();
  const grad=ctx.createRadialGradient(x,y,0,x,y,r*1.03);
  grad.addColorStop(0,'#ffa9b4');grad.addColorStop(.48,'#ffd3cb9c');grad.addColorStop(1,'#ff496102');
  ctx.strokeStyle=grad;ctx.lineWidth=.85;ctx.globalAlpha=.78;
  ctx.beginPath();
  for(let i=0;i<=count;i++){
   ctx.moveTo(x,y);
   for(let j=1;j<=rings;j++)ctx.lineTo(...point(i,j))
  }
  for(let j=1;j<=rings;j++){
   let [u,v]=point(0,j);ctx.moveTo(u,v);
   for(let i=1;i<=count;i++){
    const [a,b]=point(i,j);
    ctx.quadraticCurveTo(x+(u+a-2*x)*.453,y+(v+b-2*y)*.453,a,b);
    u=a;v=b
   }
  }
  ctx.stroke();
  for(let i=1;i<count;i++){
   const [u,v]=point(i,2+i*5%(rings-1));
   ctx.fillStyle=i%2?'#ff3656':'#fff4eb';ctx.globalAlpha=.56+.34*Math.cos(i*4+t*1.5);
   ctx.beginPath();ctx.arc(u,v,1.35,0,Math.PI*2);ctx.fill()
  }
  ctx.restore()
 }
 function paint(){
  ctx.clearRect(0,0,w,h);let t=elapsed;
  const [,bg,surface,a,b]=palette;
  if(active.stars){
   for(const p of night){
    let x=p.x,y=p.y,r=.35+p.r**4*1.35;
    ctx.globalAlpha=(.61+.28*Math.sin(t*1.8+p.p))*(1-y/h*.67);
    ctx.fillStyle=p.r<.6?a:'#fff';ctx.beginPath();ctx.arc(x,y,r,0,6.29);ctx.fill();
    if(p.r>.91){
     ctx.globalAlpha*=.76;ctx.beginPath();ctx.moveTo(x-r*3,y);ctx.lineTo(x,y-r*.38);ctx.lineTo(x+r*3,y);ctx.lineTo(x,y+r*.38);ctx.fill();
     ctx.fillRect(x-.45,y-r*3.8,.9,r*7.6)
    }
   }
  }
  if(active.web&&state.theme==='brood'){
   const r=Math.min(w*.34,h*.59);
   silk(-22,-17,1,1,r,t);silk(w+12,h+12,-1,-1,r*.82,t+1.5)
  }else if(active.web){
   let nodes=net.map(p=>[p.x+24*Math.sin(t*.28+p.p),p.y+20*Math.cos(t*.32+p.p)]);
   if(mouse&&active.motion&&!reduced.matches)nodes.push(mouse);
   let range=Math.min(196,Math.max(120,w*.126));ctx.strokeStyle=a;ctx.lineWidth=.85;ctx.fillStyle=a;
   for(let i=0;i<nodes.length;i++){
    const [x,y]=nodes[i];ctx.globalAlpha=.6;ctx.beginPath();ctx.arc(x,y,1.5,0,6.29);ctx.fill();
    for(let j=i+1;j<nodes.length;j++){
     let [u,v]=nodes[j],d=(x-u)**2+(y-v)**2;
     if(d>range*range)continue;
     ctx.globalAlpha=(1-Math.sqrt(d)/range)*(nodes[j]===mouse?.88:.38);
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
    }
   }
  }
  if(active.snow){
   for(let p of snow){
    if(state.theme==='qutik'){
     const x=(p.x+Math.sin(p.p+t*.62)*30+t*21+w)%w,y=h+8-(p.y+t*(18+p.r*40))%(h+16);
     ctx.globalAlpha=.4+p.r*.45;ctx.fillStyle=p.r<.5?a:'#ffca77';
     ctx.beginPath();ctx.ellipse(x,y,.5+p.r,1+p.r*3,.48,0,6.29);ctx.fill();continue
    }
    let x=(p.x+Math.sin(p.p+t*.48)*32+8*t+w)%w,y=(p.y+t*(14+p.r*32))%(h+18)-9;
    ctx.globalAlpha=.3+p.r*.52;ctx.fillStyle=state.theme==='rose'?'#ffc9df':'#f6fcff';
    let r=.55+p.r**2*2.35;ctx.beginPath();ctx.ellipse(x,y,r,state.theme==='rose'?r*1.9:r,t*.8+p.p,0,6.29);ctx.fill()
   }
  }
  ctx.globalAlpha=1
 }
 function run(time){
  if(time-tick>=40){elapsed+=Math.min(.08,(time-tick)/1000);tick=time;paint()}
  raf=requestAnimationFrame(run)
 }
 function restart(){
  cancelAnimationFrame(raf);raf=0;paint();
  if(!document.hidden&&active.motion&&!reduced.matches&&(active.web||active.stars||active.snow)){tick=performance.now();raf=requestAnimationFrame(run)}
 }
 function resize(){
  w=innerWidth;h=innerHeight;const zoom=Math.min(1.5,devicePixelRatio,1920/w);
  for(let layer of [sky,canvas]){layer.width=Math.ceil(w*zoom);layer.height=Math.ceil(h*zoom);layer.getContext('2d').setTransform(zoom,0,0,zoom,0,0)}
  landscape();resetWeather()
 }
 let timer;
 window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(resize,120)});
 window.addEventListener('pointermove',e=>{mouse=[e.clientX,e.clientY]},{passive:true});
 document.documentElement.addEventListener('pointerleave',()=>mouse=null);
 document.addEventListener('visibilitychange',restart);reduced.addEventListener('change',apply);
 window.addEventListener('keydown',e=>{if(e.ctrlKey&&e.code==='Comma'){e.preventDefault();panel.open?panel.close():panel.showModal()}});
 apply();
 return {open:()=>panel.showModal(),close:()=>panel.close(),refresh:restart}
})();
