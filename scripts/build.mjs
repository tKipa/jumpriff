import { writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs'
import { showcase } from '../src/showcase.mjs'
import { seed } from '../src/content.mjs'
import { addSeo, robots, sitemap } from '../src/seo.mjs'

const content = structuredClone(seed)
content.pages['/'][2] = 'Explore SMASHER, PUMP and DRIVE, original crash and instant games from JUMPRIFF, an independent iGaming studio in Tbilisi, Georgia.'
content.pages['/'][3] = 'JUMPRIFF — Independent iGaming Studio in Tbilisi'
const html = addSeo(showcase(content), content)
rmSync('dist', {recursive:true, force:true})
mkdirSync('dist/js', {recursive:true})
cpSync('public/assets', 'dist/assets', {recursive:true})
cpSync('public/styles/showcase.css', 'dist/styles/showcase.css')
cpSync('src/client/showcase.js', 'dist/js/showcase.js')
for (const [file, data] of Object.entries({'index.html':html, '.nojekyll':'', 'robots.txt':robots, 'sitemap.xml':sitemap})) {
  writeFileSync('dist/' + file, data)
}
console.log('Generated homepage', Buffer.byteLength(html), 'bytes')
