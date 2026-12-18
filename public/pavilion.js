'use strict';
// One metre per unit, +y up, front faces +z. Quad vertices carry colour and atlas UVs.
function pavilion(){
 const points=[],navy=0x193764,ink=0x0c1b35,brass=0xd69b52,led=0xffe3ad,wood=0xbf7948,cream=0xf3efe3;
 function quad(a,b,c,d,color,shades=[1,1,1,1],uv){
  const corners=[a,b,c,d];
  const [x,y,w,h]=uv||[0,0,0,0];
  for(const i of [0,1,2,0,2,3]){
   const k=shades[i]/255;
   points.push(...corners[i],k*(color>>16),k*(color>>8&255),k*(color&255),uv?(x+(i===1||i===2?w:0))/1024:-1,(y+(i<2?h:0))/1024);
  }
 }
 function box(x,y,z,w,h,d,col,shine=false){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+d/2,k=z-d/2;
  const shade=shine?[1,1,1.12,1.12]:[.62,.82,1.02,1.35];
  quad([l,b,f],[r,b,f],[r,t,f],[l,t,f],col,shade);
  quad([r,b,k],[l,b,k],[l,t,k],[r,t,k],col,shade);
  quad([l,b,k],[l,b,f],[l,t,f],[l,t,k],col,shine?shade:[.56,.85,1.24,.94]);
  quad([r,b,f],[r,b,k],[r,t,k],[r,t,f],col,shine?shade:[.68,.48,.81,1.04]);
  quad([l,t,f],[r,t,f],[r,t,k],[l,t,k],col,shine?shade:[1.2,1.06,.91,1.15]);
  quad([l,b,k],[r,b,k],[r,b,f],[l,b,f],col,shine?shade:[.46,.46,.55,.55]);
 }
 function drum(x,y,z,r,h,col,rt=r,n=16){
  const ring=(i,v,a)=>[x+a*Math.cos(i*2*Math.PI/n),v,z+a*Math.sin(i*2*Math.PI/n)];
  for(let i=0;i<n;i++){
   const s=.9-.39*Math.cos((i+.5)*Math.PI*2/n+.45);
   const a=ring(i,y+h,rt),b=ring(i+1,y+h,rt);
   quad(ring(i,y,r),ring(i+1,y,r),b,a,col,[s*.62,s*.62,s*1.1,s*1.1]);
   quad([x,y+h,z],a,b,[x,y+h,z],col,[1.1,1.13,1.06,1.1]);
  }
 }
 // UV regions use an unmodified logo silhouette. Four directions face outside.
 const logo=[1,1,510,232],planet=[1,237,670,467],perfume=[674,237,347,518],identity=[1,711,460,309],motion=[465,762,390,259],beauty=[877,3,126,223];
 function panel(x,y,z,w,h,side,uv){
  const [dx,dz]=[[1,0],[0,-1],[-1,0],[0,1]][side];
  const p=(u,v)=>[x+dx*w*u/2,y+v*h/2,z+dz*w*u/2];
  quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),0xffffff,[1,1,1,1],uv);
 }
 function art(x,y,z,w,h,side,uv){
  const [dx,dz]=[[0,1],[1,0],[0,-1],[-1,0]][side];
  box(x,y,z,dx?.056:w+.06,h+.06,dz?.056:w+.06,brass,true);
  panel(x+dx*.032,y,z+dz*.032,w,h,side,uv);
 }
 // Plinth, skirting and recessed floor
 box(0,.045,0,7.24,.09,4.24,ink);
 box(0,.102,0,7.23,.028,4.23,led,true);
 box(0,.145,0,7.22,.06,4.22,0x94897d);
 // Tile shading includes soft contact shadows baked into the floor vertices.
 function floor(x,z){
  const shade=(a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
  const furniture=shade(1.76,1.4,1.27,.51)+shade(-1.66,-.32,.95,.72)+shade(.84,-.52,1,.72)+shade(-3.11,1.73,.46,.54)+shade(-3,-1.52,.52,.5);
  return Math.max(.38,1.04-.46*furniture-.33*Math.exp(-Math.abs(z+1.93)*3)-.32*Math.exp(-Math.abs(x-3.42)*3)-.14*Math.abs(x)/3.6);
 }
 for(let i=0;i<34;i++)for(let j=0;j<20;j++){
  const l=i*7.2/34-3.6,r=(i+1)*7.2/34-3.6,k=j*.21-2.1,f=k+.21;
  quad([l,.18,f],[r,.18,f],[r,.18,k],[l,.18,k],0xf0ede9,[floor(l,f),floor(r,f),floor(r,k),floor(l,k)]);
 }
 box(0,1.79,-2,7.2,3.22,.18,ink);
 box(3.51,1.79,0,.18,3.22,4.2,ink);
 // Brushed gold fascia, warm LED reveals and canopy beams.
 for(const sign of [-1,1]){
  for(const [y,h,c] of [[3.31,.041,led],[3.75,.84,navy],[4.193,.044,brass]]){
   box(0,y,2*sign,7.24,h,.25,c,c!==navy);
   box(3.495*sign,y,0,.25,h,3.76,c,c!==navy);
  }
  box(3.31*sign,1.74,1.9,.45,3.14,.4,navy);
  for(const k of [-1,1])box(3.31*sign+.16*k,1.74,2.107,.025,3.14,.018,led,true);
  box(3.54*sign,1.74,1.9,.015,3.14,.35,brass);
  box(sign*3.52,1.74,-1.96,.17,3.14,.3,navy);
  box(sign*3.614,1.74,-1.98,.022,3.14,.035,led,true);
  panel(0,3.75,sign*2.133,1.40,.64,sign>0?0:2,logo);
  panel(sign*3.627,3.75,0,1.40,.64,sign>0?1:3,logo);
 }
 for(let i=0;i<14;i++)box(-3.23+i*.49,3.44,-1.23,.105,.16,1.36,i%3===0?brass:wood);
 box(0,3.41,-.52,7.02,.15,.11,ink);
 box(0,3.33,-.52,6.88,.022,.075,led,true);
 for(const x of [-2.5,0,2.5]){
  box(x,3.46,.7,.095,.12,2.4,navy);
  for(const z of [.1,1.45])drum(x,3.32,z,.075,.1,led);
 }
 // Interior panels, wood battens and full height light boxes.
 for(let i=0;i<37;i++){
  const x=-3.42+.185*i;
  if(Math.abs(x+.48)>1.92)box(x,1.735,-1.84,.103,3.1,.135,wood);
 }
 for(const x of [-2.44,1.48])box(x,1.734,-1.76,.024,3.1,.04,led,true);
 art(-.48,1.96,-1.82,3.72,2.41,0,planet);
 box(-.48,.49,-1.582,3.8,.52,.58,navy);
 box(-.48,.74,-1.582,3.8,.035,.6,brass);
 box(-.48,.31,-1.28,3.68,.022,.023,led,true);
 for(const [index,texture] of [perfume,beauty,[577,763,161,255]].entries())art(3.36,1.82,-1.25+index*1.21,1.125,2.48,3,texture);
 // Exterior walls have a separate display for the second aisle.
 for(let i=0;i<10;i++){
  box(-3.33+i*.137,1.74,-2.15,.077,3.1,.099,wood);
  box(3.33-i*.137,1.74,-2.15,.077,3.1,.099,wood);
 }
 art(0,1.76,-2.127,3.83,2.61,2,motion);
 for(const x of [-2.04,2.04])box(x,1.74,-2.17,.026,3.1,.058,led,true);
 art(3.625,1.74,0,3.07,2.14,1,identity);
 for(const z of [-1.63,1.63])box(3.628,1.74,z,.035,3.1,.027,led,true);
 box(1.7,.735,1.44,1.88,1.08,.745,navy);
 box(1.7,1.297,1.44,1.97,.07,.81,brass);
 box(1.7,.26,1.82,1.81,.029,.02,led,true);
 panel(1.7,.775,1.825,1.16,.529,0,logo);
 box(2.14,1.352,1.45,.49,.022,.31,ink);box(2.14,1.51,1.59,.49,.31,.02,ink);
 for(const [x,z] of [[-1.67,-.34],[.87,-.54]]){
  drum(x,.184,z,.27,.043,ink);
  drum(x,.22,z,.043,.71,brass);
  drum(x,.93,z,.47,.058,cream,.47,28);
  drum(x,.99,z,.056,.136,navy,.039);
  for(const s of [-1,1]){
   const cx=x+s*.67;
   for(const a of [-1,1])for(const b of [-1,1])box(cx+.152*a,.415,z+.146*b,.023,.47,.023,ink);
   box(cx,.657,z,.43,.085,.463,cream);
   box(cx+s*.192,.87,z,.065,.435,.46,cream);
  }
 }
 for(const [x,z] of [[-3,-1.4],[2.94,1.34]]){
  drum(x,.18,z,.171,.48,cream,.235);
  drum(x,.652,z,.207,.018,ink);
  for(let i=0;i<21;i++){
   const a=i*2.4,d=.12+i*.014,y=1.62-i*.036;
   const p=(r,h,b)=>[x+Math.cos(a)*r+Math.sin(a)*b,h,z+Math.sin(a)*r-Math.cos(a)*b];
   quad(p(.065,.64,0),p(d*.64,.82+.36*(y-.8),.066),p(d,y,0),p(d*.64,.82+.36*(y-.8),-.066),0x44975a,[.27,.65,1.31,.76]);
  }
 }
 return new Float32Array(points);
}
const rad=Math.PI/180,tilt=.203,cs=Math.cos(tilt),sn=Math.sin(tilt);
function software(mesh,atlas,width,height){
 const pixels=new Uint8ClampedArray(width*height*4),buffer=new Uint32Array(pixels.buffer);
 const map=new Uint32Array(atlas.buffer,atlas.byteOffset,1024*1024);
 const depth=new Float32Array(width*height),screen=new Float32Array(mesh.length);
 function draw(angle){
  buffer.fill(0);depth.fill(0);
  const c=Math.cos(angle*rad),s=Math.sin(angle*rad);
  for(let i=0;i<mesh.length;i+=8){
   const x=mesh[i],y=mesh[i+1]-1.84,z=mesh[i+2];
   const d=c*z-s*x,f=1/(18-d*cs-y*sn);
   screen[i]=width*(.5+(x*c+z*s)*f*1.71);
   screen[i+1]=height*.5-width*(y*cs-d*sn)*f*1.71;
   screen[i+2]=f;
  }
  for(let a=0;a<mesh.length;a+=24){
   const b=a+8,c1=a+16,ax=screen[a],ay=screen[a+1],bx=screen[b],by=screen[b+1],cx=screen[c1],cy=screen[c1+1];
   const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)));
   const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(height-1,Math.floor(Math.max(ay,by,cy)));
   const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
   if(Math.abs(det)<.00001)continue;
   const du=(cy-ay)/det,dv=(ay-by)/det,da=screen[a+2],db=screen[b+2],dc=screen[c1+2];
   for(let y=y0;y<=y1;y++){
    let u=(x0-ax)*du-(y-ay)*(cx-ax)/det,v=(x0-ax)*dv+(y-ay)*(bx-ax)/det;
    for(let x=x0;x<=x1;x++,u+=du,v+=dv){
     const w=1-u-v;
     if(w<-.00001||u<-.00001||v<-.00001)continue;
     const z=w*da+u*db+v*dc,i=y*width+x;
     if(z<=depth[i])continue;
     if(mesh[a+6]>0){
      const tx=(1024*(w*da*mesh[a+6]+u*db*mesh[b+6]+v*dc*mesh[c1+6])/z)|0;
      const ty=(1024*(w*da*mesh[a+7]+u*db*mesh[b+7]+v*dc*mesh[c1+7])/z)|0;
      const col=map[ty*1024+tx];
      if((col>>>24)<100)continue;
      buffer[i]=col|0xff000000;
     }else{
      for(let k=0;k<3;k++)pixels[i*4+k]=255*(mesh[a+3+k]*w+mesh[b+3+k]*u+mesh[c1+3+k]*v);
      pixels[i*4+3]=255;
     }
     depth[i]=z;
    }
   }
  }
  return pixels;
 }
 return draw;
}

// Browser only. The poster and CPU fallback share the same scene as the WebGL renderer.
function accelerated(canvas,mesh,image){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
 if(!gl)return;
 const p=gl.createProgram();
 function add(type,code){
  const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(p,shader);
 }
 add(gl.VERTEX_SHADER,`attribute vec3 xyz;attribute vec3 tint;attribute vec2 uv;
 varying mediump vec3 color; varying mediump vec2 tex;
 uniform vec2 spin;
 void main(){
  float x=dot(xyz.xz,spin), z=dot(xyz.xz,vec2(-spin.y,spin.x)), y=xyz.y-1.84;
  float d=18.-z*${cs}-y*${sn};
  gl_Position=vec4(x*3.42,(y*${cs}-z*${sn})*5.13,d-18.,d);
  color=tint; tex=uv;
 }`);
 add(gl.FRAGMENT_SHADER,`precision mediump float;
 varying vec3 color; varying vec2 tex;
 uniform sampler2D atlas;
 void main(){
  vec4 pic=texture2D(atlas,tex);
  if(tex.x<0.)gl_FragColor=vec4(color,1.);
  else{if(pic.a<.39)discard; gl_FragColor=vec4(pic.rgb,1.);}
 }`);
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 gl.useProgram(p);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
 for(const [name,n,offset] of [['xyz',3,0],['tint',3,12],['uv',2,24]]){
  const slot=gl.getAttribLocation(p,name);gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,n,gl.FLOAT,false,32,offset);
 }
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
 const spin=gl.getUniformLocation(p,'spin');
 return angle=>{
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform2f(spin,Math.cos(rad*angle),Math.sin(rad*angle));
  gl.drawArrays(gl.TRIANGLES,0,mesh.length/8);
 };
}
function viewer(stage){
 const config=JSON.parse(document.getElementById('motion-settings').textContent);
 const zone=stage.querySelector('[data-spin]'),bar=stage.querySelector('.model-controls');
 const toggle=bar.querySelector('[data-run]'),angleLabel=bar.querySelector('output');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const saver=!!navigator.connection?.saveData;
 let angle=28,active=config.stallAutoplay&&!reduced.matches&&!saver,visible=false,draw,drag=null,frame=0,prev=0,ready=false,low=false;
 let revealing=false;
 function reveal(mesh){
  if(!config.stallReveal||!config.transitions||!config.pageMotion||saver||reduced.matches||document.body.dataset.effect==='Off'||!zone.animate)return;
  const paper=document.createElement('canvas'),ctx=paper.getContext('2d');
  if(!ctx)return;
  const w=paper.width=960,h=paper.height=640,c=Math.cos(angle*rad),s=Math.sin(angle*rad);
  paper.className='blueprint';paper.setAttribute('aria-hidden','true');
  ctx.beginPath();
  for(let i=0;i<mesh.length;i+=8){
   const x=mesh[i],y=mesh[i+1]-1.84,z=mesh[i+2],d=c*z-s*x,f=w*1.71/(18-d*cs-y*sn);
   const u=w*.5+(x*c+z*s)*f,v=h*.5-(y*cs-d*sn)*f;
   if(i%24===0)ctx.moveTo(u,v);else ctx.lineTo(u,v);
   if(i%24===16)ctx.closePath();
  }
  ctx.lineWidth=.9;ctx.strokeStyle='#98dcffac';ctx.stroke();
  revealing=true;zone.append(paper);
  const events=new AbortController();
  function done(){
   if(!revealing)return;
   revealing=false;observer.disconnect();events.abort();paper.remove();sync();
  }
  const observer=new IntersectionObserver(([entry])=>{
   if(entry.intersectionRatio<.25)return;
   observer.disconnect();
   const a=paper.animate([{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(0 0 0 100%)'}],{duration:1550,delay:160,fill:'both',easing:'cubic-bezier(.45,0,.22,1)'});
   a.onfinish=a.oncancel=done;
  },{threshold:[0,.25]});
  for(const name of ['pointerdown','keydown','click'])stage.addEventListener(name,done,{capture:true,signal:events.signal});
  reduced.addEventListener('change',done,{signal:events.signal});
  observer.observe(zone);
 }
 const busy=()=>revealing||document.hidden||!visible||!!document.querySelector('dialog[open],body.lock');
 function paint(){
  angle=((angle%360)+360)%360;
  draw(angle);
  const value=Math.round(angle)%360;
  if(zone.getAttribute('aria-valuenow')!==String(value)){
   angleLabel.textContent=String(value).padStart(3,'0')+'°';
   zone.setAttribute('aria-valuenow',value);
   zone.setAttribute('aria-valuetext',value+' degrees');
  }
 }
 function loop(t){
  frame=0;
  if(!active||busy()||drag)return;
  if(t-prev>=(low?48:innerWidth<760?31:15)){
   if(prev)angle-=Math.min(68,t-prev)*.36/config.stallSeconds;
   prev=t;paint();
  }
  frame=requestAnimationFrame(loop);
 }
 function sync(){
  cancelAnimationFrame(frame);frame=0;prev=0;
  toggle.setAttribute('aria-label',active?'Pause stall rotation':'Start stall rotation');
  toggle.title=toggle.getAttribute('aria-label');
  toggle.classList.toggle('rotating',active);
  if(ready&&active&&!busy())frame=requestAnimationFrame(loop);
 }
 function turn(value){
  active=false;sync();angle=value;paint();
 }
 function controls(){
  toggle.onclick=()=>{active=!active;sync();if(!active)paint()};
  for(const button of bar.querySelectorAll('[data-turn]'))button.onclick=()=>turn(angle+Number(button.dataset.turn));
  bar.querySelector('[data-front]').onclick=()=>turn(0);
  zone.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   drag={x:e.clientX,start:angle,width:zone.clientWidth};zone.setPointerCapture(e.pointerId);
  });
  zone.addEventListener('pointermove',e=>{
   if(drag&&zone.hasPointerCapture(e.pointerId)&&Math.abs(drag.x-e.clientX)>2)turn(drag.start+(e.clientX-drag.x)*300/drag.width);
  });
  zone.addEventListener('lostpointercapture',()=>{drag=null;sync()});
  zone.addEventListener('keydown',e=>{
   const deltas={ArrowLeft:-10,ArrowRight:10,ArrowDown:-10,ArrowUp:10,PageUp:45,PageDown:-45};
   if(e.key==='Home')turn(0);
   else if(e.key==='End')turn(359);
   else if(Object.hasOwn(deltas,e.key))turn(angle+deltas[e.key]);
   else if(e.key===' '){active=!active;sync()}
   else return;
   e.preventDefault();
  });
  reduced.addEventListener('change',()=>{if(reduced.matches){active=false;sync()}});
  new MutationObserver(sync).observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']});
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',sync);window.addEventListener('pageshow',sync);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()}).observe(stage);
 }
 async function load(){
  const sheet=new Image();sheet.src='/assets/pavilion-art.webp';await sheet.decode();
  const mesh=pavilion();let canvas=document.createElement('canvas');
  canvas.width=innerWidth<740?864:1440;canvas.height=canvas.width/1.5;
  try{draw=accelerated(canvas,mesh,sheet)}catch{draw=null}
  function fallback(){
   const old=canvas;
   const data=document.createElement('canvas');data.width=data.height=1024;
   const cx=data.getContext('2d');cx.drawImage(sheet,0,0);
   const pixels=cx.getImageData(0,0,1024,1024).data;
   low=true;canvas=document.createElement('canvas');
   canvas.width=innerWidth<740?480:648;canvas.height=canvas.width/1.5;
   const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,raster=software(mesh,pixels,w,h);
   let refine;
   draw=angle=>{
    clearTimeout(refine);
    if(canvas.width!==w){canvas.width=w;canvas.height=h}
    ctx.putImageData(new ImageData(raster(angle),w,h),0,0);
    if(!active)refine=setTimeout(()=>{
     if(active||busy())return;
     const still=software(mesh,pixels,2*w,2*h);
     canvas.width=w*2;canvas.height=h*2;
     ctx.putImageData(new ImageData(still(angle),2*w,2*h),0,0);
    },180);
   };
   if(old.parentNode){old.replaceWith(canvas);paint();sync()}
  }
  if(!draw)fallback();
  else canvas.addEventListener('webglcontextlost',fallback,{once:true});
  zone.append(canvas);paint();
  zone.setAttribute('role','slider');zone.setAttribute('aria-valuemin','0');zone.setAttribute('aria-valuemax','359');zone.tabIndex=0;
  zone.classList.add('live');bar.hidden=false;ready=true;
  controls();reveal(mesh);sync();
 }
 const observer=new IntersectionObserver(entries=>{
  if(!entries[0].isIntersecting)return;
  observer.disconnect();
  load().catch(()=>{zone.classList.remove('live');bar.hidden=true});
 },{rootMargin:'300px'});
 observer.observe(stage);
}
document.querySelectorAll('[data-pavilion]').forEach(viewer);
