<?php
// Zajedničke funkcije. Privatni podaci su datoteke koje počinju s "exit", pa se ni bez .htaccessa ne mogu pročitati.
const PRIVATNO = __DIR__;
const SADRZAJ = __DIR__ . '/../sadrzaj';
const ZASTITA = "<?php exit; ?>\n";

function pisi_datoteku(string $put, string $tekst): bool {
    $tmp = $put . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (@file_put_contents($tmp, $tekst, LOCK_EX) !== strlen($tekst)) { @unlink($tmp); return false; }
    @chmod($tmp, 0644);
    return @rename($tmp, $put) || (@unlink($tmp) && false);
}
function citaj(string $ime): ?array {
    $s = @file_get_contents(PRIVATNO . "/$ime.php");
    $d = $s === false || strpos($s, ZASTITA) !== 0 ? null : json_decode(substr($s, strlen(ZASTITA)), true);
    return is_array($d) ? $d : null;
}
function pisi(string $ime, array $d): bool {
    return pisi_datoteku(PRIVATNO . "/$ime.php", ZASTITA . json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
}
