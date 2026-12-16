import {activate} from './navigation.js'
import {offline} from './inquiry.js'
activate()
offline()
const sitePaused=document.documentElement.classList.contains('motionPaused')
import('./motion.js').then(({motionEdition})=>motionEdition()).catch(console.error)
const startRings=()=>import('./rings.js').then(({linkedRings})=>linkedRings(matchMedia('(prefers-reduced-motion: reduce)'),sitePaused)).catch(console.error)
const deferRings=()=>{if('requestIdleCallback' in window)requestIdleCallback(startRings,{timeout:2000});else setTimeout(startRings,250)}
if(document.readyState==='complete')deferRings();else addEventListener('load',deferRings,{once:true})
