<?php
// Haalt de actuele Google-score en vijf beoordelingen op. Zonder sleutel gebeurt er niets en
// toont de pagina gewoon de vaste getuigenissen. Google laat niet toe deze gegevens te bewaren.
declare(strict_types=1);

const PLAATS = 'ChIJs5kARFM7w0cRXu654xym9to';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$sleutel = is_file(__DIR__ . '/sleutel.php') ? require __DIR__ . '/sleutel.php' : '';
if (!is_string($sleutel) || $sleutel === '') {
    echo '{}';
    exit;
}

$adres = getenv('PLACES_TEST_URL') ?: 'https://places.googleapis.com/v1/places/';
$ch = curl_init($adres . PLAATS . '?languageCode=nl');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 6,
    CURLOPT_HTTPHEADER => ["X-Goog-Api-Key: $sleutel", 'X-Goog-FieldMask: rating,userRatingCount,reviews'],
]);
$ruw = curl_exec($ch);
$data = curl_getinfo($ch, CURLINFO_RESPONSE_CODE) === 200 ? json_decode((string) $ruw, true) : null;
if (!is_array($data) || !isset($data['rating'])) {
    http_response_code(502);
    echo '{}';
    exit;
}

$reviews = array_map(static fn (array $r): array => [
    'naam' => $r['authorAttribution']['displayName'] ?? '',
    'profiel' => $r['authorAttribution']['uri'] ?? '',
    'foto' => $r['authorAttribution']['photoUri'] ?? '',
    'link' => $r['googleMapsUri'] ?? '',
    'wanneer' => $r['relativePublishTimeDescription'] ?? '',
    'sterren' => $r['rating'] ?? 0,
    'tekst' => $r['originalText']['text'] ?? $r['text']['text'] ?? '',
], $data['reviews'] ?? []);

echo json_encode(['score' => $data['rating'], 'aantal' => $data['userRatingCount'] ?? 0, 'reviews' => $reviews], JSON_UNESCAPED_UNICODE);
