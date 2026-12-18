(() => {
'use strict';
// Analytic ray-sphere intersections keep light and geography independent.
const scene=document.querySelector('[data-scene]');
if(!scene)return;
const get=sel=>scene.querySelector(sel);
const grip=get('.grip'),world=get('.world'),rings=get('.rings'),sky=get('.cosmos');
const button=document.querySelector('.motion');
let sphere=get('.sphere');
const angle=.422,ca=Math.cos(angle),sa=Math.sin(angle),pitch=.244,cPitch=Math.sqrt(1-pitch*pitch);
const PI=Math.PI,TAU=2*PI;
const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
const motionPref=matchMedia('(prefers-reduced-motion: reduce)');
const prefs=JSON.parse(document.getElementById('motion-settings').textContent);
const saver=!!navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||'');
const compact=matchMedia('(max-width:760px)').matches||saver;
const limited=compact||(navigator.hardwareConcurrency||8)<=4;
let softwareMode=false,starting=false,slow=0,draws=0,budget=limited?32:15;
let paused=motionPref.matches||saver||!prefs.autoplay;
try{const saved=sessionStorage.getItem('vc-motion');if(saved!==null&&!saver&&prefs.autoplay&&!motionPref.matches)paused=saved==='stop'}catch{}
let visible=true,foreground=true,loaded=false,raf=0,dirty=true;
let rotation=prefs.initialAngle/360,velocity=0,pointer=null,diameter=0,time=0,last=0,roll=0;
let distanceX=0,distanceY=0,offsetX=0,offsetY=0;
const map=new Image();
let renderer;

function webGL(canvas,image) {
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  if(!gl)throw Error('3D context unavailable');
  const program=gl.createProgram();
  function compile(type,src){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER,`
    attribute vec2 pos;
    varying vec2 xy;
    void main(){gl_Position=vec4(pos,0.,1.);xy=pos*vec2(1.,-1.);}
  `);
  compile(gl.FRAGMENT_SHADER,`
    precision highp float;
    uniform sampler2D geology;
    uniform float phase;
    varying vec2 xy;
    void main(){
      float r=dot(xy,xy);
      if (r>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      vec3 p=vec3(xy,sqrt(max(0.,1.-r)));
      float u=dot(xy,vec2(${ca},-${sa})),v=dot(xy,vec2(${sa},${ca}));
      float lat=v*${cPitch}-p.z*.244;
      float lon=atan(u,p.z*${cPitch}+v*.244);
      vec2 uv=vec2(fract(lon*.159154943+.615+phase),asin(clamp(lat,-1.,1.))*.318309886+.5);
      vec2 mat=texture2D(geology,uv).rg;
      float dl=clamp(dot(p,vec3(-.687,-.692,-.23))+.17,0.,1.);
      float shine=pow(clamp(dot(p,vec3(-.55,-.62,.56)),0.,1.),12.);
      float bounce=pow(clamp(dot(p,vec3(.86,.43,.23)),0.,1.),6.);
      float rim=1.-p.z, ambient=.048+.14*rim*rim+.35*bounce;
      float stone=(ambient+.81*dl+.48*shine)*(.1+mat.g*1.23);
      float face=(ambient+.065+1.38*dl+.6*shine)*mat.r;
      float amount=face+pow(mat.r,3.)*.64;
      vec3 metal=vec3(255.,154.,61.)*pow(vec3(amount),vec3(.83,1.04,1.54));
      vec3 diffuse=vec3(125.,127.,136.)*stone+vec3(65.,42.,26.)*dl*dl*mat.g;
      vec3 edges=(vec3(255.,154.,54.)*(dl*1.32+bounce*.49)+vec3(18.,16.8,15.2))*pow(rim,4.)
                +vec3(255.,219.,141.)*pow(rim,14.)*(dl+.03);
      gl_FragColor=vec4((diffuse+metal+edges)/255.,1.);
    }
  `);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(program,'pos');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
  const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
  if(gl.getError()!==gl.NO_ERROR)throw Error('Texture unsupported');
  const angleLoc=gl.getUniformLocation(program,'phase');
  canvas.addEventListener('webglcontextlost', e=>{e.preventDefault();useSoftware();resize()});
  return {
    resize(d){const size=clamp(Math.round(d*(limited?1:1.15)),220,limited?540:960);canvas.width=canvas.height=size;gl.viewport(0,0,size,size)},
    render(t){ gl.uniform1f(angleLoc,t);gl.drawArrays(gl.TRIANGLES,0,3) }
  };
}

// For browsers without WebGL, cache coordinates and light coefficients
// of the visible hemisphere once, then sample its rotating surface.
function software(canvas,image){
  const ctx=canvas.getContext('2d',{alpha:false});
  const w=2048,h=w/2;
  const mat=document.createElement('canvas');mat.width=w;mat.height=h;
  const temp=mat.getContext('2d',{willReadFrequently:true});
  temp.drawImage(image,0,0,w,h);
  const tex=temp.getImageData(0,0,w,h).data;
  mat.width=mat.height=1;
  const light=new Float32Array(4096*3);
  for(let i=0;i<4096;i++){
    light[i*3]=255*Math.pow(i/1024,.83);
    light[i*3+1]=154*Math.pow(i/1024,1.04);
    light[i*3+2]=61*Math.pow(i/1024,1.54);
  }
  const ore=Float32Array.from({length:256},(_,i)=>.64*Math.pow(i/255,3));
  let frame,s,u,v,coeff;
  function resize(d){
    s=clamp(Math.round(d),200,limited?315:455);
    const n=s*s;
    canvas.width=canvas.height=s;
    frame=ctx.createImageData(s,s);
    u=new Uint16Array(n);v=new Int32Array(n);v.fill(-1);
    coeff=new Float32Array(6*n);
    for(let k=0;k<n;k++){
      const x=((k%s)+.5)*2/s-1,y=((k/s|0)+.5)*2/s-1;
      const zz=1-x*x-y*y;if(zz<=0)continue;
      const z=Math.sqrt(zz);
      const a=x*ca-y*sa,b=x*sa+y*ca;
      u[k]=Math.floor((Math.atan2(a,z*cPitch+b*pitch)/TAU+.615)*w);
      v[k]=clamp(Math.floor((Math.asin(clamp(b*cPitch-z*pitch,-1,1))/PI+.5)*h),0,h-1)*w;
      const dl=clamp(-x*.687-y*.692-z*.23+.17);
      const shine=clamp(-x*.55-y*.62+z*.56)**12;
      const bounce=clamp(x*.86+y*.43+z*.23)**6;
      const ambient=.048+.14*(1-z)**2+.35*bounce;
      const rim=(1-z)**4,edge=(1-z)**14;
      const t=6*k,band=(dl*1.32+bounce*.49)*rim;
      coeff[t]=(ambient+.065+1.38*dl+.6*shine)/255;
      coeff[t+1]=ambient+.81*dl+.48*shine;
      coeff[t+2]=dl*dl/255;
      coeff[t+3]=255*band+255*edge*(dl+.03)+18*rim;
      coeff[t+4]=154*band+219*edge*(dl+.03)+16.8*rim;
      coeff[t+5]=54*band+141*edge*(dl+.03)+15.2*rim;
      frame.data[k*4+3]=255;
    }
  }
  function render(t){
    const shift=Math.floor(t*w),out=frame.data;
    for(let k=0;k<s*s;k++){
      if(v[k]<0)continue;
      const id=4*(v[k]+((u[k]+shift)&2047)),j=k*6;
      const red=tex[id],green=tex[id+1];
      const power=3*((1024*(coeff[j]*red+ore[red]))|0);
      const d=coeff[j+1]*(.1+green*.0048235294),m=coeff[j+2]*green;
      out[k*4]=125*d+65*m+coeff[j+3]+light[power];
      out[k*4+1]=127*d+42*m+coeff[j+4]+light[power+1];
      out[k*4+2]=136*d+26*m+coeff[j+5]+light[power+2];
    }
    ctx.putImageData(frame,0,0);
  }
  return {resize,render};
}
function useSoftware(){
  softwareMode=true;budget=32;
  const cpu=sphere.cloneNode(false);sphere.replaceWith(cpu);sphere=cpu;
  renderer=software(sphere,map);
}
// A projected latitude and longitude grid reveals how the same sphere is built.
const mesh = get('.mesh');
const compare=!!mesh;
const meshCtx=mesh?.getContext('2d');
let amount=44;
function split(value){
  amount=clamp(Math.round(value),0,100);
  scene.style.setProperty('--split',`${amount}%`);
  grip.setAttribute('aria-valuenow',String(amount));
  grip.setAttribute('aria-valuetext',`${amount}% wireframe`);
}
function adjustSplit(x){
  const bounds=grip.getBoundingClientRect();
  split(100*(x-bounds.left)/bounds.width);
}
if(compare)split(amount);
function grid(){
  const ctx=meshCtx,side=mesh.width;
  const radius=side/5;
  ctx.clearRect(0,0,side,mesh.height);
  ctx.save();ctx.translate(side*.5,mesh.height*.5);ctx.rotate(-angle);
  ctx.lineWidth=Math.max(.85,radius*.0027);
  const stroke=(alpha)=>{ctx.strokeStyle=`rgba(255,193,104,${alpha})`;ctx.stroke()};
  function ringSet(front){
    for(const [n,d] of [1.094,1.135,1.231,1.305,1.37,1.502,1.532,1.662,1.766,1.855,1.98].entries()){
      ctx.beginPath();
      ctx.ellipse(0,0,radius*d,radius*d*pitch,0,front?0:Math.PI,front?Math.PI:TAU);
      stroke((front?.64:.29)*(n%3===0?1:.52));
    }
  }
  ringSet(false);
  ctx.beginPath();ctx.arc(0,0,radius,0,TAU);
  const bg=ctx.createRadialGradient(-.56*radius,-.55*radius,0,-.56*radius,-.55*radius,1.6*radius);
  bg.addColorStop(0,'#282522');bg.addColorStop(.58,'#131313');bg.addColorStop(1,'#0d0d0e');
  ctx.fillStyle=bg;ctx.fill();
  function project(lat,lon){
    const x=Math.cos(lat)*Math.sin(lon),y=Math.sin(lat),z=Math.cos(lat)*Math.cos(lon);
    return [x*radius,(y*cPitch+z*pitch)*radius,z*cPitch-y*pitch];
  }
  function segment(a,b){
    if(a[2]<-.019||b[2]<-.019)return;
    ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
  }
  const cols=48,rows=24;
  const vertices=[];
  for(let y=0;y<=rows;y++){
    const lat=PI*(y/rows-.5);
    for(let x=0;x<=cols;x++){
      vertices.push(project(lat,(x/cols-rotation-.115)*TAU));
    }
  }
  ctx.beginPath();
  for(let y=0;y<rows;y++){
    for(let x=0;x<cols;x++){
      const i=y*(cols+1)+x;
      segment(vertices[i],vertices[i+1]);segment(vertices[i],vertices[i+cols+1]);
    }
  }
  stroke(.55);
  ctx.beginPath();ctx.arc(0,0,radius,0,TAU);stroke(.92);
  ctx.beginPath();
  for (const [x,y,z] of vertices)if(z>.05)ctx.rect(x-1,y-1,2,2);
  ctx.fillStyle='#ffd389';ctx.fill();
  ringSet(true);ctx.restore();
}
// Inclined circular orbits. Kepler's third law sets relative speed.
// Cull the rear arc as the particles move behind the sphere.
const space=sky.getContext('2d');
const mote=document.createElement('canvas');mote.width=mote.height=32;
const m=mote.getContext('2d'),halo=m.createRadialGradient(16,16,0,16,16,16);
halo.addColorStop(0,'#fffce8');halo.addColorStop(.18,'#ffdd9d');halo.addColorStop(.33,'#ffbf5b95');halo.addColorStop(.59,'#f69a3436');halo.addColorStop(1,'#ff892300');
m.fillStyle=halo;m.fillRect(0,0,32,32);
let seed=8736;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const dust=Array.from({length:Math.min(prefs.particles,compact?220:limited?360:1150)},()=>{
  const radius=1.065+rand()*.64+rand()**6*.39;
  return {radius,clock:TAU*rand(),rate:1/Math.pow(radius,1.5),
    y:(rand()-.5)*(.075+.6*rand()**3),scale:.0019+.0072*rand()**6+.0022*rand()};
});
function particles(){
  const width=sky.width,height=sky.height,d=width/5;
  space.clearRect(0,0,width,height);
  for(let i=0;i<dust.length;i+=softwareMode||slow>=4?2:1){
    const p=dust[i];
    const theta=p.clock+p.rate*(time*.29+rotation*TAU*1.45);
    const z=p.radius*Math.sin(theta),a=p.radius*Math.cos(theta),b=z*pitch+p.y*cPitch;
    if(z<0 && a*a+b*b<1)continue;
    const x=width*.5+(a*ca+b*sa)*d,y=height*.5+(-a*sa+b*ca)*d;
    const r=Math.max(1,d*p.scale*(1+.13*z));
    space.globalAlpha=clamp(.58+.15*z+.18*Math.sin(p.clock*211+time*1.47));
    space.drawImage(mote,x-r*1.87,y-r*1.87,r*3.74,r*3.74);
  }
}
function resize(){
  diameter=world.offsetWidth;
  const pixels=diameter*Math.min(window.devicePixelRatio||1,compact?1.17:limited?1.35:1.6);
  sky.width=clamp(Math.round(pixels*2.5),460,limited?950:1430);sky.height=Math.round(sky.width*.7);
  if(compare){mesh.width=sky.width;mesh.height=sky.height;}
  renderer?.resize(pixels);
  dirty=true;wake();
}
function wake(){
  if(!raf && loaded && visible && foreground && !document.hidden && (dirty||!paused||pointer))
    raf=requestAnimationFrame(draw);
}
function draw(now){
  raf=0;
  if(!visible || !foreground || document.hidden)return;
  if(!dirty && now-last<(pointer&&!softwareMode?14:budget)){wake();return}
  const elapsed=now-last;
  if(!dirty&&!pointer&&elapsed<140&&!paused&&!limited&&!softwareMode&&budget<30){
   slow=elapsed>26?slow+1:Math.max(0,slow-1);
   if(slow>=4)budget=32;
  }
  const dt=clamp(elapsed/1000,0,.052);last=now;
  if(!paused && !pointer){
    time+=dt*prefs.speed;
    rotation+=(.0052*prefs.speed+velocity)*dt;
    velocity*=Math.exp(-dt*4.1);
  }
  if(!paused){
    const damp=1-Math.exp(-dt*4.7);
    offsetX+=(distanceX-offsetX)*damp;
    offsetY+=(distanceY-offsetY)*damp;
  }
  const transform=`translate3d(${offsetX.toFixed(2)}px,${offsetY.toFixed(2)}px,0) rotate(${roll}deg)`;
  if(world.style.transform!==transform)world.style.transform=transform;
  renderer.render(rotation%1);
  if(dirty||budget>=30||(draws++%2===0))particles();
  if(compare)grid();
  const degrees=((Math.round(rotation*360)%360)+360)%360;
  if(!compare && grip.getAttribute('aria-valuenow')!==String(degrees))grip.setAttribute('aria-valuenow',degrees);
  dirty=false;
  wake();
}
function setPaused(value){
  paused=value;velocity=0;
  button.classList.toggle('stopped',paused);
  button.title=paused?'Resume motion':'Pause motion';
  button.setAttribute('aria-label',button.title);
  dirty=true;wake();
}
button.onclick=()=>{
  loadScene();setPaused(!paused);
  try{sessionStorage.setItem('vc-motion',paused?'stop':'move')}catch{}
};
setPaused(paused);
motionPref.addEventListener('change',e=>{
  if(e.matches)setPaused(true);
  else if(prefs.autoplay&&!saver){loadScene();setPaused(false)}
});
grip.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointer)return;
  loadScene();
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp};
  velocity=0;grip.setPointerCapture(e.pointerId);
  if(compare)adjustSplit(e.clientX);
});
grip.addEventListener('pointermove',e=>{
  if(!pointer || e.pointerId!==pointer.id)return;
  if(compare){adjustSplit(e.clientX);return}
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
  const elapsed=Math.max(8,e.timeStamp-pointer.t);
  const turn=-.46*(dx*ca-dy*sa)/Math.max(diameter,200);
  rotation+=turn;
  if(!paused)velocity=clamp(.35*velocity+.65*turn*1000/elapsed,-.5,.5);
  if(e.pointerType!=='touch')roll=clamp(roll+dy*.097,-17,22);
  Object.assign(pointer,{x:e.clientX,y:e.clientY,t:e.timeStamp});
  dirty=true;wake();
});
function release(e){
  if(!pointer||pointer.id!==e.pointerId)return;
  if(e.timeStamp-pointer.t>95||e.type==='pointercancel')velocity=0;
  pointer=null;
  dirty=true;wake();
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])grip.addEventListener(event,release);
grip.addEventListener('keydown',e=>{
  loadScene();
  const change={ArrowLeft:-1,ArrowRight:1,ArrowUp:1,ArrowDown:-1};
  if(compare){
    if(Object.hasOwn(change,e.key))split(amount+change[e.key]*5);
    else if(e.key==='Home')split(0);
    else if(e.key==='End')split(100);
    else return;
    e.preventDefault();return;
  }
  if(Object.hasOwn(change,e.key))rotation+=change[e.key]/24;
  else if(e.key==='Home'){rotation=0;roll=0}
  else if(e.key==='End')rotation=359/360;
  else return;
  e.preventDefault();velocity=0;dirty=true;wake();
});
scene.parentElement.addEventListener('pointermove',e=>{
  if(!prefs.parallax||compare||paused||pointer||e.pointerType!=='mouse')return;
  distanceX=(e.clientX/innerWidth-.5)*15;
  distanceY=(e.clientY/innerHeight-.5)*13;
});
scene.parentElement.addEventListener('pointerleave',()=>{distanceX=distanceY=0});
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;wake()}).observe(scene);
document.addEventListener('visibilitychange',wake);
document.addEventListener('scene-visibility',e=>{foreground=e.detail;wake()});
window.addEventListener('pageshow',wake);
let timer;
new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>{if(world.offsetWidth!==diameter)resize()},120)}).observe(world);
async function initialise(){
  const suffix=compact?'-s.webp':'-m.webp';
  map.decoding='async';rings.decoding='async';
  map.src=prefs.texture==='/assets/geology.webp'?'/assets/geology'+suffix:prefs.texture;
  rings.src=rings.dataset.rings==='/assets/rings.webp'?'/assets/rings'+suffix:rings.dataset.rings;
  await Promise.all([map.decode(),rings.decode()]);
  try{renderer=webGL(sphere,map)}catch{useSoftware()}
  resize();
  loaded=true;draw(performance.now());
  world.classList.add('live');
}
function loadScene(){
 if(starting)return;
 starting=true;
 initialise().catch(()=>{
  button.hidden=true;grip.hidden=true;
  if(compare)scene.classList.remove('compare');
  const controls=document.querySelector('.planet-controls');if(controls)controls.hidden=true;
 });
}
if(compare||!paused){
 const poster=get('.poster');
 const prepare=()=>{if('requestIdleCallback' in window)requestIdleCallback(loadScene,{timeout:700});else requestAnimationFrame(loadScene)};
 if(poster.complete)prepare();else{
  poster.addEventListener('load',prepare,{once:true});
  poster.addEventListener('error',prepare,{once:true});
 }
}
})();
