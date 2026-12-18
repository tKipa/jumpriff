
const one = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const header = one('header'), menu = one('#menu'), landing = one('#landing')
const originalTitle = document.title
function toggleMenu(open) {
  header.classList.toggle('open',open)
  menu.setAttribute('aria-expanded',String(open))
  menu.setAttribute('aria-label',open ? 'Close menu' : 'Open menu')
}
menu.onclick = () => toggleMenu(!header.classList.contains('open'))
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && header.classList.contains('open')) {
    toggleMenu(false)
    menu.focus()
  }
})
header.addEventListener('click',e=>{if(e.target.closest('a')) toggleMenu(false)})
header.addEventListener('focusout',e=>{if(e.relatedTarget && !header.contains(e.relatedTarget)) toggleMenu(false)})
matchMedia('(max-width: 760px)').addEventListener('change',()=>toggleMenu(false))

const aliases = {vision:'studio',faq:'partners'}
function route() {
  const id = location.hash.slice(1)
  const target = document.getElementById(aliases[id] || id) || document.body
  const game = target.classList.contains('product')
  landing.hidden = game
  all('.product').forEach(p=>p.hidden=p!==target)
  document.body.classList.toggle('detail',game)
  document.title = game ? target.querySelector('h1').textContent+' — JUMPRIFF' : originalTitle
  if(target.tagName==='DETAILS') target.open=true
  if(game || target===document.body) scrollTo(0,0)
  else target.scrollIntoView({block:'start'})
  if(target!==document.body){
    const focus=target.querySelector('summary') || target
    if(focus===target) focus.tabIndex=-1
    focus.focus({preventScroll:true})
  }
}
addEventListener('hashchange',route)
if(location.hash) route()
document.addEventListener('click',e=>{
  const anchor=e.target.closest('a[href^="#"]')
  if(anchor && anchor.hash===location.hash) {e.preventDefault();route()}
})
const features=all('.feature'), images=all('.scene')
let current=0
function change(step){
  current=(current+step+features.length)%features.length
  images.forEach((img,i)=>img.classList.toggle('selected',i===current))
  features.forEach((item,i)=>item.hidden=i!==current)
  one('#count').textContent=String(current+1).padStart(2,'0')
  one('.track b').style.transform=`translateX(${100*current}%)`
}
for(const btn of all('[data-step]')) btn.onclick=()=>change(Number(btn.dataset.step))
let start
one('.hero').addEventListener('touchstart',e=>{start=e.touches[0]}, {passive:true})
one('.hero').addEventListener('touchend',e=>{
  if(!start)return
  const end=e.changedTouches[0], dx=end.clientX-start.clientX
  if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(end.clientY-start.clientY)*1.8)change(dx>0?-1:1)
  start=null
},{passive:true})
for(const button of all('[data-lab]')) button.onclick=()=>{
  all('[data-lab]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
  all('.sample').forEach((el,i)=>el.hidden=i!==Number(button.dataset.lab))
}
const rings=one('.partner img')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let scheduled=false
function scrollUpdate(){
  scheduled=false
  header.classList.toggle('solid',scrollY>32)
  if(reduced.matches || landing.hidden){rings.style.rotate='';return}
  const {top,height}=rings.getBoundingClientRect()
  if(top<innerHeight && top+height>0) rings.style.rotate=`${(top+height/2-innerHeight/2)*.033}deg`
}
function schedule(){
  if(!scheduled){scheduled=true;requestAnimationFrame(scrollUpdate)}
}
addEventListener('scroll',schedule,{passive:true})
reduced.addEventListener('change',schedule)
schedule()

const form=one('form'), status=one('output')
function compose(){
  const fields=Object.fromEntries(new FormData(form))
  return `${fields.message.trim()}\n\n${fields.name.trim()}\n${fields.company.trim()}\n${fields.email.trim()}`
}
form.onsubmit=e=>{
  e.preventDefault()
  status.textContent='Send in your email app. If it didn’t open, copy your message and email the studio directly.'
  location.href=form.action+'?subject=JUMPRIFF%20studio%20inquiry&body='+encodeURIComponent(compose())
}
one('#copy').onclick=async()=>{
  if(!form.reportValidity())return
  try {await navigator.clipboard.writeText(compose()); status.textContent='Message copied. Paste it into your email app.'}
  catch {status.textContent=compose(); const range=document.createRange();range.selectNodeContents(status);getSelection().removeAllRanges();getSelection().addRange(range)}
}
form.oninput=()=>{status.textContent=''}

if ('IntersectionObserver' in window) {
  const lab = one('.lab')
  const observer = new IntersectionObserver(([entry])=>{
    if (!entry.isIntersecting) return
    lab.classList.add('visible')
    observer.disconnect()
  },{threshold:0.22})
  observer.observe(lab)
}


/* Lightweight, one-time text reveals; preserve original markup and accessibility. */
if ('IntersectionObserver' in window && !reduced.matches && Element.prototype.animate) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      reveal.unobserve(entry.target)
      if (reduced.matches) continue
      entry.target.animate([
        {opacity:0, translate:'0 18px'},
        {opacity:1, translate:'0 0'}
      ], {duration:650, delay: Number(entry.target.dataset.revealDelay || 0),
          easing:'cubic-bezier(.22,1,.36,1)', fill:'backwards'})
    }
  }, {threshold:0.08})
  for (const el of all('main h1, main h2, main h3, main p, #landing h1, #landing h2, #landing h3, #landing p, .product h1, .product h2, .product p')) {
    if (el.closest('form, nav')) continue
    el.dataset.revealDelay = el.tagName === 'P' ? '110' : '0'
    reveal.observe(el)
  }
}
