// Bouwt de website: node bron/build.mjs
// Leest bron/ en schrijft gewone HTML-bestanden in de hoofdmap. Geen extra pakketten nodig.
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const bron = dirname(fileURLToPath(import.meta.url));
const hoofdmap = join(bron, '..');
const voorbeeldIn = process.argv.indexOf('--voorbeeld');
const voorbeeld = voorbeeldIn > -1; // voorbeeldversie met volledige bestandsnamen in de links
const doel = voorbeeld ? process.argv[voorbeeldIn + 1] : hoofdmap;

const lees = p => readFileSync(join(bron, p), 'utf8');
const site = JSON.parse(lees('site.json'));
// verandert mee met de inhoud, zodat browsers na een aanpassing nooit een oud bestand uit hun cache gebruiken
const versie = f => voorbeeld ? '' : '?v=' + createHash('sha256').update(readFileSync(join(hoofdmap, 'assets', f))).digest('hex').slice(0, 8);
const stem = JSON.parse(lees('data/getuigenissen.json'));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const paginas = ['home', 'wie-is-serge', 'lessen', 'getuigenissen', 'contact', 'privacy', '404'].map(id => {
  const ruw = lees(`paginas/${id}.html`);
  const kop = ruw.match(/^<!--(\{.*?\})-->/);
  return { id, ...JSON.parse(kop[1]), inhoud: ruw.slice(kop[0].length).trim() };
});

/* ---------- bouwstenen ---------- */
const foto = (r, naam, breedtes, maat, alt, sizes, direct) => {
  const b = breedtes.split(','), [w, h] = maat.split('x');
  return `<img src="${r}assets/img/${naam}-${b.at(-1)}.webp"${b.length > 1 ? ` srcset="${b.map(x => `${r}assets/img/${naam}-${x}.webp ${x}w`).join(', ')}" sizes="${sizes}"` : ''} width="${w}" height="${h}" alt="${esc(alt)}"${direct ? '' : ' loading="lazy"'}${direct === 'eerst' ? ' fetchpriority="high"' : ''}>`;
};
const film = (r, id, naam, maat, titel) => `<div class="film" data-film="${id}" data-titel="${esc(titel)}">${foto(r, naam, maat.split('x')[0], maat, '')}<button type="button" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><span>${esc(titel)}</span></button><noscript><a href="https://youtu.be/${id}" rel="noopener">${esc(titel)} (op YouTube)</a></noscript></div>`;
// Font Awesome Free (iconen: CC BY 4.0, https://fontawesome.com/license/free)
const icoon = n => lees(`iconen/${n}.svg`).trim().replace('<svg ', '<svg class="teken" aria-hidden="true" ');
const prijzen = `<div class="prijzen">
    <div><h3>Reeks van 5 lessen</h3><p><strong>${site.prijs5} euro</strong> per les</p></div>
    <div><h3>10-beurtenkaart</h3><p><strong>${site.prijs10} euro</strong> per les</p></div>
  </div>`;
const wegwijzer = (r, a) => a.split(';').map(x => x.split('|')).map(([i, titel, tekst, naar, link]) =>
  `<li>${icoon(i).replace('class="teken"', 'class="teken rond"')}<h3>${titel}</h3><p>${tekst}</p><a class="meer" href="${r}${naar}">${link ?? 'Meer informatie'}<span class="alleen-voorlezen">: ${titel}</span></a></li>`).join('');
const slider = (r, a) => {
  const dia = a.split(';').map(x => x.split('|'));
  return `<section class="slider" aria-label="Foto's" data-slider>
  <ul tabindex="0" aria-label="Foto's, schuif opzij voor meer">${dia.map(([naam, alt, tekst], i) => `<li>${foto(r, naam, '800,1600,2400', '2400x1200', alt, '100vw', i === 0 && 'eerst')}${tekst ? `<p>${tekst}</p>` : ''}</li>`).join('')}</ul>
  <button type="button" class="pijl links" hidden aria-label="Vorige foto">${icoon('chevron-left')}</button><button type="button" class="pijl rechts" hidden aria-label="Volgende foto">${icoon('chevron-right')}</button>
  <div class="bollen" hidden><button type="button" class="pauze" aria-label="Pauzeer de foto's">${icoon('pause')}${icoon('play')}</button>${dia.map((_, i) => `<button type="button" aria-label="Foto ${i + 1} van ${dia.length}"></button>`).join('')}</div>
</section>`;
};
const naamNet = n => n.replace(/(^|\s)(\p{L})(\p{L}*)/gu, (_, s, a, b) => s + a.toUpperCase() + (b === b.toUpperCase() ? b.toLowerCase() : b));
const sterren = n => `<span class="sterren" role="img" aria-label="${n} van 5 sterren">${'★'.repeat(n)}</span>`;
const review = v => `<li class="review"><h3>${esc(naamNet(v.naam))}</h3>${sterren(v.sterren)}<div class="verhaal">${v.tekst.map(p => `<p>${esc(p)}</p>`).join('')}</div></li>`;
const zoek = n => { const v = stem.reviews.find(x => x.naam === n); if (!v) throw new Error(`Getuigenis niet gevonden: ${n}`); return v; };
const bericht = (b, i) => `<li${i < 9 ? '' : ' hidden'}><q>${esc(b.tekst).replace(/ (?=\p{Extended_Pictographic})/gu, '&nbsp;')}</q> <span>${esc(b.wie)}</span></li>`;
const oproep = r => `<section class="grijsband oproep">
  <h2>Neem contact op</h2>
  <p>Voor meer info over de gitaarlessen kan je mij een mail sturen. Laat daarin kort weten wat je graag wil leren.</p>
  <p><a class="knop" href="${r}contact/">Stuur een mail</a></p>
</section>`;

const vul = (p, r) => p.inhoud
  .replaceAll('{{prijzen}}', prijzen).replaceAll('{{oproep}}', oproep(r))
  .replace(/\{\{foto:([^}]*)\}\}/g, (_, a) => foto(r, ...a.split('|')))
  .replace(/\{\{film:([^}]*)\}\}/g, (_, a) => film(r, ...a.split('|')))
  .replace(/\{\{kies:([^}]*)\}\}/g, (_, n) => review(zoek(n)))
  .replace(/\{\{wegwijzer:([^}]*)\}\}/g, (_, a) => wegwijzer(r, a))
  .replace(/\{\{slider:([^}]*)\}\}/g, (_, a) => slider(r, a))
  .replace(/\{\{icoon:([^}]*)\}\}/g, (_, n) => icoon(n))
  .replace('{{reviews}}', () => stem.reviews.map(review).join(''))
  .replace('{{berichten}}', () => [...stem.berichten.filter(b => b.top), ...stem.berichten.filter(b => !b.top)].map(bericht).join(''))
  .replaceAll('{{score}}', stem.score).replaceAll('{{aantal}}', stem.aantal)
  .replaceAll('{{r}}', r)
  .replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in site)) throw new Error(`Onbekend veld ${m} in ${p.id}`); return esc(site[k]); });

const gegevens = p => {
  const adres = `${site.url}/${p.pad}`;
  const zaak = {
    '@type': 'LocalBusiness', '@id': `${site.url}/#organization`, name: site.naam, url: `${site.url}/`,
    description: paginas[0].omschrijving, slogan: 'Let’s play the guitar',
    logo: `${site.url}/assets/logo/apple-touch-icon.png`, image: `${site.url}/assets/img/delen.jpg`,
    telephone: site.telefoonLink, email: site.email, hasMap: site.googleReviews,
    priceRange: `€${site.prijs10}-€${site.prijs5} per les`, founder: { '@type': 'Person', name: 'Serge', jobTitle: 'Gitaarleraar' },
    address: { '@type': 'PostalAddress', streetAddress: site.straat, postalCode: site.postcode, addressLocality: site.gemeente, addressCountry: 'BE' },
    areaServed: { '@type': 'City', name: site.gemeente }, knowsLanguage: 'nl',
    makesOffer: [[`Reeks van 5 gitaarlessen`, site.prijs5 * 5, 5], [`10-beurtenkaart gitaarles`, site.prijs10 * 10, 10]].map(([naam, prijs, n]) => ({
      '@type': 'Offer', name: naam, price: prijs, priceCurrency: 'EUR',
      itemOffered: { '@type': 'Service', serviceType: 'Privé gitaarles', name: naam, description: `${n} privélessen van ${site.duur} minuten, akoestische of elektrische gitaar, zonder notenleer` },
    })),
  };
  const graaf = [zaak,
    { '@type': 'WebSite', '@id': `${site.url}/#website`, url: `${site.url}/`, name: site.naam, inLanguage: 'nl-BE', publisher: { '@id': zaak['@id'] } },
    { '@type': 'WebPage', '@id': adres, url: adres, name: p.titel, description: p.omschrijving, inLanguage: 'nl-BE', isPartOf: { '@id': `${site.url}/#website` }, about: { '@id': zaak['@id'] } }];
  if (p.pad) graaf.push({ '@type': 'BreadcrumbList', itemListElement: [['Home', `${site.url}/`], [p.menu ?? 'Privacy', adres]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graaf }).replaceAll('<', '\\u003c');
};

const pagina = p => {
  const r = p.id === 'home' ? './' : p.id === '404' ? '/' : '../';
  const menu = paginas.filter(x => x.menu).map(x => `<li><a href="${r}${x.pad}"${x === p ? ' aria-current="page"' : ''}>${x.menu}</a></li>`).join('');
  const logo = `<svg class="icoon" aria-hidden="true"><use href="#logo-icoon"/></svg><svg class="naam" aria-hidden="true"><use href="#logo-naam"/></svg>`;
  return `<!DOCTYPE html>
<html lang="nl-BE">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.titel)}</title>
<meta name="description" content="${esc(p.omschrijving)}">
${p.id === '404' ? '<meta name="robots" content="noindex">' : `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
<link rel="canonical" href="${site.url}/${p.pad}">
<meta property="og:url" content="${site.url}/${p.pad}">`}
<meta property="og:type" content="website">
<meta property="og:locale" content="nl_BE">
<meta property="og:site_name" content="${site.naam}">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:title" content="${esc(p.titel)}">
<meta property="og:description" content="${esc(p.omschrijving)}">
<meta property="og:image" content="${site.url}/assets/img/delen.jpg">
<meta name="theme-color" content="#343538">
<link rel="icon" href="${r}assets/logo/favicon.svg${versie('logo/favicon.svg')}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${r}assets/logo/apple-touch-icon.png${versie('logo/apple-touch-icon.png')}">
<link rel="preload" href="${r}assets/fonts/dosis.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${r}assets/fonts/figtree.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}assets/stijl.css${versie('stijl.css')}">
<script src="${r}assets/site.js${versie('site.js')}" defer></script>
${p.id !== '404' ? `<script type="application/ld+json">${gegevens(p)}</script>\n` : ''}</head>
<body class="p-${p.id}">
<a class="spring" href="#inhoud">Ga naar de inhoud</a>
${lees('logo.svg')}
<header class="logoband"><a href="${r}" aria-label="Gitaarlessen Serge, startpagina"><svg class="naam" aria-hidden="true"><use href="#logo-naam"/></svg><svg class="adres" aria-hidden="true"><use href="#logo-adres"/></svg></a></header>
<div class="balk">
  <a class="merk" href="${r}" aria-label="Gitaarlessen Serge, startpagina">${logo}</a>
  <button type="button" class="menuknop" aria-expanded="false" aria-controls="menu">Menu</button>
  <nav id="menu" aria-label="Hoofdmenu"><ul>${menu}</ul></nav>
</div>
<main id="inhoud">
${vul(p, r)}
</main>
<footer class="voet">
  <a class="merk" href="${r}" aria-label="Gitaarlessen Serge, startpagina">${logo}</a>
  <address>${site.straat}, ${site.gemeente}<br><a href="mailto:${site.email}">${site.email}</a><br><a href="tel:${site.telefoonLink}">${site.telefoon}</a></address>
  <p><a href="${r}privacy/">Privacy</a></p>
</footer>
</body>
</html>
`;
};

/* ---------- wegschrijven ---------- */
if (voorbeeld) {
  if (!doel || existsSync(doel)) throw new Error('Geef na --voorbeeld een nieuwe map op die nog niet bestaat');
  cpSync(join(hoofdmap, 'assets'), join(doel, 'assets'), { recursive: true });
}
for (const p of paginas) {
  const uit = p.id === '404' ? '404.html' : join(p.pad, 'index.html');
  let html = pagina(p);
  if (voorbeeld) html = html.replace(/href="(\.\.?\/)([a-z-]+\/)?(#[\w-]+)?"/g, (_, a, b = '', c = '') => `href="${a}${b}index.html${c}"`);
  if (voorbeeld && p.id === 'home') html = html.replace('</title>', '</title>\n<meta name="claude:search" content="Voorbeeldversie van een website voor privé gitaarlessen, met een fotoslider, uitleg over de lessen, prijzen, getuigenissen en contact. Rustig wit en donkergrijs, met een groot logo bovenaan.">');
  // de voorbeeldomgeving laat geen kaders van andere sites toe
  if (voorbeeld && p.id === 'contact') html = html
    .replace('<button class="knop" type="button" hidden>Toon de kaart</button>', `<a class="knop" href="${esc(site.kaart)}" rel="noopener">Open in Google Maps</a>`)
    .replace('De kaart komt van Google Maps en laadt pas als je op de knop klikt.', 'In dit voorbeeld kan de kaart niet laden. Op de echte website staat hier de knop "Toon de kaart" en verschijnt de kaart in dit vlak.');
  mkdirSync(dirname(join(doel, uit)), { recursive: true });
  writeFileSync(join(doel, uit), html);
}
if (!voorbeeld) {
  writeFileSync(join(doel, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paginas.filter(p => p.id !== '404').map(p => `<url><loc>${site.url}/${p.pad}</loc></url>`).join('\n')}\n</urlset>\n`);
  const kaal = h => h.replace(/<[^>]+>/g, ' ').replace(/\{\{\w+\}\}/g, '').replace(/\s+/g, ' ').trim();
  writeFileSync(join(doel, 'llms.txt'), `# ${site.naam}

> ${paginas[0].omschrijving}

- Lesgever: Serge, gitarist met jarenlange podiumervaring
- Waar: ${site.straat}, ${site.gemeente}, op honderd meter van Ring Shopping Kortrijk. De lessen gaan door bij Serge thuis.
- Voor wie: iedereen vanaf 12 jaar, beginners en gevorderden
- Vorm: privéles, één op één, ${site.duur} minuten, akoestische of elektrische gitaar, zonder notenleer
- Prijs: reeks van 5 lessen aan ${site.prijs5} euro per les, 10-beurtenkaart aan ${site.prijs10} euro per les
- Lesmomenten: op afspraak
- Contact: bij voorkeur per mail naar ${site.email}, of ${site.telefoon}

## Pagina's

${paginas.filter(p => p.menu).map(p => `- [${kaal(p.menu)}](${site.url}/${p.pad}): ${p.omschrijving}`).join('\n')}
`);
  writeFileSync(join(doel, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
}
console.log(`${paginas.length} pagina's gebouwd in ${doel}`);
