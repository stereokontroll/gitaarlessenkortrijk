'use strict';
{
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const rustig = matchMedia('(prefers-reduced-motion: reduce)');

  /* menu op kleine schermen */
  const top = document.querySelector('.top'), menuknop = document.querySelector('.menuknop');
  const zetMenu = open => { top.classList.toggle('open', open); menuknop.setAttribute('aria-expanded', open); menuknop.textContent = open ? 'Sluit' : 'Menu'; };
  menuknop.addEventListener('click', () => zetMenu(!top.classList.contains('open')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && top.classList.contains('open')) { zetMenu(false); menuknop.focus(); } });

  /* de menubalk wordt lager zodra je scrolt; op gsm (zie stijl.css) verdwijnt hij bij omlaag scrollen
     en komt hij terug na een klein stukje omhoog */
  let keerpunt = scrollY;
  const zetBalk = () => {
    const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
    top.classList.toggle('compact', y > 24);
    if (y < 80 || top.classList.contains('open')) { top.classList.remove('weg'); keerpunt = y; return; }
    const weg = top.classList.contains('weg');
    if (weg ? y > keerpunt : y < keerpunt) keerpunt = y;
    else if (Math.abs(y - keerpunt) > 12) { top.classList.toggle('weg', !weg); keerpunt = y; }
  };
  addEventListener('scroll', zetBalk, { passive: true });
  zetBalk();

  /* akkoorden: fret per snaar van lage E naar hoge e (-1 = niet spelen), en welke vinger */
  const AKKOORDEN = {
    Em: { fret: [0, 2, 2, 0, 0, 0], vinger: [0, 2, 3, 0, 0, 0], uitleg: 'Mi klein. Twee vingers en je speelt al een akkoord: de middelvinger en de ringvinger naast elkaar.' },
    G: { fret: [3, 2, 0, 0, 0, 3], vinger: [2, 1, 0, 0, 0, 3], uitleg: 'Sol groot. Even strekken, maar alle zes de snaren mogen meeklinken.' },
    C: { fret: [-1, 3, 2, 0, 1, 0], vinger: [0, 3, 2, 0, 1, 0], uitleg: 'Do groot. Een trapje van drie vingers. De dikste snaar sla je over.' },
    D: { fret: [-1, -1, 0, 2, 3, 2], vinger: [0, 0, 0, 1, 3, 2], uitleg: 'Re groot. Een driehoekje op de dunste snaren. De twee dikste sla je over.' },
    Am: { fret: [-1, 0, 2, 2, 1, 0], vinger: [0, 0, 2, 3, 1, 0], uitleg: 'La klein. Staan je vingers goed, dan is de sprong naar C maar één vinger.' },
  };
  const OPEN = [82.41, 110, 146.83, 196, 246.94, 329.63];
  let akkoord = 'Em';

  /* geluid: een getokkelde snaar nabootsen (Karplus-Strong), alles in de browser */
  let audio, schoon, versterker;
  const startAudio = () => {
    if (!audio) {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      const uit = audio.createDynamicsCompressor(); uit.connect(audio.destination);
      schoon = audio.createGain(); schoon.gain.value = 0.55; schoon.connect(uit);
      const kast = audio.createBiquadFilter(); kast.type = 'lowpass'; kast.frequency.value = 3200;
      const volume = audio.createGain(); volume.gain.value = 0.16;
      const vervorm = audio.createWaveShaper(); vervorm.oversample = '4x';
      vervorm.curve = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 511.5 - 1) * 9));
      versterker = audio.createGain(); versterker.gain.value = 0.9;
      versterker.connect(vervorm); vervorm.connect(kast); kast.connect(volume); volume.connect(uit);
    }
    if (audio.state === 'suspended') audio.resume();
  };
  const buffers = new Map(), klinkt = [];
  const toon = f => {
    if (buffers.has(f)) return buffers.get(f);
    const sr = audio.sampleRate, n = Math.round(sr * 2.6), buf = audio.createBuffer(1, n, sr), d = buf.getChannelData(0);
    const p = sr / f - 0.5, N = Math.floor(p), rest = p - N;
    let vorig = 0;
    for (let i = 0; i <= N; i++) { vorig = 0.5 * vorig + 0.5 * (Math.random() * 2 - 1); d[i] = vorig; }
    for (let i = N + 2; i < n; i++) {
      const a = d[i - N] * (1 - rest) + d[i - N - 1] * rest, b = d[i - N - 1] * (1 - rest) + d[i - N - 2 < 0 ? 0 : i - N - 2] * rest;
      d[i] = 0.9975 * 0.5 * (a + b);
    }
    for (let i = 0; i < 2000; i++) d[n - 1 - i] *= i / 2000;
    buffers.set(f, buf); return buf;
  };
  const elektrisch = () => document.documentElement.dataset.gitaar === 'elektrisch';
  const klink = (snaar, na = 0) => {
    const fret = AKKOORDEN[akkoord].fret[snaar];
    if (fret < 0 || !audio) return;
    const bron = audio.createBufferSource(); bron.buffer = toon(OPEN[snaar] * 2 ** (fret / 12));
    const g = audio.createGain(), t = audio.currentTime + na;
    bron.connect(g); g.connect(elektrisch() ? versterker : schoon);
    klinkt[snaar]?.gain.setTargetAtTime(0, t, 0.02); klinkt[snaar] = g;
    bron.start(t);
  };

  /* snaren laten trillen */
  const snaren = [];
  $$('[data-snaar]').forEach(el => { const i = +el.dataset.snaar, x = 450 + (i - 2.5) * 38; snaren.push({ i, el, amp: 0, teken: u => `M${x} -10Q${x + u} 420 ${x} 850`, rust: `M${x} -10V850` }); });
  $$('[data-hals]').forEach(el => { const i = +el.dataset.hals, y = 300 - i * 52; snaren.push({ i, el, amp: 0, teken: u => `M70 ${y}Q1000 ${y + u} 2600 ${y}`, rust: `M0 ${y}H2600` }); });
  let bezig = 0;
  const beweeg = t => {
    let actief = false;
    for (const s of snaren) {
      if (!s.amp) continue;
      s.amp *= 0.955;
      if (s.amp < 0.4) { s.amp = 0; s.el.setAttribute('d', s.rust); continue; }
      s.el.setAttribute('d', s.teken(s.amp * Math.sin(t / (7 + (5 - s.i) * 1.4)))); actief = true;
    }
    bezig = actief ? requestAnimationFrame(beweeg) : 0;
  };
  const tril = (i, kracht = 26) => {
    if (rustig.matches || AKKOORDEN[akkoord].fret[i] < 0) return;
    for (const s of snaren) if (s.i === i) s.amp = kracht;
    if (!bezig) bezig = requestAnimationFrame(beweeg);
  };
  const slaAan = () => { startAudio(); for (let i = 0, n = 0; i < 6; i++) if (AKKOORDEN[akkoord].fret[i] >= 0) { const na = 0.045 * n++; klink(i, na); setTimeout(tril, na * 1000, i); } };

  /* over de snaren strijken: bewegen trilt, ingedrukt slepen klinkt */
  const gitaar = document.querySelector('.gitaar');
  if (gitaar) {
    let vorig = null, neer = false;
    const plek = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(gitaar.getScreenCTM().inverse()).x;
    gitaar.addEventListener('pointerdown', e => {
      startAudio(); neer = true; vorig = plek(e);
      const i = Math.round((vorig - 450) / 38 + 2.5);
      if (i >= 0 && i < 6) { klink(i); tril(i); }
    });
    gitaar.addEventListener('pointermove', e => {
      const x = plek(e);
      if (vorig !== null) for (let i = 0; i < 6; i++) { const s = 450 + (i - 2.5) * 38; if ((vorig - s) * (x - s) < 0) { tril(i, 18); if (neer) klink(i); } }
      vorig = x;
    });
    gitaar.addEventListener('pointerleave', () => { vorig = null; neer = false; });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { neer = false; });
  }
  $$('[data-raak]').forEach(el => el.addEventListener('click', () => { startAudio(); klink(+el.dataset.raak); tril(+el.dataset.raak); }));

  /* knoppen */
  const vingers = document.querySelector('[data-vingers]');
  const fretX = n => 70 + 3000 * (1 - 2 ** (-n / 12));
  const toonAkkoord = () => {
    const a = AKKOORDEN[akkoord];
    vingers.innerHTML = a.fret.map((f, i) => {
      const y = 300 - i * 52;
      if (f <= 0) return `<text class="los" x="29" y="${y + 9}">${f ? '×' : 'o'}</text>`;
      const x = fretX(f) * 0.6 + fretX(f - 1) * 0.4;
      return `<g class="vinger"><circle cx="${x}" cy="${y}" r="24"/><text x="${x}" y="${y + 10}">${a.vinger[i]}</text></g>`;
    }).join('');
    document.querySelector('[data-uitleg]').textContent = a.uitleg;
    $$('[data-akkoord]').forEach(k => k.setAttribute('aria-pressed', k.dataset.akkoord === akkoord));
  };
  if (vingers) toonAkkoord();
  $$('[data-speel]').forEach(el => { el.hidden = false; });
  $$('[data-akkoord]').forEach(k => k.addEventListener('click', () => { akkoord = k.dataset.akkoord; toonAkkoord(); slaAan(); }));
  $$('[data-aanslaan]').forEach(k => k.addEventListener('click', slaAan));
  $$('[data-kies]').forEach(k => k.addEventListener('click', () => {
    document.documentElement.dataset.gitaar = k.dataset.kies;
    $$('[data-kies]').forEach(x => x.setAttribute('aria-pressed', x === k));
    slaAan();
  }));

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
      live.querySelector('.live').append(...g.reviews.map(r => el('blockquote', {},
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
