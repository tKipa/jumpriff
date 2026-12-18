
import { diagram } from './diagrams.mjs'
import { lineup } from './lineup.mjs'
const arrow = (direction='up') => `<svg aria-hidden="true" class="arrow ${direction}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>`
const logo = `<a class="brand" href="#home" aria-label="JUMPRIFF home"><img width="54" height="54" src="./assets/jumpriff-menu.png" alt=""><img width="114" height="30" src="./assets/jumpriff-wordmark.png" alt=""></a>`
const nav = `<a href="#games">Games</a><a href="#studio">Studio</a><a href="#partners">Partnerships</a>`
const mail = 'contact@jumpriff.info'
const demo = (game, cls='', label='Play demo') => `<a class="demo ${cls}" href="https://${game.id}.jumpriff.info/" aria-label="${label} for ${game.title} (opens a new tab)" target="_blank" rel="noopener noreferrer">${label} ${arrow()}</a>`
const label = text => `<div class="tag"><i aria-hidden="true"></i>${text}</div>`
const portrait = (g, i) => `<img class="scene ${i ? '' : 'selected'}" src="./assets/${g.id}-key.jpg" width="1672" height="941" alt="" ${i?'fetchpriority="low"':'fetchpriority="high"'}>`
const feature = (g,i) => `<div class="feature" ${i?'hidden':''}>
    <a href="#game-${g.id}"><span>Featured game</span><strong>${g.title}</strong></a>
    ${demo(g,'round','Play demo')}
  </div>`
const card = g => `<article style="--tone:${g.color}">
  <a class="poster" href="#game-${g.id}" aria-label="${g.title} details">
    <img src="./assets/${g.id}-key.jpg" width="1672" height="941" alt="" loading="lazy">
    ${diagram(g.id)}<h3>${g.title}</h3>
  </a>
  <div class="meta">${g.type}</div>
  <p>${g.intro}</p>
  <div class="actions">${demo(g,'small')}<a href="#game-${g.id}" aria-label="Game details for ${g.title}">Game details ${arrow('right')}</a></div>
</article>`
const details = (g,i) => {
  const next=lineup[(i+1)%lineup.length]
  return `<section class="product" id="game-${g.id}" hidden style="--tone:${g.color}">
  <div class="wrap paging"><a href="#games">${arrow('left')} All games</a><a href="#game-${next.id}">${next.title} ${arrow('right')}</a></div>
  <div class="wrap productIntro"><div>${label(g.type)}<h1>${g.title}</h1><p>${g.story}</p>${demo(g,'btn')}</div>
    <img width="1672" height="941" alt="${g.title} artwork" loading="lazy" src="./assets/${g.id}-key.jpg">
  </div>
  <div class="wrap info"><div><h2>How it works</h2><ol>${g.steps.map(s=>`<li>${s}</li>`).join('')}</ol></div>
  <div><h2>Game details</h2><dl>${[['Format',g.type],...g.specs,['Access','Play-money demo']].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div></div>
  <div class="wrap more"><a href="#contact">Discuss distribution ${arrow()}</a></div>
  </section>`
}
export function showcase(c) {
  const [,,description,title]=c.pages['/']
  const legal = {...c.legal, '/privacy-policy':[
    ['Business email','The contact form opens your email app. You decide whether to send the message. We use the details you send to review and reply to your inquiry.'],
    ['Your information',`Please leave out passwords, payment details and identity documents. To request access, correction or deletion of your information, email ${mail}.`],
    ['Site delivery','Hosting providers and Google Fonts receive standard connection information, including your IP address, when serving pages and fonts. Game demos open separately.']
  ]}
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="theme-color" content="#0d0b18"><meta name="description" content="${description}">
<link rel="canonical" href="https://jumpriff.info/">
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}">
<meta property="og:url" content="https://jumpriff.info/"><meta property="og:image" content="https://jumpriff.info/assets/jumpriff-social.webp">
<meta name="twitter:card" content="summary_large_image"><link rel="icon" href="./assets/jumpriff-favicon.ico">
<link rel="apple-touch-icon" href="./assets/jumpriff-touch.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="./styles/showcase.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&amp;family=Space+Grotesk:wght@500;600;700&amp;display=swap">
<script type="application/ld+json">{}</script><script type="module" src="./js/showcase.js"></script>
</head><body id="home">
<a class="skip" href="#main">Skip to content</a>
<header><div class="wrap bar">${logo}<nav id="nav" aria-label="Main">${nav}<a href="#contact">Contact</a></nav>
<a class="btn contact" href="#contact">Get in touch ${arrow()}</a>
<button id="menu" aria-expanded="false" aria-controls="nav" aria-label="Open menu"><span></span><span></span></button>
</div></header>
<main id="main">
<div id="landing">
<section class="hero" aria-label="Studio and featured games">
  <div class="art">${lineup.map(portrait).join('')}</div>
  <div class="wrap opening">
    <div class="lead">${label('Independent iGaming studio')}
    <h1>The future<br><em>of play.</em></h1>
    <p>We are building a new iGaming ecosystem where original games, innovative technology and connected player experiences come together.</p>
    <div class="actions"><a class="btn" href="#games">Explore games ${arrow('down')}</a><a href="#partners">Partner with us ${arrow()}</a></div>
    </div>
    <div class="controls"><div class="switch">
      <button aria-label="Previous game" data-step="-1">${arrow('left')}</button>
      <button aria-label="Next game" data-step="1">${arrow('right')}</button>
      <span id="count">01</span><div class="track"><b></b></div><span>03</span>
    </div><div aria-live="polite" aria-atomic="true">${lineup.map(feature).join('')}</div></div>
  </div>
</section>
<section id="games" class="wrap block">
  <div class="sectionTitle"><h2>Our games<em>.</em></h2><p>Play-money demos &nbsp; / &nbsp; Adults only</p></div>
  <div class="cards">${lineup.map(card).join('')}</div>
</section>
<section id="studio"><div class="wrap block">
  ${label('The studio')}
  <div class="story"><h2>It started with<br> a question<em>.</em></h2>
  <div><p class="quote">What if a crash game let you take either side of a moving market?</p><p>That question became PUMP, our first game. Here in Tbilisi, we’ve been exploring how a single decision can feel different with a chart, a stack of glass or a speedometer.</p></div></div>
  <figure><img src="./assets/tbilisi.webp" alt="Illustration of Tbilisi and the Bridge of Peace" loading="lazy" width="1780" height="593"></figure>
  <div id="team">${label('Founders')}${c.team.filter(t=>t.published).map(t=>`<div><strong>${t.name}</strong><span>${t.role}</span></div>`).join('')}</div>
</div></section>
<section id="technology" class="block wrap lab">
  <div>${label('Game design')}<h2>Inside a round<em>.</em></h2><p>A falling ball, a moving chart or a sweeping needle. Each game gives you a different cue for when to cash out.</p>
  <div class="tabs">${lineup.map((g,i)=>`<button aria-pressed="${!i}" data-lab="${i}">${g.title}</button>`).join('')}</div></div>
  <div aria-live="polite">${lineup.map((g,i)=>`<div class="sample" ${i?'hidden':''} style="--tone:${g.color}">${diagram(g.id)}<span>${g.type}</span><h3>${['One more disc?','Which side of the market?','Has the needle reached it?'][i]}</h3><p>${g.intro}</p>${demo(g,'text')}</div>`).join('')}</div>
</section>
<section id="partners"><div class="wrap block partner">
  <div>${label('Partnerships')}<h2>Work with us<em>.</em></h2>
  <p>Looking at a game for your platform? Tell us which title and markets you have in mind. We’ll walk you through the demo, distribution terms and integration requirements.</p>
  <a class="btn" href="#contact">Talk to the studio ${arrow()}</a></div>
  <img src="./assets/rings-12.webp" loading="lazy" width="900" height="680" alt="">
</div></section>
<section id="contact" class="block wrap contactGrid"><div>${label('Contact')}<h2>Get in touch<em>.</em></h2>
<a class="email" href="mailto:${mail}">${mail} ${arrow()}</a><p>Tbilisi, Georgia</p></div>
<form action="mailto:${mail}" method="post" enctype="text/plain">
  <label>Name<input name="name" autocomplete="name" maxlength="80" required></label>
  <label>Company<input name="company" autocomplete="organization" maxlength="100" required></label>
  <label>Business email<input name="email" autocomplete="email" type="email" maxlength="160" required></label>
  <label>Message<textarea rows="3" name="message" maxlength="1200" required></textarea></label>
  <p>Review and send your message in your email app. <a href="#privacy-policy">Privacy policy</a></p>
  <div class="actions"><button class="btn" type="submit">Open email app ${arrow()}</button><button type="button" id="copy">Copy message</button></div>
  <output role="status"></output>
</form></section></div>
${lineup.map(details).join('')}
</main>
<footer><div class="wrap">
<div class="bottom">${logo}<nav aria-label="Footer">${nav}<a href="#contact">Contact</a></nav><a href="#home">Back to top ${arrow('north')}</a></div>
<div class="policies">${Object.entries(legal).map(([path,items])=>`<details id="${path.slice(1)}"><summary>${c.pages[path][0]}</summary>${items.map(([k,v])=>`<h3>${k}</h3><p>${v}</p>`).join('')}</details>`).join('')}</div>
<div class="fine"><span>© ${new Date().getFullYear()} JUMPRIFF</span><span>Business software only. No real-money play on this site. Gambling involves financial risk.</span></div>
</div></footer></body></html>`
}
