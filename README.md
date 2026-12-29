# Gitaarlessen Serge

De website van [Gitaarlessen Serge](https://www.gitaarlessenkortrijk.be). Gewone HTML, CSS en een beetje JavaScript: geen WordPress, geen databank, geen updates.

## Iets aanpassen

| Wat | Waar |
| --- | --- |
| Tekst van een pagina | `bron/paginas/` |
| Prijzen, lesduur, telefoon, adres | `bron/site.json` |
| Getuigenissen en Google-score | `bron/data/getuigenissen.json` |
| Kleuren en vormgeving | `assets/stijl.css` |
| Foto's in de slider bovenaan | `bron/paginas/home.html`, foto's in `assets/img/` |
| Adres waar het formulier naartoe mailt | `contact/verstuur.php` |

Daarna bouw je de pagina's opnieuw (vereist [Node.js](https://nodejs.org), verder niets):

    node bron/build.mjs

Pas `index.html` en de andere gebouwde pagina's niet rechtstreeks aan: die worden bij het bouwen overschreven. Telefoonnummer en e-mailadres staan ook in `contact/verstuur.php` en in de foutmelding in `assets/site.js`.

Lokaal bekijken: `php -S localhost:8000` en open http://localhost:8000.

## Online zetten bij Antagonist

1. Maak in DirectAdmin een back-up van de WordPress-site (bestanden en databank) via Geavanceerde functies, Backups exporteren.
2. Zet de nieuwe site in een eigen map `nieuwe_site` naast `public_html`, dus in `domains/gitaarlessenkortrijk.be/`. Laat `bron/`, `.git/`, `.nojekyll` en `README.md` weg en vergeet het verborgen bestand `.htaccess` niet.
3. Schakel om: hernoem `public_html` naar `wordpress_bewaard` en daarna `nieuwe_site` naar `public_html`. Verwijder de WordPress-databank niet.
4. Stuur een testbericht via het formulier (afzender `wordpress@gitaarlessenkortrijk.be`) en kijk ook in de map met spam. Komt er niets aan, maak dat adres dan aan bij Antagonist en test opnieuw.

Terug naar WordPress: hernoem `public_html` naar `nieuwe_site` en `wordpress_bewaard` naar `public_html`.

Blijft de nieuwe site definitief staan, zet de doorverwijzingen in `.htaccess` dan van 302 op 301.

`.htaccess` stuurt de oude WordPress-adressen (zoals `/home/info/`) door naar de nieuwe pagina's.

## Actuele Google-beoordelingen (optioneel)

De getuigenissenpagina kan de actuele score, het aantal en vijf beoordelingen rechtstreeks van Google tonen. Meer dan vijf geeft Google niet vrij. Zonder sleutel blijft dat blok verborgen.

1. Maak een project in de [Google Cloud Console](https://console.cloud.google.com), koppel een betaalrekening en zet **Places API (New)** aan.
2. Maak een API-sleutel die alleen voor Places API (New) geldt en beperk ze tot het IP-adres van de webserver.
3. Zet bij de quota een daglimiet van 30 aanvragen, zo blijf je onder de gratis 1000 per maand.
4. Maak op de server `public_html/getuigenissen/sleutel.php` met als inhoud `<?php return 'JOUW-SLEUTEL';`. Zet dat bestand nooit in git, want deze repo is openbaar.

## Vindbaarheid bij de overstap

1. Controleer vooraf of je in [Google Search Console](https://search.google.com/search-console) bij het domein kan. Bevestig het eigendom via DNS, want een bevestiging via WordPress kan verdwijnen.
2. Dien na de overstap `https://www.gitaarlessenkortrijk.be/sitemap.xml` in.
3. Doe hetzelfde in [Bing Webmaster Tools](https://www.bing.com/webmasters).
4. Laat de doorverwijzingen in `.htaccess` staan, minstens een jaar.
