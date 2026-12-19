'use strict';
const $=id=>document.getElementById(id),fmt=t=>(t<0?'−':'')+[Math.floor(Math.abs(t)/60),Math.floor(Math.abs(t)%60)].map(n=>String(n).padStart(2,'0')).join(':'),num=n=>n.toLocaleString('ru-RU'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const bridge=window.chrome?.webview,roles=['Керри','Мид','Офлейн','Поддержка','Полная поддержка'],order=[0,7,8,1,2,3,4,5,6];
let M,D,pictures={},face=[],page=0,mode=0,now=0,timer=null,speed=4,lo=0,hi=0,selected=0,cache=[],note;
function toast(message){clearTimeout(note);$('toast').hidden=false;$('toast').textContent=message;note=setTimeout(()=>$('toast').hidden=true,6500)}
function send(command){if(command==='pick'&&!$('loading').hidden)return;if(bridge)bridge.postMessage(command);else toast('Открой Replay Room через приложение.')}
// History is local to the current replay. The first entry always returns home.
let trail=[[-1,-1]],cursor=0;
function trackSection(i){
 const who=i<0?-1:selected;
 if(trail[cursor][0]!==i||trail[cursor][1]!==who){
  trail.splice(++cursor,Infinity,[i,who]);
  if(trail.length>80){trail.splice(1,1);cursor--}
 }
 const flags=(cursor>0?1:0)+(cursor+1<trail.length?2:0);
 bridge?.postMessage('caption:page:'+flags+':'+(i<0?'Dota 2':sections[i]));
}
function captionAction(action){
 if($('vault').open){$('vault').close();if(action==='open')return}
 if(action==='style'){
  if($('zoom').open)$('zoom').close();
  return $('design').open?look.close():look.open()
 }
 if(!$('loading').hidden)return;
 if($('design').open)look.close();
 if($('zoom').open)$('zoom').close();
 if(action==='open')return send('pick');
 const dest=cursor+(action==='back'?-1:1);
 if(!trail[dest]||!M)return;
 cursor=dest;
 const [i,who]=trail[cursor];
 if(i<0)return backHome();
 if($('app').hidden){
  $('home').hidden=true;$('app').hidden=false;
  document.body.classList.add('inmatch');look.refresh()
 }
 chooseHero(who,i,false)
}
function receive(data){
 if(data.replays)return vault.show(data.replays);
 if(data.caption)return captionAction(data.caption);
 if(data.library){
  previous=data.library;showHistory(false);
  $('recent').hidden=!data.library.length;
  $('saved').innerHTML='<option value="">История матчей</option>'+data.library.map(x=>'<option value="'+x+'">#'+x+'</option>').join('');
  return
 }
 if(data.progress){$('loading').hidden=false;$('progress').style.width=data.progress+'%';$('percent').textContent=data.progress+'%';$('phase').textContent=data.progress<6?'Читаем составы и пики':data.progress<95?'Разбираем события боя и маршруты':'Считаем вклад каждого игрока';return}
 if(data.uncached)return toast('Не удалось сохранить матч в историю.');
 $('loading').hidden=true;
 if(data.error)return toast(data.error);
 if(!data.frames||!data.players||data.players.length!==10||!data.scores)return toast('Неполные данные матча. Загрузи исходную демку.');
 trail=[[-1,-1]];cursor=0;remember(data);stopPlay();M=data;cache=[];hi=M.end;lo=0;now=Math.min(600,hi);page=0;
 try{const rr=JSON.parse(localStorage.getItem('rr:'+M.id));if(Array.isArray(rr)&&rr.length===10&&[0,5].every(n=>rr.slice(n,n+5).sort().join('')==='01234'))M.roles=rr}catch{}
 let recent=Number(localStorage.getItem('hero:'+M.id)??-1);
 selected=recent>=0&&recent<10?recent:M.scores.map((s,i)=>s[M.roles[i]][0]).reduce((best,v,i,arr)=>v>arr[best]?i:best,0);
 $('home').hidden=true;$('app').hidden=false;document.body.classList.add('inmatch');look.refresh();
 $('interval').innerHTML='<option value="-1">Весь матч</option>'+Array.from({length:Math.ceil(hi/300)},(_,j)=>'<option value="'+j*300+'">'+fmt(j*300)+' – '+fmt(Math.min(hi,j*300+300))+'</option>').join('');
 $('seek').min=0;$('seek').max=hi;
 face=M.players.map(p=>{let im=new Image();im.src=A+'heroes/'+p[0]+'.webp';return im});
 chooseHero(selected,7,false);terrain();setMode(0);face.forEach(im=>im.onload=()=>{if(page<6)draw()})
}
function portrait(i){return A+'heroes/'+M.players[i][0]+'.webp'}
function chooseHero(i,target=0,remember=true){
 selected=i;if(remember)localStorage.setItem('hero:'+M.id,i);
 D=cache[i]??=analyse(M,i);pictures=D.pictures;
 $('personal').innerHTML=M.players.map((p,j)=>(j===5?'<b>VS</b>':'')+'<button class="'+(j===i?'active':'')+'" title="'+esc(p[1]+' · '+p[2])+'" onclick="chooseHero('+j+','+(target>=6?0:target)+')"><img src="'+portrait(j)+'"><span class="'+(j<5?'green':'red')+'">'+(M.roles[j]+1)+'</span></button>').join('');
 initHero();render(target)
}
function changeRole(r){
 let i=selected,b=i<5?0:5,j=M.roles.indexOf(+r,b);if(j<0||j>=b+5)return;
 [M.roles[i],M.roles[j]]=[M.roles[j],M.roles[i]];cache[i]=cache[j]=null;
 localStorage.setItem('rr:'+M.id,JSON.stringify(M.roles));chooseHero(i,7)
}
function teamView(){
 const rating=i=>M.scores[i][M.roles[i]][0],indices=M.players.map((_,i)=>i),sorted=indices.slice().sort((a,b)=>rating(b)-rating(a)),lead=sorted[0],player=i=>esc(M.players[i][1]);
 const row=i=>'<button class="teamrow '+(i===selected?'active':'')+'" onclick="chooseHero('+i+',7)"><div class="who"><img src="'+portrait(i)+'"><span><strong>'+player(i)+'</strong><small>'+(M.roles[i]+1)+' · '+esc(M.players[i][2])+'</small></span></div><span class="dim">'+M.kda[i].join('/')+'</span><b class="'+(i===lead?'gold':'')+'">'+rating(i).toFixed(1)+'</b><b class="'+(i<5?'green':'red')+'">'+(M.shares[i]/10).toFixed(1)+'%</b></button>';
 const side=n=>'<div class="box"><div class="row"><span class="teamlabel '+(n?'red':'green')+'"><i class="mark"></i>'+(n?'Dire':'Radiant')+'</span><small>'+(M.winner===n+2?'Победа':'')+'</small></div><div class="teamrow head"><span style="text-align:left">Игрок и роль</span><span>У / С / П</span><span>Балл</span><span>Вклад</span></div>'+sorted.filter(i=>Math.floor(i/5)===n).map(row).join('')+'</div>';
 let i=selected,[score,pts,w]=M.scores[i][M.roles[i]],s=M.stats.slice(i*10,i*10+10),k=M.kda[i],teamKills=M.kda.filter((_,j)=>Math.floor(j/5)===Math.floor(i/5)).reduce((a,r)=>a+r[0],0);
 let vals=[Math.round((k[0]+k[2])*100/Math.max(teamKills,1))+'%',k[1]+' смертей',num(s[8]),num(s[9]),s[2]+' с · '+num(s[3])+' HP',s[4]+' обс. · '+s[5]+' сентри · '+s[7]+' снято · '+s[6]+' стаков',s[1]+' LH'],cats=['Участие в убийствах','Выживаемость','Урон героям','Урон строениям','Контроль и лечение','Обзор и стаки','Добивания'];
 let gain=pts.indexOf(Math.max(...pts)),loss=pts.map((v,j)=>w[j]-v),low=loss.indexOf(Math.max(...loss));
 let body='<div class="card feature row"><div><div class="over">Лидер по полезности</div><h2 class="gold">'+player(lead)+'　'+rating(lead).toFixed(1)+' <small>/ 100</small></h2></div><div><div class="over">Сильнее по драфту</div><div class="focus">'+draftName()+'</div></div><button class="on" onclick="render(8)">Смотреть пики →</button></div><div class="duo">'+side(0)+side(1)+'</div>';
 body+='<div class="box"><div class="row"><h2>'+player(i)+'　<span class="ice">'+score.toFixed(1)+'</span></h2><select title="Уточнить позицию" onchange="changeRole(this.value)">'+roles.map((n,j)=>'<option value="'+j+'" '+(M.roles[i]===j?'selected':'')+'>'+(j+1)+' · '+n+'</option>').join('')+'</select><button class="primary" onclick="chooseHero('+i+')">Личный разбор →</button></div><p style="margin:12px 0"><span class="green">Сильная сторона · '+cats[gain]+'</span>　<span class="red">Резерв · '+cats[low]+'</span></p><div class="valuegrid">'+cats.map((n,j)=>'<div class="row"><span>'+n+'</span><small>'+vals[j]+'</small><b class="ice">'+pts[j].toFixed(1)+' / '+w[j]+'</b></div>').join('')+'</div><details><summary>Как считаются баллы и вклад</summary><p>Позиции определены по линии и раннему фарму. Уточнение позиции меняет роли двух игроков. Баллы показывают выполнение ориентиров для роли. Низкая оценка не доказывает намеренный проигрыш.</p><p>За участие — максимум при 80% убийств команды. Выживаемость — 1 / (1 + 6 × смертей в минуту). Ориентиры в минуту по позициям 1–5 для урона героям — 910, 900, 730, 490, 360. По строениям — 240, 165, 90, 45, 40. Станы в секундах + лечение / 180 — 1, 1, 1.5, 1.2, 1.2. Обсерверы + 0.55 × сентри + 0.8 × стаки + 1.35 × снятые варды — 0.24, 0.24, 0.28, 0.8, 0.95. Добивания — 10, 9, 7, 4, 3.</p><p>Вклад — доля в результате своей команды по семи категориям с весами 25, 5, 23, 17, 14, 11 и 5%. Пустые категории исключены. Ориентиры авторские.</p></details></div>';
 let eco=M.economy,peak=Math.max(1,...eco.map(x=>Math.abs(x[1]))),pts2=eco.map(([t,v])=>(1000*t/M.end).toFixed(1)+','+(60-55*v/peak).toFixed(1)).join(' ');
 let shifts=eco.slice(12).map(([t,v],j)=>[t,v-eco[j][1]]).sort((a,b)=>a[1]-b[1]);
 body+='<div class="card"><div class="row"><h2>Преимущество по ценности</h2><small>Пик разницы · '+num(peak)+'</small></div><svg viewBox="0 0 1000 120" preserveAspectRatio="none" class="chart"><defs><linearGradient id="ec" x1="0" x2="0" y1="0" y2="120" gradientUnits="userSpaceOnUse"><stop offset=".5" stop-color="#57e7c2"/><stop offset=".5" stop-color="#ff887e"/></linearGradient></defs><path d="M0 60H1000" stroke="#71819c" stroke-dasharray="4 5"/><polyline points="'+pts2+'" stroke="url(#ec)" fill="none" stroke-width="3"/></svg><div class="row">'+(shifts.length?[shifts.at(-1),shifts[0]].map(([t,v])=>'<button onclick="chooseHero('+i+',4);jump('+t+')" class="'+(v>0?'green':'red')+'">'+fmt(Math.max(0,t-120))+' – '+fmt(t)+'　+'+num(Math.abs(v))+' '+(v>0?'Radiant':'Dire')+' ↗</button>').join(''):'')+'</div></div>';
 return body
}
function draftName(){let p=M.stages.at(-1)?.[2];return p==null?'Нет оценки':p===50?'Равная оценка':(p>50?'Radiant ':'Dire ')+Math.max(p,100-p).toFixed(1)+'%'}
function draftView(){
 let stages=M.stages;
 if(!stages.length)return box('Драфт','Не удалось сопоставить героев с локальным справочником.');
 const [a,b,p,x,y]=stages.at(-1),axes=['Контроль','Инициация','Передняя линия','Урон и рост','Поддержка','Пуш','Против мобильности'],bar=v=>'<div class="sharebar"><div class="sharefill" style="width:'+v+'%"></div></div>';
 const order=axes.map((_,i)=>i).sort((i,j)=>Math.abs(x[j]-y[j])-Math.abs(x[i]-y[i])),k=order[0];
 let html='<div class="card feature"><div class="row"><h2 class="green">Radiant　'+p.toFixed(1)+'%</h2><small>Итоговый драфт</small><h2 class="red">'+(100-p).toFixed(1)+'%　Dire</h2></div>'+bar(p)+'<p>Доля силы состава по набору ролей, не вероятность победы. '+(Math.abs(x[k]-y[k])>.05?'Главное отличие — '+axes[k].toLowerCase()+' у '+(x[k]>y[k]?'Radiant':'Dire')+'.':'')+'</p></div><div class="card"><div class="row"><h2>Как менялись пики</h2><small>Подсвечены новые герои</small></div>';
 let seen=new Set();
 const faces=s=>'<div class="teamfaces">'+s.slice().sort((i,j)=>Number(seen.has(j))-Number(seen.has(i))).map(i=>'<button title="'+esc(M.players[i][1])+'" onclick="chooseHero('+i+')" class="avatar '+(!seen.has(i)?'fresh':'')+'"><img src="'+portrait(i)+'"></button>').join('')+'</div>';
 for(let [j,[l,r,pct]] of stages.entries()){
  html+='<div class="stage"><div class="row"><span class="green">'+pct.toFixed(1)+'%</span><small>'+(j===stages.length-1?'Финал':'Этап '+(j+1))+' · '+l.length+' на '+r.length+'</small><span class="red">'+(100-pct).toFixed(1)+'%</span></div><div class="row">'+faces(l)+'<small>VS</small>'+faces(r)+'</div></div>';seen=new Set(l.concat(r))
 }
 html+='</div><div class="card"><h2>Сильные стороны составов</h2>'+order.map(i=>'<div class="axis"><div><small>'+x[i].toFixed(1)+'</small><i style="width:'+x[i]*5+'%"></i></div>'+axes[i]+'<div><small>'+y[i].toFixed(1)+'</small><i style="width:'+y[i]*5+'%"></i></div></div>').join('')+'<details><summary>Методика и ограничения</summary><p>Учитываем раскрытые равные составы и теги героев OpenDota. Максимумы по контролю, инициации, передней линии, урону, поддержке, пушу и ответу на мобильность — 16, 14, 14, 20, 12, 12 и 12. Каждый тег закрывает 58% оставшегося веса. Для последнего критерия сопоставляем контроль с побегами соперника. Процент — доля баллов команды в сумме двух оценок. Патч, конкретные контрпики, игроки и результат матча не учитываются.</p></details></div>';
 return html
}

let previous=[],expanded=false;
const archive=window.savedPreviews||{};
function remember(d){
 let summary=[d.end,d.winner,d.players.map(x=>x[0]),[0,5].map(i=>d.kda.slice(i,i+5).reduce((a,k)=>a+k[0],0))];archive[d.id]=summary;
 try{localStorage.setItem('past:'+d.id,JSON.stringify(summary))}catch{}
}
function showHistory(expand=!expanded){
 expanded=expand;$('showall').hidden=previous.length<=3;
 $('showall').textContent=expand?'Свернуть':'Все матчи · '+previous.length;
 $('history').innerHTML=previous.slice(0,expand?previous.length:3).map(id=>{
 return vault.card(id);
 }).join('')
}
function backHome(){trackSection(-1);stopPlay();$('home').hidden=false;$('app').hidden=true;document.body.classList.remove('inmatch');showHistory(false);look.refresh();window.scrollTo(0,0)}
