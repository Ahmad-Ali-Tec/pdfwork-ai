import fs from 'node:fs';
import path from 'node:path';

const { ALL, NOT_FOUND, SITE, render } = await import('../dist-ssr/prerender.js');
const template = fs.readFileSync('dist/index.html', 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

for (const route of [...ALL, NOT_FOUND]) {
  const url = SITE + route.path;
  const meta = (html, attr, value) => {
    const re = new RegExp(`(<meta\\s+(?:name|property)="${attr}"\\s+content=")[^"]*(")`);
    if (!re.test(html)) throw new Error(`Missing meta ${attr} in index.html`);
    return html.replace(re, (_, a, b) => a + esc(value) + b);
  };
  let html = template
    .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(route.title)}</title>`)
    .replace(/(<link rel="canonical" href=")[^"]*/, (_, a) => a + url)
    .replace('<div id="root"></div>', () => `<div id="root">${render(route)}</div>`);
  html = meta(html, 'description', route.description);
  html = meta(html, 'robots', route.noindex ? 'noindex, follow' : 'index, follow');
  html = meta(html, 'og:title', route.title);
  html = meta(html, 'og:description', route.description);
  html = meta(html, 'og:url', url);
  html = meta(html, 'twitter:title', route.title);
  html = meta(html, 'twitter:description', route.description);
  html = meta(html, 'og:image', SITE + '/og-image.png');
  html = meta(html, 'og:image:width', '1734');
  html = meta(html, 'og:image:height', '907');
  html = meta(html, 'og:image:alt', 'PDFWork AI - Free Online PDF Tools');
  html = meta(html, 'twitter:image', SITE + '/og-image.png');
  html = meta(html, 'twitter:image:alt', 'PDFWork AI - Free Online PDF Tools');
  if (route.tool && !route.noindex) {
    const data = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'PDF Tools', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: route.name, item: url },
    ] };
    html = html.replace('</head>', `<script type="application/ld+json">${JSON.stringify(data)}</script>\n</head>`);
  }
  const file = path.join('dist', route.path === '/' ? 'index.html' : `${route.path}.html`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

const urls = ALL.filter((r) => !r.noindex).map((r) => `  <url><loc>${SITE}${r.path}</loc></url>`);
fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
fs.rmSync('dist-ssr', { recursive: true, force: true });
console.log(`Prerendered ${ALL.length + 1} pages; sitemap has ${urls.length} URLs`);
