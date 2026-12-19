const paths=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M12 3 2 21h20z M12 9v5m0 3v.2','M3 20V9m6 11V4m6 16v-7m6 7V7','M3 3l18 18m0-18L3 21M3 8V3h5m8 0h5v5','M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15m6-12v15','M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4m-9 4v10','M3 12h4l3-9 4 18 3-9h4'];
const icon=i=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>';
const A='../assets/';
function picture(n,cls='tiny'){return pictures[n]?'<img class="'+cls+'" src="'+A+pictures[n]+'" alt="" loading="lazy">':''}
function named(n){return '<span class="iname">'+picture(n)+n+'</span>'}
function sequence(s){return s.split(' → ').map(v=>{let m=v.match(/^(−?\d+:\d\d) (.+)$/);if(!m)return v;let [what,target]=m[2].split(' на ');return m[1]+' '+named(what)+(target?' на '+named(target):'')}).join(' → ')}
let cat=0,limit=60;
function gallery(){
 let el=$('catalogue'),s=$('findicon').value.toLowerCase().trim().replaceAll(' ','_');
 let list=(window.art||[]).filter(n=>n.startsWith(['heroes/','items/','spellicons/'][cat])&&n.toLowerCase().includes(s));
 $('cats').innerHTML=['Герои','Предметы','Способности'].map((n,i)=>'<button class="'+(cat==i?'on':'')+'" onclick="cat='+i+';limit=60;gallery()">'+n+'</button>').join('');
 $('galleryCount').textContent=list.length+' изображений · включая варианты оформления';
 el.innerHTML=list.slice(0,limit).map(n=>{let name=n.split('/').pop().replace('npc_dota_hero_','').replace('npc_dota_','').replace('.webp','').replaceAll('_',' ');return '<button title="'+name+'" onclick="zoomart(this)"><img loading="lazy" src="'+A+n+'" alt="'+name+'"><small>'+name+'</small></button>'}).join('');
 $('loadmore').hidden=list.length<=limit
}
function zoomart(b){let img=b.querySelector('img');$('largeart').src=img.src;$('artname').textContent=img.alt;$('zoom').showModal()}
function catalogPage(){return '<div class="box"><div class="row"><h2>Библиотека иконок</h2><input placeholder="Поиск по английскому названию" id="findicon" oninput="limit=60;gallery()"></div><div class="tabs" id="cats"></div><small id="galleryCount"></small><div id="catalogue"></div><button id="loadmore" class="on" onclick="limit+=60;gallery()">Показать ещё</button></div>'}
function uses(item){
 let rows=D.casts.filter(([s])=>!!D.itemNames.includes(s)==item);
 return rows.length?box(item?'Активные предметы':'Способности и действия',rows.map(([s,c])=>'<div class="row barline">'+named(s)+'<b>× '+c+'</b></div>').join('')):''
}
function advice(){
 if(!D.ai)return '';
 return box('Разбор · '+D.ai.model,'<p class="aicopy">'+D.ai.text+'</p>')
}

const sections=['Обзор','Что исправить','Фарм','Сражения','Позиционка','Предметы','Иконки','Вклад в матч','Драфт'];
paths.push('M2 19v-5l4-3 4 3v5M14 19v-5l4-3 4 3v5M6 4a3 3 0 1 0 .1 0M18 4a3 3 0 1 0 .1 0','M4 3l15 2 1 9-9 7-7-8z M9 10l3 3 5-6');
function initHero(){
$('match').textContent='Матч  #'+D.id+'   /   '+fmt(D.end);
$('header').innerHTML='<div class="hero"><div class="crest">'+(picture(D.hero,'portrait')||D.hero.slice(0,2))+'</div><div><h1>'+D.hero+'</h1><p>'+D.side+'　·　'+D.role+'　·　'+D.player+'</p></div></div><span class="badge '+(D.win?'green':'red')+'">'+D.result+'</span>';
$('stats').innerHTML=D.stats.map(([value,label,sub],i)=>'<div><span class="'+['red','green','gold','ice'][i]+'">'+icon([1,2,3,6][i])+'</span><small>'+label+'</small><b>'+num(value)+'</b><small>'+sub+'</small></div>').join('');
$('method').textContent=D.method;
}
function box(title,inner){return '<div class="box"><h2>'+title+'</h2>'+inner+'</div>'}
function cases(rows,color='red'){return rows.map(([t,h,p,a,extra])=>'<article class="case"><div class="row"><span class="mark '+color+'"></span><h3>'+h+'</h3><button onclick="jump('+t+')">'+fmt(t)+(D.frames.length&&t>=0?' ↗':'')+'</button></div><p>'+p+'</p>'+(a?'<div class="advice"><b>→</b>'+a+'</div>':'')+(extra?'<details><summary>Подробнее</summary><p>'+sequence(extra)+'</p></details>':'')+'</article>').join('')||'<p style="margin-top:12px">Подходящих эпизодов нет.</p>'}
function bars(){let peak=Math.max(1,...D.windows.map(w=>w[1]+w[2]));return '<p style="margin:10px 0"><span class="green">● Линия</span>　<span style="color:#b6a4ff">● Лес</span>　·　по 5 минут</p>'+D.windows.map(([t,a,b,d])=>'<div class="barline" onclick="period('+t+')"><div class="row"><b>'+fmt(t)+'</b><small>'+a+' / '+b+'　·　денаи '+d+'</small><b>'+(a+b)+'</b></div><div class="track"><i style="width:'+100*a/peak+'%"></i><i style="width:'+100*b/peak+'%"></i></div></div>').join('')}
function render(i){
 page=i;trackSection(i);document.body.classList.toggle('books',i==6);document.body.classList.toggle('wide',i==4);$('top').textContent=sections[i];
 $('nav').innerHTML=order.map(j=>'<button onclick="render('+j+')" class="'+(i==j?'on':'')+'">'+icon(j)+sections[j]+'</button>').join('');
 document.body.classList.toggle('flat',i>=7);document.body.dataset.pane=i;stopPlay();
 if(i>=7){$('special').innerHTML=i===7?teamView():draftView();window.scrollTo(0,0);return}
 let body='';
 if(i==0)body=advice()+box('Что улучшить',cases(D.bad.slice(0,3))+'<button class="on" id="more" onclick="render(1)">Все точки роста →</button>')+box('Что получилось',cases(D.good.slice(0,2),'green'));
 if(i==1)body=box('На следующую игру','<p style="margin-top:10px">'+D.goal+'</p>')+box('Ошибки и риски',cases(D.bad));
 if(i==2)body=box('Темп фарма',bars())+box('Переходы и паузы', '<p>'+D.pattern+'</p>'+cases(D.gaps,'gold'));
 if(i==3)body=box('Смерти · последние 10 секунд',cases(D.deaths))+box('Размены на линии',cases(D.trades,'gold'))+box('Драки и объекты',cases(D.fights,'ice'))+box('Хорошие эпизоды',cases(D.good,'green'));
 if(i==4)body=box('Рискованные позиции','<p style="margin-top:10px">Нажми на время, чтобы увидеть расстановку за 5 секунд до события. На карте видны обе команды.</p>'+cases(D.pos,'gold'));
 if(i==6)body=catalogPage();
 if(i==5)body=uses(false)+uses(true)+box('Покупки',D.shop.map(([t,s])=>'<div class="row barline" onclick="jump('+t+')">'+named(s)+'<time>'+fmt(t)+'</time></div>').join(''));
 $('left').innerHTML=body;if(i==6){stopPlay();gallery();window.scrollTo(0,0);return}
 setMode(i==2?1:i==4||i==3?2:0);window.scrollTo(0,0)
}
const cv=$('map'),c=cv.getContext('2d'),xy=([x,y])=>[560+x*.058,560-y*.058],me=t=>D.frames[t]?.[D.me],alive=p=>p&&p[2]>0,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function dot(x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()}
function line(coords,color,w){c.beginPath();for(const [x,y] of coords)c.lineTo(x,y);c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.stroke()}
const base=document.createElement('canvas');base.width=base.height=1120;
function terrain(){
 let g=c.createLinearGradient(0,1120,1120,0);g.addColorStop(0,'#1c413f');g.addColorStop(.47,'#173634');g.addColorStop(.53,'#392b38');g.addColorStop(1,'#482b35');c.fillStyle=g;c.fillRect(0,0,1120,1120);
 let seed=31;function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<2000;i++){let x=rnd()*1120,y=rnd()*1120;dot(x,y,4+rnd()*17,rnd()<.6?'#08152029':'#cbd7ff08')}
 for(let i=0;i<1120;i+=112){line([[i,0],[i,1120]],'#ffffff0c',2);line([[0,i],[1120,i]],'#ffffff0c',2)}
 let river=[[0,104],[183,225],[242,329],[398,399],[552,555],[713,680],[884,757],[941,882],[1120,997]];
 line(river,'#132631',97);line(river,'#234560',74);line(river,'#366481',4);
 for(const l of [[[220,876],[176,756],[183,458],[182,257],[240,209],[712,220],[880,278]],[[220,876],[478,643],[597,520],[791,333],[880,278]],[[220,876],[330,915],[833,930],[920,853],[930,426],[880,278]]]){
 line(l,'#0e1926aa',44);line(l,'#657073',30);line(l,'#85918d',3)}
 for(const [a,x,y,f] of D.build){let [u,v]=xy([x,y]),cl=a==2?'#5cdbb7':'#f18a86';if(!a){dot(u,v,13,'#0c1826');dot(u,v,7,'#c7ab73');continue}
 c.save();c.translate(u,v);c.rotate(.785);let r=f?26:12;c.fillStyle='#101926';c.fillRect(-r-4,-r-4,2*r+8,2*r+8);c.fillStyle=cl;c.fillRect(-r,-r,r*2,r*2);c.restore()}
 base.getContext('2d').drawImage(cv,0,0)
}
let layer=document.createElement('canvas');layer.width=layer.height=1120;
function backdrop(){
 c.drawImage(base,0,0);
 if(mode==0){
 for(let t=lo+1;t<=hi;t++){let p=me(t-1),q=me(t);if(alive(p)&&alive(q)&&dist(p,q)<1100)line([xy(p),xy(q)],hi-lo>800?'#7fd8ff49':'#7fd8ffaf',5)}
 for(let [t] of D.deaths){if(t<lo||t>hi)continue;let p=me(Math.max(0,Math.floor(t)-1));if(!alive(p))continue;let [x,y]=xy(p);dot(x,y,19,'#9b3641');for(let s of [-1,1])line([[x-8,y-s*8],[x+8,y+s*8]],'#ffe0da',5)}
 }else if(mode==1){
 let pts=D.farm.filter(t=>t>=lo&&t<=hi&&alive(me(t))).map(t=>xy(me(t)));
 let heat=new Float32Array(280*280),peak=0;
 for(let [x,y] of pts){x=Math.round(x/4);y=Math.round(y/4);for(let i=-21;i<=21;i++)for(let j=-21;j<=21;j++){let v=(x+i)+(y+j)*280;if(v>=0&&v<heat.length)peak=Math.max(peak,heat[v]+=Math.exp(-(i*i+j*j)/92))}}
 let temp=document.createElement('canvas');temp.width=temp.height=280;let z=temp.getContext('2d'),im=z.createImageData(280,280);
 heat.forEach((v,i)=>{let r=Math.sqrt(v/(peak||1));im.data.set([Math.min(255,510*r),r<.6?210+65*r:255-(r-.6)*475,245*(1-r)**3,Math.min(240,680*r)],4*i)});
 z.putImageData(im,0,0);c.drawImage(temp,0,0,1120,1120)
 }
 layer.getContext('2d').drawImage(cv,0,0)
}
function draw(){
 c.drawImage(layer,0,0);$('clock').textContent=fmt(now);$('seek').value=now;
 let p=me(now),roster=D.frames[now]||[],labels=[];
 if(mode!==1){
 for(let t=Math.max(lo,now-15)+1;t<=now;t++){let a=me(t-1),b=me(t);if(alive(a)&&alive(b)&&dist(a,b)<1100)line([xy(a),xy(b)],'#ffdc80',8)}
 if(mode==2&&alive(p)){let [x,y]=xy(p);dot(x,y,87,'#ffffff14');c.strokeStyle='#ffffff88';c.lineWidth=3;c.stroke()}
 for(let i of [...roster.keys()].filter(i=>i!=D.me).concat(D.me)){
 let q=roster[i],own=i==D.me,col=own?'#ffda79':D.teams[i]==D.teams[D.me]?'#65efca':'#ff8686';
 if(mode==2)labels.push('<span class="'+(!alive(q)?'dim':own?'gold':D.teams[i]==D.teams[D.me]?'green':'red')+'">'+picture(D.heroes[i])+D.heroes[i]+'</span>');
 if(!alive(q)||(!own&&mode!==2))continue;let [x,y]=xy(q);let r=own?36:28;dot(x,y,r+9,'#0c1521');dot(x,y,r+5,col);
 if(face[i].naturalWidth){c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();c.drawImage(face[i],x-r*1.78,y-r,3.56*r,2*r);c.restore();continue}
 c.fillStyle='#0d1924';c.font='bold 29px Segoe UI';c.textAlign='center';c.fillText(own?'Я':i+1,x,y+10)}
 }
 $('roster').innerHTML=labels.join('');
 $('key').innerHTML=['<span class="ice">━ Весь путь</span>　<span class="gold">━ Последние 15 с</span>　<span class="red">✕ Смерть</span>','Мало　<span style="display:inline-block;width:110px;height:9px;background:linear-gradient(90deg,cyan,yellow,tomato)"></span>　Много добиваний','<span class="green">● Свои</span>　<span class="red">● Враги</span>　○ Радиус 1500'][mode];
 $('info').textContent=mode==1?'За период отмечено добиваний — '+D.farm.filter(t=>t>=lo&&t<=hi&&alive(me(t))).length+'. Позиция основного героя в момент добивания.':alive(p)?'Здоровье — '+p[2]+'　 ·　 Башни и лагеря показаны на старте.':'Герой погиб или позиция недоступна.';
}
function setMode(m){mode=m;$('modes').innerHTML=['Маршрут','Фарм','Все герои'].map((s,i)=>'<button class="'+(m==i?'on':'')+'" onclick="setMode('+i+')">'+s+'</button>').join('');document.querySelector('.controls').style.display=m==1?'none':'flex';if(m==1)stopPlay();backdrop();draw()}
function range(t){lo=Math.max(0,t);hi=t<0?D.end:Math.min(t+299,D.end);$('interval').value=t;$('seek').min=lo;$('seek').max=hi;now=Math.min(hi,Math.max(lo,now));backdrop();draw()}
function period(t){range(t);setMode(1);focusMap()}
function focusMap(){if(innerWidth<=830||page==4||cv.getBoundingClientRect().bottom>innerHeight)$('right').scrollIntoView({block:'nearest'})}
function jump(t){if(t<0)return;stopPlay();now=Math.max(0,Math.floor(t)-5);range(-1);setMode(2);focusMap()}
function stopPlay(){clearInterval(timer);timer=null;$('play').textContent='▶'}
function play(){if(timer)return stopPlay();if(now>=hi)now=lo;$('play').textContent='Ⅱ';timer=setInterval(()=>{if(now>=hi)return stopPlay();now++;draw()},1000/speed)}
$('interval').onchange=e=>range(+e.target.value);$('play').onclick=play;$('speed').onclick=()=>{speed=speed==16?1:speed*2;$('speed').textContent=speed+'×';if(timer){stopPlay();play()}};
$('seek').oninput=e=>{now=+e.target.value;draw()};
cv.onclick=e=>{if(mode===1)return;let r=cv.getBoundingClientRect(),q=[(e.clientX-r.left)*1120/r.width,(e.clientY-r.top)*1120/r.height],best=32,t0=-1;for(let t=lo;t<=hi;t++){let a=me(t);if(!alive(a))continue;let d=dist(q,xy(a));if(d<best){best=d;t0=t}}if(t0>=0){now=t0;draw()}};

window.addEventListener('dragover',e=>e.preventDefault());window.addEventListener('drop',e=>{e.preventDefault();toast('Для выбора записи нажми «Открыть демку».')});
if(bridge){bridge.addEventListener('message',e=>receive(e.data));send('ready')}
