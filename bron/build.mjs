// Bouwt de website: node bron/build.mjs
// Leest bron/ en schrijft gewone HTML-bestanden in de hoofdmap. Geen extra pakketten nodig.
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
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
    <svg class="toets" viewBox="0 0 2600 340" preserveAspectRatio="xMinYMid slice" role="img" aria-label="Gitaarhals met de vingerzetting van het gekozen akkoord">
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
    <p class="legende">Je ziet de hals zoals in een tablatuur: de dikste snaar ligt onderaan, de dunste bovenaan.<br>1 = wijsvinger, 2 = middelvinger, 3 = ringvinger, o = open snaar, × = niet aanslaan</p>
  </div>`;

/* ---------- bouwstenen ---------- */
const foto = (r, naam, breedtes, maat, alt, sizes, direct) => {
  const b = breedtes.split(','), [w, h] = maat.split('x');
  return `<img src="${r}assets/img/${naam}-${b.at(-1)}.webp"${b.length > 1 ? ` srcset="${b.map(x => `${r}assets/img/${naam}-${x}.webp ${x}w`).join(', ')}" sizes="${sizes}"` : ''} width="${w}" height="${h}" alt="${esc(alt)}"${direct ? '' : ' loading="lazy"'}>`;
};
const film = (r, id, naam, maat, titel) => `<div class="film" data-film="${id}" data-titel="${esc(titel)}">${foto(r, naam, maat.split('x')[0], maat, '')}<button type="button" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><span>${esc(titel)}</span></button><noscript><a href="https://youtu.be/${id}" rel="noopener">${esc(titel)} (op YouTube)</a></noscript></div>`;
const prijzen = `<div class="prijzen">
      <div><h3>Reeks van 5 lessen</h3><p class="bedrag">€ ${site.prijs5}<span>per les</span></p><p>Samen ${site.prijs5 * 5} euro</p></div>
      <div><h3>10-beurtenkaart</h3><p class="bedrag">€ ${site.prijs10}<span>per les</span></p><p>Samen ${site.prijs10 * 10} euro</p></div>
      <div class="gratis"><h3>Interesse?</h3><p>Stuur mij een mailtje met wat je graag wil leren spelen, dan antwoord ik je persoonlijk.</p></div>
    </div>
    <p>Elke les duurt ${site.duur} minuten.</p>`;
const naamNet = n => n.replace(/(^|\s)(\p{L})(\p{L}*)/gu, (_, s, a, b) => s + a.toUpperCase() + (b === b.toUpperCase() ? b.toLowerCase() : b));
const alineas = a => a.map(p => `<p>${esc(p)}</p>`).join('');
const wie = v => `<footer>${esc(naamNet(v.naam))}</footer>`;
const review = v => `<blockquote>${alineas(v.tekst)}${wie(v)}</blockquote>`;
// Met een uitgelichte zin: die groot, de volledige tekst achter een klik.
const uitgelicht = (v, groot) => v.uitgelicht
  ? `<blockquote class="${groot ? 'blikvanger' : ''}"><p class="zin">‘${esc(v.uitgelicht[0].toUpperCase() + v.uitgelicht.slice(1))}’</p>${wie(v)}<details><summary>Lees het hele verhaal</summary>${alineas(v.tekst)}</details></blockquote>`
  : review(v);
const zoek = n => { const v = stem.reviews.find(x => x.naam === n); if (!v) throw new Error(`Getuigenis niet gevonden: ${n}`); return v; };
const themas = stem.themas.map((t, i) => `<section class="band thema${i % 2 ? ' grijs' : ''}" id="${t.id}">
  <div class="binnen verhaal">
    <div class="vraag"><h2>${esc(t.vraag)}</h2><p>${esc(t.antwoord)}</p></div>
    <div>${uitgelicht(zoek(t.namen[0]), true)}<div class="paar">${t.namen.slice(1).map(n => uitgelicht(zoek(n))).join('')}</div></div>
  </div>
</section>`).join('\n');
const inThema = new Set(stem.themas.flatMap(t => t.namen));
const bericht = (b, i) => `<li${i < 9 ? '' : ' hidden'}><q>${esc(b.tekst).replace(/ (?=\p{Extended_Pictographic})/gu, "&nbsp;")}</q> <span>${esc(b.wie)}</span></li>`;
const oproep = r => `<section class="oproep">
  <div class="tekst">
    <h2>Goesting gekregen?</h2>
    <p class="lead">Stuur mij een mailtje en vertel kort wat je graag wil leren spelen. Bellen mag ook.</p>
    <p class="tel"><a href="tel:${site.telefoonLink}">${site.telefoon}</a></p>
    <p class="acties"><a class="knop" href="${r}contact/">Stuur een mail</a></p>
  </div>
  ${foto(r, 'akoestische-gitaar', '800,1600', '1600x1066', 'Akoestische gitaar van dichtbij, met een Marshall-versterker op de achtergrond', '(min-width:900px) 50vw, 100vw')}
</section>`;

const vul = (p, r) => p.inhoud
  .replace('{{gitaar}}', gitaar).replace('{{hals}}', hals)
  .replaceAll('{{prijzen}}', prijzen).replaceAll('{{oproep}}', oproep(r))
  .replace(/\{\{foto:([^}]*)\}\}/g, (_, a) => foto(r, ...a.split('|')))
  .replace(/\{\{film:([^}]*)\}\}/g, (_, a) => film(r, ...a.split('|')))
  .replace(/\{\{kies:([^}]*)\}\}/g, (_, n) => review(zoek(n)))
  .replace('{{themas}}', () => themas)
  .replace('{{sprongen}}', () => stem.themas.map(t => `<li><a href="#${t.id}">${esc(t.vraag)}</a></li>`).join(''))
  .replace('{{overige}}', () => stem.reviews.filter(v => !inThema.has(v.naam)).map(review).join(''))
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
    address: { '@type': 'PostalAddress', streetAddress: site.straat, addressLocality: site.gemeente, addressCountry: 'BE' },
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
<html lang="nl-BE" data-gitaar="akoestisch">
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
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="${r}assets/logo/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${r}assets/logo/apple-touch-icon.png">
<link rel="preload" href="${r}assets/fonts/dosis.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}assets/stijl.css${versie('stijl.css')}">
<script src="${r}assets/site.js${versie('site.js')}" defer></script>
${p.id !== '404' ? `<script type="application/ld+json">${gegevens(p)}</script>\n` : ''}</head>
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
  if (voorbeeld && p.id === 'home') html = html.replace('</title>', '</title>\n<meta name="claude:search" content="Voorbeeldversie van een website voor privé gitaarlessen, met een gitaar waarop je kan tokkelen, akkoorden, prijzen, getuigenissen en contact. Honinggeel met een rode elektrische variant.">');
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
