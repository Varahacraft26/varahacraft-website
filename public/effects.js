(()=>{
 'use strict';
 const mode=document.body.dataset.effect,cfg=JSON.parse(document.querySelector('#motion-settings').textContent);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const enable=()=>!reduced.matches&&cfg.transitions&&cfg.pageMotion&&!navigator.connection?.saveData&&mode!=='Off';
 if(!enable()||!Element.prototype.animate)return;
 const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
 const ease='cubic-bezier(.17,.74,.21,1)',easeBack='cubic-bezier(.22,1.31,.55,1)';
 const animations=new Set();
 function play(el,frames,duration=930,delay=0,easing=ease){
  if(!el||!enable())return;
  const anim=el.animate(frames,{duration,delay,easing,fill:'backwards'});
  animations.add(anim);
  anim.onfinish=anim.oncancel=()=>animations.delete(anim);
 }
 reduced.addEventListener('change',()=>{if(!enable())for(const a of animations)a.cancel()});
 const reveal=new Map(),observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){
   observer.unobserve(e.target);
   if(enable())for(const show of reveal.get(e.target))show();
   reveal.delete(e.target);
  }
 },{rootMargin:'0px 0px -3% 0px'});
 function once(el,fn){
  if(!el)return;
  if(!cfg.reveals){if(el.getBoundingClientRect().top<innerHeight)fn();return}
  if(!reveal.has(el))reveal.set(el,[]);
  reveal.get(el).push(fn);observer.observe(el);
 }
 // Each composition has a different starting silhouette, perspective or choreography.
 const masks={
  Gravity:['ellipse(40% 8% at 50% 55%)','ellipse(108% 108% at 50% 55%)'],
  Orbit:['circle(0% at 75% 70%)','circle(116% at 75% 70%)'],
  Wireframe:['inset(0 96% 0 0)','inset(0 0 0 0)'],
  Mosaic:['inset(22% 26% round 50px)','inset(0 0 round 12px)'],
  Blueprint:['inset(49% 49%)','inset(49% 0%)','inset(0% 0%)'],
  Cascade:['inset(0 0 100% 0 round 14px)','inset(0 0 0% 0 round 14px)'],
  Arch:['inset(65% 16% 0 round 50% 50% 0 0)','inset(0 0% 0 round 50% 50% 0 0)','inset(0 0% 0 round 0% 0% 0 0)'],
  Wave:['ellipse(22% 3% at 8% 98%)','ellipse(120% 160% at 8% 98%)'],
  Diamond:['polygon(50% 49%,51% 50%,50% 51%,49% 50%)','polygon(50% -55%,155% 50%,50% 155%,-55% 50%)'],
  Grid:['inset(48% 48%)','inset(25% 25%)','inset(25% 0)','inset(0 0)'],
  Measure:['inset(0 100% 0 0)','inset(0 58% 0 0)','inset(0 58% 0 0)','inset(0 0% 0 0)'],
  Window:['inset(42% 26% 42% 26% round 22px)','inset(3% 26% 3% 26% round 18px)','inset(0% 0% 0% 0% round 0px)'],
  Print:['inset(100% 0 0 0)','inset(0% 0 0 0)'],
  Portrait:['inset(0 42% round 28px)','inset(0 20% round 28px)','inset(0 0% round 0px)'],
  Spotlight:['circle(8% at 20% 70%)','circle(19% at 49% 37%)','circle(88% at 50% 50%)'],
  Cinema:['inset(49% 0)','inset(14% 0)','inset(0% 0)'],
  Eclipse:['circle(2% at 100% 0%)','circle(48% at 69% 30%)','circle(95% at 50% 50%)'],
  Sunrise:['circle(4% at 50% 110%)','circle(128% at 50% 110%)'],
  Slash:['polygon(-40% 0,0 0,-46% 100%,-85% 100%)','polygon(0% 0%,150% 0%,100% 100%,0 100%)'],
  Curtain:['inset(0 50%)','inset(0 0%)'],
  Unbox:['polygon(50% 5%,54% 48%,50% 90%,46% 48%)','polygon(50% -60%,160% 50%,50% 160%,-60% 50%)'],
  Assemble:['polygon(0 0,0 0,0 0,0 0)','polygon(0 0,100% 0,40% 55%,0 100%)','polygon(0 0,100% 0,100% 100%,0 100%)'],
  Iris:['circle(4% at 50% 50%)','circle(74% at 50% 50%)'],
  Shutter:['inset(0 0 98% 0)','inset(0 0 32% 0)','inset(0 0 50% 0)','inset(0 0 0 0)'],
  Leaf:['ellipse(2% 16% at 10% 85%)','ellipse(56% 40% at 50% 50%)','ellipse(82% 82% at 50% 50%)'],
  Vault:['inset(12% 46% round 100%)','inset(12% 12% round 100%)','inset(0% 0% round 0%)']
 };
 const moves={
  Stamp:['scale(1.16) rotate(-6deg)','scale(.945) rotate(1deg)','none'],
  Spin:['perspective(1050px) rotateY(-74deg) scale(.72)','perspective(1050px) rotateY(5deg) scale(.98)','none'],
  Elastic:['translateY(65px) scale(.68)','translateY(-16px) scale(1.03)','translateY(5px) scale(.987)','none'],
  Ripple:['translateY(22px) scale(.91)','none'],
  Fold:['perspective(1200px) rotateX(-76deg) translateY(22px)','none'],
  Billboard:['perspective(1150px) rotateY(58deg) translateX(15%)','none'],
  Rise:['translateY(15%) scale(.97)','none'],
  Stripes:['translateX(-10%) skewX(-10deg)','none']
 };
 const motifs={
  Orbit:'rings',Blueprint:'plan',Cascade:'stack',Mosaic:'tiles',Measure:'ruler',Arch:'arches',Grid:'tiles',Wave:'waves',Diamond:'gems',Stamp:'stamp',Stripes:'stripes',Window:'windows',Spin:'globe',Elastic:'waves',Print:'press',Portrait:'portrait'
 };
 function lineArt(h){
  const motif=motifs[mode];if(!motif||!h||!h.closest('.intro-page,.exhibit-intro'))return;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  const draw=(tag,params,delay=0)=>{
   const n=document.createElementNS(ns,tag);
   for(const [key,v] of Object.entries(params))n.setAttribute(key,v);
   n.setAttribute('pathLength','1');n.setAttribute('stroke-dasharray','1');svg.append(n);
   play(n,[{strokeDashoffset:1,opacity:.1},{strokeDashoffset:0,opacity:1}],1550,delay);
   return n;
  };
  const path=(d,i=0)=>draw('path',{d},80*i);
  svg.setAttribute('viewBox','0 0 210 150');svg.setAttribute('class','fx-art');svg.setAttribute('aria-hidden','true');
  svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.15');
  h.style.position='relative';h.append(svg);
  if(motif==='rings'||motif==='globe'){
   for(let i=0;i<6;i++)draw('ellipse',{cx:105,cy:75,rx:motif==='rings'?78:63,ry:motif==='rings'?25:10+10.5*i,transform:`rotate(${motif==='rings'?-45+i*15:70} 105 75)`},i*110);
  }else if(motif==='plan'){
   path('M16 103L81 68 191 105 126 141ZM16 103V47L81 13 191 50 191 105M126 141V84L16 47M81 13V68M126 84L191 50M16 57L126 94 191 60M42 112V66M157 123V78');
   path('M43 102L75 85 108 96 76 114ZM122 117L108 112 136 97 151 102Z',5);
  }else if(motif==='waves'){
   for(let i=0;i<9;i++)path(`M10 ${68+5*i}Q65 ${-56+11*i} 105 75T200 ${32+7*i}`,i);
  }else if(motif==='tiles'){
   for(let i=0;i<12;i++)draw('rect',{x:16+46*(i%4),y:10+Math.floor(i/4)*45,width:37,height:37,rx:5},i*78);
  }else if(motif==='arches'){
   for(let i=0;i<8;i++)path(`M${20+i*11} 139v-40a${85-i*11} ${85-i*11} 0 0 1 ${170-i*22} 0v40`,i);
  }else if(motif==='stack'||motif==='gems'){
   for(let i=0;i<5;i++)path(`M${motif==='gems'?38+i*13:18} ${motif==='gems'?75:43+i*16}l${motif==='gems'?67-i*13:87} ${motif==='gems'?-66+i*12:-31} ${motif==='gems'?67-i*13:87} ${motif==='gems'?66-i*12:31} ${motif==='gems'?-67+i*13:-87} ${motif==='gems'?66-i*12:31}Z`,i);
  }else if(motif==='stamp'){
   for(let i=0;i<6;i++)draw('circle',{cx:105,cy:75,r:19+i*9},95*i);
  }else if(motif==='ruler'||motif==='stripes'){
   for(let i=0;i<18;i++)path(`M${14+9*i} 127l${motif==='stripes'?39:0} ${motif==='stripes'?-106:i%4===0?-96:-55}`,i*.7);
  }else{
   for(let i=0;i<4;i++)draw('rect',{x:(motif==='portrait'?48:21)+i*10,y:11+i*7,width:motif==='portrait'?81:138,height:104,rx:motif==='portrait'?15:3},90*i);
   if(motif==='windows')path('M51 52H189M62 42h4m5 0h4m5 0h4',5);
   if(motif==='press')path('M5 86H204',5);
  }
  play(svg,[{opacity:.38,translate:'0 6px'},{opacity:.92,translate:'0 -7px'},{opacity:.8,translate:'0 0'}],4300,0,'ease-in-out');
  function check(){
   const r=document.createRange();r.setStart(h,0);r.setEndBefore(svg);
   const right=Math.max(...Array.from(r.getClientRects(),v=>v.right));
   const mobile=innerWidth<=760;
   svg.style.visibility=!mobile&&h.getBoundingClientRect().right-right<svg.getBoundingClientRect().width+16?'hidden':'visible';
  }
  check();document.fonts.ready.then(check);window.addEventListener('resize',check);
  const pulse=svg.animate([{opacity:.8},{opacity:.55},{opacity:.94},{opacity:.8}],{duration:6400,delay:4350,iterations:Infinity,easing:'ease-in-out'});
  const visibility=new IntersectionObserver(([entry])=>{if(entry.isIntersecting&&enable())pulse.play();else pulse.pause()});
  visibility.observe(svg);
  reduced.addEventListener('change',()=>{if(!enable())pulse.cancel()});
 }
 function enter(el,i=0){
  const mask=masks[mode],move=moves[mode];
  if(!mask&&!move)return;
  const frames=mask?mask.map(clipPath=>({clipPath})):move.map(transform=>({transform}));
  frames[0].opacity=.22;frames[frames.length-1].opacity=1;
  play(el,frames,mode==='Measure'?1400:1080,70*i,frames.length>2?'cubic-bezier(.32,.15,.22,1)':ease);
 }
 const heading=$('main h1');
 if(heading){
  // Keep the original heading and inline emphasis for assistive technology.
  const nodes=document.createTreeWalker(heading,NodeFilter.SHOW_TEXT),original=[];
  while(nodes.nextNode())original.push(nodes.currentNode);
  let i=0;
  for(const text of original){
   const fragment=document.createDocumentFragment();
   for(const t of text.nodeValue.split(/(\s+)/)){
    if(!t.trim()||/^[.!?,]$/.test(t)){fragment.append(t);continue}
    const word=document.createElement('span');word.className='fx-words';word.textContent=t;
    fragment.append(word);
    const x=i%2?1:-1;
    const start=mode==='Gravity'?'translateY(19px) rotate(-3deg)':mode==='Mosaic'?`translate(${x*42}px,12px) rotate(${x*6}deg)`:mode==='Ripple'?'scale(.58)':mode==='Wireframe'?'translateX(-32px) skewX(-9deg)':moves[mode]?.[0]||`translateY(${i%2?32:23}px) rotate(${x*2}deg)`;
    play(word,[{transform:start,opacity:.28},{transform:'none',opacity:1}],830,Math.min(i++,7)*72,mode==='Ripple'?easeBack:ease);
   }
   text.replaceWith(fragment);
  }
  lineArt(heading);
 }
 const photo=$('.case-image,.local-grid>div:first-child img,.gallery-stage,.service-photo,.page-photo,.missing')||(!['Gravity','Wireframe','Mosaic','Ripple'].includes(mode)&&$('.hero-copy,.archive,.studio-intro,.brief'));
 once(photo,()=>enter(photo));
 if(mode==='Gravity'){
  const em=$('.hero-copy em');
  if(em)play(em,[{color:'#ffc168'},{color:'#ffedc2',textShadow:'0 0 28px #ffc16866'},{color:'var(--gold)'}],1800,400,'ease-in-out');
  all('.vc-facts strong').forEach((el,i)=>once(el,()=>play(el,[{transform:'perspective(450px) rotateX(-88deg)',opacity:0},{transform:'none',opacity:1}],780,i*90)));
  all('.vc-about h2 em,.vc-promise em,.vc-section-title em').forEach(el=>once(el,()=>play(el,[{color:'#fff'},{color:'var(--gold)',textShadow:'0 0 16px #fdb96166'},{textShadow:'0 0 0px #fdb96100'}],1350)));
 }
 if(mode==='Wireframe'){
  const mesh=$('.mesh');
  once(mesh,()=>enter(mesh));
 }
 if(mode==='Cascade')all('.service-showcase details').forEach((el,i)=>once(el,()=>play(el,[{opacity:.1,transform:'translateX(42px)'},{opacity:1,transform:'none'}],740,(i%4)*105)));
 if(mode==='Mosaic'){
  all('.project-card .cover img').forEach((el,i)=>once(el,()=>enter(el,i%2)));
  all('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>all('.project-card:not([hidden]) .cover img').slice(0,6).forEach((el,i)=>enter(el,i%2))));
 }
 for(const btn of all('[data-view-select]'))btn.addEventListener('click',()=>enter($('[data-view]:not([hidden])')));
 for(const el of all('.case dl dd,.case-actions a,.contact-links a,.local-grid>div+div h3,.steps .sparkle,.city-list .sparkle')){
  once(el,()=>play(el,[{transform:el.matches('svg')?'rotate(-135deg) scale(.1)':'translateX(-18px)',opacity:.1},{transform:'none',opacity:1}],800,85,easeBack));
 }
 const plan=$('#diagram');
 once(plan,()=>{enter(plan);play($('#area'),[{opacity:0},{opacity:1}],530,600)});
 for(const el of all('.goals button'))once(el,()=>play(el,[{transform:'scale(.8) translateY(15px)',opacity:.13},{transform:'none',opacity:1}],565,Array.from(el.parentElement.children).indexOf(el)*68,easeBack));
 const form=$('#brief-form');
 if(form)new MutationObserver(changes=>{
  for(const {target} of changes)if(!target.hidden&&target.matches('.brief-step'))play(target,[{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'none'}],460);
 }).observe(form,{subtree:true,attributes:true,attributeFilter:['hidden']});
})();
