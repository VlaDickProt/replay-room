'use strict';
// Each render replaces the navigation buttons. Decorate once after a render,
// without polling during map playback or touching the underlying match data.
(()=>{
  const byId=id=>document.getElementById(id);
  const crests=[
    'M12 1 8 9l4 12 4-12z M1 5l6 3 3 11-7-8z M23 5l-6 3-3 11 7-8z M3 14l6 5 3 4-7-5Z M21 14l-6 5-3 4 7-5Z',
    'M1 1l10 8v5L5 9z M23 1 13 9v5l6-5Z M7 1l5 3 5-3-5 6z M2 10l8 6 2 7-7-7Z M22 10l-8 6-2 7 7-7Z'
  ];
  const glyph=side=>'<svg width="23" height="23" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="'+crests[side]+'"/></svg>';
  const nav=byId('nav');
  function decorate(){
    const active=nav.querySelector('.on');
    if(!active)return;
    active.setAttribute('aria-current','page');
    byId('top').textContent=active.textContent;
    const pane=document.body.dataset.pane;
    if(pane!=='7'&&pane!=='8'){
      // Label the map shortcuts, including the clickable farm windows and purchases.
      byId('personal').querySelectorAll('button').forEach(button=>{
        button.setAttribute('aria-pressed',String(button.classList.contains('active')));
        button.setAttribute('aria-label',button.title);
      });
      const left=byId('left');
      left.querySelectorAll('.barline[onclick]').forEach(line=>{
        line.tabIndex=0;
        line.setAttribute('role','button');
        line.title=line.querySelector('time')?'Показать покупку на карте':'Показать период на карте';
        line.onkeydown=e=>{
          if(e.key==='Enter'||e.key===' '){e.preventDefault();line.click()}
        };
      });
      left.querySelectorAll('.case button').forEach(b=>b.title='Перейти к моменту на карте');
      // Keep the forest key in sync with the current palette.
      const forest=left.querySelector('.barline:not(.row)')?.previousElementSibling?.querySelector('span:last-child');
      if(forest)forest.style.color='var(--b)';
      return;
    }
    const special=byId('special'),banner=special.querySelector('.feature');
    if(!banner||banner.dataset.ink)return;
    banner.dataset.ink='true';
    if(pane==='8'){
      banner.querySelectorAll('h2').forEach((el,i)=>el.insertAdjacentHTML(i?'beforeend':'afterbegin',glyph(i)));
      return;
    }
    const rows=[...special.querySelectorAll('button.teamrow')];
    const peak=Math.max(1,...rows.map(row=>parseFloat(row.lastElementChild.textContent)));
    rows.forEach(row=>{
      const cell=row.lastElementChild;
      cell.style.setProperty('--extent',parseFloat(cell.textContent)/peak*100+'%');
      row.setAttribute('aria-pressed',String(row.classList.contains('active')));
      row.title=row.querySelector('strong').textContent+' · '+row.querySelector('small').textContent;
    });
    special.querySelectorAll('.teamlabel').forEach((label,i)=>{
      label.querySelector('.mark').outerHTML=glyph(i);
    });
    special.querySelectorAll('.valuegrid .row').forEach(line=>{
      const [points,weight]=line.querySelector('b').textContent.split('/').map(Number);
      if(weight>0&&Number.isFinite(points)){
        line.style.setProperty('--points',Math.min(points/weight*100,100)+'%');
      }
    });
    const leader=rows.find(row=>row.querySelector('.gold'));
    if(leader){
      const medal=document.createElement('button');
      medal.type='button';
      medal.className='rr-medal';
      medal.title='Выбрать лидера по полезности';
      medal.setAttribute('aria-label',medal.title);
      medal.append(leader.querySelector('img').cloneNode());
      medal.addEventListener('click',()=>leader.click());
      banner.firstElementChild.prepend(medal);
    }
  }
  new MutationObserver(decorate).observe(nav,{childList:true});
  decorate();
})();
