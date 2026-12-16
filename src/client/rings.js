import {watchMedia} from './media.js'
export function linkedRings(media,sitePaused){
 if(!document.querySelector('main'))return
 const layer=document.createElement('div');layer.className='linkedRings';layer.setAttribute('aria-hidden','true');layer.dataset.renderer='baked-frames';document.body.prepend(layer)
 const stage=document.createElement('div');stage.className='ringFrameStage';layer.append(stage)
 const cache=new Map();let raf=0,active=[],lastIndex=-1,latest=0,scrollExtent=0
 const count=64,source=i=>new URL('../assets/rings-'+String(i).padStart(2,'0')+'.webp', import.meta.url).href
 const stopped=()=>sitePaused||media.matches
 function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(paint)}
 function get(i){if(i<0||i>=count)return null;if(cache.has(i))return cache.get(i);const img=new Image();img.alt='';img.className='ringFrame';img.decoding='async';img.fetchPriority='low';img.draggable=false;const entry={img,ready:false};cache.set(i,entry);img.onload=()=>{entry.ready=true;schedule()};img.onerror=()=>{entry.failed=true};img.src=source(i);return entry}
 function paint(){raf=0;if(document.hidden)return
  if(media.matches){stage.hidden=true;return}stage.hidden=false
  const h=Math.max(420,innerHeight),p=stopped()?0:Math.max(0,Math.min(16,scrollY*1.35/Math.max(h,scrollExtent*1.35/16)));latest=p/16*(count-1)
  const lo=Math.floor(latest),hi=Math.min(count-1,lo+1),fraction=latest-lo,first=get(lo),second=get(hi)
  if(first?.ready){const next=[first.img];if(second?.ready&&hi!==lo)next.push(second.img);if(next.length!==active.length||next.some((img,i)=>img!==active[i])){stage.replaceChildren(...next);active=next}first.img.style.opacity='1';if(next.length===2)second.img.style.opacity=String(fraction);lastIndex=lo;layer.dataset.phase=p.toFixed(4);layer.dataset.frame=String(lo)}
  else if(second?.ready){if(active[0]!==second.img||active.length!==1){stage.replaceChildren(second.img);active=[second.img]}second.img.style.opacity='1'}
  else if(!active.length){const zero=get(0);if(zero?.ready){stage.replaceChildren(zero.img);zero.img.style.opacity='1';active=[zero.img]}}
  // Decode just the nearby frames, not all 64 at once. Keep a small sliding cache.
  if(!stopped()){get(lo+2);get(lo-1);if(!matchMedia('(max-width: 760px)').matches){get(lo+3);get(lo-2)}}
  for(const [i,e] of cache)if(Math.abs(i-lo)>4&&!active.includes(e.img)){e.img.onload=null;e.img.onerror=null;cache.delete(i)}
 }
 function measure(){scrollExtent=Math.max(0,document.documentElement.scrollHeight-innerHeight);schedule()}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',measure,{passive:true});addEventListener('hashchange',()=>requestAnimationFrame(measure));watchMedia(media,schedule);document.addEventListener('visibilitychange',schedule)
 if('ResizeObserver' in window)new ResizeObserver(measure).observe(document.body);measure();get(0);schedule()
}
