'use strict';
(()=>{
 const form=document.getElementById('stall-form');
 if(!form)return;
 const fields=form.elements, plot=document.querySelector('.layout-card .plot'), title=document.getElementById('layout-size');
 const swap=document.getElementById('layout-switch'),note=document.getElementById('layout-note'),wa=document.getElementById('plan-wa');
 const url=wa.href,params=new URLSearchParams(location.search);
 for(const key of ['width','depth','sides','city','event','layout']){
  const field=fields.namedItem(key),v=params.get(key);
  if(!v)continue;
  const old=field.value;field.value=v.slice(0,120);
  if(!field.value||!field.validity.valid)field.value=old;
 }
 const canvas=document.createElement('canvas');
 canvas.width=960;canvas.height=600;
 const ctx=canvas.getContext('2d');
 const enabled=!!ctx&&plot.parentElement.dataset.layout==='3d';
 let model=enabled;
 if(enabled){plot.append(canvas);swap.hidden=false}
 const areaText=note.textContent;
 // Orthographic projection. Floor dimensions share one scale. The walls illustrate enclosure only.
 function paint(w,d,n,layout){
  const c=ctx,k=Math.min(375/(w+.65*d),176/(.29*w+.55*d)),W=w*k,D=d*k,H=Math.min(112,Math.max(55,2.9*k));
  const origin=240-(W-.65*D)/2,top=150+(H-.29*W-.55*D)/2;
  const pt=(x,y,z)=>[origin+x-.65*y,top+.29*x+.55*y-z];
  c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,480,300);
  const poly=(points,fill,edge='#fff2ce55',line=1)=>{
   c.beginPath();points.forEach(([x,y,z],i)=>c[i?'lineTo':'moveTo'](...pt(x,y,z)));
   if(fill){c.closePath();c.fillStyle=fill;c.fill()}
   c.lineWidth=line;c.strokeStyle=edge;c.stroke();
  };
  const gold='#ffc168',navy='#193149';
  function box(x,y,z,a,b,h,front,side,cap){
   const u=x+a,v=y+b,l=z+h;
   poly([[x,v,z],[u,v,z],[u,v,l],[x,v,l]],front);
   poly([[u,v,z],[u,y,z],[u,y,l],[u,v,l]],side);
   poly([[x,y,l],[u,y,l],[u,v,l],[x,v,l]],cap);
  }
  box(0,0,-6,W,D,6,'#9d7946','#775933','#cfc5b2');
  for(let i=1;i<Math.min(32,w);i++)poly([[i*k,0,0],[i*k,D,0]],null,'#5b473826');
  for(let i=1;i<Math.min(32,d);i++)poly([[0,i*k,0],[W,i*k,0]],null,'#5b473826');
  const t=Math.min(W*.03,D*.03,5);
  if(n<4){
   box(0,0,0,W,t,H,navy,'#102339',gold);
   box(0,0,H*.88,W,t*1.3,2,gold,gold,gold);
   for(let i=0;i<7;i++)box(W*(.06+i*.025),t,0,t*.55,t,H*.86,'#cc965b','#774825',gold);
   box(.34*W,t,.27*H,.46*W,t,.45*H,'#315576','#172b43',gold);
  }
  if(n<3)box(0,0,0,t,D,H,'#b79560','#304960',gold);
  if(n===4)box(.37*W,.38*D,0,.26*W,.24*D,H,'#1a3144','#39536e',gold);
  if(Math.min(w,d)>=2&&layout!==3){
   if(layout===1){
    for(const x of [.1,.4,.7]){
     const depth=n===4?.72:.42;
     box(x*W,depth*D,0,.16*W,.16*D,H*.28,navy,'#325276',gold);
     box((x+.035)*W,(depth+.035)*D,H*.28,.09*W,.09*D,H*.14,'#d8b378','#a48160','#fff0ca');
    }
   }else if(layout===2){
    const y=n===4?.68:.33;
    box(.17*W,y*D,0,.63*W,.26*D,H*.31,'#2c4759','#12232c',gold);
    box(.22*W,(y+.02)*D,H*.31,.24*W,.2*D,H*.23,'#90afbc',navy,'#d6e0de');
    box(.52*W,(y+.06)*D,H*.31,.17*W,.1*D,H*.09,gold,'#c08750','#fff5dc');
   }else{
   const u=Math.min(k,58);
   box(W*.56,D*.70,0,W*.29,D*.16,u*.94,navy,'#415769','#fff1ce');
   box(W*.56,D*.70,u*.13,W*.29,D*.17,2,gold,gold,gold);
   if(n!==4){
    box(.21*W,.42*D,0,.18*W,.21*D,u*.68,'#857461','#ac9780','#fff8ed');
    for(const y of [.25,.68])box(W*.255,D*y,0,W*.09,D*.12,u*.5,navy,'#3d5168','#f4e6d2');
   }
  }
  }
  if(n===1)box(W-t,0,0,t,D,H,'#ad8850','#243e53',gold);
  for(const [a,b] of [[[0,D,1],[W,D,1]],...n>=2?[[[W,0,1],[W,D,1]]]:[],...n>=3?[[[0,0,1],[0,D,1]]]:[],...n===4?[[[0,0,1],[W,0,1]]]:[]])poly([a,b],null,gold,3);
  c.fillStyle='#ffe3b5';c.font='600 14px Inter, sans-serif';c.textAlign='center';
  const label=(x,y,str,angle)=>{c.save();c.translate(...pt(x,y,-22));c.rotate(angle);c.fillText(str,0,0);c.restore()};
  label(W/2,D,w+' m · FRONT',.28);label(W+24,D/2,d+' m',-.70);
 }
 function update(){
  const {width,depth,sides,city,scope}=fields,w=+width.value,d=+depth.value,n=+sides.value;
  const valid=width.validity.valid&&depth.validity.valid&&w>0&&d>0;
  const area=Number((w*d).toFixed(2));
  title.textContent=valid?w+' × '+d+' m · '+area+' m²':'Check dimensions';
  canvas.hidden=!model||!valid;
  document.getElementById('diagram').hidden=model||!valid;
  plot.classList.toggle('is-model',model);
  note.textContent=model?'Illustrative layout · Gold floor edges are open. Furniture is indicative.':areaText;
  swap.textContent=model?'Floor plan':'3D layout';
  if(model&&valid&&Math.min(w,d)<2)note.textContent='Small plot · Only the enclosure is shown. Confirm equipment clearances with the studio.';
  if(model&&valid)paint(w,d,n,fields.layout.selectedIndex);
  const budget=document.getElementById('budget-total'),result=document.getElementById('budget-result');
  if(budget&&result){
   const amount=budget.valueAsNumber;
   result.textContent=!valid?'Check the stall dimensions.':budget.validity.valid&&amount>0?
    '₹'+(amount/area).toLocaleString('en-IN',{maximumFractionDigits:2})+' per m² for '+area+' m² · Your budget, not a quotation.':
    'Enter your total budget in whole rupees to see your allowance per m².';
  }
  wa.hidden=!valid;
  if(valid)wa.href=url+'?text='+encodeURIComponent(['Hello, please quote for an exhibition stall.',city.value,scope.value,fields.layout.value,title.textContent,n+' open side(s)',fields.namedItem('event').value.trim()].filter(Boolean).join('\n'));
 }
 swap.onclick=()=>{model=!model;update()};
 form.addEventListener('input',update);form.addEventListener('change',update);
 form.dispatchEvent(new Event('input'));
})();
