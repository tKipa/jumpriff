import {watchMedia} from './media.js'
export function activate(){
 const menu=document.querySelector('#menu'),nav=document.querySelector('#nav')
 function toggle(open){menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open)}
 const visual=document.querySelector('.visual[data-tone]')
 if(visual){
  const controls=[...visual.querySelectorAll('[data-light]')]
  const change=index=>{
   visual.dataset.tone=String(index)
   controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
   visual.querySelector('output').textContent=controls[index].getAttribute('aria-label')
  }
  controls.forEach((b,i)=>b.addEventListener('click',()=>change(i)))
  visual.querySelector('.artSwitch').addEventListener('click',()=>change((Number(visual.dataset.tone)+1)%controls.length))
 }
 const phases=[...document.querySelectorAll('[data-phase]')]
 for(const b of phases)b.addEventListener('click',()=>{
  for(const opt of phases){
   const selected=opt===b
   opt.setAttribute('aria-pressed',String(selected))
   document.getElementById(opt.getAttribute('aria-controls')).hidden=!selected
  }
 })
 const drawer=document.querySelector('.drawer')
 if(drawer){
  const trigger=drawer.querySelector('.drawerToggle'),panel=drawer.querySelector('#mobileNavigation')
  const setOpen=open=>{trigger.setAttribute('aria-expanded',String(open));panel.hidden=!open;drawer.classList.toggle('isOpen',open)}
  const close=()=>setOpen(false)
  trigger.addEventListener('click',()=>setOpen(panel.hidden))
  // Commit navigation explicitly before hiding the tapped item. Native details
  // closing during link dispatch can be unreliable in embedded mobile browsers.
  panel.addEventListener('click',event=>{const link=event.target.closest('a');if(!link||event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;const href=link.getAttribute('href');if(href?.startsWith('#')){const dest=document.getElementById(href.slice(1));if(!dest)return;event.preventDefault();if(location.hash===href){close();navigate()}else{location.hash=href;close()}}else{setTimeout(close,0)}})
  document.addEventListener('click',event=>{if(!drawer.contains(event.target))close()})
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!panel.hidden){close();trigger.focus()}})
  watchMedia(matchMedia('(min-width: 1141px)'),close)
  document.querySelectorAll('.policies details').forEach(el=>document.querySelectorAll('a[href="#'+el.id+'"]').forEach(a=>a.onclick=()=>{el.open=true}))
  document.querySelectorAll('a[href="#contact"]').forEach(a=>a.addEventListener('click',()=>{
   const choice=document.querySelector('#inquiry select')
   if(choice&&a.closest('#partners'))choice.value='0'
  }))
  const links=[...document.querySelectorAll('.topnav a[href^="#"]')]
  const sections=links.map(a=>document.getElementById(a.hash.slice(1)))
  function current(){
    const active=document.querySelector('.gameRoute:target')?document.getElementById('games'):sections.filter(section=>section&&section.id!=='games'&&section.getBoundingClientRect().top<=135).at(-1)
    links.forEach(a=>{if(active&&a.hash==='#'+active.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
  }
  let navFrame=0;addEventListener('scroll',()=>{if(!navFrame)navFrame=requestAnimationFrame(()=>{navFrame=0;current()})},{passive:true})
  const original=document.title
  function navigate(){
   const tab=document.getElementById('games')
   if(tab){
    const viewing=document.querySelector('.gameRoute:target')
    const skip=document.querySelector('.skip')
    if(skip)skip.href=viewing?'#'+viewing.id:'#main'
    document.title=viewing?viewing.dataset.title+' · jumpriff':original
    if(viewing){viewing.focus({preventScroll:true});scrollTo({top:0,behavior:'instant'})}
    else if(location.hash){
     const el=document.getElementById(location.hash.slice(1))
     if(el)el.scrollIntoView({block:'start'})
    }
   }
   current()
  }
  addEventListener('hashchange',()=>{close();navigate()});navigate()
 }
 if(menu){
 menu.onclick=()=>toggle(!nav.classList.contains('open'))
 document.onkeydown=e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}}
 document.onclick=e=>{if(!e.target.closest('header'))toggle(false)}
 }
 document.querySelectorAll('[data-filter]').forEach(button=>button.onclick=()=>{
   for(const b of document.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b===button))
   for(const s of document.querySelectorAll('[data-category]'))s.hidden=!!button.dataset.filter&&s.dataset.category!==button.dataset.filter
 })

}
