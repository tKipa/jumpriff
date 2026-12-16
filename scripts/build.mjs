import {writeFileSync,mkdirSync,cpSync,rmSync,readdirSync} from 'node:fs'
import {render} from '../src/render.mjs'
import {seed} from '../src/content.mjs'
import {addSeo,robots,sitemap} from '../src/seo.mjs'
const source=render(seed,'/','https://jumpriff.info',new URLSearchParams(),true)
const assets=new Set(readdirSync('public/assets'))
let html=source.replaceAll('https://jumpriff.info/jumpriff-social.webp','https://jumpriff.info/assets/jumpriff-social.webp').replaceAll('https://jumpriff.info/jumpriff-primary.webp','https://jumpriff.info/assets/jumpriff-primary.webp')
 .replace('src="/ui.js" defer','src="./js/main.js" type="module"')
 .replace(/href="\/(style|studio|nocturne)\.css"/g,'href="./styles/$1.css"')
 .replace(/\b(src|href)="\/([\w.-]+)"/g,(all,attr,file)=>assets.has(file)?`${attr}="./assets/${file}"`:all)
 .replace(/srcset="([^"]+)"/g,(_,val)=>'srcset="'+val.replace(/\/([\w.-]+)/g,(all,file)=>assets.has(file)?'./assets/'+file:all)+'"')
 .replace(/ data-(?:working|error|success|rate)="[^"]*"/g,'')
 .replace('<button class="btn" type="submit">','<button class="btn" type="submit" disabled>')
 .replace('Save inquiry draft</button>','Save inquiry draft</button> <button class="btn outline" type="button" id="copyDraft" disabled>Copy text</button><noscript>Enable JavaScript to save your draft.</noscript>')
 .replace('I agree to the use of my information to handle this inquiry as described in the','I have read the')
 .replace(/<img loading="eager"/g,'<img loading="lazy" decoding="async"')
rmSync('dist',{recursive:true,force:true});mkdirSync('dist',{recursive:true})
cpSync('public/assets','dist/assets',{recursive:true});cpSync('public/styles','dist/styles',{recursive:true});cpSync('src/client','dist/js',{recursive:true})
html=addSeo(html,seed)
writeFileSync('dist/index.html',html);writeFileSync('dist/.nojekyll','')
writeFileSync('dist/robots.txt',robots);writeFileSync('dist/sitemap.xml',sitemap)
console.log('Generated index.html:',Buffer.byteLength(html),'bytes')
