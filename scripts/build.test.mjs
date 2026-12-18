import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
const html=readFileSync('dist/index.html','utf8')
test('small generated document, no embedded images',()=>{assert.ok(Buffer.byteLength(html)<100000);assert.ok(!html.includes('data:image/'));assert.match(html,/type="module"/);assert.match(html,/https:\/\/jumpriff\.info/)})
test('three playable titles, matching product views and contact handoff',()=>{
 for (const id of ['pump','drive','smasher']){
   assert.ok(html.includes('href="https://'+id+'.jumpriff.info/"'))
   assert.ok(html.includes('id="game-'+id+'"'))
 }
 assert.match(html,/mailto:contact@jumpriff\.info/)
 assert.doesNotMatch(html,/Save inquiry draft/)
 const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
 assert.equal(new Set(ids).size,ids.length)
 for(const link of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(link[1]),link[1])
})
test('local linked files exist',()=>{for(const m of html.matchAll(/(?:src|href)="(\.\/[^"#]+)"/g))assert.ok(existsSync('dist/'+m[1]),m[1])})

test('SEO and catalogue are generated for the canonical homepage',()=>{
 assert.match(html,/<title>JUMPRIFF — Independent iGaming Studio in Tbilisi<\/title>/);
 assert.match(html,/rel="canonical" href="https:\/\/jumpriff\.info\/"/);
 assert.match(html,/<h1>The future<br><em>of play\.<\/em><\/h1>/);
 assert.match(html,/name="robots" content="index,follow,max-image-preview:large"/);
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
 assert.deepEqual(graph.map(x=>x['@type']),['Organization','WebSite']);
 assert.ok(existsSync('dist/assets/jumpriff-menu.png'));
 assert.match(readFileSync('dist/robots.txt','utf8'),/Sitemap: https:\/\/jumpriff\.info\/sitemap\.xml/);
 const xml=readFileSync('dist/sitemap.xml','utf8');
 assert.match(xml,/<loc>https:\/\/jumpriff\.info\/<\/loc>/);
 assert.equal([...xml.matchAll(/<loc>/g)].length,1);
})

