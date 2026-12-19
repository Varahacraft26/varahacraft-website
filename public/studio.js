'use strict';
(() => {
  if(document.body.hasAttribute('data-draft')){
   document.addEventListener('click',event=>{
    if(event.target.closest('a,button#send-brief')){event.preventDefault();event.stopPropagation()}
   },true);
   document.addEventListener('submit',event=>{if(event.target.id!=='bot-form')event.preventDefault()},true);
  }
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];

  // Keep the portfolio URL that visitors bookmarked on the earlier site.
  function oldRoutes() {
    if (location.pathname !== '/') return;
    const paths = {'#/work':'/work/', '#services':'/services/', '#studio':'/studio/', '#process':'/studio/#process', '#enquire':'/contact/', '#contact':'/contact/', '#work':'/work/'};
    if(document.getElementById(location.hash.slice(1)))return;
    const to = paths[location.hash];
    if(to) location.replace(to);
  }
  oldRoutes();
  window.addEventListener('hashchange', oldRoutes);
  const header = one('.topbar');
  const menuButton = one('.nav-toggle');
  const menu = one('.mobile-nav');
  const main = one('main');
  const updateHeader = () => header.classList.toggle('scrolled', scrollY > 28);
  updateHeader();
  window.addEventListener('scroll', updateHeader, {passive:true});
  function toggleMenu(open) {
    menu.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('lock', open);
    main.inert = open;
    one('footer').inert = open;
    if(open) menu.querySelector('a').focus({preventScroll:true});
  }
  menuButton.onclick = () => toggleMenu(menu.hidden);
  header.addEventListener('click',e=>{
    if(e.target.closest('a') && !menu.hidden) toggleMenu(false);
  });
  window.addEventListener('keydown', e => {
    if(e.key === 'Escape' && !menu.hidden) {
      toggleMenu(false);
      menuButton.focus({preventScroll:true});
    }
  });
  matchMedia('(min-width:931px)').addEventListener('change', e=>{
    if(e.matches && !menu.hidden) toggleMenu(false);
  });
  window.addEventListener('pageshow', () => { if(!menu.hidden) toggleMenu(false); updateHeader(); });
const ribbon=one('.vc-ribbon');
 if(ribbon){
  const toggle=one('[data-ribbon]'),track=one('.vc-track'),nav=ribbon.querySelector('nav');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function setMotion(run){
   if(!ribbon.classList.contains('moving'))return;
   const width=track.firstElementChild.getBoundingClientRect().width;
   const delta=nav.getBoundingClientRect().left-track.getBoundingClientRect().left;
   const offset=width>0?Math.max(0,delta)%width:0;
   if(run&&width>0){
    const seconds=parseFloat(ribbon.style.getPropertyValue('--period'));
    track.style.setProperty('--offset',(-seconds*offset/width)+'s');
   }
   ribbon.classList.toggle('stopped',!run);
   toggle.title=run?'Pause ribbon':'Play ribbon';
   toggle.setAttribute('aria-label',toggle.title);
   nav.scrollLeft=run?0:offset;
  }
  if(reduced.matches||navigator.connection?.saveData)setMotion(false);
  toggle.onclick=()=>setMotion(ribbon.classList.contains('stopped'));
  reduced.addEventListener('change',e=>setMotion(!e.matches));
  track.addEventListener('focusin',e=>{
   if(!e.target.matches(':focus-visible'))return;
   setMotion(false);
   e.target.scrollIntoView({block:'nearest',inline:'center',behavior:'instant'});
  });
  nav.addEventListener('touchstart',()=>setMotion(false),{passive:true});
 }
  const reel = one('#showreel');
  if (reel && one("[data-watch]")) {
    const video = reel.querySelector('video');
    let watch;
    for(const trigger of all('[data-watch]'))trigger.onclick = () => {
      watch=trigger;
      if (!video.getAttribute('src')) video.src = video.dataset.movie;
      reel.showModal();
      document.dispatchEvent(new CustomEvent('scene-visibility', {detail:false}));
      video.play().catch(()=>{video.controls=true;});
    };
    reel.querySelector('[data-close]').onclick = () => reel.close();
    reel.addEventListener('click', e => {
      if(e.target !== reel) return;
      const r = reel.getBoundingClientRect();
      if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) reel.close();
    });
    reel.addEventListener('close', () => {
      video.pause();
      if (video.readyState > 0) video.currentTime = 0;
      document.dispatchEvent(new CustomEvent('scene-visibility', {detail:true}));
      watch?.focus({preventScroll:true});
    });
  }
  const filters = all('[data-filter]');
  if(filters.length) {
    const cards = all('[data-category]');
    function applyFilter() {
      const q = new URLSearchParams(location.search).get('filter');
      const active = filters.some(b=>b.dataset.filter === q) ? q : 'all';
      let count=0;
      for(const button of filters) button.setAttribute('aria-pressed',String(button.dataset.filter===active));
      for(const card of cards) {
        card.hidden = active!=='all' && card.dataset.category!==active;
        if(!card.hidden) count++;
      }
      one('.result-count').textContent = count + (count===1?' project':' projects');
    }
    for(const button of filters) button.onclick=()=>{
      const url = new URL(location.href);
      if(button.dataset.filter==='all') url.searchParams.delete('filter');
      else url.searchParams.set('filter',button.dataset.filter);
      if(url.href!==location.href) history.pushState(null, '', url);
      applyFilter();
    };
    window.addEventListener('popstate', applyFilter);
    applyFilter();
  }

  const services = all('.services-list details');
  if(services.length) {
    const focusService = id => {
      for (const img of all('[data-service]')) {
        const active = img.dataset.service === id;
        img.classList.toggle('active',active);
        img.setAttribute('aria-hidden',String(!active));
      }
    };
    const activateHash = () => {
      const selected=services.find(s=>'#'+s.id===location.hash);
      if (selected) {
        selected.open = true;
        selected.scrollIntoView({block:'start',behavior:'instant'});
      }
    };
    for (const service of services) {
      service.addEventListener('toggle', () => {
        if(!service.open)return;
        for(const other of services) if(other!==service) other.open=false;
        focusService(service.id);
        const top=service.getBoundingClientRect().top;
        if(service.matches(':focus-within') && (top<header.getBoundingClientRect().bottom || top>innerHeight*.66))
          service.scrollIntoView({block:'start'});
      });
    }
    focusService(services[0].id);
    activateHash();
    window.addEventListener('hashchange',activateHash);
  }
})();

(()=>{
 const form=document.querySelector('#stall-form');
 if(form){
  const draw=()=>{
   const {width,depth,sides}=form.elements,w=Number(width.value),d=Number(depth.value),n=Number(sides.value);
   const diagram=document.querySelector('#diagram'),area=document.querySelector('#area');
   if(!w||!d){area.textContent='';return}
   area.textContent=Number((w*d).toFixed(2))+' m²';
   const size=Math.min(286/w,148/d);
   diagram.style.width=Math.max(76,w*size)+'px';
   diagram.style.height=Math.max(46,d*size)+'px';
   diagram.style.borderColor=[n<4,n<2,false,n<3].map(x=>x?'var(--gold)':'transparent').join(' ');
  };
  form.addEventListener('input',draw);draw();
 }
 const buttons=document.querySelectorAll('[data-view-select]');
 for(const b of buttons)b.onclick=()=>{
  for(const t of buttons)t.setAttribute('aria-pressed',t===b);
  for(const v of document.querySelectorAll('[data-view]')){
   v.hidden=v.dataset.view!==b.dataset.viewSelect;
   if(v.hidden)v.querySelector('video')?.pause();
  }
 };
 const bg=document.querySelector('.alternative video');
 if(bg){
  const btn=document.querySelector('.motion'),motion=JSON.parse(document.querySelector('#motion-settings').textContent);
  const update=()=>{btn.classList.toggle('stopped',bg.paused);btn.title=bg.paused?'Play video':'Pause video';btn.setAttribute('aria-label',btn.title)};
  btn.onclick=()=>bg.paused?bg.play().catch(update):bg.pause();
  bg.addEventListener('play',update);bg.addEventListener('pause',update);update();
  bg.playbackRate=Math.max(.25,Math.min(3,motion.speed));
  if(motion.autoplay&&!navigator.connection?.saveData&&!matchMedia('(prefers-reduced-motion: reduce)').matches)bg.play().catch(update);
 }
})();


(()=>{
 if(top!==self)return;
 const prompt=document.querySelector('.privacy-prompt'),modal=document.querySelector('.privacy-dialog');
 if(!prompt||!modal)return;
 let consent,previous;
 try{consent=localStorage.getItem('vc-consent');previous=document.referrer&&new URL(document.referrer)}catch{}
 const route=location.pathname.replace(/\/?$/,'/');
 const entry=!previous||previous.origin!==location.origin;
 const labels={google:"Google",instagram:"Instagram",facebook:"Facebook",linkedin:"LinkedIn",whatsapp:'WhatsApp',bing:'Bing'};
 const key=previous?previous.hostname.split('.').find(k=>Object.hasOwn(labels,k)):'';
 const aiHosts={'gemini.google.com':'Gemini','chatgpt.com':'ChatGPT','chat.openai.com':'ChatGPT','perplexity.ai':'Perplexity','claude.ai':'Claude','copilot.microsoft.com':'Copilot'};
 const from=previous?.hostname?.replace(/^www\./,'');
 const campaign=new URLSearchParams(location.search);
 const gbp=campaign.get('utm_source')==='google'&&campaign.get('utm_medium')==='organic'&&campaign.get('utm_campaign')==='gbp';
 const tag=campaign.get('utm_source')?.toLowerCase();
 const tagged=Object.hasOwn(aiHosts,tag)?aiHosts[tag]:Object.hasOwn(labels,tag)?labels[tag]:'';
 const source=gbp?'Google Business Profile':tagged?tagged:from&&Object.hasOwn(aiHosts,from)?aiHosts[from]:previous?(labels[key]||'Other'):'Direct';
 const send=info=>fetch('/api/visit/',{method:'POST',credentials:'same-origin',keepalive:true,referrerPolicy:'origin',headers:{'Content-Type':'application/json','x-vc-form':'1'},body:JSON.stringify({path:route,...info})}).catch(()=>{});
 function updateTracking(){
  let first=false,journey=[];
  window.vcArrival=entry||tagged?source:'';
  const allowed=consent==='yes';
  try{
   if(allowed){
    if(window.vcArrival)sessionStorage.setItem('vc-arrival',window.vcArrival);
    else window.vcArrival=sessionStorage.getItem('vc-arrival')||'';
    const date=new Date(Date.now()+19800000).toISOString().slice(0,10);
    first=localStorage.getItem('vc-day')!==date;
    localStorage.setItem('vc-day',date);
    const old=JSON.parse(sessionStorage.getItem('vc-paths')||'[]');
    journey=[...new Set([...old,route])].slice(-20);
    sessionStorage.setItem('vc-paths',JSON.stringify(journey));
   }else{
    localStorage.removeItem('vc-day');sessionStorage.removeItem('vc-paths');sessionStorage.removeItem('vc-arrival');
   }
  }catch{}
  window.studioJourney=journey;
  const share=document.querySelector('#share-pages');
  if(share){share.hidden=!journey.length;if(share.hidden)share.querySelector('input').checked=false}
  return first;
 }
 // Anonymous timing bands on opted-in visits. No identifiers or text.
 const vitals={},mobile=innerWidth<=760;
 function timing(type,cb,opts={}){
  try{const obs=new PerformanceObserver(list=>{for(const entry of list.getEntries())cb(entry)});
   obs.observe({type,buffered:true,...opts})}catch{}
 }
 let startAt=0,endAt=0,score=0;
 timing('largest-contentful-paint',x=>vitals.lcp=x.startTime);
 if(window.PerformanceObserver?.supportedEntryTypes?.includes('layout-shift'))vitals.cls=0;
 timing('layout-shift',x=>{
  if(x.hadRecentInput)return;
  if(!startAt||x.startTime-endAt>=1000||x.startTime-startAt>=5000){startAt=x.startTime;score=0}
  endAt=x.startTime;score+=x.value;vitals.cls=Math.max(score,vitals.cls||0);
 });
 timing('event',x=>{if(x.interactionId)vitals.latency=Math.max(vitals.latency||0,x.duration)},{durationThreshold:16});
 let reported=false;
 document.addEventListener('visibilitychange',()=>{
  if(reported||!document.hidden||consent!=='yes'||!Object.keys(vitals).length)return;
  reported=true;send({type:'timings',mobile,vitals});
 });
 const first=updateTracking();
 if(!document.body.querySelector('.missing'))send({type:'view',entry,source,first});
 document.addEventListener('click',e=>{
  if(e.target.closest('a[href^="https://wa.me/"]'))send({type:'whatsapp'});
 });
 for(const el of document.querySelectorAll('.privacy-control'))el.onclick=()=>modal.showModal();
 for(const el of document.querySelectorAll('[data-consent]'))el.onclick=()=>{
  consent=el.dataset.consent;try{localStorage.setItem('vc-consent',consent)}catch{}
  prompt.hidden=true;modal.close();
  if(updateTracking())send({type:'optin'});
 };
 if(!consent&&!navigator.globalPrivacyControl&&navigator.doNotTrack!=='1'&&route==='/'){
  function show(){if(window.scrollY>innerHeight*.78){window.removeEventListener('scroll',show);if(!consent)prompt.hidden=false}}
  window.addEventListener('scroll',show,{passive:true});
 }
})();

(()=>{
 const config=JSON.parse(document.querySelector('#motion-settings').textContent);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const enabled=()=>!reduced.matches&&config.transitions&&!navigator.connection?.saveData;
 const root=document.documentElement;
 const adapt=()=>{
  root.classList.toggle('fx',enabled());
  root.classList.toggle('guide-float',enabled()&&config.guideMotion);
  root.classList.toggle('vc-parallax',enabled()&&config.cardDepth&&config.hover);
 };
 adapt();reduced.addEventListener('change',adapt);
 if(!enabled())return;
 const progress=document.createElement('div');
 progress.className='vc-progress';progress.setAttribute('aria-hidden','true');
 document.body.append(progress);
 if(!CSS.supports('animation-timeline: scroll()')){
  let queued=false;
  function update(){
   if(queued)return;
   queued=true;requestAnimationFrame(()=>{
    progress.style.transform=`scaleX(${scrollY/Math.max(1,root.scrollHeight-innerHeight)})`;
    queued=false;
   });
  }
  addEventListener('scroll',update,{passive:true});update();
 }
 if(config.reveals&&window.IntersectionObserver){
  const observer=new IntersectionObserver(list=>{
   for(const {isIntersecting,target} of list){
    if(!isIntersecting)continue;
    observer.unobserve(target);
    if(!enabled()||!target.animate)continue;
    const card=target.matches('.project-card,.steps article,.build-steps>div');
    target.animate([{opacity:.15,transform:'translate3d(0,22px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:Math.max(300,Math.min(740,config.fade*2.3)),delay:card&&target.matches(':nth-child(even)')?65:0,fill:'backwards',easing:'cubic-bezier(.18,.74,.23,1)'});
   }
  },{rootMargin:'0px 0px -3% 0px'});
  document.querySelectorAll('.vc-facts>div,.vc-about>div,.expo-feature>*,.vc-section-title,.section-head,.project-card,.steps article,.build-steps>div,.vc-play,.vc-promise>div,.contact-info,.vc-services details,.city-list a,.foot-cta,.local-grid>div').forEach(v=>observer.observe(v));
 }
 if(config.hover&&config.cardDepth&&matchMedia('(hover:hover) and (pointer:fine)').matches){
  for(const b of document.querySelectorAll('.hero-actions .btn,.plan-send .btn')){
   b.addEventListener('pointermove',e=>{
    if(!enabled()||e.pointerType==="touch")return;
    const r=b.getBoundingClientRect();
    b.style.translate=((e.clientX-r.left)/r.width-.5)*9+'px '+((e.clientY-r.top)/r.height-.5)*7+'px';
   });
   b.addEventListener('pointerleave',()=>b.style.translate='');
  }
  for(const card of document.querySelectorAll('.project-card>a,.expo-feature>a,.vc-play')){
   const face=card.querySelector('.cover')||card;
   let rect=null,job=0,tx=0,ty=0;
   card.addEventListener('pointermove',e=>{
    if(!enabled()||e.pointerType==='touch')return;
    rect??=card.getBoundingClientRect();
    tx=(e.clientX-rect.left)/rect.width-.5;ty=(e.clientY-rect.top)/rect.height-.5;
    if(!job)job=requestAnimationFrame(()=>{
     job=0;face.style.transform=`perspective(1100px) rotateX(${-ty*6}deg) rotateY(${tx*7}deg)`;
    });
   },{passive:true});
   const reset=()=>{cancelAnimationFrame(job);job=0;rect=null;face.style.transform=''};
   card.addEventListener('pointerleave',reset);
   card.addEventListener('pointercancel',reset);
  }
 }
})();

for(const pair of document.querySelectorAll('.pair')){
 const range=pair.querySelector('input'),img=pair.querySelector('img:last-of-type');
 function ready(){
  if(pair.hasAttribute('data-sketch')){
   // Trace the same projection so the line study stays registered at every screen size.
   const c=pair.querySelector('canvas'),w=c.width=960,h=c.height=640,ctx=c.getContext('2d');
   if(!ctx)return;
   ctx.drawImage(img,0,0,w,h);
   const frame=ctx.getImageData(0,0,w,h),p=frame.data,l=new Uint8Array(w*h);
   for(let i=0;i<l.length;i++)l[i]=(p[4*i]+2*p[4*i+1]+p[4*i+2])/4;
   for(let i=w;i<l.length-w;i++){
    const edge=Math.abs(l[i-1]-l[i+1])+Math.abs(l[i-w]-l[i+w]);
    const v=Math.max(0,edge-14)*1.7+l[i]*.15+(i%32===0||Math.floor(i/w)%32===0?10:0);
    p[i*4]=6+.82*v;p[i*4+1]=24+v;p[i*4+2]=38+v;
   }
   ctx.putImageData(frame,0,0);
  }
  range.oninput=()=>pair.style.setProperty('--split',range.value+'%');
  range.oninput();pair.classList.add('interactive');
 }
 if(img.complete&&img.naturalWidth)ready();else img.addEventListener('load',ready,{once:true});
}

(()=>{
 const cfg=JSON.parse(document.getElementById('motion-settings').textContent);
 const story=document.querySelector('.build-story');
 const enabled=cfg.pageMotion&&cfg.transitions&&document.body.dataset.effect!=='Off'&&!navigator.connection?.saveData&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!enabled)return;
 document.documentElement.classList.add('vc-motion');
 if(story&&cfg.reveals&&window.IntersectionObserver){
  const frames=[...story.querySelectorAll('.stage-images img')],steps=[...story.querySelectorAll('.story-copy>div')];
  const observer=new IntersectionObserver(entries=>{
   for(const item of entries)if(item.isIntersecting){
    const index=steps.indexOf(item.target);
    frames.forEach((img,i)=>img.classList.toggle('current',i===Math.min(index,frames.length-1)));
    steps.forEach((s,i)=>s.classList.toggle('current',i===index));
   }
  },{rootMargin:'-40% 0px -32% 0px'});
  steps.forEach(s=>observer.observe(s));
 }
 const moves={Dispatch:'translateX(-28px)',Island:'scale(.94)',Approach:'translateY(32px)',Meeting:'rotate(-2deg) scale(.96)',Display:'translate(18px,16px)',Machine:'perspective(800px) rotateY(8deg)'};
 const from=moves[document.body.dataset.effect],photo=document.querySelector('.local-grid img');
 if(from&&photo?.animate&&window.IntersectionObserver){
  const o=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting){o.disconnect();photo.animate([{transform:from,opacity:.42},{transform:'none',opacity:1}],{duration:680,easing:'ease-out'})}
  });o.observe(photo);
 }
})();
