<?php
// Verstuurt het contactformulier per e-mail. Werkt op gewone PHP-hosting, zoals bij Antagonist.
declare(strict_types=1);

const NAAR = 'deldycke.serge@gmail.com';
// Zelfde afzender als op de vorige site. Moet op het eigen domein zijn, anders belandt de mail in de spam.
const VAN = 'wordpress@gitaarlessenkortrijk.be';

// Rem op spam: zoveel berichten per uur, per bezoeker en in totaal.
const MAX_PER_BEZOEKER = 5;
const MAX_TOTAAL = 30;

// Telt de berichten van het laatste uur. Bewaart geen IP-adressen, enkel een code, en die hoogstens een uur
// (tot het volgende bericht). Lukt het bijhouden niet, dan gaat het bericht gewoon door.
function teVeel(): bool
{
    $bestand = @fopen(sys_get_temp_dir() . '/gitaarlessen-formulier-' . md5(__FILE__) . '.json', 'c+');
    if (!$bestand || !flock($bestand, LOCK_EX)) {
        return false;
    }
    $staat = json_decode((string) stream_get_contents($bestand), true);
    $zout = is_string($staat['zout'] ?? null) ? $staat['zout'] : bin2hex(random_bytes(16));
    $lijst = array_values(array_filter(
        is_array($staat['lijst'] ?? null) ? $staat['lijst'] : [],
        static fn ($r): bool => is_array($r) && ($r[0] ?? 0) > time() - 3600
    ));
    $wie = hash_hmac('sha256', $_SERVER['REMOTE_ADDR'] ?? '', $zout);
    $vanDeze = count(array_filter($lijst, static fn (array $r): bool => ($r[1] ?? '') === $wie));
    $vol = $vanDeze >= MAX_PER_BEZOEKER || count($lijst) >= MAX_TOTAAL;
    if (!$vol) {
        $lijst[] = [time(), $wie];
    }
    ftruncate($bestand, 0);
    rewind($bestand);
    fwrite($bestand, (string) json_encode(['zout' => $zout, 'lijst' => $lijst]));
    fclose($bestand);
    return $vol;
}

function antwoord(int $code, bool $ok, string $bericht): void
{
    http_response_code($code);
    if (strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'bericht' => $bericht], JSON_UNESCAPED_UNICODE);
    } else {
        header('Content-Type: text/html; charset=utf-8');
        echo '<!DOCTYPE html><html lang="nl-BE"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Contact</title><link rel="stylesheet" href="../assets/stijl.css"><section class="binnen midden"><p>'
            . htmlspecialchars($bericht) . '</p><p><a class="knop" href="./">Terug</a></p></section></html>';
    }
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Location: ./', true, 303);
    exit;
}

$veld = static function (string $naam, int $max): string {
    $w = $_POST[$naam] ?? '';
    return is_string($w) && mb_check_encoding($w, 'UTF-8') ? mb_substr(trim($w), 0, $max) : '';
};
$regel = static fn (string $s): string => trim(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $s) ?? '');

$bedankt = 'Merci voor je bericht! Ik neem zo snel mogelijk contact met je op.';

// Verborgen veld dat alleen spamrobots invullen.
if ($veld('website', 200) !== '') {
    antwoord(200, true, $bedankt);
}

// Een formulier dat vanaf een andere website verstuurd wordt, is nooit van een echte bezoeker.
$herkomst = parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST);
if (is_string($herkomst) && strcasecmp($herkomst, (string) parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST)) !== 0) {
    antwoord(403, false, 'Je bericht is niet verstuurd. Mail mij gerust op ' . NAAR . '.');
}

// De pagina vult zelf in hoeveel seconden ze al openstaat. Robots slaan dat over of zijn onmenselijk snel.
if ((int) $veld('seconden', 10) < 3) {
    antwoord(422, false, 'Dat ging wel heel snel. Wacht even en probeer opnieuw, of mail mij op ' . NAAR . '.');
}

$naam = $regel($veld('naam', 100));
$email = $regel($veld('email', 150));
$telefoon = $regel($veld('telefoon', 40));
$bericht = $veld('bericht', 4000);

if ($naam === '' || $bericht === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    antwoord(422, false, 'Vul je naam, een geldig e-mailadres en een bericht in, dan kan ik je antwoorden.');
}

// Reclame herken je aan de links. Een of twee, bijvoorbeeld naar een liedje, mag wel.
$links = static fn (string $s): int => (int) preg_match_all('~https?://(?:www\.)?|www\.|\[url|<a\s~i', $s);
if ($links($naam) > 0 || $links($bericht) > 2) {
    antwoord(422, false, 'Er staan te veel links in je bericht. Haal ze weg en probeer opnieuw, of mail mij op ' . NAAR . '.');
}

if (teVeel()) {
    antwoord(429, false, 'Er zijn net veel berichten verstuurd. Probeer het straks opnieuw of mail mij op ' . NAAR . '.');
}

$tekst = "Naam: $naam\r\nE-mail: $email\r\nTelefoon: " . ($telefoon ?: '-') . "\r\n\r\n"
    . preg_replace('/\R/u', "\r\n", $bericht) . "\r\n";

$gelukt = mail(
    NAAR,
    mb_encode_mimeheader("Bericht via de website van $naam", 'UTF-8', 'B'),
    chunk_split(base64_encode($tekst)),
    [
        'From' => 'Gitaarlessen Serge <' . VAN . '>',
        'Reply-To' => $email,
        'MIME-Version' => '1.0',
        'Content-Type' => 'text/plain; charset=UTF-8',
        'Content-Transfer-Encoding' => 'base64',
    ],
    '-f' . VAN
);

$gelukt
    ? antwoord(200, true, $bedankt)
    : antwoord(500, false, 'Je bericht is niet verstuurd. Bel mij gerust op 0497 812 440 of mail naar ' . NAAR . '.');
