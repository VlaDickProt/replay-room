// Extra artwork for the appearance panel. The existing controls retain all their handlers.
(() => {
  const panel = document.getElementById('design');
  const glyphs = {
    prefhead: 'M12 1v3m0 16v3M1 12h3m16 0h3M3.3 12a8.7 8.7 0 1 1 17.4 0 8.7 8.7 0 1 1-17.4 0ZM17 7l-3.1 6.9L7 17l3.1-6.9L17 7Zm-6.9 3.1 3.8 3.8',
    scenery: 'M2 19 10 5l8 14H2Zm13-5 2-4 5 9h-4M7.4 10l2.2 1.5 2.7-2M16 5h.02',
    blur: 'M4 13H3V3h10v2M7 8h13a1 1 0 0 1 1 1v11H8a1 1 0 0 1-1-1V8Zm0 10 10-10m-5 12 9-9M7 13l5-5m6 12 3-3',
    glow: 'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0Z',
    stars: 'M10 4q.8 8 8 9-7.2.9-8 9-.8-8.1-8-9 7.2-1 8-9Zm8-2v6m-3-3h6m-2 12v4m-2-2h4',
    web: 'M12 2 3 8l3 11 11 2 4-13-9-6Zm0 0v10m-9-4 9 4 9-4M6 19l6-7 5 9M12 7l-4.5 3L9 15.5l5.5 1L16.5 10 12 7Z',
    snow: 'M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3 7l18 10M6 5 7.5 9.5 3 11m18 2-4.5 1.5L18 19M3 17 21 7m-3-2-1.5 4.5L21 11M3 13l4.5 1.5L6 19',
    motion: 'M9 4v16l13-8L9 4ZM5 8H2m3 4H1m4 4H2',
    resetlook: 'M3.5 11a8.5 8.5 0 1 1 2.8 7.4M3 5.2V11h5.8',
    local: 'M5 4h14v12H5zM2 19h20m-13-9 2 2 4-4'
  };
  const icon = key => '<svg aria-hidden="true" class="studio-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"><path d="'+glyphs[key]+'"/></svg>';
  for (const id of ['prefhead','resetlook']) panel.querySelector('#'+id).insertAdjacentHTML('afterbegin',icon(id));
  for (const label of panel.querySelectorAll('.pref')) {
    const control = label.querySelector('button');
    label.firstElementChild.insertAdjacentHTML('afterbegin',icon(control.id));
  }
  panel.querySelector('#cross').innerHTML = '<svg aria-hidden="true" class="studio-icon" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-width="1.7"><path d="M5 5 19 19M5 19 19 5"/></svg>';
  const hills = '<path fill="var(--three)" d="M0 49 19 40 27 44 45 30 55 37 74 28 93 43 114 32 146 41V90H0Z"/><path fill="var(--tile)" opacity=".7" d="M0 34 31 39 61 54 93 47 127 32 146 30V90H0Z"/>';
  const art = {
    brood:'<path fill="var(--tile)" d="M0 0h146v86H0z"/>',
    qutik: '<circle cx="74" cy="27" r="22" fill="#ff492b"/><path fill="var(--tile)" d="M0 19 51 24 0 23ZM0 45 83 21 51 36 0 57ZM146 4 89 26 146 12ZM146 6 72 26 146 2ZM0 37 81 25 0 41Z"/><path fill="var(--two)" d="m51 37 13-21h7L58 37zm12 0 13-21h7L70 37zm12 0 13-21h7L82 37z"/>',
    eclipse: '<circle cx="75" cy="27" r="19" fill="var(--one)"/><circle cx="74" cy="26" r="17" fill="var(--tile)"/><circle cx="75" cy="27" r="23" stroke="var(--two)" stroke-width=".5" fill="none"/><path d="M17 29h32m52 0h26M31 32h14m62 0h8M86 37l1 5 7 3-7 1-3 6-1-6-5-2 6-2z" stroke="var(--one)" fill="var(--one)"/>',
    neon: '<circle cx="71" cy="28" r="19" fill="var(--one)"/><path stroke="var(--three)" stroke-width="2" d="M51 25h40M51 31h40M51 37h40M51 43h40"/><path fill="var(--tile)" d="M0 50V26h12V14h10v22h5v-6h10V19h8v23h16v6h33V34h8V18h6v10h6V15h10v25h8V21h14v40H0z"/><path stroke="var(--two)" stroke-width="2" d="M15 20h4m-4 5h4m-4 5h4m16 6h-4m87-15h4m-4 5h4m-4 5h4m-16-9v14"/>',
    frost: '<path fill="var(--one)" d="M64 9a13 13 0 1 0 17 18A14 14 0 0 1 64 9Z"/>'+hills+
      '<path fill="var(--one)" opacity=".65" d="M32 40 45 30 55 37 46 34 43 39 42 36Zm25-5 17-7 19 15-19-11-3 4-1-4Z"/>',
    lilac: '<circle cx="70" cy="27" r="15" fill="url(#rr-lilac-orb)"/><ellipse cx="70" cy="27" rx="33" ry="5" transform="rotate(-21 70 27)" fill="none" stroke="var(--two)" stroke-width="1.6"/><path d="M56 26a14 14 0 0 1 27-4l-27 10Z" fill="url(#rr-lilac-orb)"/>',
    jade: '<path d="M0 32Q52 42 65 21T146 4V0Q94 4 78 14T0 32Z" fill="var(--one)" opacity=".41"/><path d="M38 43Q66 39 91 19T146 13" fill="none" stroke="var(--two)" opacity=".46"/>'+hills,
    peach: '<circle cx="72" cy="34" r="21" fill="var(--two)"/><path d="M24 33h92M9 39h89M46 46h58" stroke="var(--four)" stroke-width="2"/><path fill="var(--tile)" d="M0 29 24 37 49 48 78 51 115 34 146 30V90H0Z"/>',
    rose: '<circle cx="85" cy="23" r="14" fill="#ffe5f2"/><path fill="var(--tile)" d="m0 6 20 7 11 8 15 1 12-10-6 10 20-5-8 5-23 4-9-1 15 16-22-17L0 19Z"/>'+
      [[15,11],[29,14],[42,21],[59,12],[68,17],[50,29],[33,35],[114,27],[93,43],[127,19]].map(([x,y])=>'<g transform="translate('+x+' '+y+')">'+[0,72,144,216,288].map((a,i)=>'<ellipse transform="rotate('+a+')" cy="-3" ry="4" rx="2.5" fill="var(--'+(i%2?'one':'four')+')"/>').join('')+'</g>').join(''),
    basalt: '<circle cx="78" cy="24" r="15" stroke="#fff" stroke-width="1" opacity=".8" fill="var(--tile)"/><path fill="var(--three)" d="M0 41 37 25 57 41 73 31 89 39 119 23 146 44V90H0Z"/><path fill="var(--one)" opacity=".65" d="M0 41 37 25 25 40 37 35 15 52ZM45 46 73 31 67 42ZM84 42 119 23 106 39 114 35 78 58Z"/>'
  };
  for (const thumb of panel.querySelectorAll('#swatches .sample')) {
    const kind = thumb.parentElement.dataset.palette, id = 'rr-'+kind;
    const stars = Array.from({length:35},(_,i)=>'<circle cx="'+((i*33.2)%145)+'" cy="'+(3+i*i*5.31%35)+'" r="'+(i%6===0?1:.48)+'" opacity="'+(.25+i%5*.14)+'"/>').join('');
    let trees = '';
    if (kind==='frost'||kind==='jade') {
      for (let i=0;i<32;i++) {
        const x=i*5-3, h=6+Math.abs(14-i)*1.1+Math.sin(i*9)*7;
        trees+='<path d="M'+x+' 57l4 -'+h+' 4 '+h+'Z"/>';
      }
    }
    thumb.setAttribute('aria-hidden','true');
    thumb.innerHTML = '<svg viewBox="0 0 146 86" preserveAspectRatio="none"><defs>'+
      '<radialGradient id="'+id+'-sky" cx="48%" cy="53%" r="72%"><stop stop-color="var(--two)"/><stop offset=".37" stop-color="var(--three)"/><stop offset=".94" stop-color="var(--tile)"/></radialGradient>'+
      '<linearGradient id="'+id+'-orb" x2=".5" y2="1"><stop stop-color="var(--one)"/><stop offset="1" stop-color="var(--tile)"/></linearGradient></defs>'+
      '<rect width="146" height="86" fill="url(#'+id+'-sky)"/><g fill="#fff">'+stars+'</g>'+art[kind]+
      '<g fill="var(--tile)">'+trees+'<path d="M0 46Q69 68 146 41V90H0Z"/></g></svg>';
  }
  const palettes=panel.querySelector('#swatches');
  palettes.setAttribute('role','group');
  palettes.setAttribute('aria-label','Палитра');
  palettes.insertAdjacentHTML('afterend',
   '<div class="over">Обложка</div><div id="coverChoices" role="group" aria-label="Обложка"></div>'+
   '<label class="sensitivity cover-brightness"><span>Яркость обложки</span><input id="coverLight" type="range" min="20" max="100" step="1" value="100"><output for="coverLight">100%</output></label>');
  const choices=panel.querySelector('#coverChoices');
  const titles={qutik:'Команда Qutik',sentinel:'Страж',peaks:'Горы'};
  for(const source of document.querySelectorAll('#home [data-cover]')){
    const key=source.dataset.cover;
    const tile=document.createElement('button');
    tile.type='button';
    tile.dataset.sceneOption=key;
    tile.textContent=titles[key]||source.title;
    tile.insertAdjacentHTML('beforeend','<span aria-hidden="true" class="check">✓</span>');
    tile.addEventListener('click',()=>source.click());
    choices.append(tile)
  }
  const syncCover=()=>{
    for (const tile of choices.children)
      tile.setAttribute('aria-pressed',String(tile.dataset.sceneOption===document.body.dataset.scene))
  };
  new MutationObserver(syncCover).observe(document.body,{attributes:true,attributeFilter:['data-scene']});
  syncCover();
  const light=panel.querySelector('#coverLight');
  function setLight(value){
    light.value=String(value);
    document.body.style.setProperty('--cover-light',String(light.valueAsNumber/100));
    light.nextElementSibling.textContent=light.value+'%';
    light.setAttribute('aria-valuetext',light.value+'%')
  }
  function saveLight(){
    setLight(light.value);
    try{localStorage.setItem('rr.cover.light',light.value)}catch{}
  }
  let initial=100;
  try{const saved=Number(localStorage.getItem('rr.cover.light'));if(saved>=20&&saved<=100)initial=saved}catch{}
  setLight(initial);
  light.addEventListener('input',saveLight);
  panel.querySelector('#resetlook').addEventListener('click',()=>{light.value='100';saveLight()});
  // The numeric value remains accessible via the native range control.
  for (const input of panel.querySelectorAll('input[type=range]')) {
    const update = () => input.style.setProperty('--value', (input.value-input.min)/(input.max-input.min)*100+'%');
    input.addEventListener('input',update);
    new MutationObserver(update).observe(input.nextElementSibling,{childList:true});
    update();
  }
  const loading = document.getElementById('loading');
  document.getElementById('phase').setAttribute('role','status');
  document.getElementById('toast').setAttribute('role','status');
  loading.querySelector('p').insertAdjacentHTML('afterbegin',icon('local'));
  const poster = '<div class="studio-poster" aria-hidden="true"><div class="studio-ink"></div></div>';
  loading.querySelector('.brand').insertAdjacentHTML('beforebegin',poster);
  const track=loading.querySelector('.track'),progress=document.getElementById('progress');
  track.setAttribute('role','progressbar');track.setAttribute('aria-label','Разбор демки');
  const updateTrack=()=>track.setAttribute('aria-valuenow',parseFloat(progress.style.width)||0);
  new MutationObserver(updateTrack).observe(progress,{attributes:true,attributeFilter:['style']});
  updateTrack();
})();
