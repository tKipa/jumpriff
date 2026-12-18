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
 // Remove decorative floating geometry, not the game catalogue's pixel artwork.
 document.querySelectorAll('.motionDecorGlobal, .motionDecor').forEach(el=>el.remove())
 // The original global particle generator and its continuous loop are disabled.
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
 // Lightweight scroll-driven pixel wave, isolated behind the home content.
 const home=document.querySelector('.homeSections');
 if(home){
  const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');
  Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'0'});
  const layer=document.createElement('div');Object.assign(layer.style,{position:'sticky',top:'0',height:'100vh',marginBottom:'-100vh',pointerEvents:'none',zIndex:'0'});layer.append(canvas);home.prepend(layer);
  const ctx=canvas.getContext('2d');let frame=0,last=0;
  function paint(t){frame=0;if(paused||document.hidden||!ctx)return;
   if(t-last>45){last=t;const w=layer.clientWidth,h=layer.clientHeight;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.clearRect(0,0,w,h);
   const step=w<760?36:27,scroll=window.scrollY,phase=t*.00065+scroll*.004;
   for(let x=0;x<w;x+=step){const wave=h*(.48+.19*Math.sin(x/w*6+phase));for(let y=0;y<h;y+=step){const d=Math.abs(y-wave);if(d>h*.23)continue;const n=number(x+1,y+1);if(n>.38)continue;const blend=(1+Math.sin(x/w*5+phase+y/h*2))/2;const alpha=(1-d/(h*.23))*(.08+n*.42);ctx.fillStyle='rgba('+Math.round(132+123*blend)+','+Math.round(75+180*blend)+',255,'+alpha+')';const size=3+n*14;ctx.fillRect(x+Math.sin(phase+n*8)*9,y+Math.cos(phase+n*9)*8,size,size)}}
   }frame=requestAnimationFrame(paint)}
  function start(){if(!frame&&!paused&&!document.hidden)frame=requestAnimationFrame(paint);else if(paused&&ctx)ctx.clearRect(0,0,canvas.width,canvas.height)}
  watchMedia(media,start);document.addEventListener('visibilitychange',start);start();
 }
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
