<?php
// Verstuurt het contactformulier per e-mail. Werkt op gewone PHP-hosting, zoals bij Antagonist.
declare(strict_types=1);

const NAAR = 'deldycke.serge@gmail.com';
// Moet een adres op het eigen domein zijn, anders belandt de mail in de spam.
const VAN = 'website@gitaarlessenkortrijk.be';

function antwoord(int $code, bool $ok, string $bericht): never
{
    http_response_code($code);
    if (str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json')) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'bericht' => $bericht], JSON_UNESCAPED_UNICODE);
    } else {
        header('Content-Type: text/html; charset=utf-8');
        echo '<!DOCTYPE html><html lang="nl-BE"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Contact</title><link rel="stylesheet" href="../assets/stijl.css"><section class="kop veld hoog"><p class="lead">'
            . htmlspecialchars($bericht) . '</p><p class="acties"><a class="knop" href="./">Terug</a></p></section></html>';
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

$naam = $regel($veld('naam', 100));
$email = $regel($veld('email', 150));
$telefoon = $regel($veld('telefoon', 40));
$bericht = $veld('bericht', 4000);

if ($naam === '' || $bericht === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    antwoord(422, false, 'Vul je naam, een geldig e-mailadres en een bericht in, dan kan ik je antwoorden.');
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
