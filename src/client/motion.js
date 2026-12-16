import {watchMedia} from './media.js'
export function motionEdition(){
 const root=document.documentElement
 if(root.dataset.motionReady)return
 root.dataset.motionReady='true'
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 const sitePaused=root.classList.contains('motionPaused')
 let paused=sitePaused||media.matches
 function update(){paused=sitePaused||media.matches;root.classList.toggle('motionPaused',paused)}
 watchMedia(media,update);update()

 const number=(i,j)=>((Math.sin(i*173.17+j*42.41)*43758.5453)%1+1)%1
 // One viewport-wide particle layer: section boundaries never constrain motion.
 const decorations=[];let pointer=null,decorFrame=0,lastTick=0,slowFrames=0,economy=innerWidth<760
 if(document.querySelector('.opening,.catalogueMotion,.gameDetail,.homeSections>.block')){
  const layer=document.createElement('div');layer.className='motionDecor motionDecorGlobal';layer.setAttribute('aria-hidden','true')
  const compact=innerWidth<760||matchMedia('(pointer: coarse)').matches,lowPower=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4;const count=compact?14:lowPower?14:20,shapes=[]
  for(let i=0;i<count;i++){
   const n=i+1,el=document.createElement('i'),size=compact?20+number(n,3)*(i%4===0?56:28):12+number(n,3)*(i%4===0?100:40),angle=number(n,5)*Math.PI*2,speed=34+number(n,7)*46
   const x=compact?(.08+(i%3)*.40+number(n,1)*.08):number(n,1)*.94,y=compact?(.08+(Math.floor(i/3)+number(n,2)*.75)*.17):number(n,2)*.96,rotation=number(n,4)*80-40
   const values={'--x':(x*100)+'%','--y':(y*100)+'%','--size':size+'px','--radius':i%3===0?'50%':i%3===1?'16%':'3px','--rot':rotation+'deg'}
   for(const [k,v] of Object.entries(values))el.style.setProperty(k,v);el.style.left='0';el.style.top='0';el.style.transform=`translate3d(${x*innerWidth}px,${y*innerHeight}px,0) rotate(${rotation}deg)`
   shapes.push({el,size,x,y,px:0,py:0,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,speed,rotation,spin:(number(n,6)-.5)*52});layer.append(el)
  }
  document.body.append(layer);decorations.push({layer,shapes,w:0,h:0})
 }
 function scheduleDecor(){if(decorations.length&&!decorFrame&&!paused&&!media.matches&&!document.hidden)decorFrame=requestAnimationFrame(moveDecor)}
 function moveDecor(now){
  decorFrame=0;if(paused||media.matches||document.hidden){lastTick=0;return}
  const elapsed=lastTick?now-lastTick:16.7;if(lastTick&&elapsed< (economy?30:15)){scheduleDecor();return}if(!economy){slowFrames=elapsed>28?slowFrames+1:Math.max(0,slowFrames-1);if(slowFrames>20)economy=true}const dt=Math.min(elapsed/1000,.065);lastTick=now
  for(const d of decorations){
   const r={width:innerWidth,height:innerHeight,left:0,top:0};if(!r.width||!r.height)continue
   if(d.w!==r.width||d.h!==r.height){for(const s of d.shapes){s.px=d.w?s.px/d.w*r.width:s.x*r.width;s.py=d.h?s.py/d.h*r.height:s.y*r.height}d.w=r.width;d.h=r.height}
   if(pointer?.until&&now>pointer.until)pointer=null
   const px=pointer?pointer.x-r.left:Infinity,py=pointer?pointer.y-r.top:Infinity
   for(const s of d.shapes){
    const dx=s.px+s.size/2-px,dy=s.py+s.size/2-py,dist=Math.hypot(dx,dy),radius=(pointer?.touch?155:180)+s.size*.3
    if(dist<radius){const power=(1-dist/radius),angle=dist>1?Math.atan2(dy,dx):s.rotation*Math.PI/180,escape=240+power*490;const blend=1-Math.exp(-dt*18);s.vx+=(Math.cos(angle)*escape-s.vx)*blend;s.vy+=(Math.sin(angle)*escape-s.vy)*blend}
    else{const v=Math.hypot(s.vx,s.vy)||1,slow=1-Math.exp(-dt*3.8);s.vx+=(s.vx/v*s.speed-s.vx)*slow;s.vy+=(s.vy/v*s.speed-s.vy)*slow}
    s.px+=s.vx*dt;s.py+=s.vy*dt;s.rotation+=s.spin*dt
    // Wrap only after the complete shape clears the outer viewport, including rotation.
    const margin=s.size*1.6
    if(s.px < -margin)s.px=d.w+margin;else if(s.px>d.w+margin)s.px=-margin
    if(s.py < -margin)s.py=d.h+margin;else if(s.py>d.h+margin)s.py=-margin
    s.el.style.transform=`translate3d(${s.px}px,${s.py}px,0) rotate(${s.rotation}deg)`
   }
  }
  scheduleDecor()
 }
 const pointAt=e=>{if(e.target.closest?.('header'))return;pointer={x:e.clientX,y:e.clientY,touch:e.pointerType==='touch'};scheduleDecor()}
 addEventListener('pointermove',pointAt,{passive:true});addEventListener('pointerdown',pointAt,{passive:true})
 const linger=()=>{if(pointer?.touch)pointer.until=performance.now()+180;else pointer=null}
 addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')linger()},{passive:true})
 addEventListener('pointercancel',linger);document.documentElement.addEventListener('pointerleave',()=>{pointer=null});addEventListener('blur',()=>{pointer=null})
 // Passive touch events preserve normal scrolling while also tracking the finger.
 const touchAt=e=>{if(e.target.closest?.('header'))return;const t=e.touches[0];if(t){pointer={x:t.clientX,y:t.clientY,touch:true};scheduleDecor()}}
 addEventListener('touchstart',touchAt,{passive:true});addEventListener('touchmove',touchAt,{passive:true});addEventListener('touchend',linger,{passive:true});addEventListener('touchcancel',linger,{passive:true})
 watchMedia(media,scheduleDecor);document.addEventListener('visibilitychange',()=>{lastTick=0;scheduleDecor()});scheduleDecor()
 // Animate the controller artwork, never its stationary click target or color buttons.
 for(const visual of document.querySelectorAll('.opening .visual[data-tone]')){
  const track=(x,y)=>{
   if(paused||media.matches)return
   const r=visual.getBoundingClientRect();if(!r.width||!r.height)return
   const nx=Math.max(-.5,Math.min(.5,(x-r.left)/r.width-.5)),ny=Math.max(-.5,Math.min(.5,(y-r.top)/r.height-.5))
   visual.style.setProperty('--controller-x',nx*30+'px');visual.style.setProperty('--controller-y',ny*24+'px');visual.style.setProperty('--controller-r',nx*7+'deg')
  }
  const reset=()=>['--controller-x','--controller-y','--controller-r'].forEach(k=>visual.style.removeProperty(k))
  const point=e=>track(e.clientX,e.clientY)
  visual.addEventListener('pointermove',point,{passive:true});visual.addEventListener('pointerdown',point,{passive:true})
  visual.addEventListener('pointerleave',reset);visual.addEventListener('pointercancel',reset);visual.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')reset()},{passive:true})
  visual.addEventListener('touchmove',e=>{const t=e.touches[0];if(t)track(t.clientX,t.clientY)},{passive:true});visual.addEventListener('touchend',reset,{passive:true});visual.addEventListener('touchcancel',reset,{passive:true});watchMedia(media,reset)
 }
 for(const field of document.querySelectorAll('.motionField')){
  const grid=field.querySelector('.motionPixels'),pixels=[...grid.children],logos=[...field.querySelectorAll('.fieldGame')]
  pixels.forEach((p,i)=>p.style.setProperty('--delay',(-number(i+1,9)*6)+'s'))
  let frame=0,point=null,start=null,suppress=false;const affected=new Set()
  const set=(el,k,v)=>el.style.setProperty(k,v)
  function draw(){frame=0;if(!point||paused||media.matches)return;const rect=field.getBoundingClientRect(),x=(point.x-rect.left)/rect.width,y=(point.y-rect.top)/rect.height
   set(field,'--tilt-x',((.5-y)*10)+'deg');set(field,'--tilt-y',((x-.5)*10)+'deg')
   // Inverse rotation to make the response follow the actual visible grid.
   const a=8*Math.PI/180,rx=(x-.5)*Math.cos(a)-(y-.5)*Math.sin(a)+.5,ry=(x-.5)*Math.sin(a)+(y-.5)*Math.cos(a)+.5
   const next=new Set();pixels.forEach((p,i)=>{if(p.classList.contains('px0'))return;const cx=.05+.9*((i%13+.5)/13),cy=.05+.9*((Math.floor(i/13)+.5)/13),dx=cx-rx,dy=cy-ry,d=Math.hypot(dx,dy);if(d>=.27)return;next.add(p);const power=(1-d/.27)**1.6,dist=Math.max(.045,d);set(p,'--dx',(dx/dist*power*19)+'px');set(p,'--dy',(dy/dist*power*19)+'px');set(p,'--lift',String(1+power*.78))});for(const p of affected)if(!next.has(p))['--dx','--dy','--lift'].forEach(k=>p.style.removeProperty(k));affected.clear();next.forEach(p=>affected.add(p))
   logos.forEach((logo,i)=>{const factor=i===0?1:-1;set(logo,'--logo-x',((x-.5)*17*factor)+'px');set(logo,'--logo-y',((y-.5)*17*factor)+'px')})
  }
  function reset(){point=null;if(frame)cancelAnimationFrame(frame);frame=0;field.style.removeProperty('--tilt-x');field.style.removeProperty('--tilt-y');affected.forEach(p=>['--dx','--dy','--lift'].forEach(k=>p.style.removeProperty(k)));affected.clear();logos.forEach(p=>['--logo-x','--logo-y'].forEach(k=>p.style.removeProperty(k)))}
  field.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>12)suppress=true;point={x:e.clientX,y:e.clientY};if(!frame)frame=requestAnimationFrame(draw)},{passive:true})
  field.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY};suppress=false;point=start;if(!frame)frame=requestAnimationFrame(draw)},{passive:true})
  field.addEventListener('pointerup',e=>{start=null;if(e.pointerType!=='mouse')reset()},{passive:true});field.addEventListener('pointerleave',reset);field.addEventListener('pointercancel',()=>{start=null;reset()});field.addEventListener('click',e=>{if(suppress&&e.detail!==0){e.preventDefault();suppress=false}},true)
 }
 document.querySelectorAll('.motionBrowse').forEach(b=>b.addEventListener('click',()=>b.closest('.gameIndex').querySelector('.catalogueListMotion').scrollIntoView({behavior:paused?'instant':'smooth',block:'start'})))
 // Split only heading text nodes; preserve line breaks, gradient spans and original accessible text.
 const titles=[...document.querySelectorAll('.opening h1,.catalogueCopy h1,.gameTitle h1')]
 for(const title of titles){let index=0;const walker=document.createTreeWalker(title,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);for(const node of nodes){const frag=document.createDocumentFragment();for(const token of node.textContent.split(/(\s+)/)){if(!token)continue;if(/^\s+$/.test(token)){frag.append(token);continue}const clip=document.createElement('span'),word=document.createElement('span');clip.className='motionWordClip';word.className='motionWord';word.style.setProperty('--word',String(index++));word.textContent=token;clip.append(word);frag.append(clip)}node.replaceWith(frag)}}
 for(const group of document.querySelectorAll('.opening,.catalogueMotion,.gameDetail')){[...group.querySelectorAll('.copy>.eyebrow,.copy>p,.copy>.note,.catalogueCopy>.label,.catalogueCopy>p,.gamePaths,.gameTitle>img,.gameSheet')].forEach((el,i)=>{el.classList.add('motionSoft');el.style.setProperty('--reveal-delay',String(100+i*100)+'ms')})}
 const candidates=[...document.querySelectorAll('.homeSections .section-head,.homeSections .tile,.visionCopy,.homeSections .lab,.homeSections .panorama,.homeSections .founder,.homeSections .partner>div,.homeSections .faqGrid,.homeSections .contactBox,.catalogueListMotion>h2,.catalogueListMotion .gameCard')]
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('motionSeen');observer.unobserve(entry.target)}},{threshold:.09,rootMargin:'0px 0px -15px'});candidates.forEach((el,i)=>{el.classList.add('motionScroll');el.style.setProperty('--reveal-delay',((i%3)*85)+'ms');observer.observe(el)});root.classList.add('motionReady')}
 // CSS animations are paused, not removed, when their parent leaves the viewport.
 if('IntersectionObserver' in window){const visibility=new IntersectionObserver(entries=>{for(const e of entries)e.target.classList.toggle('motionOffscreen',!e.isIntersecting)},{rootMargin:'100px'});document.querySelectorAll('.opening,.motionField').forEach(el=>visibility.observe(el))}
 function intro(){document.querySelectorAll('.motionIntro').forEach(el=>el.classList.remove('motionIntro'));const active=[...document.querySelectorAll('.opening,.catalogueMotion,.gameDetail')].filter(el=>el.getClientRects().length);active.forEach(el=>{void el.offsetWidth;el.classList.add('motionIntro')})}
 intro();addEventListener('hashchange',()=>{requestAnimationFrame(intro)})
}
