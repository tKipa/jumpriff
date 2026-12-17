import {studioPage} from './studio.mjs'
import {seed} from './content.mjs'
export const esc = x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const show=x=>x.filter(v=>v.published)
export function paths(c){
  const urls=Object.keys(c.pages).filter(p=>p!='/404'&&(p!='/news'||show(c.news).length))
  return [...urls,...show(c.games).map(g=>'/games/'+g.slug),...show(c.news).map(n=>'/news/'+n.slug)]
}
export function render(input,route,origin,query=new URLSearchParams(),preview=false){
 const lang=show(input.translations).find(t=>t.locale===query.get('lang'))?.locale||'en', dict=JSON.parse(show(input.translations).find(t=>t.locale===lang)?.dictionary||'{}')
 const suffix=lang==='en'?'':'?lang='+encodeURIComponent(lang)
 const draftMode=query.get('draft')==='1'
 const tr=s=>Object.hasOwn(dict,s)?dict[s]:s
 const e=s=>esc(tr(s))
 const c=input, co=c.company, l=c.labels, games=show(c.games),team=show(c.team),news=show(c.news).sort((a,b)=>b.date.localeCompare(a.date)),jobs=show(c.jobs),partners=show(c.partners)
 const game=games.find(g=>'/games/'+g.slug===route),article=news.find(n=>'/news/'+n.slug===route)
 const page=Object.hasOwn(c.pages,route)?c.pages[route]:game?[game.category,game.name,game.description,game.seoTitle||game.name]:article?[article.category,article.title,article.description,article.seoTitle||article.title]:c.pages['/404']
 const missing=page===c.pages['/404'], home=route==='/', legal=Object.hasOwn(c.legal,route)
 const url=p=>{
  if(!p.startsWith('/')||p.startsWith('/media/'))return p
  const parts=[suffix.slice(1),draftMode?'draft=1':''].filter(Boolean)
  return parts.length?p+(p.includes('?')?'&':'?')+parts.join('&'):p
 }
 const link=(p,t,cls='')=>`<a class="${cls}" href="${esc(url(p))}"${route===p?' aria-current="page"':''}>${e(t)}</a>`
 const btn=(p,t,s='')=>link(p,t,'btn '+s)
 const label=t=>`<div class="label"><i aria-hidden="true"></i>${e(t)}</div>`
 const wrap=(inner,cls='')=>`<section class="section ${cls}"><div class="wrap">${inner}</div></section>`
 const split=(a,b)=>`<div class="split"><div>${a}</div><div>${b}</div></div>`
 const actions=(...items)=>'<div class="actions">'+items.join('')+'</div>'
 const img=(path,alt='',cls='',load='lazy')=>path?`<img loading="${load}" src="${esc(path)}" alt="${e(alt)}" class="${cls}">`:''
 const chapter=(a,b)=>label(a)+`<h2>${e(b)}</h2>`
 const rows=items=>`<dl>${items.map(([a,b])=>`<div><dt>${e(a)}</dt><dd>${e(b)}</dd></div>`).join('')}</dl>`
 const intro=()=>wrap(label(page[0])+`<h1>${e(page[1])}</h1><p class="lead">${e(page[2])}</p>`,'intro')
 const nav=['/','/games','/about','/technology','/team','/partnerships',...(news.length?['/news']:[])]
 const navigation=arr=>arr.map(p=>link(p,c.pages[p][0],(p==='/games'&&game)||(p==='/about'&&route==='/team')||(p==='/news'&&article)?'active':'')).join('')
 const logo=`<a href="${esc(url('/'))}" class="brand" aria-label="${esc(co.name)}"><img width="64" height="64" src="/jumpriff-menu.png" alt=""><span class="wordmark">${co.name==='jumpriff'?'<img class="brandWordmark" width="550" height="145" src="/jumpriff-wordmark.png" alt="">':esc(co.name)}</span></a>`
 const languages=show(c.translations)
 const head=`<a class="skip" href="#main">${e(l.skip)}</a><header><div class="wrap bar">${logo}
 <nav id="nav">${navigation(nav)}<div class="mobileOnly">${navigation(['/careers','/contact'])}</div></nav>
 <div class="end">${languages.length?`<details class="languages"><summary>${esc(lang.toUpperCase())}</summary><div><a href="${esc(route)}">English</a>${languages.map(t=>`<a href="${esc(route)}?lang=${esc(t.locale)}">${esc(t.label)}</a>`).join('')}</div></details>`:''}
 ${btn('/contact',c.pages['/contact'][0],'compact')}<button id="menu" aria-expanded="false" aria-label="${e(l.menu)}" aria-controls="nav"><span></span><span></span></button></div></div></header>`
 const contacts=`<p>${e(co.city)}</p>${co.email?link('mailto:'+co.email,co.email):''}${co.phone?link('tel:'+co.phone,co.phone):''}${co.linkedin?link(co.linkedin,'LinkedIn'):''}`
 const footer=`<footer><div class="wrap"><div class="foot"><div>${logo}${contacts}<a href="https://www.cloudflare.com/" target="_blank" rel="noopener noreferrer"><img src="/assets/cloudflare.png" alt="Protected by Cloudflare" loading="lazy" style="width:130px;height:auto;margin-top:16px;display:block;"></a></div><div>${navigation(nav)}</div><div>${navigation(['/careers','/contact'])}${show(c.resources).filter(x=>x.access==='public').map(x=>link(x.file,x.name)).join('')}</div><div>${navigation(Object.keys(c.legal))}</div></div><div class="fine"><span>© ${Math.max(2026,new Date().getFullYear())} ${esc(co.name)}</span><span>${e(l.risk)}</span></div></div></footer>`
 const cta=()=>wrap(`<div class="cta"><div><h2>${e(l.talk)}</h2><p>${e(l.talkText)}</p></div>${actions(btn('/contact',l.contact))}</div>`,'tint')
 const people=()=>`<div class="people">${team.map(t=>`<article>${img(t.photo,t.name)}<h3>${esc(t.name)}</h3><p>${e(t.role)}</p>${t.bio?'<p>'+e(t.bio)+'</p>':''}${t.linkedin?link(t.linkedin,'LinkedIn','line'):''}</article>`).join('')}</div>`
 const studio=()=>wrap(split(chapter(l.about,l.aboutTitle),`<p class="lead">${e(co.story)}</p><p>${e(co.vision)}</p>${link('/about',c.pages['/about'][0],'line')}`))
 const approach=()=>wrap(split(chapter(l.principles,l.how),rows(c.approach)),'tint')
 const business=()=>wrap(split(chapter(c.pages['/partnerships'][0],l.business),`<p class="lead">${e(l.businessText)}</p>${btn('/partnerships',l.partner,'outline')}`),'dark')
 const founders=()=>!team.length?"":wrap(chapter(l.team,l.meet)+people()+link('/team',c.pages['/team'][0],'line'))
 const stories=()=>news.map(n=>`<article class="story">${img(n.image,n.title)}<div><small>${e(n.category)} · ${esc(n.date)}</small><h3>${link('/news/'+n.slug,n.title)}</h3><p>${e(n.description)}</p></div></article>`).join('')
 const form=()=>`<form id="inquiry" ${preview?'data-offline="true" action="#contact"':'action="/api/inquiries"'} method="post"  data-rate="${e(l.rateLimit)}" data-working="${e(l.waiting)}" data-success="${e(l.sent)}" data-error="${e(l.failed)}">
 ${['name','company','email','position','country'].map((k,i)=>`<label>${e(l.personal[i])}<input required maxlength="${i===2?254:100}" type="${i===2?'email':'text'}" name="${k}" autocomplete="${['name','organization','email','organization-title','country-name'][i]}"></label>`).join('')}
 <label>${e(l.type)}<select name="topic">${l.categories.map((x,i)=>`<option value="${i}" ${String(i)===(query.get('topic')??(route==='/partnerships'?'0':'7'))?'selected':''}>${e(x)}</option>`).join('')}</select></label>
 <label class="wide">${e(l.personal[5])}<textarea name="message" rows="5" maxlength="3000" minlength="10" required></textarea></label>
 <label hidden>Website<input autocomplete="off" name="website" tabindex="-1"></label>
 <label class="consent wide"><input type="checkbox" name="consent" required><span>${e(l.consent)} ${link('/privacy-policy',c.pages['/privacy-policy'][0],'line')}.</span></label>
 ${preview?'<p class="wide">Offline copy · Save your inquiry as a draft. Nothing is sent.</p>':''}
 <div class="wide"><button class="btn" type="submit">${preview?'Save inquiry draft':e(l.send)}</button><p role="status" aria-live="polite"></p></div></form>`
 let body=''
 const langMenu=head.match(/<details class="languages">.*?<\/details>/)?.[0]||''
 const emptyCatalogue=(offline=false)=>`<section class="emptyCatalogue"><div class="wrap"><div class="catalogueCopy">${label(l.catalogue)}<${offline?'h2':'h1'}>${e(c.pages['/games'][1])}</${offline?'h2':'h1'}><p>${e(l.emptyGames)}</p><div class="actions">${offline?`<a class="btn" href="#vision">${e(l.viewVision)}</a><a class="btn outline" href="#contact">${e(l.connect)}</a>`:`<a class="btn" href="${esc(url('/'))}#vision">${e(l.viewVision)}</a>${btn('/contact',l.connect,'outline')}`}</div></div><div class="pixelField" aria-hidden="true">${Array.from({length:169},(_,i)=>{const x=i%13-6,y=Math.floor(i/13)-6,r=Math.hypot(x,y);return '<i class="px'+(r>6.8?0:r>5.8?1:r>4.8?2:[2,3,4,5][(Math.floor(Math.cos(i*7)*12)+20)%4])+'"></i>'}).join('')}</div></div></section>`
 const gamePath=g=>preview?'#game-'+g.slug:esc(url('/games/'+g.slug))
 const catalogue=()=>{
   if(!games.length)return emptyCatalogue(preview)
   const cats=[...new Set(games.map(g=>g.category).filter(Boolean))]
   const filters=cats.length>1?`<div class="filters">${['',...cats].map(s=>`<button class="btn outline" data-filter="${esc(s)}" aria-pressed="${!s}">${e(s||l.all)}</button>`).join('')}</div>`:''
   const cards=games.map(g=>`<a class="gameCard" data-category="${esc(g.category)}" href="${gamePath(g)}">
    <div class="gameArt">${img(g.cover||g.logo||'/jumpriff-menu.png','','','eager')}</div>
    <div class="gameCaption"><span>${esc(g.name)}</span><span class="cardArrow" aria-hidden="true">↗</span></div>
    ${g.category||g.status?`<small>${[g.category,g.status].filter(Boolean).map(e).join(' · ')}</small>`:''}</a>`).join('')
   const pixels=Array.from({length:169},(_,i)=>{const x=i%13-6,y=Math.floor(i/13)-6,r=Math.hypot(x,y);return '<i class="motionPixel px'+(r>7?0:r>5.9?1:r>4.8?2:[2,3,4,5][(Math.floor(Math.cos(i*7)*12)+20)%4])+'"></i>'}).join('')
   const featured=games.slice(0,2).map((g,i)=>`<a class="fieldGame fieldGame${i}" href="${gamePath(g)}" aria-label="${esc(g.name)} — game details">${img(g.logo||g.cover||'/jumpriff-menu.png','','','eager')}<span>${esc(g.name)} <b aria-hidden="true">↗</b></span></a>`).join('')
   const home=preview?'':'/'+suffix
   return `<section class="gameIndex"><div class="catalogueMotion"><div class="wrap motionHeroGrid"><div class="catalogueCopy">${label(l.catalogue)}<h1>${e(c.pages['/games'][1])}</h1><p>Discover our games.</p><div class="actions"><a class="btn" href="${esc(home)}#vision">${e(l.viewVision)}</a><a class="btn outline" href="${preview?'#contact':esc(url('/contact'))}">${e(l.connect)}</a></div><button type="button" class="motionBrowse">Browse the catalogue <span aria-hidden="true">↓</span></button></div><div class="motionVisual"><div class="motionField" aria-label="Interactive game collection"><div class="motionPixels" aria-hidden="true">${pixels}</div>${featured}</div><p class="fieldHint"><span aria-hidden="true">✦</span> Move or swipe to explore · Select a game</p></div></div></div><div class="wrap catalogueListMotion" id="catalogue-list"><div class="label"><i aria-hidden="true"></i> Game collection</div><h2>Explore the games.</h2>${filters}<div class="gameGrid">${cards}</div></div></section>`
 }
 const detail=g=>{
   const next=games[(games.indexOf(g)+1)%games.length]
   const back=preview?'#games':esc(url('/games'))
   const pumpDemo=g.slug==='pump'&&g.demo
   const downloads=(!pumpDemo&&g.demo)||g.sheet?actions(!pumpDemo&&g.demo?btn(g.demo,l.openDemo):'',g.sheet?link(g.sheet,l.sheet,'line'):''):''
   const gallery=g.screens.length?`<div class="gameGallery"><h2>${e(l.screens)}</h2><div class="shots">${g.screens.map(s=>`<figure><a href="${esc(s.image)}">${img(s.image,s.caption)}</a><figcaption>${e(s.caption)}</figcaption></figure>`).join('')}</div></div>`:''
   return `<section class="gameDetail"><div class="wrap">
     <div class="gamePaths"><a href="${back}"><span aria-hidden="true">←</span> ${e(l.all)}</a>
      ${next!==g?`<a href="${gamePath(next)}">${esc(next.name)} <span aria-hidden="true">→</span></a>`:''}</div>
     <div class="gameTitle">${img(g.logo||g.cover,'','','eager')}<div>${pumpDemo?`<div class="gameTitleLine"><h1>${esc(g.name)}</h1><a class="btn gameDemoButton" href="${esc(url(g.demo))}" target="_blank" rel="noopener noreferrer">Play Demo <span aria-hidden="true">↗</span></a></div>`:`<h1>${esc(g.name)}</h1>`}${g.tagline?`<p>${e(g.tagline)}</p>`:''}</div></div>
     <div class="gameSheet">
       <div class="gameDescription"><h2>${e(l.round)}</h2><div class="descriptionText">${[g.description,g.body].filter(Boolean).map(t=>`<p>${e(t)}</p>`).join('')}${g.rules.length?rows(g.rules):''}</div></div>
       <div class="gameSpecs"><h2>${e(l.specs)}</h2>${g.slug==='pump'?'<p class="gameSpecNote">Target product specifications; subject to validation. The playable demo has separate limits ($1–$500 per bet; $50,000 maximum payout).</p>':''}${rows(g.specs)}</div>
     </div>${downloads}${gallery}
   </div></section>`
 }
 const offlineRoute=(id,title,html)=>`<div class="gameRoute" id="${esc(id)}" data-title="${esc(title)}" tabindex="-1">${html}</div>`
 const cataloguePages=()=>offlineRoute('games',c.pages['/games'][0],catalogue())+games.map(g=>offlineRoute('game-'+g.slug,g.name,detail(g))).join('')
 if(home)body=studioPage({c,e,esc,logo,contacts,form,team,preview,stories,news,langMenu,link,cataloguePages})
 else if(route==='/games')body=catalogue()
 else if(game)body=detail(game)
 else if(route==='/about') body=intro()+studio().replace(link('/about',c.pages['/about'][0],'line'),'')+approach()+founders()
 else if(route==='/team') body=intro()+wrap(people())+business()
 else if(route==='/technology') body=intro()+wrap(split(chapter(l.principles,l.how),rows(c.technology)))+business()
 else if(route==='/partnerships')body=intro()+wrap(split(`<h2>${e(l.coop)}</h2>`,rows(c.audiences)))+wrap(split(`<h2>${e(l.path)}</h2>`,`<ol>${c.process.map(x=>'<li>'+e(x)+'</li>').join('')}</ol>`),'tint')+(partners.length?wrap(partners.map(p=>img(p.logo,p.name)+link(p.url,p.name)).join('')):'')+wrap(split(`<h2>${e(l.form)}</h2>`,form()))
 else if(route==='/contact') body=wrap(split(label(co.name)+`<h1>${e(page[1])}</h1><p>${e(page[2])}</p><div class="address">${contacts}</div>`,form()),'contact')
 else if(route==='/news')body=intro()+wrap(stories()||e(l.emptyNews))
 else if(article)body=intro()+wrap(`<article class="reading">${img(article.image,article.title)}<small>${esc(article.date)}</small><p>${e(article.body)}</p><button class="btn" data-share data-copy="${e(l.copy)}">${e(l.share)}</button></article>`)
 else if(route==='/careers')body=intro()+wrap(jobs.length?jobs.map(j=>`<h2>${e(j.title)}</h2><p>${e(j.location)}</p><p>${e(j.description)}</p>${btn('/contact?topic=6',l.contact)}`).join(''):`<p class="lead">${e(l.emptyJobs)}</p>`)
 else if(legal)body=intro()+wrap(`<div class="reading">${route!='/responsible-gaming'?label(l.draft):''}${rows(c.legal[route])}${link('/contact',l.contact,'line')}</div>`)
 else body=wrap(label('404')+`<h1>${e(page[1])}</h1><p>${e(page[2])}</p>`+btn('/',l.home),'intro')
 const title=tr(page[3])+(home?'':' · '+co.name)
 const canonical=origin+(missing?'/404':route)+suffix,social=origin+(article?.image||game?.cover||game?.logo||'/jumpriff-social.webp')
 const schema={'@context':'https://schema.org','@type':'Organization',name:co.name,url:origin,logo:origin+'/jumpriff-primary.webp'}
 const extra=game?{'@type':'VideoGame',name:game.name,genre:tr(game.category),description:tr(game.description)}:article?{'@type':'NewsArticle',headline:tr(article.title),datePublished:article.date}:null
 return `<!doctype html><html lang="${esc(lang)}" class="nocturne${c.appearance?.animationsEnabled===false?' motionPaused':''}"><head><meta charset="utf-8"><meta name="theme-color" content="#171329"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${e(page[2])}"><link rel="canonical" href="${esc(canonical)}"><meta property="og:type" content="${article?'article':'website'}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${e(page[2])}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${esc(social)}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/jumpriff-favicon.ico"><link rel="apple-touch-icon" href="/jumpriff-touch.png"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/studio.css"><link rel="stylesheet" href="/nocturne.css"><script type="application/ld+json">${JSON.stringify(extra?[schema,{'@context':'https://schema.org',...extra}]:schema).replaceAll('<','\\u003c')}</script><script src="/ui.js" defer></script></head><body>${home?body:`${head}<main id="main">${body}${legal||missing||game||['/games','/partnerships','/contact'].includes(route)?'':cta()}</main>${footer}`}</body></html>`
}
