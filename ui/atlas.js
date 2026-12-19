'use strict';
const vault=(()=>{
 const panel=$('vault'),list=$('demoList'),query=$('demoQuery');
 const svg=path=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
 const clock=svg('M12 3a9 9 0 1 1-.01 0M12 7v5l3 2');
 const arrow=svg('M5 19 19 5M6 5h13v13');
 const file=svg('M5 2h10l4 4v16H5zM14 2v5h5M9 10l5 4-5 4z');
 const covers=[...document.querySelectorAll('[data-cover]')];
 function scene(key){
  if(!covers.some(b=>b.dataset.cover===key))key='qutik';
  document.body.dataset.scene=key;
  for(const b of covers)b.setAttribute('aria-pressed',String(b.dataset.cover===key))
 }
 for(const b of covers)b.onclick=()=>{
  scene(b.dataset.cover);
  try{localStorage.setItem('rr.cover',b.dataset.cover)}catch{}
 };
 try{scene(localStorage.getItem('rr.cover'))}catch{scene('qutik')}
 function card(id){
  let info=archive[id];
  try{const past=JSON.parse(localStorage.getItem('past:'+id));if(past?.length>=4||!info)info=past||info}catch{}
  const head='<div class="row archiveID"><b>#'+id+'</b><span>'+arrow+'</span></div>';
  if(!info)return '<button onclick="send(\'open:'+id+'\')">'+head+'Открыть разбор</button>';
  const faces=info[2].map(h=>/^npc_dota_hero_[a-z0-9_]+$/.test(h)?'<img alt="" title="'+h.slice(14).replaceAll('_',' ')+'" src="../assets/heroes/'+h+'.webp">':'');
  const winner=info[1],scores=info[3];
  const result=['','','Победа Radiant','Победа Dire'][winner]||'Матч';
  const score=scores?'<span class="duel"><b class="green">'+Number(scores[0])+'</b><i>:</i><b class="red">'+Number(scores[1])+'</b></span>':'';
  return '<button class="result'+winner+'" onclick="send(\'open:'+id+'\')">'+head+
   '<div class="matchstrip">'+faces.slice(0,5).join('')+'<i></i>'+faces.slice(5).join('')+'</div>'+
   '<div class="row outcome"><small class="'+(winner===2?'green':'red')+'">'+result+'</small>'+score+'<small>'+clock+fmt(info[0])+'</small></div></button>'
 }
 let rows=[];
 function renderList(){
  const q=query.value.trim().toLowerCase().replace(/^#/,'');
  let count=0;
  list.innerHTML=rows.map(([name,size,stamp],index)=>{
   if(!name.toLowerCase().includes(q))return '';
   count++;
   const id=name.match(/^([0-9]+)(?:_[0-9]+)?\.dem$/i)?.[1];
   const saved=id&&previous.includes(Number(id));
   const date=stamp?new Date(stamp*1000).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
   return '<div class="fileRow"><button class="demoFile" data-replay="'+index+'" title="Разобрать '+esc(name)+'">'+file+
    '<span><strong>'+esc(name)+'</strong><small>'+date+'　·　'+(size/1048576).toFixed(1)+' МБ</small></span><b>'+(saved?'Заново':'Разобрать')+'</b></button>'+
    (saved?'<button class="readSaved" data-report="'+id+'">К отчёту '+arrow+'</button>':'')+'</div>'
  }).join('')||'<p>'+(rows.length?'Таких записей нет. Измени запрос.':'В папке Dota 2 записей нет. Выбери файл из другой папки.')+'</p>';
  $('demoCount').textContent=count+' / '+rows.length;
  list.scrollTop=0
 }
 function show(files){
  if(!$('loading').hidden)return;
  stopPlay();rows=files;query.value='';renderList();
  if(!panel.open)panel.showModal();
  query.focus()
 }
 list.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  panel.close();
  send(b.dataset.report?'open:'+b.dataset.report:'replay:'+rows[+b.dataset.replay][0])
 };
 query.oninput=renderList;
 query.onkeydown=e=>{if(e.key==='Enter')list.querySelector('.demoFile')?.click()};
 $('vaultClose').onclick=()=>panel.close();
 $('browseDemo').onclick=()=>{panel.close();send('browse')};
 panel.onclick=e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)panel.close()}};
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey&&e.code==='KeyO'){e.preventDefault();if(!document.querySelector('dialog[open]'))send('pick')}
 });
 return {show,card}
})();

