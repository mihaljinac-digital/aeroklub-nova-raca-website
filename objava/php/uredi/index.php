<?php
// Uređivanje sadržaja stranice. Sadržaj je u sadrzaj/sadrzaj.json, prijašnje verzije u privatno/verzije.
declare(strict_types=1);
require __DIR__ . '/../privatno/lib.php';
date_default_timezone_set('Europe/Zagreb');
header("Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
header('Cache-Control: no-store'); header('X-Robots-Tag: noindex, nofollow'); header('X-Content-Type-Options: nosniff'); header('Referrer-Policy: same-origin');

$lokalno = in_array(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0], ['localhost', '127.0.0.1'], true);
$https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTPS'] ?? '') === '1' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
if (!$https && !$lokalno) { http_response_code(403); exit('Uređivanje radi samo preko https adrese.'); }
session_name('uredi');
session_set_cookie_params(['lifetime' => 0, 'path' => '/uredi/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
ini_set('session.use_strict_mode', '1'); session_start();

// vrsta polja: [natpis, vrsta, najveća duljina, obavezno]
const DIJELOVI = [
    'novosti' => ['S piste (novosti)', 'Najnovija novost je na stranici velika, ostale su sa strane. Redoslijed ide po datumu.', 'Dodaj novost', 60,
        ['naslov' => ['Naslov', 'red', 120, true], 'datum' => ['Datum', 'datum', 10, true], 'tekst' => ['Tekst', 'tekst', 1500, true], 'slika' => ['Slika (nije obavezna)', 'slika', 0, false]]],
    'galerija' => ['Galerija', 'Slike se na stranici slažu ovim redom. Najljepše izgleda 9 slika.', 'Dodaj sliku', 60,
        ['slika' => ['Slika', 'slika', 0, true], 'opis' => ['Što je na slici', 'red', 160, true]]],
    'clanovi' => ['Članovi', 'Uloga i sati letenja nisu obavezni. Ono što ostane prazno ne prikazuje se na stranici.', 'Dodaj člana', 150,
        ['ime' => ['Ime i prezime', 'red', 80, true], 'uloga' => ['Uloga', 'red', 80, false], 'sati' => ['Sati letenja', 'broj', 6, false]]],
    'linkovi' => ['Linkovi', 'Skupina je naslov iznad linkova, npr. Domaći ili Strani.', 'Dodaj link', 60,
        ['grupa' => ['Skupina', 'red', 30, true], 'naziv' => ['Naziv', 'red', 60, true], 'adresa' => ['Adresa (https://…)', 'adresa', 300, true]]],
    'pista' => ['Podaci o pisti', 'Tablica za pilote. Provjeri dvaput, piloti se oslanjaju na ove podatke.', 'Dodaj podatak', 30,
        ['naziv' => ['Naziv', 'red', 40, true], 'vrijednost' => ['Vrijednost', 'red', 120, true]]],
    'kontakt' => ['Kontakt', 'Telefon i e-mail za pozive i poruke.', null, 1,
        ['telefon' => ['Telefon', 'telefon', 30, true], 'email' => ['E-mail', 'email', 100, true], 'tekst' => ['Kratki tekst', 'tekst', 300, true]]],
    'uvod' => ['Naslovnica', 'Veliki natpis preko slike aviona. Kratak naslov izgleda najbolje.', null, 1,
        ['naslov' => ['Naslov', 'red', 40, true], 'tekst' => ['Tekst ispod naslova', 'tekst', 200, true]]],
];
const TABLICE = ['clanovi', 'linkovi', 'pista'];
const JSONF = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT;

function e($s): string { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function duljina(string $s): int { return (int) preg_match_all('/./su', $s); }
function idi(string $q = ''): void { header('Location: /uredi/' . $q, true, 303); exit; }
function poruka(string $t, bool $ok = true): void { $_SESSION['poruka'] = [$t, $ok]; }
function sadrzaj(): array { $d = json_decode((string) @file_get_contents(SADRZAJ . '/sadrzaj.json'), true); return is_array($d) ? $d : []; }

/** Najviše 8 krivih pokušaja u 15 minuta po adresi. */
function pokusaji(bool $novi, bool $brisi = false): int {
    $l = @fopen(PRIVATNO . '/pokusaji.lock', 'c'); if ($l) flock($l, LOCK_EX);
    $k = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? ''); $sve = citaj('pokusaji') ?? [];
    foreach ($sve as $i => $t) { $sve[$i] = array_values(array_filter($t, fn($x) => $x > time() - 900)); if (!$sve[$i]) unset($sve[$i]); }
    if ($novi) $sve[$k][] = time();
    if ($brisi) unset($sve[$k]);
    if ($novi || $brisi) pisi('pokusaji', $sve);
    if ($l) flock($l, LOCK_UN);
    return count($sve[$k] ?? []);
}

/** Sprema sadržaj, čuva zadnjih 20 verzija i briše slike koje više nitko ne koristi. */
function spremi(array $d): bool {
    $v = PRIVATNO . '/verzije'; if (!is_dir($v)) @mkdir($v, 0755);
    $staro = @file_get_contents(SADRZAJ . '/sadrzaj.json');
    if ($staro !== false && !pisi_datoteku($v . '/' . sprintf('%.4f', microtime(true)) . '.php', ZASTITA . $staro)) return false;
    if (!pisi_datoteku(SADRZAJ . '/sadrzaj.json', (string) json_encode($d, JSONF))) return false;
    $sve = glob($v . '/*.php') ?: []; sort($sve, SORT_NATURAL);
    foreach (array_splice($sve, 0, max(0, count($sve) - 20)) as $f) @unlink($f);
    $koristi = (string) file_get_contents(SADRZAJ . '/sadrzaj.json'); foreach ($sve as $f) $koristi .= file_get_contents($f);
    foreach (glob(SADRZAJ . '/slike/*.{webp,jpg}', GLOB_BRACE) ?: [] as $f) if (strpos($koristi, basename($f)) === false && filemtime($f) < time() - 3600) @unlink($f);
    return true;
}

/** Učitanu sliku iznova iscrta (time nestaju lokacija i ostali skriveni podaci) i smanji na najviše 1800 px. */
function primi_sliku(array $f): array {
    if ($f['error'] === UPLOAD_ERR_INI_SIZE || $f['error'] === UPLOAD_ERR_FORM_SIZE) throw new RuntimeException('Slika je prevelika.');
    if ($f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) throw new RuntimeException('Slika nije stigla do kraja. Pokušaj ponovno.');
    if (!function_exists('imagecreatefromstring')) throw new RuntimeException('Hosting ne podržava obradu slika (PHP GD).');
    $i = @getimagesize($f['tmp_name']);
    if (!$i || !in_array($i[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) throw new RuntimeException('Slika mora biti JPG, PNG ili WebP.');
    if ($i[0] * $i[1] > 26e6) throw new RuntimeException('Slika ima previše piksela. Smanji je pa pokušaj ponovno.');
    @ini_set('memory_limit', '256M');
    $s = @imagecreatefromstring((string) file_get_contents($f['tmp_name'])); if (!$s) throw new RuntimeException('Sliku nije moguće otvoriti.');
    $o = $i[2] === IMAGETYPE_JPEG && function_exists('exif_read_data') ? (int) ((@exif_read_data($f['tmp_name']) ?: [])['Orientation'] ?? 1) : 1;
    if (in_array($o, [3, 6, 8], true)) $s = imagerotate($s, [3 => 180, 6 => 270, 8 => 90][$o], 0);
    $w = imagesx($s); $h = imagesy($s); $k = min(1, 1800 / max($w, $h)); $nw = max(1, (int) round($w * $k)); $nh = max(1, (int) round($h * $k));
    $n = imagecreatetruecolor($nw, $nh); imagefill($n, 0, 0, (int) imagecolorallocate($n, 255, 255, 255));
    imagecopyresampled($n, $s, 0, 0, 0, 0, $nw, $nh, $w, $h);
    $webp = function_exists('imagewebp'); $ime = date('Ymd') . '-' . bin2hex(random_bytes(6)) . ($webp ? '.webp' : '.jpg'); $put = SADRZAJ . '/slike/' . $ime;
    if (!($webp ? @imagewebp($n, $put, 80) : @imagejpeg($n, $put, 82)) || !@filesize($put)) { @unlink($put); throw new RuntimeException('Sliku nije moguće spremiti. Možda na hostingu nema mjesta.'); }
    @chmod($put, 0644);
    return ['slika' => '/sadrzaj/slike/' . $ime, 'w' => $nw, 'h' => $nh];
}

/** Provjeri jedan redak. Vraća [podaci, greške]. */
function provjeri(array $polja, array $r, string $id): array {
    $d = []; $g = [];
    foreach ($polja as $k => [$natpis, $vrsta, $max, $treba]) {
        if ($vrsta === 'slika') {
            $f = $_FILES["slika_$id"] ?? null; $stara = (string) ($r['slika'] ?? '');
            if ($f && !is_array($f['error']) && $f['error'] !== UPLOAD_ERR_NO_FILE) { try { $d += primi_sliku($f); } catch (RuntimeException $x) { $g[] = $x->getMessage(); } }
            elseif (empty($r['makni']) && preg_match('#^/(photos|sadrzaj/slike)/[a-z0-9-]+\.(webp|jpg)$#D', $stara) && ($i = @getimagesize(__DIR__ . '/..' . $stara))) $d += ['slika' => $stara, 'w' => $i[0], 'h' => $i[1]];
            elseif ($treba) $g[] = 'Odaberi sliku.';
            continue;
        }
        $v = is_string($r[$k] ?? null) ? $r[$k] : ''; if (!preg_match('//u', $v)) $v = '';
        $v = trim((string) preg_replace('/[\x00-\x09\x0B-\x1F\x7F]/', '', $v)); if ($vrsta !== 'tekst') $v = str_replace("\n", ' ', $v);
        $d[$k] = $v;
        if ($v === '') { if ($treba) $g[] = "$natpis: upiši podatak."; continue; }
        if (duljina($v) > $max) $g[] = "$natpis: najviše $max znakova.";
        if ($vrsta === 'broj') { $v = $d[$k] = (string) preg_replace('/[ .](?=\d{3}(\D|$))/', '', $v); if (!preg_match('/^\d{1,5}$/D', $v)) $g[] = "$natpis: upiši cijeli broj, npr. 120."; }
        if ($vrsta === 'datum' && !(preg_match('/^(\d{4})-(\d\d)-(\d\d)$/D', $v, $m) && checkdate((int) $m[2], (int) $m[3], (int) $m[1]))) $g[] = 'Datum nije ispravan.';
        if ($vrsta === 'email' && !filter_var($v, FILTER_VALIDATE_EMAIL)) $g[] = 'E-mail nije ispravan.';
        if ($vrsta === 'telefon' && !preg_match('#^\+?[\d /()-]{6,}$#D', $v)) $g[] = 'Telefon smije imati samo brojke, razmake i +.';
        if ($vrsta === 'adresa' && !(preg_match('#^https?://#i', $v) && filter_var($v, FILTER_VALIDATE_URL))) $g[] = 'Adresa mora početi s https:// ili http://';
    }
    return [$d, $g];
}

$_SESSION['csrf'] = $_SESSION['csrf'] ?? bin2hex(random_bytes(24));
$korisnik = citaj('korisnik'); if (!is_string($korisnik['lozinka'] ?? null)) $korisnik = null; $unutra = $korisnik && ($_SESSION['uso'] ?? '') === hash('sha256', $korisnik['lozinka']) && time() - ($_SESSION['zadnje'] ?? 0) < 7200;
if ($unutra) $_SESSION['zadnje'] = time();
$dio = isset($_GET['dio']) && is_string($_GET['dio']) && isset(DIJELOVI[$_GET['dio']]) ? $_GET['dio'] : 'novosti';
$greske = []; $redci = null; $greskaPrijave = '';

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    if (!$_POST && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) { poruka('Slike su zajedno prevelike za jedan put. Spremi ih po jednu.', false); idi("?dio=$dio"); }
    if (!is_string($_POST['csrf'] ?? null) || !hash_equals($_SESSION['csrf'], $_POST['csrf'])) { poruka('Stranica je predugo stajala otvorena. Pokušaj ponovno.', false); idi("?dio=$dio"); }
    $radnja = $_POST['radnja'] ?? '';
    $uprijavi = function (array $k): void { session_regenerate_id(true); $_SESSION['uso'] = hash('sha256', $k['lozinka']); $_SESSION['zadnje'] = time(); $_SESSION['csrf'] = bin2hex(random_bytes(24)); pokusaji(false, true); };
    $loz = is_string($_POST['lozinka'] ?? null) ? $_POST['lozinka'] : '';
    if (!$unutra && in_array($radnja, ['prijava', 'prvi'], true)) {
        if (pokusaji(false) >= 8) $greskaPrijave = 'Previše pokušaja. Pričekaj 15 minuta.';
        elseif ($radnja === 'prijava' && $korisnik) { if (password_verify($loz, $korisnik['lozinka'])) { $uprijavi($korisnik); idi(); } pokusaji(true); $greskaPrijave = 'Lozinka nije točna.'; }
        elseif ($radnja === 'prvi' && !$korisnik) {
            $kod = (string) (citaj('kod')['kod'] ?? '');
            if ($kod === '' || !hash_equals($kod, strtoupper(trim(is_string($_POST['kod'] ?? null) ? $_POST['kod'] : '')))) { pokusaji(true); $greskaPrijave = 'Kod nije točan.'; }
            elseif (duljina($loz) < 10 || strlen($loz) > 72) $greskaPrijave = 'Lozinka mora imati od 10 do 72 znaka.';
            elseif ($loz !== ($_POST['lozinka2'] ?? '')) $greskaPrijave = 'Lozinke nisu iste.';
            elseif (!pisi('korisnik', $n = ['lozinka' => password_hash($loz, PASSWORD_BCRYPT)])) $greskaPrijave = 'Spremanje nije uspjelo. Mapa privatno nije dostupna za pisanje.';
            else { @unlink(PRIVATNO . '/kod.php'); $uprijavi($n); poruka('Lozinka je spremljena. Dobro došli!'); idi(); }
        }
    } elseif ($unutra && $radnja === 'odjava') { $_SESSION = []; session_destroy(); idi(); }
    elseif ($unutra && $radnja === 'vrati') {
        $sve = glob(PRIVATNO . '/verzije/*.php') ?: []; sort($sve, SORT_NATURAL); $zadnja = end($sve);
        $d = $zadnja ? json_decode(substr((string) file_get_contents($zadnja), strlen(ZASTITA)), true) : null;
        if (is_array($d) && pisi_datoteku(SADRZAJ . '/sadrzaj.json', (string) json_encode($d, JSONF))) { @unlink($zadnja); poruka('Zadnja promjena je poništena.'); } else poruka('Nema promjene za poništiti.', false);
        idi("?dio=$dio");
    } elseif ($unutra && $radnja === 'spremi') {
        [, , $dodaj, $najvise, $polja] = DIJELOVI[$dio]; $redci = []; $n = 0; $ulaz = is_array($_POST['r'] ?? null) ? $_POST['r'] : [];
        // Dugačak popis PHP može odrezati; oznaka na kraju obrasca dokazuje da je sve stiglo.
        if (($_POST['kraj'] ?? '') !== '1' || (!$dodaj && !$ulaz)) { poruka('Nije stiglo sve. Ništa nije promijenjeno.', false); idi("?dio=$dio"); }
        foreach ($ulaz as $id => $r) {
            if (!is_array($r)) continue; $n++;
            [$d, $g] = provjeri($polja, $r, preg_replace('/\W/', '', (string) $id)); $redci[] = $d; foreach ($g as $x) $greske[] = $dodaj ? "$n. stavka: $x" : $x;
        }
        if (count($redci) > $najvise) $greske[] = "Najviše stavki: $najvise.";
        if (!$greske) { $sve = sadrzaj(); $sve[$dio] = $dodaj ? $redci : $redci[0]; if (spremi($sve)) { poruka('Spremljeno. Promjena je već na stranici.'); idi("?dio=$dio"); } $greske[] = 'Spremanje nije uspjelo. Možda na hostingu nema mjesta.'; }
    } else idi();
}
$p = $_SESSION['poruka'] ?? null; unset($_SESSION['poruka']);

function polje(string $k, array $o, array $r, string $id): void {
    [$natpis, $vrsta, $max, $treba] = $o; $v = $r[$k] ?? ''; $n = e("r[$id][$k]"); $t = $treba ? ' required' : '';
    if ($vrsta === 'slika') {
        echo '<div class="polje slika"><span class="natpis">' . e($natpis) . '</span><img alt="" ' . ($v ? 'src="' . e($v) . '"' : 'hidden') . '><input type="hidden" name="' . $n . '" value="' . e($v) . '"><label class="gumb"><span>' . ($v ? 'Promijeni sliku' : 'Odaberi sliku') . '</span><input type="file" name="slika_' . e($id) . '" accept="image/*"></label>';
        if (!$treba && $v) echo '<label class="kvacica"><input type="checkbox" name="' . e("r[$id][makni]") . '" value="1"> Makni sliku</label>';
        echo '<span class="stanje" role="status"></span></div>'; return;
    }
    echo '<label class="polje ' . e($k) . '"><span class="natpis">' . e($natpis) . '</span>';
    if ($vrsta === 'tekst') echo '<textarea name="' . $n . '" rows="4" maxlength="' . $max . '"' . $t . '>' . e($v) . '</textarea>';
    else echo '<input type="' . ['red' => 'text', 'datum' => 'date', 'adresa' => 'url', 'telefon' => 'tel', 'email' => 'email', 'broj' => 'text" inputmode="numeric'][$vrsta] . '" name="' . $n . '" value="' . e($v) . '" maxlength="' . $max . '"' . $t . '>';
    echo '</label>';
}
function redak(array $polja, array $r, string $id, bool $lista): void {
    echo '<li class="stavka">'; foreach ($polja as $k => $o) polje($k, $o, $r, $id);
    if ($lista) echo '<div class="radnje"><button type="button" data-gore><span aria-hidden="true">↑</span><span class="opis"> Pomakni gore</span></button><button type="button" data-dolje><span aria-hidden="true">↓</span><span class="opis"> Pomakni dolje</span></button><button type="button" data-obrisi>Obriši</button></div>';
    echo '</li>';
}
$csrf = '<input type="hidden" name="csrf" value="' . e($_SESSION['csrf']) . '">';
?><!doctype html>
<html lang="hr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Uređivanje | Aeroklub Nova Rača</title><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="uredi.css"><script src="uredi.js" defer></script></head><body>
<header><strong>Aeroklub Nova Rača</strong><a href="/" target="_blank" rel="noopener">Otvori stranicu</a><?php if ($unutra) { ?><form method="post"><?= $csrf ?><button name="radnja" value="odjava">Odjava</button></form><?php } ?></header>
<?php if ($p) echo '<p class="poruka ' . ($p[1] ? 'dobro' : 'lose') . '" role="status">' . e($p[0]) . '</p>'; ?>
<?php if (!$unutra) { ?>
<main class="prijava"><h1><?= $korisnik ? 'Prijava' : 'Prvo postavljanje' ?></h1>
<?php if ($greskaPrijave) echo '<p class="poruka lose" role="alert">' . e($greskaPrijave) . '</p>'; ?>
<form method="post"><?= $csrf ?><input type="hidden" name="radnja" value="<?= $korisnik ? 'prijava' : 'prvi' ?>">
<?php if (!$korisnik) { ?><label class="polje"><span class="natpis">Kod za postavljanje</span><input name="kod" autocomplete="off" required></label><?php } ?>
<label class="polje"><span class="natpis"><?= $korisnik ? 'Lozinka' : 'Nova lozinka (najmanje 10 znakova)' ?></span><input type="password" name="lozinka" autocomplete="<?= $korisnik ? 'current' : 'new' ?>-password" required></label>
<?php if (!$korisnik) { ?><label class="polje"><span class="natpis">Ponovi lozinku</span><input type="password" name="lozinka2" autocomplete="new-password" required></label><?php } ?>
<button class="glavni"><?= $korisnik ? 'Prijavi se' : 'Spremi lozinku' ?></button></form></main>
<?php } else { [$ime, $opis, $dodaj, , $polja] = DIJELOVI[$dio]; $sad = sadrzaj()[$dio] ?? []; $prikaz = $redci ?? ($dodaj ? $sad : [$sad]); ?>
<nav aria-label="Dijelovi stranice"><?php foreach (DIJELOVI as $k => $x) echo '<a href="?dio=' . $k . '"' . ($k === $dio ? ' aria-current="page"' : '') . '>' . e($x[0]) . '</a>'; ?></nav>
<main><h1><?= e($ime) ?></h1><p><?= e($opis) ?></p>
<?php if (in_array($dio, ['novosti', 'galerija'], true) && !function_exists('imagecreatefromstring')) echo '<p class="poruka lose">Hosting trenutačno ne može obraditi slike (nedostaje PHP GD). Javite se osobi koja održava stranicu.</p>'; ?>
<?php if ($greske) { echo '<div class="poruka lose" role="alert"><strong>Još nije spremljeno:</strong><ul>'; foreach ($greske as $x) echo '<li>' . e($x) . '</li>'; echo '</ul></div>'; } ?>
<form method="post" enctype="multipart/form-data" id="obrazac" action="?dio=<?= $dio ?>"<?= $greske ? ' data-promjena' : '' ?>><?= $csrf ?>
<?php if ($dodaj) echo '<button type="button" id="dodaj">' . e($dodaj) . '</button>'; ?>
<?php if ($t = in_array($dio, TABLICE, true)) { echo '<div class="zaglavlje ' . $dio . '" aria-hidden="true">'; foreach ($polja as $o) echo '<span>' . e($o[0]) . '</span>'; echo '</div>'; } ?>
<ol id="popis"<?= $t ? ' class="tablica ' . $dio . '"' : '' ?>><?php foreach (array_values($prikaz) as $i => $r) redak($polja, $r, (string) $i, (bool) $dodaj); ?></ol>
<input type="hidden" name="kraj" value="1"><div class="dno"><button class="glavni" name="radnja" value="spremi">Spremi</button><span id="stanje" role="status"></span></div></form>
<form method="post" action="?dio=<?= $dio ?>" class="vrati"><?= $csrf ?><button name="radnja" value="vrati">Poništi zadnju spremljenu promjenu</button></form>
<?php if ($dodaj) { echo '<template id="novi">'; redak($polja, $dio === 'novosti' ? ['datum' => date('Y-m-d')] : [], 'NOVI', true); echo '</template>'; } ?>
</main><?php } ?></body></html>
