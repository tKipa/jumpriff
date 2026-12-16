/* jumpriff — V5 interlocking metallic rings + golden lighting
 * Extracted from the supplied NOVATIX Motion V5 index.html.
 * Original torus geometry, projection, scroll phase and easing preserved.
 * No libraries or external assets. Mounts automatically when the DOM is ready.
 * Include once, preferably <script defer src="rings.js"></script>.
 * Keep page backgrounds above this layer transparent or translucent.
 */
(() => {
'use strict';
// Software 3D fallback: project the same interlocked geometry, depth-sort the visible faces and shade them.
function ringSoftware(layer,original){
 original.remove();const canvas=document.createElement('canvas');layer.replaceChildren(canvas);const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)throw Error('Canvas unavailable');layer.dataset.renderer='canvas3d';const meshes=[],N=112,M=32,R=.92,T=.145
 for(let ring=0;ring<2;ring++){
  const points=[],normals=[],faces=[]
  for(let i=0;i<N;i++){const u=i/N*Math.PI*2,cu=Math.cos(u),su=Math.sin(u);for(let j=0;j<M;j++){const v=j/M*Math.PI*2,cv=Math.cos(v),sv=Math.sin(v),x=(R+T*cv)*cu,y=(R+T*cv)*su,z=T*sv,nx=cv*cu,ny=cv*su,nz=sv;points.push(ring?[x+R/2,-z,y]:[x-R/2,y,z]);normals.push(ring?[nx,-nz,ny]:[nx,ny,nz])}}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*M+j,b=((i+1)%N)*M+j,c=((i+1)%N)*M+(j+1)%M,d=i*M+(j+1)%M;faces.push([a,b,c,d])}meshes.push({points,normals,faces,ring})
 }
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},max=v=>Math.max(0,v),mix=(a,b,t)=>a+(b-a)*t
 return p=>{
  const ratio=Math.min(devicePixelRatio||1,1.25,1280/Math.max(1,innerWidth));const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.clearRect(0,0,w,h)
  const a=.58+.23*Math.sin(p*.63),b=.50+p*.43,c=-.34+.15*Math.sin(p*.42),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c)
  const spin=([x,y,z])=>{let y1=ca*y-sa*z,z1=sa*y+ca*z,x2=cb*x+sb*z1,z2=-sb*x+cb*z1;return [cc*x2-sc*y1,sc*x2+cc*y1,z2]}
  const aspect=w/h,zoom=aspect<.9?.73:.89,project=([x,y,z])=>{const s=1/(1-z*.13),px=x*zoom*s/Math.max(aspect,.76)+.12*Math.sin(p*.35),py=y*zoom*s+.08*Math.cos(p*.56);return [(px+1)*w/2,(1-py)*h/2]}
  const key=unit([Math.cos(p*.72)*.85,.70+Math.sin(p*.44)*.3,1]),rim=unit([-.82,Math.sin(p*.68)*.6-.25,.38]),stripA=unit([.12,.92,.35]),stripB=unit([.81,-.29,.51]),goldLight=unit([.72*Math.cos(p*.62),.38+.30*Math.sin(p*.47),.84]),draw=[]
  for(const m of meshes){const pos=m.points.map(spin),norm=m.normals.map(spin),screen=pos.map(project);for(const f of m.faces){const center=[0,0,0],avg=[0,0,0];for(const k of f)for(let d=0;d<3;d++){center[d]+=pos[k][d]*.25;avg[d]+=norm[k][d]*.25}const n=unit(avg),view=unit([-center[0],-center[1],5-center[2]]),nv=dot(n,view);if(nv<-.12)continue;const r=n.map((v,i)=>2*nv*v-view[i]),diff=max(dot(n,key)),spec=max(dot(r,key))**22,edge=(1-max(nv))**2.4,stripe=Math.exp(-(((dot(r,stripA)-(.28+.21*Math.sin(p*.8)))*5.8)**2)),strip2=Math.exp(-(((dot(r,stripB)+.38+.18*Math.cos(p*.56))*8)**2)),band=.5+.5*Math.sin(center[0]*2.4+center[1]*1.9+p*.85+m.ring*1.6),violet=[mix(.27,.67,band),mix(.12,.40,band),mix(.61,.94,band)],lav=[.84,.73,1],indigo=[.23,.27,.75],base=[.035,.024,.065],specCol=[1,.89,1],goldReflection=Math.exp(-(((dot(r,goldLight)-.90)*6.5)**2)),goldRim=max(dot(n,goldLight))**4, gold=[1,.73,.12],shadow=.78+.22*Math.sin(center[1]*1.6+p*.45+1),color=base.map((v,i)=>Math.round(255*Math.min(1,(v+violet[i]*(.13+.40*diff)+stripe*mix(violet[i],lav[i],.55)*.85+strip2*indigo[i]*.75+spec*specCol[i]*.92+edge*(.16*violet[i]+.26*max(dot(n,rim))*lav[i])+gold[i]*(.58*goldReflection+.16*goldRim))*shadow)));draw.push({z:center[2],points:f.map(k=>screen[k]),color:`rgb(${color.join(',')})`})}}
  draw.sort((a,b)=>a.z-b.z);ctx.lineJoin='round';ctx.lineWidth=.7;for(const f of draw){ctx.beginPath();ctx.moveTo(...f.points[0]);for(let i=1;i<4;i++)ctx.lineTo(...f.points[i]);ctx.closePath();ctx.fillStyle=ctx.strokeStyle=f.color;ctx.fill();ctx.stroke()}
 }
}
// V5: a genuine 3D Hopf link in the deepest visual layer. No external assets or libraries.
function linkedRings(media,sitePaused){
 const layer=document.createElement('div');layer.className='jumpriffLinkedRings';layer.setAttribute('aria-hidden','true')
 const canvas=document.createElement('canvas');layer.append(canvas);document.body.prepend(layer)
 let gl=null,draw=null,frame=0,phase=0,target=0,last=0
 try{
  gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,preserveDrawingBuffer:false})
  if(!gl)throw Error('WebGL unavailable')
  const vertex=`attribute vec3 aPosition,aNormal; attribute float aRing;
   uniform vec2 uSize; uniform float uPhase; varying vec3 vN,vP; varying float vRing;
   vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
   vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
   vec3 rz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
   vec3 spin(vec3 p){return rz(ry(rx(p,.58+.23*sin(uPhase*.63)),.50+uPhase*.43),-.34+.15*sin(uPhase*.42));}
   void main(){vec3 p=spin(aPosition);vP=p;vN=spin(aNormal);vRing=aRing;float aspect=uSize.x/uSize.y;float zoom=aspect<.9?.73:.89;float perspective=1./(1.-p.z*.13);vec2 xy=p.xy*zoom*perspective/vec2(max(aspect,.76),1.);xy+=vec2(.12*sin(uPhase*.35),.08*cos(uPhase*.56));gl_Position=vec4(xy,-p.z*.42,1.);}`
  const fragment=`precision mediump float;uniform float uPhase;varying vec3 vN,vP;varying float vRing;
   void main(){vec3 n=normalize(vN),view=normalize(vec3(0.,0.,5.)-vP),r=reflect(-view,n);
    vec3 key=normalize(vec3(cos(uPhase*.72)*.85,.70+sin(uPhase*.44)*.3,1.));
    vec3 rim=normalize(vec3(-.82,sin(uPhase*.68)*.6-.25,.38));
    float diffuse=max(dot(n,key),0.);float spec=pow(max(dot(r,key),0.),22.);float edge=pow(1.-max(dot(n,view),0.),2.4);
    float stripeDistance=(dot(r,normalize(vec3(.12,.92,.35)))-(.28+.21*sin(uPhase*.8)))*5.8;
    float stripe=exp(-stripeDistance*stripeDistance);
    float stripDistance=(dot(r,normalize(vec3(.81,-.29,.51)))+.38+.18*cos(uPhase*.56))*8.;
    float strip2=exp(-stripDistance*stripDistance);
    float band=.5+.5*sin(vP.x*2.4+vP.y*1.9+uPhase*.85+vRing*1.6);
    vec3 violet=mix(vec3(.27,.12,.61),vec3(.67,.40,.94),band), lavender=vec3(.84,.73,1.),indigo=vec3(.23,.27,.75);
    vec3 metal=vec3(.035,.024,.065)+violet*(.13+.40*diffuse)+stripe*mix(violet,lavender,.55)*.85+strip2*indigo*.75;
    metal+=spec*vec3(1.,.89,1.)*.92+edge*(.16*violet+.26*max(dot(n,rim),0.)*lavender);
    // Warm light travels over the original purple metal as the scroll phase changes.
    vec3 goldLight=normalize(vec3(.72*cos(uPhase*.62),.38+.30*sin(uPhase*.47),.84));
    float goldDistance=(dot(r,goldLight)-.90)*6.5;
    float goldReflection=exp(-goldDistance*goldDistance);
    float goldRim=pow(max(dot(n,goldLight),0.),4.);
    metal+=vec3(1.,.73,.12)*(.58*goldReflection+.16*goldRim);
    metal*=.78+.22*sin(vP.y*1.6+uPhase*.45+1.);gl_FragColor=vec4(min(metal,vec3(1.)),1.);}`
  const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
  const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program)
  const data=[],indices=[],N=112,M=36,R=.92,T=.145
  // Ring centers are one major radius apart and planes perpendicular: the solid rings are linked, not intersecting.
  for(let ring=0;ring<2;ring++){
   const base=data.length/7
   for(let i=0;i<=N;i++){const u=i/N*Math.PI*2,cu=Math.cos(u),su=Math.sin(u)
    for(let j=0;j<=M;j++){const v=j/M*Math.PI*2,cv=Math.cos(v),sv=Math.sin(v),x=(R+T*cv)*cu,y=(R+T*cv)*su,z=T*sv,nx=cv*cu,ny=cv*su,nz=sv
     if(ring===0)data.push(x-R/2,y,z,nx,ny,nz,ring);else data.push(x+R/2,-z,y,nx,-nz,ny,ring)
    }
   }
   for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=base+i*(M+1)+j,b=a+M+1;indices.push(a,b,a+1,b,b+1,a+1)}
  }
  const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)
  for(const [name,size,offset] of [['aPosition',3,0],['aNormal',3,12],['aRing',1,24]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,28,offset)}
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
  const size=gl.getUniformLocation(program,'uSize'),angle=gl.getUniformLocation(program,'uPhase');gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0)
  draw=(p)=>{const ratio=Math.min(devicePixelRatio||1,1.45,1440/Math.max(1,innerWidth));const w=Math.max(1,Math.round(innerWidth*ratio)),h=Math.max(1,Math.round(innerHeight*ratio));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(size,w,h);gl.uniform1f(angle,p);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)}
  layer.dataset.renderer='webgl'
 }catch(err){draw=fallback()}
 function fallback(){try{return ringSoftware(layer,canvas)}catch(err){canvas.remove();layer.classList.add('ringFallback');layer.innerHTML='<i></i><i></i>';layer.dataset.renderer='css';return p=>{layer.style.setProperty('--ring-angle',p*23+'deg');layer.style.setProperty('--ring-light',p*36+'deg')}}}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();draw=fallback();schedule()})
 const stopped=()=>sitePaused||matchMedia('(prefers-reduced-motion: reduce)').matches
 function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(tick)}
 function tick(now){frame=0;if(document.hidden){last=0;return}const dt=last?Math.min(.05,(now-last)/1000):1/60;last=now;const goal=stopped()?0:target;if(stopped())phase=0;else phase+= (goal-phase)*(1-Math.exp(-dt*10));if(Math.abs(goal-phase)<.001)phase=goal;draw(phase);layer.dataset.phase=phase.toFixed(4);if(phase!==goal)schedule();else last=0}
 function scroll(){target=Math.max(0,scrollY)/Math.max(420,innerHeight)*1.35;if(!stopped())schedule()}
 addEventListener('scroll',scroll,{passive:true});addEventListener('resize',()=>{scroll();schedule()},{passive:true});addEventListener('hashchange',()=>requestAnimationFrame(scroll));media.addEventListener('change',()=>{if(stopped())phase=0;schedule()});document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden){scroll();schedule()}});scroll();schedule()
}

function mount(){
 if(document.querySelector('.jumpriffLinkedRings, .linkedRings')) return;
 const style=document.createElement('style');
 style.textContent=`body.jumpriffRingsMounted { isolation: isolate; }
.jumpriffLinkedRings { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; isolation: isolate; background: radial-gradient(ellipse at 65% 48%, #35254f55, transparent 68%); }
.jumpriffLinkedRings canvas { display: block; width: 100%; height: 100%; opacity: .68; filter: drop-shadow(0 0 13px #ffc92855) drop-shadow(0 18px 27px #080411af); }
.jumpriffLinkedRings[data-renderer="canvas3d"] canvas { filter: blur(.65px) drop-shadow(0 0 13px #ffc92855) drop-shadow(0 18px 27px #080411af); }
.jumpriffLinkedRings.ringFallback i { position:absolute; left:50%; top:50%; width:min(66vw,76vh); aspect-ratio:1; border-radius:50%; background:conic-gradient(from var(--ring-light,0deg),#241737,#b9a1fa,#6253b6,#20132c,#ffe46c,#f9b932,#8258c6,#241737); mask-image:radial-gradient(circle,transparent 57%,black 58%,black 69%,transparent 70%); opacity:.58; transform:translate(-78%,-50%) rotate(calc(-28deg + var(--ring-angle,0deg))) scaleY(.68); }
.jumpriffLinkedRings.ringFallback i+i { transform:translate(-23%,-50%) rotate(calc(35deg + var(--ring-angle,0deg))) scaleY(.61); opacity:.64; }
@media(max-width:760px) { .jumpriffLinkedRings canvas { opacity:.57; } }
@media(prefers-reduced-motion:reduce) { .jumpriffLinkedRings { display:none; } }
`;
 document.head.append(style);
 document.body.classList.add('jumpriffRingsMounted');
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 linkedRings(media,document.documentElement.classList.contains('motionPaused'));
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount,{once:true});
else mount();
})();
