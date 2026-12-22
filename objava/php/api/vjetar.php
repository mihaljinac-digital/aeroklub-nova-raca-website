<?php
// Trenutni vjetar s postaje INOVAR35. Ključ je u privatno/postavke.php. Postaju pitamo najviše jednom u minuti.
declare(strict_types=1);
require __DIR__ . '/../privatno/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function broj($v): ?float { return is_int($v) || is_float($v) ? (float) $v : null; }
function cvorovi($v): ?int { $b = broj($v); return $b === null ? null : (int) round($b / 1.852); }
function postaja(string $kljuc): array {
    $url = 'https://api.weather.com/v2/pws/observations/current?stationId=INOVAR35&format=json&units=m&numericPrecision=decimal&apiKey=' . rawurlencode($kljuc);
    if (function_exists('curl_init')) {
        $c = curl_init($url); curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6, CURLOPT_ENCODING => '']);
        $t = curl_exec($c); if (curl_getinfo($c, CURLINFO_HTTP_CODE) !== 200) $t = false;
    } else $t = @file_get_contents($url, false, stream_context_create(['http' => ['timeout' => 6]]));
    return tumaci(is_string($t) ? json_decode($t, true) : null, time());
}
function tumaci($d, int $sada): array {
    $o = $d['observations'][0] ?? null; $m = $o['metric'] ?? null;
    if (!is_array($m)) return ['ok' => false];
    $v = cvorovi($m['windSpeed'] ?? null); $dir = broj($o['winddir'] ?? null); $t = strtotime((string) ($o['obsTimeUtc'] ?? ''));
    if ($v === null || ($dir === null && $v > 0) || !$t || $sada - $t > 1800) return ['ok' => false];
    return ['ok' => true, 'dir' => $dir, 'kt' => $v, 'gust' => cvorovi($m['windGust'] ?? null), 'temp' => broj($m['temp'] ?? null), 'time' => gmdate('Y-m-d\TH:i:s\Z', $t)];
}
if (defined('PROBA')) return;

$c = citaj('vjetar');
if (!$c || time() - $c['u'] > 60) {
    $l = @fopen(PRIVATNO . '/vjetar.lock', 'c');
    if ($l && flock($l, LOCK_EX | ($c ? LOCK_NB : 0))) {
        $svjez = citaj('vjetar');
        if ($svjez && time() - $svjez['u'] <= 60) $c = $svjez;
        else { $k = (string) (citaj('postavke')['WU_API_KEY'] ?? ''); $c = ['u' => time(), 'd' => $k === '' ? ['ok' => false] : postaja($k)]; pisi('vjetar', $c); }
        flock($l, LOCK_UN);
    }
}
$d = $c['d'] ?? ['ok' => false];
if (!empty($d['ok']) && time() - strtotime($d['time']) > 1800) $d = ['ok' => false];
echo json_encode($d);
