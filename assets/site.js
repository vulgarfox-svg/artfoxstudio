'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const icon = name => '<svg class="i" aria-hidden="true" focusable="false"><use href="#i-'+name+'"></use></svg>';
  const settings = JSON.parse(byId('site-data').textContent);
  const portable = document.documentElement.dataset.mode === 'portable';
  const home = byId('home'), reader = byId('reader'), main = byId('main');
  const pages = new Map(all('template[data-route]').map(template => [template.dataset.route,template]));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const menuButton = byId('menu-button'), navigation = byId('navigation');
  let firstRoute = true, lastRoute = '';
  const assets = home ? JSON.parse(byId('asset-data').textContent) : {};
  function hydrate(root) {
    for (const img of all('img[data-img]',root)) {
      if (assets[img.dataset.img]) img.src=assets[img.dataset.img];
    }
  }
  function toggleMenu(open) {
    menuButton.setAttribute('aria-expanded',String(open));
    menuButton.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
    menuButton.innerHTML=icon(open?'close':'menu');
    navigation.classList.toggle('open',open);
  }
  menuButton.addEventListener('click',()=>toggleMenu(menuButton.getAttribute('aria-expanded')!=='true'));
  navigation.addEventListener('click',event=>{
    if (event.target.closest('a') && navigation.classList.contains('open')) toggleMenu(false);
  });
  const mast=document.querySelector('.mast');
  document.addEventListener('pointerdown',event=>{if(!mast.contains(event.target) && navigation.classList.contains('open'))toggleMenu(false);});
  document.addEventListener('focusin',event=>{if(!mast.contains(event.target) && navigation.classList.contains('open'))toggleMenu(false);});
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && navigation.classList.contains('open')){toggleMenu(false);menuButton.focus();}
  });
  const narrowMenu = window.matchMedia('(max-width:730px)');
  narrowMenu.addEventListener('change',()=>toggleMenu(false));
  const themeButton=byId('theme');
  function theme(value) {
    const dark=value==='dark';
    document.documentElement.dataset.theme=dark?'dark':'light';
    themeButton.innerHTML=icon(dark?'sun':'moon');
    const label=dark?'Включить светлую тему':'Включить тёмную тему';
    themeButton.setAttribute('aria-label',label);
    themeButton.title=label;
  }
  theme(document.documentElement.dataset.theme);
  themeButton.addEventListener('click',()=>{
    const value=document.documentElement.dataset.theme==='dark'?'light':'dark';
    theme(value);
    try {localStorage.setItem('artfox.site.theme',value);} catch {}
  });


  const narrowFeatures = window.matchMedia('(max-width:820px)');
  function sizeFeatureIndex() {
    const index = document.querySelector('[data-feature-index]');
    if (index) index.open = !narrowFeatures.matches;
  }
  narrowFeatures.addEventListener('change',sizeFeatureIndex);
  document.addEventListener('click',event=>{
    const link = event.target.closest('[data-feature-index] a');
    if (link && narrowFeatures.matches) link.closest('details').open = false;
  });
  function featureTopicFromHash(hash) {
    const prefix = '#/features/';
    if (!hash.startsWith(prefix)) return '';
    const topic = hash.slice(prefix.length).replace(/\/+$/, '');
    return settings.featureTopics.includes(topic) ? topic : '';
  }
  function pageFromHash(hash) {
    if (hash === '#release') return 'release';
    if (!hash.startsWith('#/')) return null;
    const key = hash.slice(2).replace(/\/+$/, '');
    if (key.startsWith('features/')) return 'features';
    if (/^(versions|download)(\/|$)/.test(key)) return 'release';
    if (Object.hasOwn(settings.pages, key)) return key;
    return key.startsWith('news/') ? 'news' : 'home';
  }
  function followOldAddress() {
    const requested = pageFromHash(location.hash);
    if (!portable && requested !== null) {
      const topic = featureTopicFromHash(location.hash);
      location.replace(document.documentElement.dataset.base + settings.pages[requested] + (topic?'#'+topic:''));
      return true;
    }
    return false;
  }
  if (!portable) {
    window.addEventListener('hashchange',followOldAddress);
    if (followOldAddress()) return;
    if (!home) {
      if (document.documentElement.dataset.page === 'features') sizeFeatureIndex();
      return;
    }
  }

  const tabs=all('[data-view]'), screen=byId('screen'), lightbox=byId('lightbox');
  let selectedView=settings.views[0];
  function selectView(id, focus=false) {
    const view=settings.views.find(v=>v.id===id);
    if(!view)return;
    selectedView=view;
    for(const tab of tabs) {
      const current=tab.dataset.view===view.id;
      tab.setAttribute('aria-selected',String(current));
      tab.tabIndex=current?0:-1;
      if(current && focus)tab.focus();
    }
    byId('view-panel').setAttribute('aria-labelledby','tab-'+view.id);
    screen.dataset.img=view.id;screen.src=assets[view.id];screen.alt=view.alt;
    byId('view-title').textContent=view.title;byId('view-description').textContent=view.description;
    const hint=byId('view-key');hint.hidden=!view.shortcut;hint.textContent=view.shortcut||'';
    byId('screen-open').setAttribute('aria-label','Увеличить снимок. '+view.title);
  }
  for(const [index,tab] of tabs.entries()){
    tab.addEventListener('click',()=>selectView(tab.dataset.view));
    tab.addEventListener('keydown',event=>{
      let target;
      if(event.key==='ArrowRight')target=(index+1)%tabs.length;
      else if(event.key==='ArrowLeft')target=(index+tabs.length-1)%tabs.length;
      else if(event.key==='Home')target=0;
      else if(event.key==='End')target=tabs.length-1;
      if(target!==undefined){event.preventDefault();selectView(tabs[target].dataset.view,true);}
    });
  }
  function closeLightbox(){if(lightbox.open)lightbox.close();}
  byId('screen-open').addEventListener('click',()=>{
    byId('lightbox-image').src=assets[selectedView.id];byId('lightbox-image').alt=selectedView.alt;
    byId('lightbox-title').textContent=selectedView.title;lightbox.showModal();
    byId('lightbox-close').focus({preventScroll:true});
  });
  byId('lightbox-close').addEventListener('click',closeLightbox);
  lightbox.addEventListener('click',event=>{
    if(event.target!==lightbox)return;
    const box=lightbox.getBoundingClientRect();
    if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)closeLightbox();
  });

  const frameButtons=all('[data-frame]'), sample=byId('sample-art'), play=byId('play');
  const pencilLayer=byId('pencil-layer'), colorLayer=byId('color-layer');
  let frame=0, pencilVisible=true, colorVisible=true, clock=null, manualFrame=false;
  const frameLength=[165,150,170,155,165,150,170,155];
  function setFrame(value) {
    frame=value;
    byId('frame-count').textContent=(value+1)+' / 8';
    for (const [index,button] of frameButtons.entries())button.setAttribute('aria-pressed',String(index===frame));
    const key=pencilVisible && colorVisible ? (frame?'pose-'+frame:'cover') : pencilVisible?'pencil':colorVisible?'paint':'';
    sample.hidden=!key;
    if(key && sample.dataset.img!==key){sample.dataset.img=key;sample.src=assets[key];}
    sample.alt=key==='pencil'?'Контур лисёнка с поднятой лапой':key==='paint'?'Цветная заливка шерсти лисёнка':'Тёмный лисёнок с рыжим кончиком хвоста, кадр '+(frame+1);
  }
  function stopMotion(){
    if(clock!==null)clearTimeout(clock);
    clock=null;play.setAttribute('aria-pressed','false');play.innerHTML=icon('play')+' Воспроизвести';
  }
  function syncLayers() {
    for (const [button,enabled,label] of [[pencilLayer,pencilVisible,'Контур'],[colorLayer,colorVisible,'Цвет']]) {
      button.setAttribute('aria-pressed',String(enabled));button.innerHTML=icon(enabled?'eye':'off')+' '+label;
    }
  }
  function revealMotionLayers(){pencilVisible=colorVisible=true;syncLayers();}
  function startMotion() {
    revealMotionLayers();setFrame(frame);manualFrame=true;
    play.setAttribute('aria-pressed','true');play.innerHTML=icon('pause')+' Приостановить';
    function schedule(){clock=setTimeout(()=>{setFrame((frame+1)%frameButtons.length);schedule();},frameLength[frame]);}
    schedule();
  }
  play.addEventListener('click',()=>{if(clock!==null)stopMotion();else startMotion();});
  for(const [index,button] of frameButtons.entries())button.addEventListener('click',()=>{
    manualFrame=true;stopMotion();revealMotionLayers();setFrame(index);
  });
  pencilLayer.addEventListener('click',()=>{manualFrame=true;stopMotion();pencilVisible=!pencilVisible;syncLayers();setFrame(0);});
  colorLayer.addEventListener('click',()=>{manualFrame=true;stopMotion();colorVisible=!colorVisible;syncLayers();setFrame(0);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMotion();});
  if('IntersectionObserver' in window)new IntersectionObserver(items=>{
    if(!items[0].isIntersecting&&clock!==null)stopMotion();
  }).observe(byId('sample-stage'));

  const canvas=byId('sample-canvas'),ctx=canvas.getContext('2d');
  const clear=byId('clear-stroke');
  let brush='pencil',pointer=null,previous=null;
  for(const button of all('[data-brush]'))button.addEventListener('click',()=>{
    brush=button.dataset.brush;
    for(const tool of all('[data-brush]'))tool.setAttribute('aria-pressed',String(brush===tool.dataset.brush));
  });
  function inkLine(a,b,pressure) {
    const pencil=brush==='pencil';
    ctx.lineJoin=ctx.lineCap='round';
    ctx.strokeStyle=pencil?'rgba(58,51,44,.78)':'#132d38';
    ctx.lineWidth=(pencil?2.3:8)*(0.5+pressure);
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    if(pencil){
      ctx.strokeStyle='rgba(77,68,57,.22)';ctx.lineWidth=.9;
      ctx.beginPath();ctx.moveTo(a.x+2,a.y-.8);ctx.lineTo(b.x+2,b.y-.8);ctx.stroke();
    }
    clear.disabled=false;
  }
  function point(event){
    const bounds=canvas.getBoundingClientRect();
    return {x:(event.clientX-bounds.left)*canvas.width/bounds.width,y:(event.clientY-bounds.top)*canvas.height/bounds.height};
  }
  canvas.addEventListener('pointerdown',event=>{
    if(pointer!==null || event.button!==0)return;
    event.preventDefault();pointer=event.pointerId;canvas.setPointerCapture(pointer);
    previous=point(event);inkLine(previous,{x:previous.x+.12,y:previous.y+.12},event.pressure||.5);
  });
  canvas.addEventListener('pointermove',event=>{
    if(pointer!==event.pointerId)return;
    const samples=event.getCoalescedEvents?.() || [];
    for(const input of samples.length?samples:[event]){const next=point(input);inkLine(previous,next,input.pressure||.5);previous=next;}
  });
  function release(event){if(pointer===event.pointerId){pointer=null;previous=null;}}
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,release);
  byId('example-stroke').addEventListener('click',()=>{
    let p={x:82,y:177};
    for(let i=1;i<=100;i++){const t=i/100;const q={x:82+350*t,y:177-78*Math.sin(t*Math.PI*1.35)+18*Math.sin(t*Math.PI*2.7)};inkLine(p,q,Math.sin(t*Math.PI));p=q;}
  });
  clear.addEventListener('click',()=>{ctx.clearRect(0,0,canvas.width,canvas.height);clear.disabled=true;});

  function updateNav(key) {
    for (const link of all('[data-nav]')) {
      if (key === link.dataset.nav) link.setAttribute('aria-current', ['studio','about'].includes(key) ? 'location' : 'page');
      else link.removeAttribute('aria-current');
    }
  }
  function homePosition(id, instant) {
    const behavior = instant ? 'instant' : 'smooth';
    if (id === 'cover') window.scrollTo({top:0,behavior});
    else byId(id).scrollIntoView({block:'start',behavior});
  }
  function route() {
    const hash = location.hash;
    const pageKey = pageFromHash(hash);
    if (!portable && pageKey !== null) return;
    const wasPage = lastRoute.startsWith('#/');
    const first = firstRoute;
    firstRoute = false;
    toggleMenu(false);
    closeLightbox();
    if (portable && pageKey !== null && pageKey !== 'home') {
      const topic = featureTopicFromHash(hash);
      const canonical = '#/' + pageKey + (topic ? '/' + topic : '');
      if (hash !== canonical) history.replaceState(null,'',canonical);
      const template = pages.get(pageKey);
      home.hidden = true;
      reader.hidden = false;
      document.documentElement.dataset.reader = 'true';
      if (reader.dataset.pageKey !== pageKey) {
        reader.replaceChildren(template.content.cloneNode(true));
        reader.dataset.pageKey = pageKey;
        hydrate(reader);
        if (pageKey === 'features') sizeFeatureIndex();
      }
      document.title = template.dataset.title + ' | ArtFoxStudio Desktop';
      updateNav(pageKey.split('/')[0]);
      stopMotion();
      const heading = topic ? byId(topic) : null;
      if (heading) heading.scrollIntoView({block:'start',behavior:'instant'});
      else window.scrollTo({top:0,behavior:'instant'});
      if (!first) (heading || reader.querySelector('[data-focus]') || reader).focus({preventScroll:true});
    } else {
      delete document.documentElement.dataset.reader;
      home.hidden = false;
      if (reader) {
        reader.hidden = true;
        reader.replaceChildren();
        delete reader.dataset.pageKey;
      }
      const anchors = ['cover','about','studio','animation','updates'];
      const id = anchors.includes(hash.slice(1)) ? hash.slice(1) : 'cover';
      if (portable && pageKey === 'home') history.replaceState(null,'','#cover');
      document.title = 'ArtFoxStudio Desktop';
      updateNav(id);
      primeHome();
      if (!first || hash) {
        homePosition(id, first || wasPage || reduced.matches);
        const heading = id === 'cover' ? byId('main-title') : byId(id).querySelector('h2');
        if (!first && heading) {heading.tabIndex = -1; heading.focus({preventScroll:true});}
      }
    }
    lastRoute = location.hash;
    requestDrift();
  }
  window.addEventListener('hashchange',route);
  document.querySelector('.skip').addEventListener('click',event=>{
    event.preventDefault();
    const root = reader && !reader.hidden ? reader : main;
    root.focus({preventScroll:true});
    root.scrollIntoView({behavior:'instant'});
  });
  document.addEventListener('click',event=>{
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.classList.contains('skip') || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.hash === location.hash) {event.preventDefault();route();}
  });

  const hero=byId('cover'),stage=byId('sample-stage');
  let driftPending=false,homeIsHydrated=false;
  function requestDrift(){
    if(driftPending)return;
    driftPending=true;
    requestAnimationFrame(()=>{
      driftPending=false;
      if(home.hidden || reduced.matches)return;
      const view=window.innerHeight;
      if(window.innerWidth>620 && window.scrollY<=hero.offsetHeight+80)hero.style.setProperty('--drift',Math.min(7,window.scrollY*.025)+'px');
      if(manualFrame || clock!==null || !pencilVisible || !colorVisible)return;
      const box=stage.getBoundingClientRect();
      if(box.top<view && box.bottom>0){
        const position=Math.max(0,Math.min(.999,(view*.88-box.top)/(view*.55+box.height*.52)));
        const idx=Math.floor(position*frameButtons.length);
        if(idx!==frame)setFrame(idx);
      }
    });
  }
  function primeHome(){
    if(homeIsHydrated)return;
    hydrate(home);selectView(settings.views[0].id);setFrame(0);homeIsHydrated=true;
  }
  window.addEventListener('scroll',requestDrift,{passive:true});window.addEventListener('resize',requestDrift,{passive:true});
  reduced.addEventListener('change',()=>{hero.style.removeProperty('--drift');});
  route();
})();
