// Bouwt de website: node bron/build.mjs
// Leest bron/ en schrijft gewone HTML-bestanden in de hoofdmap. Geen extra pakketten nodig.
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const bron = dirname(fileURLToPath(import.meta.url));
const hoofdmap = join(bron, '..');
const voorbeeldIn = process.argv.indexOf('--voorbeeld');
const voorbeeld = voorbeeldIn > -1; // voorbeeldversie met volledige bestandsnamen in de links
const doel = voorbeeld ? process.argv[voorbeeldIn + 1] : hoofdmap;

const lees = p => readFileSync(join(bron, p), 'utf8');
const site = JSON.parse(lees('site.json'));
const stem = JSON.parse(lees('data/getuigenissen.json'));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const paginas = ['home', 'wie-is-serge', 'lessen', 'getuigenissen', 'contact', 'privacy', '404'].map(id => {
  const ruw = lees(`paginas/${id}.html`);
  const kop = ruw.match(/^<!--(\{.*?\})-->/);
  return { id, ...JSON.parse(kop[1]), inhoud: ruw.slice(kop[0].length).trim() };
});

/* ---------- tekeningen ---------- */
const snaarX = i => 450 + (i - 2.5) * 38;
const lijst = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

const gitaar = `<svg class="gitaar" viewBox="0 0 900 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <g class="ak">
    <path class="plaat" d="M575 292C700 330 812 420 838 560C858 676 800 770 716 768C640 766 640 690 600 640A226 226 0 0 0 575 292Z"/>
    <circle class="ring3" cx="450" cy="470" r="238"/><circle class="ring2" cx="450" cy="470" r="222"/><circle class="ring1" cx="450" cy="470" r="207"/>
    <circle class="gat" cx="450" cy="470" r="190"/>
    <path class="gat-licht" d="M286 566A190 190 0 0 0 614 566A230 230 0 0 1 286 566Z"/>
    <path class="kam" d="M150 852Q170 824 260 826H640Q730 824 750 852Q770 900 690 902Q620 902 580 922H320Q280 902 210 902Q130 900 150 852Z"/>
    <rect class="been" x="330" y="846" width="240" height="9" rx="4"/>
    ${lijst(6, i => `<circle class="pin" cx="${snaarX(i)}" cy="886" r="9"/>`)}
  </g>
  <g class="el">
    <path class="plaat" d="M610 200L900 40V1000H700Q610 860 640 700Q660 420 610 200Z"/>
    ${[380, 660].map(y => `<rect class="pu-rand" x="306" y="${y - 62}" width="288" height="124" rx="14"/><rect class="pu" x="322" y="${y - 48}" width="256" height="96" rx="8"/>${lijst(6, i => `<circle class="pool" cx="${snaarX(i)}" cy="${y - 22}" r="7"/><circle class="pool" cx="${snaarX(i)}" cy="${y + 22}" r="7"/>`)}`).join('')}
    <rect class="metaal" x="300" y="822" width="300" height="62" rx="12"/>${lijst(6, i => `<rect class="zadel" x="${snaarX(i) - 13}" y="832" width="26" height="42" rx="4"/>`)}
    <circle class="knopje" cx="780" cy="640" r="46"/><circle class="knopje" cx="800" cy="800" r="46"/><path class="streep" d="M780 604V626M800 764V786"/>
  </g>
  <path class="hals" d="M338 -10H562V262Q450 286 338 262Z"/>
  <path class="fret" d="M338 40H562M338 92H562M338 141H562M338 187H562M338 231H562"/>
  <g class="snaren">${lijst(6, i => `<path data-snaar="${i}" d="M${snaarX(i)} -10V850" stroke-width="${(6.2 - i * 0.8).toFixed(1)}"/>`)}</g>
</svg>`;

const fretX = n => 70 + 3000 * (1 - 2 ** (-n / 12));
const rijY = i => 300 - i * 52; // snaar 0 = lage E, onderaan zoals in tablatuur
const hals = `<div class="hals-veld">
    <svg class="toets" viewBox="0 0 2600 340" preserveAspectRatio="xMinYMid slice" role="img" aria-labelledby="toets-titel"><title id="toets-titel">Gitaarhals met de vingerzetting van het gekozen akkoord</title>
      <rect class="kop-hout" x="0" y="0" width="58" height="340"/>
      ${lijst(24, i => `<path class="fret" d="M${fretX(i + 1).toFixed(1)} 14V326"/>`)}
      ${[3, 5, 7, 9, 15, 17, 19, 21].map(n => `<circle class="inleg" cx="${((fretX(n) + fretX(n - 1)) / 2).toFixed(1)}" cy="170" r="11"/>`).join('')}
      ${[118, 222].map(y => `<circle class="inleg" cx="${((fretX(12) + fretX(11)) / 2).toFixed(1)}" cy="${y}" r="11"/>`).join('')}
      <rect class="topkam" x="58" y="10" width="12" height="320" rx="3"/>
      ${lijst(6, i => `<path class="snaar" data-hals="${i}" d="M0 ${rijY(i)}H2600" stroke-width="${(5.4 - i * 0.7).toFixed(1)}"/>`)}
      <g data-vingers></g>
      ${lijst(6, i => `<path class="raak" data-raak="${i}" d="M0 ${rijY(i)}H2600"/>`)}
    </svg>
  </div>
  <div class="binnen hals-bediening" data-speel hidden>
    <div class="akkoorden" role="group" aria-label="Kies een akkoord">${['Em', 'G', 'C', 'D', 'Am'].map(a => `<button type="button" data-akkoord="${a}" aria-pressed="${a === 'Em'}">${a}</button>`).join('')}</div>
    <button type="button" class="aanslaan" data-aanslaan>Sla aan</button>
    <p class="uitleg" data-uitleg aria-live="polite"></p>
    <p class="legende">1 = wijsvinger, 2 = middelvinger, 3 = ringvinger, o = open snaar, × = niet aanslaan</p>
  </div>`;

/* ---------- bouwstenen ---------- */
const foto = (r, naam, breedtes, maat, alt, sizes, direct) => {
  const b = breedtes.split(','), [w, h] = maat.split('x');
  return `<img src="${r}assets/img/${naam}-${b.at(-1)}.webp"${b.length > 1 ? ` srcset="${b.map(x => `${r}assets/img/${naam}-${x}.webp ${x}w`).join(', ')}" sizes="${sizes}"` : ''} width="${w}" height="${h}" alt="${esc(alt)}"${direct ? '' : ' loading="lazy"'}>`;
};
const film = (r, id, naam, maat, titel) => `<div class="film" data-film="${id}" data-titel="${esc(titel)}">${foto(r, naam, maat.split('x')[0], maat, '')}<a href="https://youtu.be/${id}" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><span>${esc(titel)}</span></a></div>`;
const prijzen = `<div class="prijzen">
      <div><h3>Reeks van 5 lessen</h3><p class="bedrag">€ ${site.prijs5}<span>per les</span></p><p>Samen ${site.prijs5 * 5} euro</p></div>
      <div><h3>10-beurtenkaart</h3><p class="bedrag">€ ${site.prijs10}<span>per les</span></p><p>Samen ${site.prijs10 * 10} euro</p></div>
      <div class="gratis"><h3>Kennismaking</h3><p>Eerst eens komen kijken? Je bent steeds welkom voor een vrijblijvend gesprek.</p></div>
    </div>
    <p>Elke les duurt ${site.duur} minuten.</p>`;
const naamNet = n => n.replace(/(^|\s)(\p{L})(\p{L}*)/gu, (_, s, a, b) => s + a.toUpperCase() + (b === b.toUpperCase() ? b.toLowerCase() : b));
const review = v => {
  const kort = []; let n = 0;
  for (const p of v.tekst) { if (n && n + p.length > 420) break; kort.push(p); n += p.length; }
  let rest = v.tekst.slice(kort.length);
  if (rest.join('').length < 160) { kort.push(...rest); rest = []; }
  const ps = a => a.map(p => `<p>${esc(p)}</p>`).join('');
  return `<blockquote>${ps(kort)}${rest.length ? `<details><summary>Lees verder</summary>${ps(rest)}</details>` : ''}<footer>${esc(naamNet(v.naam))}</footer></blockquote>`;
};
const oproep = r => `<section class="oproep">
  <div class="tekst">
    <h2>Goesting gekregen?</h2>
    <p class="lead">Bel of mail mij, dan spreken we af voor een vrijblijvende kennismaking.</p>
    <p class="tel"><a href="tel:${site.telefoonLink}">${site.telefoon}</a></p>
    <p class="acties"><a class="knop" href="${r}contact/">Stuur een bericht</a></p>
  </div>
  ${foto(r, 'akoestische-gitaar', '800,1600', '1600x1066', 'Akoestische gitaar van dichtbij, met een Marshall-versterker op de achtergrond', '(min-width:900px) 50vw, 100vw')}
</section>`;

const vul = (p, r) => p.inhoud
  .replace('{{gitaar}}', gitaar).replace('{{hals}}', hals)
  .replaceAll('{{prijzen}}', prijzen).replaceAll('{{oproep}}', oproep(r))
  .replace(/\{\{foto:([^}]*)\}\}/g, (_, a) => foto(r, ...a.split('|')))
  .replace(/\{\{film:([^}]*)\}\}/g, (_, a) => film(r, ...a.split('|')))
  .replace(/\{\{kies:([^}]*)\}\}/g, (_, n) => review(stem.reviews.find(v => v.naam === n)))
  .replace('{{reviews}}', () => stem.reviews.map(review).join('\n'))
  .replace('{{berichten}}', () => stem.berichten.map(b => `<li><q>${esc(b.tekst)}</q> <span>${esc(b.wie)}</span></li>`).join('\n'))
  .replaceAll('{{score}}', stem.score).replaceAll('{{aantal}}', stem.aantal)
  .replaceAll('{{r}}', r)
  .replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in site)) throw new Error(`Onbekend veld ${m} in ${p.id}`); return esc(site[k]); });

const gegevens = JSON.stringify({
  '@context': 'https://schema.org', '@type': 'LocalBusiness', name: site.naam, url: `${site.url}/`,
  image: `${site.url}/assets/img/delen.jpg`, telephone: site.telefoonLink, email: site.email,
  priceRange: `€${site.prijs10}-€${site.prijs5} per les`,
  address: { '@type': 'PostalAddress', streetAddress: site.straat, addressLocality: site.gemeente, addressCountry: 'BE' },
});

const pagina = p => {
  const r = p.id === 'home' ? './' : p.id === '404' ? '/' : '../';
  const menu = paginas.filter(x => x.menu).map(x => `<li><a href="${r}${x.pad}"${x === p ? ' aria-current="page"' : ''}>${x.menu}</a></li>`).join('');
  const logo = `<svg class="icoon" aria-hidden="true"><use href="#logo-icoon"/></svg><svg class="naam" aria-hidden="true"><use href="#logo-naam"/></svg>`;
  return `<!DOCTYPE html>
<html lang="nl-BE" data-gitaar="akoestisch">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.titel)}</title>
<meta name="description" content="${esc(p.omschrijving)}">
${p.id === '404' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${site.url}/${p.pad}">`}
<meta property="og:type" content="website">
<meta property="og:locale" content="nl_BE">
<meta property="og:title" content="${esc(p.titel)}">
<meta property="og:description" content="${esc(p.omschrijving)}">
<meta property="og:image" content="${site.url}/assets/img/delen.jpg">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="${r}assets/logo/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${r}assets/logo/apple-touch-icon.png">
<link rel="preload" href="${r}assets/fonts/dosis.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}assets/stijl.css">
<script src="${r}assets/site.js" defer></script>
${p.id === 'home' ? `<script type="application/ld+json">${gegevens}</script>\n` : ''}</head>
<body class="p-${p.id}">
<a class="spring" href="#inhoud">Ga naar de inhoud</a>
${lees('logo.svg')}
<header class="top">
  <a class="merk" href="${r}" aria-label="Gitaarlessen Serge, startpagina">${logo}</a>
  <button type="button" class="menuknop" aria-expanded="false" aria-controls="menu">Menu</button>
  <nav id="menu" aria-label="Hoofdmenu"><ul>${menu}</ul></nav>
</header>
<main id="inhoud">
${vul(p, r)}
</main>
<footer class="voet">
  <div class="binnen">
    <a class="merk" href="${r}" aria-label="Gitaarlessen Serge, startpagina">${logo}</a>
    <address>${site.straat}, ${site.gemeente}<br><a href="tel:${site.telefoonLink}">${site.telefoon}</a><br><a href="mailto:${site.email}">${site.email}</a></address>
    <ul>${menu}<li><a href="${r}privacy/">Privacy</a></li></ul>
  </div>
</footer>
</body>
</html>
`;
};

/* ---------- wegschrijven ---------- */
if (voorbeeld) { rmSync(doel, { recursive: true, force: true }); cpSync(join(hoofdmap, 'assets'), join(doel, 'assets'), { recursive: true }); }
for (const p of paginas) {
  const uit = p.id === '404' ? '404.html' : join(p.pad, 'index.html');
  let html = pagina(p);
  if (voorbeeld) html = html.replace(/href="(\.\.?\/)([a-z-]+\/)?(#[\w-]+)?"/g, (_, a, b = '', c = '') => `href="${a}${b}index.html${c}"`);
  mkdirSync(dirname(join(doel, uit)), { recursive: true });
  writeFileSync(join(doel, uit), html);
}
if (!voorbeeld) {
  writeFileSync(join(doel, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paginas.filter(p => p.id !== '404').map(p => `<url><loc>${site.url}/${p.pad}</loc></url>`).join('\n')}\n</urlset>\n`);
  writeFileSync(join(doel, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
}
console.log(`${paginas.length} pagina's gebouwd in ${doel}`);
