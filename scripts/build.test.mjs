import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
const html=readFileSync('dist/index.html','utf8')
test('small generated document, no embedded images',()=>{assert.ok(Buffer.byteLength(html)<100000);assert.ok(!html.includes('data:image/'));assert.match(html,/type="module"/);assert.match(html,/https:\/\/jumpriff\.info/)})
test('original games, offline form and ring files',()=>{for(const str of ['SMASHER','PUMP','Save inquiry draft','copyDraft'])assert.ok(html.includes(str));assert.equal(readdirSync('dist/assets').filter(f=>/^rings-\d\d\.webp$/.test(f)).length,64)})
test('local linked files exist',()=>{for(const m of html.matchAll(/(?:src|href)="(\.\/[^"#]+)"/g))assert.ok(existsSync('dist/'+m[1]),m[1])})

test('SEO and vision are generated for the canonical homepage',()=>{
 assert.match(html,/<title>jumpriff — Building the Next iGaming Ecosystem<\/title>/);
 assert.match(html,/rel="canonical" href="https:\/\/jumpriff\.info\/"/);
 assert.match(html,/Our vision extends beyond individual games/);
 assert.match(html,/name="robots" content="index,follow,max-image-preview:large"/);
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
 assert.deepEqual(graph.map(x=>x['@type']),['Organization','WebSite']);
 assert.ok(existsSync('dist/assets/jumpriff-menu.png'));
 assert.match(readFileSync('dist/robots.txt','utf8'),/Sitemap: https:\/\/jumpriff\.info\/sitemap\.xml/);
 const xml=readFileSync('dist/sitemap.xml','utf8');
 assert.match(xml,/<loc>https:\/\/jumpriff\.info\/<\/loc>/);
 assert.equal([...xml.matchAll(/<loc>/g)].length,1);
})
