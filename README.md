# jumpriff V7 — modular public website

This package uses the full website source and the 64 identical ring frames from the supplied GitHub Pages ZIP. It preserves the V7 page templates, CSS, logo assets and catalogue. It is a public/static build only: no admin dashboard, server, database or live inquiry delivery. Keep the original Full Website ZIP privately for backend development. This code is not a real-money game host.

## Local use
Install Node.js 24 LTS (24.2 or later). In Terminal, cd to this folder and run `npm test`, then `npm run dev`. Open http://127.0.0.1:4173. No dependency installation required. Stop with Ctrl+C.

## Update
- `src/content.mjs`: studio and game content
- `src/studio.mjs`: homepage sections
- `src/render.mjs`: markup and page templates
- `src/client/navigation.js`: navigation, game filters, controls
- `src/client/motion.js`: decorative motion and scroll effects
- `src/client/rings.js`: ring frames loaded near the current scroll position
- `src/client/inquiry.js`: local draft download/copy only
- `public/styles/`: original CSS in original cascade order
- `public/assets/`: images, favicon and WebP frames
- `scripts/build.mjs`: generates deployable `dist/`; do not edit dist manually.

## Publish
For a non-commercial preview, GitHub Pages may be used subject to its terms. Commit this folder's source files (not the ZIP, dist, secrets or private backend) to a repository with default branch main. Settings > Pages > Source > GitHub Actions, then run the included workflow. For commercial production, use a host whose terms allow the intended iGaming business, with GitHub as the source repository. Build command `npm run build`, publish directory `dist`. Set custom domain and DNS according to that host. The generated canonical URL is https://jumpriff.info.

## Validation
Build checks and JavaScript syntax checks passed in the preparation environment (Node 22; use Node 24 LTS on your Mac). Browser smoke testing was blocked by the environment's network policy; verify mobile navigation, both game links, inquiry draft copy/download, ring animation and responsiveness locally before publishing. No live domain or GitHub deployment was performed. The 27.7 KB generated HTML is not the total page download size. The original assets remain separate; the actual loading time depends on network, device and host.

## SEO and vision update
The homepage title, description, visible intro and vision are edited in `src/content.mjs`. `src/seo.mjs` defines additional social metadata, Organization and WebSite structured data, robots.txt and sitemap.xml. The build generates both SEO files in dist. This site currently has one indexable HTML page; hash sections and game views are not separate indexable URLs. Only the canonical HTTPS homepage belongs in the sitemap. After deployment on a suitable host, verify the domain in Google Search Console using Google's DNS TXT record, submit sitemap.xml, and inspect https://jumpriff.info/ to request indexing. No ranking or indexing is guaranteed. No game descriptions or unsupported licensing, commercial or launch claims have been added.
