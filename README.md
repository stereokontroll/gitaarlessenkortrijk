# Gitaarlessen Serge

De website van [Gitaarlessen Serge](https://www.gitaarlessenkortrijk.be). Gewone HTML, CSS en een beetje JavaScript: geen WordPress, geen databank, geen updates.

## Iets aanpassen

| Wat | Waar |
| --- | --- |
| Tekst van een pagina | `bron/paginas/` |
| Prijzen, lesduur, telefoon, adres | `bron/site.json` |
| Getuigenissen en Google-score | `bron/data/getuigenissen.json` |
| Kleuren en vormgeving | `assets/stijl.css` |
| Adres waar het formulier naartoe mailt | `contact/verstuur.php` |

Daarna bouw je de pagina's opnieuw (vereist [Node.js](https://nodejs.org), verder niets):

    node bron/build.mjs

Pas `index.html` en de andere gebouwde pagina's niet rechtstreeks aan: die worden bij het bouwen overschreven. Telefoonnummer en e-mailadres staan ook in `contact/verstuur.php` en in de foutmelding in `assets/site.js`.

Lokaal bekijken: `php -S localhost:8000` en open http://localhost:8000.

## Online zetten bij Antagonist

1. Maak eerst een back-up van de WordPress-site (bestanden en databank).
2. Zet de inhoud van deze map in `public_html`, zonder `bron/`, `.git/`, `.nojekyll` en `README.md`. Vergeet het verborgen bestand `.htaccess` niet, en laat het oude van WordPress niet staan.
3. Maak het adres `website@gitaarlessenkortrijk.be` aan (mailbox of forwarder). Het formulier verstuurt vanaf dat adres.
4. Stuur een testbericht via het formulier en kijk ook in de map met spam.

`.htaccess` stuurt de oude WordPress-adressen (zoals `/home/info/`) door naar de nieuwe pagina's.
