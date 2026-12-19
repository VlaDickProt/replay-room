function analyse(M,id){
 const [key,hero,nick]=M.players[id],team=id<5?2:3,{end,build,frames}=M,heroes=M.players.map(p=>p[1]),teams=heroes.map((_,j)=>j<5?2:3),side=team===2?'Radiant':'Dire',win=team===M.winner;
 const short=n=>n.replace(/^npc_dota_(hero_)?|^item_/,'').replaceAll('_',' ').replace(/\b\w/g,x=>x.toUpperCase()),titles=Object.fromEntries(M.players.map(p=>[p[0],p[1]])),keys=M.keys,N=keys.map(k=>titles[k]||short(k)),players=keys.map(k=>M.players.findIndex(p=>p[0]===k)),pictures={},itemNames=[];
 M.players.forEach(p=>pictures[p[1]]='heroes/'+p[0]+'.webp');
 keys.forEach((s,i)=>{if(M.images[i])pictures[N[i]]=M.images[i];if(s.startsWith('item_'))itemNames.push(N[i])});
 const farm=[],deny=[],buy=[],use=[],kills=[],hits=[],taken=[],tower=[],objects=[],bad=[],good=[],gaps=[],pos=[],trades=[],fights=[],windows=[],deaths=[];
 for(let [t,k,ai,bi,ci,v,tm] of M.events){
  let a=players[ai],b=players[bi],who=keys[bi],other=b>=0&&teams[b]!==team;
  if(k===11&&b===id)buy.push([t,N[ci]]);
  if(k===17&&!who.includes('fillers')||k===4&&who==='npc_dota_roshan')objects.push([t,N[bi]]);
  if((k===5||k===6)&&a===id)use.push([t,N[ci],b]);
  if(k===4&&b>=0)kills.push([t,a,b]);
  if(k===4&&a===id&&t>=0){
    if(who.startsWith('npc_dota_neutral_'))farm.push([t,1]);
    if(/creep_(bad|good)guys|siege/.test(who))(tm===team?deny:farm).push([t,0])
  }
  if(k===0&&v>0&&v<100000){
   if(a===id&&other)hits.push([t,v,b]);
   if(a===id&&/tower|rax|roshan|_fort/.test(who))tower.push([t,v]);
   if(b===id&&a!==id)taken.push([t,v,a,N[ai]]);
  }
 }
 const dead=kills.filter(x=>x[2]===id).map(x=>x[0]),within=(ls,l,r)=>ls.filter(x=>x[0]>=l&&x[0]<r),sum=(ls,l,r)=>within(ls,l,r).reduce((a,x)=>a+x[1],0),acts=t=>within(use,t-10,t+.01).map(([v,s,b])=>fmt(v)+' '+s+(b>=0?' на '+heroes[b]:'')).join(' → ')||'Применений за 10 с нет.';
 const local=t=>{
  let row=frames[Math.floor(t)],p=row?.[id];if(!p?.[2])return;
  let enemies=[],friends=0,nearest=Infinity;
  row.forEach(([x,y,h],i)=>{if(h&&id!==i){let d=Math.hypot(x-p[0],y-p[1]);if(teams[i]===team){nearest=Math.min(nearest,d);if(d<=1500)friends++}else if(d<=1500)enemies.push(heroes[i])}});
  return {friends,enemies,nearest}
 };
 const risk=(priority,cat,row)=>bad.push([priority,cat,row]);
 for(let t of dead){
  let dm=sum(hits,t-10,t+.01),v=sum(taken,t-10,t+.01),z=local(t-5);
  let sources={};for(let x of within(taken,t-10,t+.01))sources[x[3]]=(sources[x[3]]||0)+x[1];
  deaths.push([t,'Смерть · получено '+num(v),'Урон героям за 10 с — '+num(dm)+'. '+Object.entries(sources).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([s,c])=>s+' '+num(c)).join(', '),'',acts(t)]);
  if(z){
   let a=z.friends+1,b=z.enemies.length,issue=b>a||a===1&&b;
   let row=[t,b>a?'В меньшинстве · '+a+' против '+b:a===1?'Смерть вдали от своих':'Смерть рядом с командой','За 5 с до смерти в радиусе 1500 — союзников '+(a-1)+', врагов '+b+'. '+(isFinite(z.nearest)?'До ближайшего союзника '+Math.round(z.nearest)+'.':'Все союзники мертвы.'),issue?'До входа в бой проверь, успеют ли свои дать контроль. Оставь путь назад к ближайшему союзнику.':'Сверь время первого контроля и доступность спасения. Проверь, мог ли ты отойти раньше.',(b?z.enemies.join(', ')+'. ':'')+acts(t)];
   pos.push(row);if(issue)risk(100+b,'pos',row)
  }
  if(!dm&&v>400)risk(86,'burst',[t,'Смерть без урона по героям','Получено '+num(v)+' за 10 с. Ответный урон по героям — 0.','Проверь, где тебя заметили. Дождись первого вражеского контроля из безопасной позиции.',acts(t)])
 }
 for(let t=10,last=-100;t<end-8;t+=2){
  if(t-last<60||dead.some(x=>Math.abs(x-t)<20))continue;
  let z=local(t-5);if(!z||z.friends||z.enemies.length<2)continue;
  let m=sum(taken,t-5,t+5),n=sum(hits,t-5,t+5);if(m<300||m<=n)continue;
  let row=[t,'Без подстраховки','Рядом '+z.enemies.join(', ')+'. За 10 с получено '+m+', нанесено '+n+'.','Перед выходом к волне выбери путь отхода и сохрани способность для выхода.'];last=t;pos.push(row);risk(61,'risk',row)
 }
 for(let t=0;t<end;t+=300){
  let w=within(farm,t,t+300),j=sum(w,t,t+300);windows.push([t,w.length-j,j,within(deny,t,t+300).length])
 }
 for(let t=0;t<Math.min(600,end);t+=15){
  let d=sum(hits,t,t+15),v=sum(taken.filter(x=>x[2]>=0&&teams[x[2]]!==team),t,t+15);if(Math.abs(d-v)<100)continue;
  let row=[t,'Размен по урону '+(d>=v?'+':'−')+Math.abs(d-v),'За 15 с нанесено '+d+', получено '+v+'. Добиваний — '+within(farm,t,t+15).length+'.',v>d?'Начни размен, когда соперник занят добиванием. Если подход опасен, перетяни агро.':'Посмотри, с какой дистанции удалось начать атаку. Повтори этот подход.'];
  if(v>d){trades.push(row);if(v-d>=150)risk(Math.min(80,40+(v-d)/10),'lane',row)}else if(!dead.some(x=>x>=t&&x<t+15))good.push([d-v,row])
 }
 let loops=0;
 for(let i=1;i<farm.length;i++){
  let [t,l]=farm[i-1],[u,q]=farm[i];if(l!==q&&u-t<=30)loops++;
  if(u-t<45||dead.some(x=>x>=t&&x<=u)||sum(hits,t,u)||sum(tower,t,u)||sum(taken,t,u)>200||frames.slice(Math.floor(t)+1,Math.floor(u)).some(f=>!f[id][2]))continue;
  let row=[t,Math.floor(u-t)+' с между добиваниями','До '+fmt(u)+' нет урона по героям и объектам.','Если ждал драку, посмотри, какой лагерь мог забрать по пути к команде.'];gaps.push(row);if(M.roles[id]<3)risk(Math.min(88,30+(u-t)/2),'farm',row)
 }
 let groups=[];
 for(let z of kills){
  if(!groups.length||z[0]-groups.at(-1).at(-1)[0]>15)groups.push([]);
  groups.at(-1).push(z);
  if(z[1]===id&&teams[z[2]]!==team&&!dead.some(x=>x>=z[0]-5&&x<=z[0]+10))good.push([400,[z[0],'Добивание без размена',heroes[z[2]]+' погиб. В следующие 10 с ты остался жив.','',acts(z[0])]])
 }
 for(let g of groups){
  if(g.length<2)continue;
  let t=g[0][0],l=t-10,r=g.at(-1)[0]+1,lost=g.filter(x=>teams[x[2]]===team).length,won=g.length-lost,dmg=sum(hits,l,r),f=within(farm,l,r).length,p=sum(tower,r,r+45);
  fights.push([t,'Погибло своих '+lost+', врагов '+won,'Урон по героям — '+dmg+'. За следующие 45 с по объектам — '+p+'.','',within(objects,l,r+45).map(x=>fmt(x[0])+' '+x[1]).join(', ')||'Объекты не взяты.']);
  if(won>lost&&p>=300&&dmg)good.push([Math.min(1600,p),[t,'Давление после драки','Урон героям — '+dmg+'. Следом ещё '+p+' по объектам.','После выигранной драки продолжай искать ближайшую доступную цель.']]);
  if(lost>=2&&!dmg&&f&&!p&&!dead.some(x=>x>=l&&x<=r))risk(65,'macro',[t,'Фарм во время потерь команды','Погибло своих — '+lost+'. Ты добил '+f+' крипов, урона по героям нет.','Проверь возможность телепорта. Если бой уже проигран, продвинь безопасную линию.'])
 }
 let used=new Set(),picked=[],rest=[];
 for(let [,cat,row] of bad.sort((a,b)=>b[0]-a[0])){if([...picked,...rest].some(x=>Math.abs(x[0]-row[0])<11))continue;(used.has(cat)?rest:picked).push(row);used.add(cat)}
 let counts=new Map();for(let [,s] of use)counts.set(s,(counts.get(s)||0)+1);
 let positives=good.sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
 let peak=windows.filter(w=>w[0]+300<=end).sort((a,b)=>b[1]+b[2]-a[1]-a[2])[0];
 if(peak&&M.roles[id]<3)positives.splice(1,0,[peak[0],'Лучший темп фарма','За 5 минут — '+(peak[1]+peak[2])+' крипов. Линия — '+peak[1]+', лес — '+peak[2]+'.','Посмотри порядок зачистки лагерей и волн.']);
 let st=M.stats.slice(id*10,id*10+10);
 return {hero,player:esc(nick),id:M.id,me:id,heroes,teams,frames,build,end,side,win,role:roles[M.roles[id]],result:M.winner?win?'Победа':'Поражение':'Без результата',pictures,itemNames,stats:[[M.kda[id].join(' / '),'У / С / П','Участие в убийствах · '+Math.round((M.kda[id][0]+M.kda[id][2])*100/Math.max(1,M.kda.filter((_,i)=>teams[i]==team).reduce((a,k)=>a+k[0],0)))+'%'],[st[1],'Добивания','Денаи по логу · '+deny.length],[st[8],'Урон героям','По постройкам · '+num(st[9])],[st[0],'Ценность','За минуту · '+Math.round(st[0]*60/end)]],windows,shop:buy,casts:[...counts].sort((a,b)=>b[1]-a[1]),bad:picked.concat(rest),goal:picked[0]?.[3]||'Проверяй ближайший объект и положение волн после боя.',good:positives,deaths,pos:pos.sort((a,b)=>a[0]-b[0]),trades,fights,gaps,pattern:'Линия ↔ лес за 30 с — '+loops+' раз. Нажми на пятиминутку для карты фарма.',farm:farm.map(x=>Math.floor(x[0])),method:'Снимки с шагом в секунду, карта схематичная. Враги показаны без тумана войны. Для тепла и пятиминуток взяты линейные, осадные и нейтральные крипы из журнала, по позиции основного героя. Иллюзии могут фармить отдельно. Общие добивания и урон взяты из командной статистики. Серии смертей с паузой до 15 с могут относиться к разным боям. Размены без учёта лечения. Советы по правилам, без учёта кулдаунов и голосовой связи.'}
}
