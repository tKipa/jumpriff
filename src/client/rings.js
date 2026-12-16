import {watchMedia} from './media.js'

// Interlocked ring choreography, rendered to one persistent canvas.
const COUNT = 64
const TAU = Math.PI * 2
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
export function dancePose(scroll, height, strength = 1) {
  const p = Math.max(0, scroll) / Math.max(420, height) * TAU / 2.6
  return {
    frame: 63 * (.5 - .5 * Math.cos(p)),
    x: strength * (38 * Math.sin(p) + 12 * Math.sin(p * 2)),
    y: strength * (-26 * Math.sin(p * 2) + 9 * Math.sin(p)),
    roll: strength * (23 * Math.sin(p) - 8 * Math.sin(p * 2)),
    scale: 1 + strength * (.10 * Math.sin(p) + .035 * Math.sin(p * 2))
  }
}

export function linkedRings(media, sitePaused) {
  if (!document.querySelector('main') || document.querySelector('.linkedRings')) return
  const small = matchMedia('(max-width: 760px)')
  const economy = small.matches || (navigator.deviceMemory || 8) <= 4 ||
    (navigator.hardwareConcurrency || 8) <= 4 || navigator.connection?.saveData === true
  const width = economy ? 440 : 680, height = Math.round(width * 680 / 900)
  const layer = document.createElement('div')
  layer.className = 'linkedRings'
  layer.dataset.renderer = 'gold-canvas'
  layer.setAttribute('aria-hidden', 'true')
  const stage = document.createElement('div')
  stage.className = 'ringFrameStage'
  const canvas = document.createElement('canvas')
  canvas.width = width; canvas.height = height
  const ctx = canvas.getContext('2d', {alpha: true})
  if (!ctx) return
  // Override old live filters: the metal and glow are baked once below.
  stage.style.setProperty('filter', 'none', 'important')
  stage.style.setProperty('opacity', economy ? '1' : '1', 'important')
  stage.style.willChange = 'transform'
  stage.style.isolation = 'auto'
  canvas.style.setProperty('filter', 'none', 'important')
  canvas.style.setProperty('opacity', '1', 'important')
  canvas.style.cssText += ';display:block;width:100%;height:100%;pointer-events:none;'
  layer.style.setProperty('filter', 'none', 'important')
  layer.style.background = 'radial-gradient(ellipse at 55% 48%,#F4CE4518,#35235233 40%,transparent 75%)'
  stage.append(canvas); layer.append(stage); document.body.prepend(layer)

  const ready = new Map(), started = new Set()
  let raf = 0, last = null, position = null, previousKey = '', loading = 0, queued = false, lastScroll = -Infinity
  const paused = () => sitePaused || media.matches
  // Load a sparse set of poses first, then fill gaps. Keep decoded images resident.
  const order = [...new Set([0, 63, ...Array.from({length: 8}, (_, i) => i*8),
    ...Array.from({length: 8}, (_, i) => i*8+4),
    ...Array.from({length:16}, (_, i) => i*4+2),
    ...Array.from({length:32}, (_, i) => i*2+1)])]
  const wanted = new Set(order)
  const scratch = document.createElement('canvas')
  scratch.width = width; scratch.height = height
  const sc = scratch.getContext('2d', {willReadFrequently: true})
  function schedule() { if (!raf && !document.hidden) raf = requestAnimationFrame(paint) }

  async function load(i) {
    started.add(i); loading++
    try {
      const img = new Image()
      img.decoding = 'async'; img.fetchPriority = i === 0 ? 'auto' : 'low'
      img.src = new URL(`../assets/rings-${String(i).padStart(2,'0')}.webp`, import.meta.url).href
      if (img.decode) await img.decode()
      else if (!img.complete) await new Promise((resolve,reject) => {img.onload=resolve;img.onerror=reject})
      // Preserve alpha and dark purple shadows; tint brighter metallic reflections gold.
      sc.clearRect(0,0,width,height); sc.drawImage(img,0,0,width,height)
      const pixels = sc.getImageData(0,0,width,height), d = pixels.data
      for(let k=0;k<d.length;k+=4) {
        if(!d[k+3]) continue
        const r=d[k], g=d[k+1], b=d[k+2]
        const l=.2126*r+.7152*g+.0722*b
        const t=.96*clamp((l-12)/76,0,1)
        d[k]=r+(Math.min(255,l*1.65+18)-r)*t
        d[k+1]=g+(Math.min(255,l*1.38+12)-g)*t
        d[k+2]=b+(Math.min(255,l*.36+8)-b)*t
      }
      sc.putImageData(pixels,0,0)
      const baked=document.createElement('canvas'); baked.width=width; baked.height=height
      const bc=baked.getContext('2d')
      bc.shadowColor='rgba(244,206,69,.60)';bc.shadowBlur=economy?5:8
      bc.drawImage(scratch,0,0)
      // A single pre-rendered texture per pose. No filters in the scroll loop.
      let texture=baked
      if (typeof createImageBitmap === 'function') {
        try {texture=await createImageBitmap(baked);baked.width=0;baked.height=0} catch {}
      }
      ready.set(i,texture); layer.dataset.ready=String(ready.size); previousKey=''; schedule()
    } catch (err) { console.warn('Ring frame unavailable:', i, err) }
    finally {loading--; queueLoad()}
  }
  function queueLoad() {
    if (queued || document.hidden || media.matches || loading || order.every(i=>started.has(i)) || (sitePaused && started.has(0))) return
    queued=true
    const next=()=>{
      queued=false
      if(document.hidden || media.matches || loading) return
      if(ready.size >= 16 && performance.now()-lastScroll < 140){setTimeout(queueLoad,160);return}
      let i=order.find(n=>!started.has(n))
      // Once initial poses exist, prioritize adjacent poses near the current scroll target.
      if(ready.size>=4 && !sitePaused){
        const f=dancePose(window.scrollY,innerHeight).frame
        const nearby=[Math.round(f),Math.floor(f),Math.ceil(f),Math.floor(f/2)*2,Math.ceil(f/2)*2]
        const urgent=nearby.find(n=>wanted.has(n)&&!started.has(n))
        if(urgent!==undefined)i=urgent
      }
      if(i!==undefined && (!sitePaused || i===0))void load(i)
    }
    if('requestIdleCallback' in window)requestIdleCallback(next,{timeout:500})
    else setTimeout(next,35)
  }
  function draw(frame) {
    if(!ready.size)return
    let lo=-1, hi=COUNT
    for(const i of ready.keys()) {
      if(i<=frame && i>lo)lo=i
      if(i>=frame && i<hi)hi=i
    }
    if(lo<0)lo=hi
    if(hi===COUNT)hi=lo
    // Avoid ghosting between very different poses during initial loading.
    if(hi-lo>2)lo=hi=(frame-lo<hi-frame?lo:hi)
    const mix=lo===hi?0:(frame-lo)/(hi-lo)
    const key=`${lo}:${hi}:${Math.round(mix*100)}`
    if(key===previousKey)return
    previousKey=key
    ctx.clearRect(0,0,width,height)
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1-mix
    ctx.drawImage(ready.get(lo),0,0)
    if(mix>0){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=mix;ctx.drawImage(ready.get(hi),0,0)}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
    layer.dataset.frame=String(Math.floor(frame))
  }
  function paint(now) {
    raf=0
    if(document.hidden || media.matches){last=null;stage.hidden=true;return}
    stage.hidden=false
    const target=paused()?0:clamp(window.scrollY,0,Math.max(0,document.documentElement.scrollHeight-innerHeight))
    const dt=last===null?1/60:Math.min(.05,(now-last)/1000);last=now
    position=position===null||paused()?target:position+(target-position)*(1-Math.exp(-dt*7))
    if(Math.abs(target-position)<.15)position=target
    const p=dancePose(position,innerHeight,economy?.55:1)
    draw(p.frame)
    stage.style.transform=`translate3d(-50%,-50%,0) translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0) rotate(${p.roll.toFixed(2)}deg) scale(${p.scale.toFixed(4)})`
    if(position!==target)schedule();else last=null
  }
  function reset(){if(raf)cancelAnimationFrame(raf);raf=0;last=null;schedule();queueLoad()}
  addEventListener('scroll',()=>{lastScroll=performance.now();schedule()},{passive:true})
  addEventListener('resize',schedule,{passive:true})
  addEventListener('hashchange',schedule)
  watchMedia(media,reset)
  document.addEventListener('visibilitychange',reset)
  schedule();if(!media.matches)void load(0);queueLoad()
}
