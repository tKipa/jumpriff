export function studioPage({c,e,esc,logo,contacts,form,team,preview,stories,news,langMenu,link,cataloguePages}){
 const l=c.labels, co=c.company
 const icon=(d)=>`<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`
 const marks=[
 icon('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><path d="M4 14v6h6M15 4h5v5M14 7h7M17.5 3.5v7"/>'),
 icon('<path d="m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18"/>'),
 icon('<path d="M10 13a5 5 0 0 0 7.5.6l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.5-.6l-3 3a5 5 0 0 0 7 7l1.8-1.8"/>')]
 const pin=icon('<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>')
 const gamesTab=preview?`<a class="gamesLink" href="#games">${e(c.pages['/games'][0])}</a>`:link('/games',c.pages['/games'][0],'gamesLink')
 const menu=[['studio',c.pages['/about'][0]],['vision',l.vision],['technology',c.pages['/technology'][0]],['team',c.pages['/team'][0]],['partners',c.pages['/partnerships'][0]],['faq',l.faq]]
 const nav=menu.filter(([id])=>id!=='team'||team.length).map(([id,name])=>`<a href="#${id}">${e(name)}</a>${id==='studio'?gamesTab:''}`).join('')+(news.length?link('/news',c.pages['/news'][0]):'')
 const eyebrow=t=>`<div class="eyebrow">${e(t)}</div>`
 const heading=(topic,title,desc)=>`<div class="section-head"><div>${eyebrow(topic)}<h2>${e(title)}</h2></div>${desc?`<p>${e(desc)}</p>`:''}</div>`
 const cards=items=>`<div class="cards">${items.map(([title,desc],i)=>`<article class="tile">${marks[i]}<h3>${e(title)}</h3><p>${e(desc)}</p></article>`).join('')}</div>`
 const button=(id,t,second=false)=>`<a class="btn${second?' outline':''}" href="#${id}">${e(t)}</a>`
 const questions=items=>items.map(([q,a])=>`<details><summary>${e(q)}</summary><p>${e(a)}</p></details>`).join('')
 const pageLogo=logo.replace(/href="[^"]*"/,'href="#home"')
 const heroTitle=e(c.pages['/'][1]).split('|').map((v,i,arr)=>i===arr.length-1?`<span>${v}</span>`:v).join('<br>')
 const founder=t=>`<article class="founder">${t.photo?`<img width="68" height="68" src="${esc(t.photo)}" alt="">`:`<div class="initials" aria-hidden="true">${esc(t.name.split(/\s+/).map(w=>w[0]).slice(0,2).join(''))}</div>`}<div><h3>${esc(t.name)}</h3><p>${e(t.role)}</p>${t.bio?`<p>${e(t.bio)}</p>`:''}${t.linkedin?link(t.linkedin,'LinkedIn','line'):''}</div></article>`
 const legal=Object.keys(c.legal).map(p=>preview?`<details id="${p.slice(1)}"><summary>${e(c.pages[p][0])}</summary>${p!='/responsible-gaming'?eyebrow(l.draft):''}${c.legal[p].map(([a,b])=>`<h3>${e(a)}</h3><p>${e(b)}</p>`).join('')}</details>`:link(p,c.pages[p][0])).join('')
 const contactForm=preview?form().replace('href="/privacy-policy"','href="#privacy-policy"'):form()
 return `<a class="skip" href="#main">${e(l.skip)}</a><div id="home" class="studioSite">
 <header><div class="wrap bar">${pageLogo}
 <nav class="topnav" id="nav">${nav}</nav>
 <div class="end">${langMenu}${button('contact',l.connect)}
 <div class="drawer"><button type="button" class="drawerToggle" aria-label="${e(l.menu)}" aria-expanded="false" aria-controls="mobileNavigation"><span></span><span></span></button><div id="mobileNavigation" role="navigation" aria-label="${e(l.menu)}" hidden>${nav}<a href="#contact">${e(c.pages['/contact'][0])}</a></div></div></div></div></header>
 <main id="main">
 ${preview?cataloguePages():""}<div class="homeSections">
 <section class="opening"><div class="aura" aria-hidden="true"></div><div class="wrap openingGrid">
 <div class="copy"><div class="eyebrow pixel">${e(l.studio)}</div><h1>${heroTitle}</h1>
 <p>${e(co.intro)}</p><div class="actions">${preview?button('games',l.explore):link('/games',l.explore,'btn')}${button('vision',l.exploreVision||l.visionLabel,true)}</div>
 <div class="note">${pin}${e(co.city)}<b>·</b>${e(l.studioRole)}</div></div>
 <div class="visual" data-tone="0"><div class="arc" aria-hidden="true"></div><button class="artSwitch" type="button" aria-label="${e(l.changeLight)}"><img class="glass" src="/controller-1400.webp" srcset="/controller-700.webp 700w, /controller-1400.webp 1400w" sizes="(max-width:760px) 90vw, 47vw" fetchpriority="high" width="1400" height="1120" alt=""></button>
 <div class="toneControls" role="group" aria-label="${e(l.lights)}">${l.tones.map((tone,i)=>`<button type="button" data-light="${i}" aria-label="${e(tone)}" aria-pressed="${i===0}"><span></span></button>`).join('')}<output>${e(l.tones[0])}</output></div></div></div></section>
 <div class="band"><div class="wrap">${l.capabilities.map((s,i)=>`<a href="#${['studio','technology','partners'][i]}">${marks[i]}${e(s)}</a>`).join('')}</div></div>
 <section class="block" id="studio"><div class="wrap">${heading(l.about,l.aboutTitle,co.story)}${cards(c.approach)}</div></section>
 <section id="vision"><div class="wrap visionPanel">
 <img class="indigo" src="/wave-1920.webp" srcset="/wave-960.webp 960w, /wave-1920.webp 1920w" sizes="(max-width:1200px) 100vw, 1180px" loading="lazy" width="1920" height="800" alt="">
 <div class="visionCopy">${eyebrow(l.visionLabel)}<h2>${e(l.visionTitle)}</h2><p>${e(co.vision)}</p></div></div></section>
 <section class="block" id="technology"><div class="wrap">${heading(l.design,l.how,c.pages['/technology'][2])}
 <div class="lab"><div class="labTabs" role="group" aria-label="${e(l.stage)}">${c.architecture.map(([title],i)=>`<button type="button" aria-controls="phase-${i}" data-phase="${i}" aria-pressed="${i===0}">${e(title)}</button>`).join('')}</div>
 <div class="techNotes">${c.technology.map(([t,d],i)=>`<article id="phase-${i}"${i?' hidden':''}><div class="labSymbol">${marks[i]}</div><div><h3>${e(t)}</h3><p>${e(d)}</p></div></article>`).join('')}</div></div></div></section>
 ${team.length?`<section class="block wash" id="team"><div class="wrap">${heading(l.leadership,l.meet,c.pages["/team"][2])}<figure class="panorama"><img loading="lazy" src="/tbilisi.webp" width="1780" height="593" alt="${e(co.city)}"><figcaption>${pin}${e(co.city)}</figcaption></figure><div class="teamGrid">${team.map(founder).join('')}</div></div></section>`:''}
 <section class="block" id="partners"><div class="wrap partner"><div>${eyebrow(l.commercial)}<h2>${e(l.business)}</h2><p>${e(l.businessText)}</p>${button('contact',l.partner,true)}</div>
 <div class="steps">${c.process.map((s,i)=>`<div><span>0${i+1}</span><div><b>${e(l.processTitles[i])}</b><p>${e(s)}</p></div></div>`).join('')}</div></div></section>
 ${news.length?`<section class="block"><div class="wrap">${stories()}</div></section>`:''}
 <section class="block wash" id="faq"><div class="wrap">${heading(l.answers,l.faqTitle)}<div class="faqGrid">${questions(c.faq)}</div></div></section>
 <section id="contact" class="wrap"><div class="contactBox"><div>${eyebrow(l.reach)}<h2>${e(l.talk)}</h2><p>${e(l.talkText)}</p></div>
 <div class="formArea">${contactForm}</div></div></section>
 </div></main>
 <footer><div class="wrap"><div class="footTop">${pageLogo}<div class="footNav">${nav}</div></div>
 <div class="bottom">${preview?`<div class="policies">${legal}</div>`:`<div class="footNav">${legal}${link('/careers',c.pages['/careers'][0])}${c.resources.filter(r=>r.published&&r.access==='public').map(r=>link(r.file,r.name)).join('')}</div>`}
<div class="direct">${contacts}<a href="https://www.cloudflare.com/" target="_blank" rel="noopener noreferrer"><img src="/assets/cloudflare.png" alt="Protected by Cloudflare" loading="lazy" style="width:130px;height:auto;margin-top:12px;display:block;"></a></div></div> <div class="fine"><span>© ${Math.max(2026,new Date().getFullYear())} ${esc(co.name)}</span><span>${e(l.risk)}</span></div></div></footer></div>`
}
