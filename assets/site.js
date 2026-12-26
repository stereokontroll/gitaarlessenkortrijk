'use strict';
{
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const rustig = matchMedia('(prefers-reduced-motion: reduce)');

  /* menu op kleine schermen */
  const balk = document.querySelector('.balk'), menuknop = document.querySelector('.menuknop');
  const zetMenu = open => { balk.classList.toggle('open', open); menuknop.setAttribute('aria-expanded', open); menuknop.textContent = open ? 'Sluit' : 'Menu'; };
  menuknop.addEventListener('click', () => zetMenu(!balk.classList.contains('open')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && balk.classList.contains('open')) { zetMenu(false); menuknop.focus(); } });

  /* is het grote logo uit beeld, dan verschijnt het kleine in de menubalk. Op gsm (zie stijl.css)
     verdwijnt de balk bij omlaag scrollen en komt hij terug na een klein stukje omhoog */
  const logoband = document.querySelector('.logoband');
  let keerpunt = scrollY;
  const zetBalk = () => {
    const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
    const vast = y >= logoband.offsetHeight - 1;
    balk.classList.toggle('vast', vast);
    if (y < logoband.offsetHeight + 80 || balk.classList.contains('open')) { balk.classList.remove('weg'); keerpunt = y; return; }
    const weg = balk.classList.contains('weg');
    if (weg ? y > keerpunt : y < keerpunt) keerpunt = y;
    else if (Math.abs(y - keerpunt) > 12) { balk.classList.toggle('weg', !weg); keerpunt = y; }
  };
  addEventListener('scroll', zetBalk, { passive: true });
  addEventListener('resize', zetBalk);
  zetBalk();

  /* foto's en beoordelingen: vegen werkt altijd, de pijlen en bolletjes komen erbij */
  const schuif = (lijst, links) => lijst.scrollTo({ left: links, behavior: rustig.matches ? 'auto' : 'smooth' });
  $$('[data-slider]').forEach(el => {
    const lijst = el.querySelector('ul'), bollen = $$('.bollen button:not(.pauze)', el), n = bollen.length;
    const nu = () => Math.round(lijst.scrollLeft / lijst.clientWidth);
    let doel = 0; // onthoudt waar we heen gaan, zodat snel na elkaar klikken ook telt
    const naar = i => { doel = (i + n) % n; schuif(lijst, doel * lijst.clientWidth); };
    const toon = () => bollen.forEach((k, i) => k.setAttribute('aria-current', i === nu()));

    /* elke vier seconden (zoals op de vorige site) de volgende foto, tot de bezoeker zelf bladert of op pauze drukt.
       Wacht als de foto's niet in beeld zijn en start niet bij wie liever geen beweging ziet */
    const pauze = el.querySelector('.pauze');
    let klok, speelt = false, zichtbaar = true;
    const speel = aan => {
      speelt = aan; clearInterval(klok);
      if (aan) klok = setInterval(() => { if (zichtbaar && !document.hidden) naar(doel + 1); }, 4000);
      el.classList.toggle('stil', !aan);
      pauze.setAttribute('aria-label', aan ? 'Pauzeer de foto\'s' : 'Laat de foto\'s automatisch schuiven');
    };
    new IntersectionObserver(([x]) => { zichtbaar = x.isIntersecting; }, { threshold: 0.3 }).observe(el);
    pauze.addEventListener('click', () => speel(!speelt));
    const zelf = i => { speel(false); naar(i); };
    ['pointerdown', 'keydown'].forEach(s => lijst.addEventListener(s, () => speel(false), { passive: true }));
    lijst.addEventListener('wheel', e => { if (e.deltaX) speel(false); }, { passive: true });
    speel(!rustig.matches);

    el.querySelector('.links').addEventListener('click', () => zelf(doel - 1));
    el.querySelector('.rechts').addEventListener('click', () => zelf(doel + 1));
    bollen.forEach((k, i) => k.addEventListener('click', () => zelf(i)));
    let rust;
    lijst.addEventListener('scroll', () => { toon(); clearTimeout(rust); rust = setTimeout(() => { doel = nu(); }, 150); }, { passive: true });
    $$('.pijl, .bollen', el).forEach(x => { x.hidden = false; });
    toon();
  });
  $$('[data-rij]').forEach(el => {
    const lijst = el.querySelector('ul'), links = el.querySelector('.links'), rechts = el.querySelector('.rechts');
    const stap = () => { const k = lijst.children, b = k[1].offsetLeft - k[0].offsetLeft; return Math.max(1, Math.floor(lijst.clientWidth / b)) * b; };
    const toon = () => { links.disabled = lijst.scrollLeft < 5; rechts.disabled = lijst.scrollLeft > lijst.scrollWidth - lijst.clientWidth - 5; };
    links.addEventListener('click', () => schuif(lijst, lijst.scrollLeft - stap()));
    rechts.addEventListener('click', () => schuif(lijst, lijst.scrollLeft + stap()));
    lijst.addEventListener('scroll', toon, { passive: true });
    links.hidden = rechts.hidden = false;
    toon();
  });

  /* lange beoordelingen inkorten */
  $$('.rij .review').forEach(li => {
    const tekst = li.querySelector('.verhaal');
    tekst.classList.add('kort');
    if (tekst.scrollHeight <= tekst.clientHeight + 4) { tekst.classList.remove('kort'); return; }
    const knop = Object.assign(document.createElement('button'), { type: 'button', className: 'lees', textContent: 'Lees meer' });
    knop.setAttribute('aria-expanded', false);
    knop.addEventListener('click', () => { const kort = tekst.classList.toggle('kort'); knop.textContent = kort ? 'Lees meer' : 'Lees minder'; knop.setAttribute('aria-expanded', !kort); });
    li.append(knop);
  });

  /* YouTube pas laden na een klik */
  $$('[data-film] button').forEach(knop => {
    knop.hidden = false;
    knop.addEventListener('click', () => {
      const vak = knop.parentElement, f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${vak.dataset.film}?autoplay=1&rel=0`;
      f.title = vak.dataset.titel; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin';
      vak.replaceChildren(f); f.focus();
    });
  });

  /* Google Maps ook pas laden na een klik */
  $$('[data-kaart] button').forEach(knop => {
    knop.hidden = false;
    knop.addEventListener('click', () => {
      const vak = knop.closest('[data-kaart]'), f = document.createElement('iframe');
      f.src = vak.dataset.kaart; f.title = 'Kaart van Google Maps met Gitaarlessen Serge'; f.allowFullscreen = true;
      vak.replaceChildren(f); f.focus();
    });
  });

  /* telkens negen berichtjes meer tonen */
  const meer = document.querySelector('[data-meer]');
  if (meer) {
    meer.hidden = false;
    meer.addEventListener('click', () => {
      const rest = $$('.bubbels li[hidden]');
      const nieuw = rest.length <= 11 ? rest : rest.slice(0, 9); // geen los restje achterlaten
      nieuw.forEach(li => { li.hidden = false; });
      if (nieuw.length === rest.length) { meer.hidden = true; nieuw[0].tabIndex = -1; nieuw[0].focus({ preventScroll: true }); }
    });
  }

  /* actuele Google-beoordelingen, als er een sleutel is ingesteld */
  const live = document.getElementById('google-live');
  if (live) (async () => {
    try {
      const antw = await fetch('live.php');
      if (!antw.ok) return;
      const g = await antw.json();
      if (!g.score) return;
      document.querySelector('[data-score]').textContent = g.score.toLocaleString('nl-BE', { minimumFractionDigits: 1 });
      document.querySelector('[data-aantal]').textContent = g.aantal;
      const el = (tag, eig = {}, ...kind) => { const e = Object.assign(document.createElement(tag), eig); e.append(...kind); return e; };
      const veilig = u => /^https:\/\//.test(u) ? u : '#';
      live.querySelector('.live').append(...g.reviews.map(r => el('blockquote', { className: 'review' },
        el('footer', {},
          el('img', { src: veilig(r.foto), alt: '', width: 44, height: 44, referrerPolicy: 'no-referrer' }),
          el('div', {}, el('a', { href: veilig(r.profiel), rel: 'noopener', textContent: r.naam }), el('span', { textContent: `${r.sterren} van 5 sterren, ${r.wanneer}` }))),
        el('p', { textContent: r.tekst }),
        el('p', {}, el('a', { href: veilig(r.link), rel: 'noopener', textContent: 'Bekijk op Google Maps' })))));
      live.hidden = !g.reviews.length;
    } catch { /* geen verbinding: de vaste getuigenissen volstaan */ }
  })();

  /* contactformulier versturen zonder de pagina te verlaten */
  const form = document.getElementById('contactformulier');
  form?.addEventListener('submit', async e => {
    e.preventDefault();
    const melding = form.querySelector('.melding'), knop = form.querySelector('button');
    const zeg = (t, fout) => { melding.textContent = t; melding.classList.toggle('fout', fout); };
    knop.disabled = true; zeg('Even geduld, je bericht vertrekt…', false);
    try {
      const gegevens = new FormData(form);
      gegevens.set('seconden', Math.floor(performance.now() / 1000)); // tegen spamrobots, zie verstuur.php
      const antw = await fetch(form.action, { method: 'POST', body: gegevens, headers: { Accept: 'application/json' } });
      const uit = await antw.json();
      zeg(uit.bericht, !uit.ok);
      if (uit.ok) form.reset();
    } catch {
      zeg('Je bericht is niet verstuurd. Bel mij gerust op 0497 812 440 of mail naar deldycke.serge@gmail.com.', true);
    }
    knop.disabled = false;
  });
}
