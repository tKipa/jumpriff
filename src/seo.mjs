// The public build is a single indexable document, with hash-based navigation.
export const siteUrl = 'https://jumpriff.info/'
export function addSeo(html, content) {
  const company = content.company;
  const [,,,title] = content.pages['/'];
  const description = content.pages['/'][2];
  const logo = siteUrl + 'assets/jumpriff-menu.png';
  const image = siteUrl + 'assets/jumpriff-social.webp';
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const graph = {'@context':'https://schema.org','@graph':[
    {'@type':'Organization','@id':siteUrl+'#organization',name:company.name,url:siteUrl,logo,description},
    {'@type':'WebSite','@id':siteUrl+'#website',name:company.name,url:siteUrl,description,inLanguage:'en',publisher:{'@id':siteUrl+'#organization'}}
  ]};
  const tags = `<meta name="robots" content="index,follow,max-image-preview:large"><meta property="og:site_name" content="${escape(company.name)}"><meta property="og:locale" content="en_US"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="jumpriff gaming studio"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(description)}"><meta name="twitter:image" content="${image}"><meta name="twitter:image:alt" content="jumpriff gaming studio">`;
  return html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,()=>`<script type="application/ld+json">${JSON.stringify(graph).replaceAll('<','\\u003c')}</script>`).replace('</head>',tags+'</head>');
}
export const robots = `User-agent: *\nAllow: /\nSitemap: ${siteUrl}sitemap.xml\n`;
export const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${siteUrl}</loc></url>\n</urlset>\n`;
