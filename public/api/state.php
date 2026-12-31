<?php
declare(strict_types=1);

require_once __DIR__ . '/store/load-owner-config.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$storeDir = __DIR__ . '/store';
$dataFile = $storeDir . '/dineease-state.json';
$lockFile = $storeDir . '/dineease-state.lock';
$rateFile = $storeDir . '/rate-limit.json';
$legacyFile = __DIR__ . '/data/dineease.json';
$maxBytes = 1500000;
$guestLimit = 12;
$guestWindow = 600;
$pinLimit = 5;
$pinWindow = 900;
$lookupLimit = 20;
$lookupWindow = 600;

if (!is_dir($storeDir) && !mkdir($storeDir, 0755, true) && !is_dir($storeDir)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Could not create store directory']);
    exit;
}

function dineease_read(string $dataFile): ?array
{
    if (!is_file($dataFile)) {
        return null;
    }
    $raw = file_get_contents($dataFile);
    if ($raw === false || $raw === '') {
        return null;
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : null;
}

function dineease_valid_state($state): bool
{
    return is_array($state)
        && isset($state['venues'], $state['reservations'], $state['waitlist'])
        && is_array($state['venues'])
        && is_array($state['reservations'])
        && is_array($state['waitlist']);
}

function dineease_guest_timestamp(array $entry, string $collection): ?int
{
    $zone = new DateTimeZone('America/Chicago');
    try {
        if ($collection === 'reservations') {
            $date = $entry['date'] ?? null;
            $time = $entry['time'] ?? null;
            if (!is_string($date) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})\z/', $date, $d)
                || !checkdate((int) $d[2], (int) $d[3], (int) $d[1])) {
                return null;
            }
            if ($time === null || $time === '') {
                // If no time was recorded, retain the reservation until the end of that day.
                $hour = 23;
                $minute = 59;
                $second = 59;
            } else {
                if (!is_string($time) || !preg_match('/^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([AaPp][Mm]))?\z/', trim($time), $t)) {
                    return null;
                }
                $hour = (int) $t[1];
                $minute = (int) $t[2];
                $second = isset($t[3]) && $t[3] !== '' ? (int) $t[3] : 0;
                if (!empty($t[4])) {
                    if ($hour < 1 || $hour > 12) {
                        return null;
                    }
                    $hour = ($hour % 12) + (strtoupper($t[4]) === 'PM' ? 12 : 0);
                }
                if ($hour > 23 || $minute > 59 || $second > 59) {
                    return null;
                }
            }
            $value = sprintf('%s %02d:%02d:%02d', $date, $hour, $minute, $second);
            return (new DateTimeImmutable($value, $zone))->getTimestamp();
        }

        $joined = $entry['joinedAt'] ?? null;
        if (!is_string($joined)
            || !preg_match('/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?\z/', $joined, $j)
            || !checkdate((int) $j[2], (int) $j[3], (int) $j[1])
            || (int) $j[4] > 23 || (int) $j[5] > 59
            || (isset($j[6]) && $j[6] !== '' && (int) $j[6] > 59)) {
            return null;
        }
        return (new DateTimeImmutable($joined, $zone))->getTimestamp();
    } catch (Exception $e) {
        return null;
    }
}

function dineease_prune_guest_data(array $state, ?int $now = null): array
{
    if (!dineease_valid_state($state)) {
        return $state;
    }
    $cutoff = ($now ?? time()) - (90 * 24 * 60 * 60);
    foreach (array('reservations', 'waitlist') as $collection) {
        $kept = array();
        foreach ($state[$collection] as $key => $entry) {
            // Preserve entries with missing or unrecognized dates rather than guessing.
            $timestamp = is_array($entry) ? dineease_guest_timestamp($entry, $collection) : null;
            if ($timestamp !== null && $timestamp < $cutoff) {
                continue;
            }
            $kept[$key] = $entry;
        }
        if (count($kept) !== count($state[$collection])) {
            $state[$collection] = dineease_is_list($state[$collection]) ? array_values($kept) : $kept;
        }
    }
    return $state;
}

function dineease_write(string $dataFile, array $state): bool
{
    // Apply retention whenever the main application state is saved.
    // Leave rate-limit files, seed data, and existing backups untouched.
    if ($dataFile === __DIR__ . '/store/dineease-state.json') {
        $state = dineease_prune_guest_data($state);
    }
    $encoded = json_encode($state, JSON_UNESCAPED_SLASHES);
    if ($encoded === false) {
        return false;
    }
    $tmp = $dataFile . '.tmp';
    return file_put_contents($tmp, $encoded, LOCK_EX) !== false && rename($tmp, $dataFile);
}

function dineease_header(string $name): string
{
    $key = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
    return isset($_SERVER[$key]) ? trim((string) $_SERVER[$key]) : '';
}

function dineease_owner_ok(): bool
{
    global $OWNER_CODE;
    if (!dineease_owner_configured()) {
        return false;
    }
    $provided = dineease_header('X-Owner-Key');
    return $provided !== '' && hash_equals($OWNER_CODE, $provided);
}

function dineease_require_owner(): void
{
    if (!dineease_owner_configured()) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => dineease_owner_setup_error()]);
        exit;
    }
    if (!dineease_owner_ok()) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => 'Invalid owner code']);
        exit;
    }
}

function dineease_slugify(string $name): string
{
    $slug = strtolower(trim($name));
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug) ?? '';
    return trim($slug, '-') ?: 'new-venue';
}

function dineease_make_tables(int $tableCount): array
{
    $count = max(1, min(40, $tableCount > 0 ? $tableCount : 8));
    $tables = [];
    for ($i = 1; $i <= $count; $i += 1) {
        $section = $i <= (int) ceil($count * 0.6) ? 'Main Dining' : 'Bar & Lounge';
        $tables[] = [
            'id' => 'tbl_' . bin2hex(random_bytes(4)),
            'name' => ($section === 'Main Dining' ? 'M' : 'B') . $i,
            'seats' => $i % 3 === 0 ? 2 : 4,
            'section' => $section,
            'status' => 'available',
        ];
    }
    return $tables;
}

function dineease_host_pin_header(): string
{
    $pin = dineease_header('X-Host-Pin');
    if ($pin === '') {
        $pin = dineease_header('X-DineEase-Host-Pin');
    }
    return $pin;
}

function dineease_pin_matches(?array $state, string $pin, string $venueId): bool
{
    if ($venueId === '' || !preg_match('/^\d{4}$/', $pin) || $state === null) {
        return false;
    }
    foreach ($state['venues'] as $venue) {
        if (!is_array($venue) || (string) ($venue['id'] ?? '') !== $venueId) {
            continue;
        }
        $expected = (string) ($venue['hostPin'] ?? '');
        return preg_match('/^\d{4}$/', $expected) === 1 && hash_equals($expected, $pin);
    }
    return false;
}

function dineease_all_pins_match(?array $state, string $pin): bool
{
    if ($state === null || !preg_match('/^\d{4}$/', $pin)) {
        return false;
    }
    foreach ($state['venues'] as $venue) {
        if (!is_array($venue)) {
            continue;
        }
        $expected = (string) ($venue['hostPin'] ?? '');
        if (!preg_match('/^\d{4}$/', $expected) || !hash_equals($expected, $pin)) {
            return false;
        }
    }
    return true;
}

function dineease_host_state(array $state, string $venueId): array
{
    $venues = [];
    foreach ($state['venues'] as $venue) {
        if (!is_array($venue)) {
            continue;
        }
        if ((string) ($venue['id'] ?? '') !== $venueId) {
            $venue['pinSet'] = preg_match('/^\d{4}$/', (string) ($venue['hostPin'] ?? '')) === 1;
            unset($venue['hostPin'], $venue['defaultPinHint']);
        }
        $venues[] = $venue;
    }

    $reservations = [];
    foreach ($state['reservations'] as $reservation) {
        if (!is_array($reservation)) {
            continue;
        }
        if ((string) ($reservation['venueId'] ?? '') === $venueId) {
            $reservations[] = $reservation;
            continue;
        }
        $reservations[] = [
            'id' => (string) ($reservation['id'] ?? ''),
            'code' => '',
            'venueId' => (string) ($reservation['venueId'] ?? ''),
            'guestName' => '',
            'partySize' => (int) ($reservation['partySize'] ?? 0),
            'date' => (string) ($reservation['date'] ?? ''),
            'time' => (string) ($reservation['time'] ?? ''),
            'notes' => '',
            'phone' => '',
            'email' => '',
            'status' => (string) ($reservation['status'] ?? ''),
            'tableId' => $reservation['tableId'] ?? null,
            'createdAt' => (string) ($reservation['createdAt'] ?? ''),
        ];
    }

    $waitlist = [];
    foreach ($state['waitlist'] as $entry) {
        if (!is_array($entry)) {
            continue;
        }
        if ((string) ($entry['venueId'] ?? '') === $venueId) {
            $waitlist[] = $entry;
            continue;
        }
        $waitlist[] = [
            'id' => '',
            'venueId' => (string) ($entry['venueId'] ?? ''),
            'guestName' => '',
            'partySize' => (int) ($entry['partySize'] ?? 0),
            'phone' => '',
            'email' => '',
            'tags' => [],
            'notes' => '',
            'status' => (string) ($entry['status'] ?? ''),
            'joinedAt' => (string) ($entry['joinedAt'] ?? ''),
            'notifiedAt' => $entry['notifiedAt'] ?? null,
        ];
    }

    return [
        'version' => (int) ($state['version'] ?? 0),
        'venues' => $venues,
        'reservations' => $reservations,
        'waitlist' => $waitlist,
    ];
}

function dineease_merge_host_save(array $current, array $incoming, string $venueId): array
{
    $venues = [];
    $incomingVenue = null;
    foreach ($incoming['venues'] as $venue) {
        if (is_array($venue) && (string) ($venue['id'] ?? '') === $venueId) {
            $incomingVenue = $venue;
            break;
        }
    }
    foreach ($current['venues'] as $venue) {
        if (!is_array($venue)) {
            continue;
        }
        if ((string) ($venue['id'] ?? '') === $venueId && is_array($incomingVenue)) {
            $nextPin = (string) ($incomingVenue['hostPin'] ?? '');
            if (!preg_match('/^\d{4}$/', $nextPin)) {
                $incomingVenue['hostPin'] = (string) ($venue['hostPin'] ?? '');
            }
            if (isset($venue['featuredMenu']) && is_array($venue['featuredMenu'])) {
                $incomingVenue['featuredMenu'] = dineease_featured_menu($venue['featuredMenu']);
            } else {
                unset($incomingVenue['featuredMenu']);
            }
            $venues[] = $incomingVenue;
            continue;
        }
        $venues[] = $venue;
    }
    if ($incomingVenue !== null) {
        $known = false;
        foreach ($venues as $venue) {
            if (is_array($venue) && (string) ($venue['id'] ?? '') === $venueId) {
                $known = true;
                break;
            }
        }
        if (!$known) {
            $venues[] = $incomingVenue;
        }
    }

    $reservations = [];
    foreach ($current['reservations'] as $reservation) {
        if (is_array($reservation) && (string) ($reservation['venueId'] ?? '') !== $venueId) {
            $reservations[] = $reservation;
        }
    }
    foreach ($incoming['reservations'] as $reservation) {
        if (is_array($reservation) && (string) ($reservation['venueId'] ?? '') === $venueId) {
            $reservations[] = $reservation;
        }
    }

    $waitlist = [];
    foreach ($current['waitlist'] as $entry) {
        if (is_array($entry) && (string) ($entry['venueId'] ?? '') !== $venueId) {
            $waitlist[] = $entry;
        }
    }
    foreach ($incoming['waitlist'] as $entry) {
        if (is_array($entry) && (string) ($entry['venueId'] ?? '') === $venueId) {
            $waitlist[] = $entry;
        }
    }

    return [
        'version' => (int) ($current['version'] ?? 0),
        'venues' => $venues,
        'reservations' => $reservations,
        'waitlist' => $waitlist,
    ];
}

function dineease_pin_locked(string $rateFile, string $venueId, int $limit, int $window): bool
{
    $now = time();
    $data = dineease_read($rateFile) ?? [];
    $key = 'pin:' . $venueId . ':' . dineease_client_ip();
    $hits = [];
    if (isset($data[$key]) && is_array($data[$key])) {
        foreach ($data[$key] as $stamp) {
            if (is_int($stamp) && $stamp > $now - $window) {
                $hits[] = $stamp;
            }
        }
    }
    return count($hits) >= $limit;
}

function dineease_pin_fail(string $rateFile, string $venueId, int $window): void
{
    $now = time();
    $data = dineease_read($rateFile) ?? [];
    $key = 'pin:' . $venueId . ':' . dineease_client_ip();
    $hits = [];
    if (isset($data[$key]) && is_array($data[$key])) {
        foreach ($data[$key] as $stamp) {
            if (is_int($stamp) && $stamp > $now - $window) {
                $hits[] = $stamp;
            }
        }
    }
    $hits[] = $now;
    $data[$key] = $hits;
    dineease_write($rateFile, $data);
    usleep(400000);
}

function dineease_pin_clear(string $rateFile, string $venueId): void
{
    $data = dineease_read($rateFile) ?? [];
    $key = 'pin:' . $venueId . ':' . dineease_client_ip();
    if (isset($data[$key])) {
        unset($data[$key]);
        dineease_write($rateFile, $data);
    }
}

function dineease_public_state(array $state): array
{
    $venues = [];
    foreach ($state['venues'] as $venue) {
        if (!is_array($venue)) {
            continue;
        }
        $venue['pinSet'] = preg_match('/^\d{4}$/', (string) ($venue['hostPin'] ?? '')) === 1;
        unset($venue['hostPin'], $venue['defaultPinHint']);
        $venues[] = $venue;
    }

    $reservations = [];
    foreach ($state['reservations'] as $reservation) {
        if (!is_array($reservation)) {
            continue;
        }
        $reservations[] = [
            'id' => (string) ($reservation['id'] ?? ''),
            'code' => '',
            'venueId' => (string) ($reservation['venueId'] ?? ''),
            'guestName' => '',
            'partySize' => (int) ($reservation['partySize'] ?? 0),
            'date' => (string) ($reservation['date'] ?? ''),
            'time' => (string) ($reservation['time'] ?? ''),
            'notes' => '',
            'phone' => '',
            'email' => '',
            'status' => (string) ($reservation['status'] ?? ''),
            'tableId' => $reservation['tableId'] ?? null,
            'createdAt' => (string) ($reservation['createdAt'] ?? ''),
        ];
    }

    $waitlist = [];
    foreach ($state['waitlist'] as $entry) {
        if (!is_array($entry)) {
            continue;
        }
        $waitlist[] = [
            'id' => '',
            'venueId' => (string) ($entry['venueId'] ?? ''),
            'guestName' => '',
            'partySize' => (int) ($entry['partySize'] ?? 0),
            'phone' => '',
            'email' => '',
            'tags' => [],
            'notes' => '',
            'status' => (string) ($entry['status'] ?? ''),
            'joinedAt' => (string) ($entry['joinedAt'] ?? ''),
            'notifiedAt' => $entry['notifiedAt'] ?? null,
        ];
    }

    return [
        'version' => (int) ($state['version'] ?? 0),
        'venues' => $venues,
        'reservations' => $reservations,
        'waitlist' => $waitlist,
    ];
}

function dineease_body(int $maxBytes): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || strlen($raw) > $maxBytes) {
        http_response_code(413);
        echo json_encode(['ok' => false, 'error' => 'Payload too large']);
        exit;
    }
    $body = json_decode($raw, true);
    return is_array($body) ? $body : [];
}

function dineease_text($value, int $max = 120): string
{
    $text = trim((string) $value);
    if (strlen($text) > $max) {
        $text = substr($text, 0, $max);
    }
    return $text;
}

function dineease_is_list(array $value): bool
{
    return $value === [] || array_keys($value) === range(0, count($value) - 1);
}

function dineease_image_url($value): string
{
    $text = dineease_text($value, 300);
    if ($text === '') {
        return '';
    }
    if (preg_match('#^/menu/[A-Za-z0-9._-]+$#', $text) === 1) {
        return $text;
    }
    if (stripos($text, 'https://') === 0 && filter_var($text, FILTER_VALIDATE_URL) !== false) {
        $scheme = strtolower((string) parse_url($text, PHP_URL_SCHEME));
        if ($scheme === 'https') {
            return $text;
        }
    }
    return '';
}

function dineease_dietary_tags($value): array
{
    if (is_string($value)) {
        $value = preg_split('/,/', $value);
    }
    if (!is_array($value)) {
        return [];
    }
    $tags = [];
    foreach ($value as $tag) {
        $text = dineease_text($tag, 24);
        if ($text === '' || in_array($text, $tags, true)) {
            continue;
        }
        $tags[] = $text;
        if (count($tags) >= 6) {
            break;
        }
    }
    return $tags;
}

function dineease_featured_menu($value): array
{
    if (!is_array($value) || !dineease_is_list($value)) {
        return [];
    }
    $items = [];
    foreach ($value as $item) {
        if (!is_array($item)) {
            continue;
        }
        $name = dineease_text($item['name'] ?? '', 80);
        if ($name === '') {
            continue;
        }
        $price = (float) ($item['price'] ?? 0);
        if ($price < 0) {
            $price = 0;
        }
        $id = dineease_text($item['id'] ?? '', 40);
        $items[] = [
            'id' => $id !== '' ? $id : ('fm_' . bin2hex(random_bytes(4))),
            'name' => $name,
            'price' => round($price, 2),
            'category' => dineease_text($item['category'] ?? '', 40),
            'description' => dineease_text($item['description'] ?? '', 240),
            'imageUrl' => dineease_image_url($item['imageUrl'] ?? ''),
            'tags' => dineease_dietary_tags($item['tags'] ?? []),
        ];
        if (count($items) >= 24) {
            break;
        }
    }
    return $items;
}

function dineease_honeypot_tripped(array $body): bool
{
    foreach (['website', 'company', 'hp'] as $field) {
        if (dineease_text($body[$field] ?? '', 200) !== '') {
            return true;
        }
    }
    return false;
}

function dineease_client_ip(): string
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $clean = preg_replace('/[^0-9a-fA-F:\.]/', '', $ip);
    return is_string($clean) && $clean !== '' ? $clean : 'unknown';
}

function dineease_rate_allow(string $rateFile, string $bucket, int $limit, int $window): bool
{
    $now = time();
    $data = dineease_read($rateFile) ?? [];
    $key = $bucket . ':' . dineease_client_ip();
    $hits = [];
    if (isset($data[$key]) && is_array($data[$key])) {
        foreach ($data[$key] as $stamp) {
            if (is_int($stamp) && $stamp > $now - $window) {
                $hits[] = $stamp;
            }
        }
    }
    if (count($hits) >= $limit) {
        $data[$key] = $hits;
        dineease_write($rateFile, $data);
        return false;
    }
    $hits[] = $now;
    $data[$key] = $hits;
    foreach ($data as $entryKey => $stamps) {
        if (!is_array($stamps)) {
            unset($data[$entryKey]);
            continue;
        }
        $fresh = [];
        foreach ($stamps as $stamp) {
            if (is_int($stamp) && $stamp > $now - $window) {
                $fresh[] = $stamp;
            }
        }
        if ($fresh === []) {
            unset($data[$entryKey]);
        } else {
            $data[$entryKey] = $fresh;
        }
    }
    dineease_write($rateFile, $data);
    return true;
}

$action = isset($_GET['action']) ? (string) $_GET['action'] : 'health';

if ($action === 'health') {
    echo json_encode(['ok' => true, 'engine' => 'php-json', 'app' => 'DineEase', 'store' => 'api/store/dineease-state.json']);
    exit;
}

$lock = fopen($lockFile, 'c+');
if ($lock === false) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Could not open lock']);
    exit;
}

if (!flock($lock, LOCK_EX)) {
    fclose($lock);
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Could not lock data']);
    exit;
}

try {
    $state = dineease_read($dataFile);
    if ($state === null) {
        $legacy = dineease_read($legacyFile);
        if (dineease_valid_state($legacy)) {
            dineease_write($dataFile, $legacy);
            $state = $legacy;
        }
    }
    if ($state === null) {
        $seed = dineease_read($storeDir . '/seed-state.json');
        if (dineease_valid_state($seed)) {
            dineease_write($dataFile, $seed);
            $state = $seed;
        }
    }

    // Automatically remove guest details more than 90 days after the visit.
    // The exclusive state lock acquired above is held through this write.
    if (dineease_valid_state($state)) {
        $retained = dineease_prune_guest_data($state);
        if ($retained !== $state) {
            $retained['version'] = (int) ($state['version'] ?? 0) + 1;
            if (!dineease_write($dataFile, $retained)) {
                http_response_code(500);
                echo json_encode(array('ok' => false, 'error' => 'Could not remove expired guest data'));
                exit;
            }
            $state = $retained;
        }
        unset($retained);
    }

    // Convert existing demo listings in place while preserving PINs, bookings, and waitlists.
    if (is_array($state) && isset($state['venues']) && is_array($state['venues'])) {
        $demoReplacements = array(
        array(
            'id' => 'ven_krolls',
            'oldSlug' => 'krolls-east',
            'oldName' => 'Kroll\'s East',
            'slug' => 'golden-curd-supper-club',
            'name' => 'Golden Curd Supper Club',
            'address' => 'Demo address 1, Green Bay, WI',
            'tagline' => 'Iconic butter burgers, cheese curds, Friday perch fish fry',
            'description' => 'A Green Bay institution for butter burgers, squeaky cheese curds, and a Friday perch fish fry that fills the dining room.'
        ),
        array(
            'id' => 'ven_hinterland',
            'oldSlug' => 'hinterland-brewery',
            'oldName' => 'Hinterland Brewery',
            'slug' => 'bay-beach-brewhouse',
            'name' => 'Bay Beach Brewhouse',
            'address' => 'Demo address 2, Green Bay, WI',
            'tagline' => 'Craft brews, wood-fired fare, lively game-day atmosphere',
            'description' => 'Craft beer and wood-fired plates with a lively game-day room and a relaxed brewery dining pace.'
        ),
        array(
            'id' => 'ven_cantina',
            'oldSlug' => 'cheesehead-cantina',
            'oldName' => 'Cheesehead Cantina',
            'slug' => 'fox-river-lantern-cantina',
            'name' => 'Fox River Lantern Cantina',
            'address' => 'Demo address 3, Green Bay, WI',
            'tagline' => 'Lively game-day cantina & patio',
            'description' => 'A high-energy cantina with patio seating, game-day packages, and a Friday fish fry with a little heat.'
        ),
        array(
            'id' => 'ven_sardine',
            'oldSlug' => 'the-sardine-can',
            'oldName' => 'The Sardine Can',
            'slug' => 'marbled-perch-tavern',
            'name' => 'The Marbled Perch Tavern',
            'address' => 'Demo address 4, Green Bay, WI',
            'tagline' => 'Downtown tavern & late-night favorites',
            'description' => 'A downtown Green Bay tavern for butter burgers, Friday fish fry, and a late kitchen after the show or the game.'
        ),
        );
        $beforeDemoMigration = $state;
        $demoMigrated = false;
        foreach ($state['venues'] as $demoIndex => $demoVenue) {
            if (!is_array($demoVenue)) {
                continue;
            }
            foreach ($demoReplacements as $demoReplacement) {
                if (($demoVenue['id'] ?? '') !== $demoReplacement['id']
                    || ($demoVenue['slug'] ?? '') !== $demoReplacement['oldSlug']
                    || ($demoVenue['name'] ?? '') !== $demoReplacement['oldName']) {
                    continue;
                }
                foreach (array('slug', 'name', 'address', 'description') as $demoField) {
                    if ($demoField === 'description') {
                        $demoVenue['description'] = str_replace(
                            array(' steps from Lambeau Field,', ' near Lambeau with'),
                            array(',', ' with'),
                            (string) ($demoVenue['description'] ?? '')
                        );
                    } else {
                        $demoVenue[$demoField] = $demoReplacement[$demoField];
                    }
                }
                $demoVenue['tagline'] = str_ireplace(
                    array("Kroll's", 'Kroll’s', 'Hinterland Brewery', 'Hinterland', 'The Sardine Can', 'Cheesehead Cantina'),
                    'House',
                    (string) ($demoVenue['tagline'] ?? '')
                );
                if (isset($demoVenue['menu']) && is_array($demoVenue['menu'])) {
                    foreach ($demoVenue['menu'] as $demoCat => $demoCategory) {
                        if (isset($demoCategory['items']) && is_array($demoCategory['items'])) {
                            foreach ($demoCategory['items'] as $demoItemIndex => $demoItem) {
                                if (is_array($demoItem) && isset($demoItem['description']) && is_string($demoItem['description'])) {
                                    $demoVenue['menu'][$demoCat]['items'][$demoItemIndex]['description'] = preg_replace(
                                        '/Hinterland(?:[’\']s)?/u', 'House', $demoItem['description']
                                    );
                                    if ($demoItem['description'] === 'Hinterland take with aged cheddar and brewery sauce.') {
                                        $demoVenue['menu'][$demoCat]['items'][$demoItemIndex]['description'] = 'House-style butter burger with aged cheddar and brewery sauce.';
                                    }
                                }
                            }
                        }
                    }
                }
                if (isset($demoVenue['featuredMenu']) && is_array($demoVenue['featuredMenu'])) {
                    foreach ($demoVenue['featuredMenu'] as $demoItemIndex => $demoItem) {
                        if (is_array($demoItem) && isset($demoItem['description']) && is_string($demoItem['description'])) {
                            $demoVenue['featuredMenu'][$demoItemIndex]['description'] = str_replace(
                                array("Hinterland's butter burger", 'Hinterland’s butter burger'),
                                'House-style butter burger',
                                $demoItem['description']
                            );
                        }
                    }
                }
                $demoCodes = array('DE-KROLL1' => 'DE-DEMO1', 'DE-KROLL2' => 'DE-DEMO2', 'DE-KROLL3' => 'DE-DEMO3', 'DE-HINT1' => 'DE-DEMO4', 'DE-HINT2' => 'DE-DEMO5', 'DE-HINT3' => 'DE-DEMO6', 'DE-SARD1' => 'DE-DEMO7');
                foreach ($state['reservations'] as $demoResIndex => $demoRes) {
                    if (is_array($demoRes)
                        && ($demoRes['venueId'] ?? '') === $demoVenue['id']
                        && preg_match('/^res_[1-9]$/', (string) ($demoRes['id'] ?? ''))
                        && isset($demoCodes[(string) ($demoRes['code'] ?? '')])) {
                        $state['reservations'][$demoResIndex]['code'] = $demoCodes[$demoRes['code']];
                    }
                }
                $demoVenue['isDemo'] = true;
                $state['venues'][$demoIndex] = $demoVenue;
                $demoMigrated = true;
                break;
            }
        }
        if ($demoMigrated) {
            $demoBackup = $storeDir . '/state-before-demo-rename-2026-12-30.json';
            $demoBackupSaved = is_file($demoBackup) || dineease_write($demoBackup, $beforeDemoMigration);
            $state['version'] = (int) ($state['version'] ?? 0) + 1;
            if (!$demoBackupSaved || !dineease_write($dataFile, $state)) {
                http_response_code(500);
                echo json_encode(array('ok' => false, 'error' => 'Could not save demo venue update'));
                exit;
            }
        }
    }

    // One-time legal-fixes migration: label Dead Head as private demo and neutralize brand names in live data
    // while preserving all bookings, waitlist entries, and host PINs.
    if (is_array($state) && isset($state['venues']) && is_array($state['venues']) && empty($state['legalFixesMigration20261230'])) {
        $beforeLegalMigration = $state;
        $legalChanged = false;
        $deadHeadLabel = 'Private demo — not open to the public. Bookings are for practice only.';

        foreach ($state['venues'] as $vIdx => $v) {
            if (!is_array($v)) {
                continue;
            }
            $vChanged = false;
            $vid = (string) ($v['id'] ?? '');
            $vslug = (string) ($v['slug'] ?? '');

            if ($vid === 'ven_deadhead' || $vslug === 'dead-head-bar-grill') {
                if (empty($v['isDemo']) || ($v['demoLabel'] ?? '') !== $deadHeadLabel) {
                    $v['isDemo'] = true;
                    $v['demoLabel'] = $deadHeadLabel;
                    $vChanged = true;
                }
            }

            if (isset($v['tagline']) && is_string($v['tagline'])) {
                $newTagline = str_replace(
                    array('Titletown craft brews, wood-fired fare, Lambeau game-day atmosphere', 'Titletown', 'Lambeau'),
                    array('Craft brews, wood-fired fare, lively game-day atmosphere', 'House', 'Game Day'),
                    $v['tagline']
                );
                if ($newTagline !== $v['tagline']) {
                    $v['tagline'] = $newTagline;
                    $vChanged = true;
                }
            }

            if (isset($v['sections']) && is_array($v['sections'])) {
                foreach ($v['sections'] as $sIdx => $sec) {
                    if ($sec === 'Lambeau Window') {
                        $v['sections'][$sIdx] = 'Window Seating';
                        $vChanged = true;
                    }
                }
            }

            if (isset($v['tables']) && is_array($v['tables'])) {
                foreach ($v['tables'] as $tIdx => $tbl) {
                    if (is_array($tbl) && ($tbl['section'] ?? '') === 'Lambeau Window') {
                        $v['tables'][$tIdx]['section'] = 'Window Seating';
                        $vChanged = true;
                    }
                }
            }

            if (isset($v['menu']) && is_array($v['menu'])) {
                foreach ($v['menu'] as $cIdx => $cat) {
                    if (!is_array($cat)) {
                        continue;
                    }
                    if (isset($cat['name']) && is_string($cat['name'])) {
                        $newCatName = str_replace(
                            array('Titletown Plates', 'Lambeau Package'),
                            array('House Plates', 'Game Day Package'),
                            $cat['name']
                        );
                        if ($newCatName !== $cat['name']) {
                            $v['menu'][$cIdx]['name'] = $newCatName;
                            $vChanged = true;
                        }
                    }
                    if (isset($cat['items']) && is_array($cat['items'])) {
                        foreach ($cat['items'] as $iIdx => $item) {
                            if (!is_array($item)) {
                                continue;
                            }
                            if (isset($item['name']) && is_string($item['name'])) {
                                $newItemName = str_replace(
                                    array('Titletown IPA', 'Lambeau Package'),
                                    array('House IPA', 'Game Day Package'),
                                    $item['name']
                                );
                                if ($newItemName !== $item['name']) {
                                    $v['menu'][$cIdx]['items'][$iIdx]['name'] = $newItemName;
                                    $vChanged = true;
                                }
                            }
                        }
                    }
                }
            }

            if (isset($v['featuredMenu']) && is_array($v['featuredMenu'])) {
                foreach ($v['featuredMenu'] as $fIdx => $fItem) {
                    if (!is_array($fItem)) {
                        continue;
                    }
                    if (isset($fItem['name']) && is_string($fItem['name'])) {
                        $newFName = str_replace(
                            array('Titletown IPA', 'Lambeau Package'),
                            array('House IPA', 'Game Day Package'),
                            $fItem['name']
                        );
                        if ($newFName !== $fItem['name']) {
                            $v['featuredMenu'][$fIdx]['name'] = $newFName;
                            $vChanged = true;
                        }
                    }
                }
            }

            if ($vChanged) {
                $state['venues'][$vIdx] = $v;
                $legalChanged = true;
            }
        }

        if (isset($state['reservations']) && is_array($state['reservations'])) {
            foreach ($state['reservations'] as $rIdx => $res) {
                if (is_array($res) && isset($res['notes']) && is_string($res['notes'])) {
                    $newNotes = str_replace(
                        array('Lambeau Game Day', 'Lambeau Package', 'Lambeau Window'),
                        array('Game Day', 'Game Day Package', 'Window Seating'),
                        $res['notes']
                    );
                    if ($newNotes !== $res['notes']) {
                        $state['reservations'][$rIdx]['notes'] = $newNotes;
                        $legalChanged = true;
                    }
                }
            }
        }

        if (isset($state['waitlist']) && is_array($state['waitlist'])) {
            foreach ($state['waitlist'] as $wIdx => $wl) {
                if (!is_array($wl)) {
                    continue;
                }
                if (isset($wl['tags']) && is_array($wl['tags'])) {
                    foreach ($wl['tags'] as $tIdx => $tag) {
                        if (is_string($tag)) {
                            $newTag = str_replace(
                                array('Lambeau Package', 'Lambeau Window'),
                                array('Game Day Package', 'Window Seating'),
                                $tag
                            );
                            if ($newTag !== $tag) {
                                $state['waitlist'][$wIdx]['tags'][$tIdx] = $newTag;
                                $legalChanged = true;
                            }
                        }
                    }
                }
                if (isset($wl['notes']) && is_string($wl['notes'])) {
                    $newWNotes = str_replace(
                        array('Lambeau Game Day', 'Lambeau Package'),
                        array('Game Day', 'Game Day Package'),
                        $wl['notes']
                    );
                    if ($newWNotes !== $wl['notes']) {
                        $state['waitlist'][$wIdx]['notes'] = $newWNotes;
                        $legalChanged = true;
                    }
                }
            }
        }

        $state['legalFixesMigration20261230'] = true;
        $legalBackup = $storeDir . '/state-before-legal-fixes-2026-12-30.json';
        $legalBackupSaved = is_file($legalBackup) || dineease_write($legalBackup, $beforeLegalMigration);
        if ($legalChanged) {
            $state['version'] = (int) ($state['version'] ?? 0) + 1;
        }
        if (!$legalBackupSaved || !dineease_write($dataFile, $state)) {
            http_response_code(500);
            echo json_encode(array('ok' => false, 'error' => 'Could not save legal fixes update'));
            exit;
        }
    }

    $pin = dineease_host_pin_header();
    $venueId = dineease_header('X-DineEase-Venue-Id');
    $hostOk = $pin !== '' && $venueId !== '' && dineease_pin_matches($state, $pin, $venueId);
    $ownerOk = dineease_owner_ok();

    if ($action === 'add_venue' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        dineease_require_owner();
        if ($state === null) {
            $state = ['venues' => [], 'reservations' => [], 'waitlist' => [], 'version' => 0];
        }
        $body = dineease_body($maxBytes);
        $name = dineease_text($body['name'] ?? '', 120);
        $hostPin = dineease_text($body['hostPin'] ?? '', 4);
        if ($name === '' || !preg_match('/^\d{4}$/', $hostPin)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Restaurant name and a 4-digit host PIN are required']);
            exit;
        }
        $slugBase = dineease_slugify(dineease_text($body['slug'] ?? $name, 80));
        $slug = $slugBase;
        $n = 2;
        $taken = [];
        foreach ($state['venues'] as $venue) {
            if (is_array($venue)) {
                $taken[(string) ($venue['slug'] ?? '')] = true;
            }
        }
        while (isset($taken[$slug])) {
            $slug = $slugBase . '-' . $n;
            $n += 1;
        }
        $tableCount = (int) ($body['tableCount'] ?? 8);
        $city = dineease_text($body['city'] ?? '', 80) ?: 'Green Bay, WI';
        $tagline = dineease_text($body['tagline'] ?? '', 160) ?: 'Neighborhood dining';
        $hoursNote = dineease_text($body['hoursNote'] ?? '', 120);
        $hours = [];
        $open = dineease_text($body['open'] ?? '11:00', 5) ?: '11:00';
        $close = dineease_text($body['close'] ?? '21:00', 5) ?: '21:00';
        for ($day = 0; $day <= 6; $day += 1) {
            $hours[] = ['day' => $day, 'open' => $open, 'close' => $close, 'closed' => $day === 1];
        }
        $venue = [
            'id' => 'ven_' . bin2hex(random_bytes(5)),
            'slug' => $slug,
            'name' => $name,
            'address' => dineease_text($body['address'] ?? '', 160) ?: $city,
            'city' => $city,
            'tagline' => $tagline,
            'description' => $tagline,
            'phone' => dineease_text($body['phone'] ?? '', 40),
            'hoursNote' => $hoursNote,
            'badges' => [],
            'hours' => $hours,
            'maxCoversPerSlot' => max(8, $tableCount * 2),
            'packersGameDayMode' => false,
            'fridayFishFryMode' => false,
            'hostPin' => $hostPin,
            'sections' => ['Main Dining', 'Bar & Lounge'],
            'blackouts' => [],
            'tables' => dineease_make_tables($tableCount),
            'featuredMenu' => [],
            'menu' => [[
                'id' => 'cat_' . bin2hex(random_bytes(4)),
                'name' => 'House Favorites',
                'items' => [[
                    'id' => 'item_' . bin2hex(random_bytes(4)),
                    'name' => 'House Special',
                    'description' => 'Ask your server about today’s favorite.',
                    'price' => 12,
                    'featured' => true,
                ]],
            ]],
        ];
        $state['venues'][] = $venue;
        $state['version'] = ((int) ($state['version'] ?? 0)) + 1;
        if (!dineease_write($dataFile, $state)) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'Could not add venue']);
            exit;
        }
        echo json_encode(['ok' => true, 'venue' => $venue, 'state' => dineease_public_state($state)]);
        exit;
    }

    if ($action === 'delete_venue' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        dineease_require_owner();
        if ($state === null) {
            http_response_code(409);
            echo json_encode(['ok' => false, 'error' => 'Store is empty']);
            exit;
        }
        $body = dineease_body($maxBytes);
        $deleteId = dineease_text($body['venueId'] ?? '', 80);
        $before = count($state['venues']);
        $state['venues'] = array_values(array_filter(
            $state['venues'],
            static fn($venue) => !is_array($venue) || (string) ($venue['id'] ?? '') !== $deleteId,
        ));
        if ($deleteId === '' || count($state['venues']) === $before) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Venue not found']);
            exit;
        }
        $state['reservations'] = array_values(array_filter(
            $state['reservations'],
            static fn($reservation) => !is_array($reservation) || (string) ($reservation['venueId'] ?? '') !== $deleteId,
        ));
        $state['waitlist'] = array_values(array_filter(
            $state['waitlist'],
            static fn($entry) => !is_array($entry) || (string) ($entry['venueId'] ?? '') !== $deleteId,
        ));
        $state['version'] = ((int) ($state['version'] ?? 0)) + 1;
        dineease_write($dataFile, $state);
        echo json_encode(['ok' => true, 'state' => dineease_public_state($state)]);
        exit;
    }

    if ($action === 'set_pin' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        dineease_require_owner();
        if ($state === null) {
            http_response_code(409);
            echo json_encode(['ok' => false, 'error' => 'Store is empty']);
            exit;
        }
        $body = dineease_body($maxBytes);
        $pinVenueId = dineease_text($body['venueId'] ?? '', 80);
        $newPin = dineease_text($body['hostPin'] ?? '', 4);
        if ($pinVenueId === '' || !preg_match('/^\d{4}$/', $newPin)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Venue and a 4-digit host PIN are required']);
            exit;
        }
        $found = false;
        foreach ($state['venues'] as &$venue) {
            if (!is_array($venue) || (string) ($venue['id'] ?? '') !== $pinVenueId) {
                continue;
            }
            $venue['hostPin'] = $newPin;
            $found = true;
            break;
        }
        unset($venue);
        if (!$found) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Venue not found']);
            exit;
        }
        $state['version'] = ((int) ($state['version'] ?? 0)) + 1;
        if (!dineease_write($dataFile, $state)) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'Could not save host PIN']);
            exit;
        }
        dineease_pin_clear($rateFile, $pinVenueId);
        echo json_encode(['ok' => true, 'state' => dineease_public_state($state)]);
        exit;
    }

    if ($action === 'featured_menu' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        dineease_require_owner();
        if ($state === null) {
            http_response_code(409);
            echo json_encode(['ok' => false, 'error' => 'Store is empty']);
            exit;
        }
        $body = dineease_body($maxBytes);
        $menuVenueId = dineease_text($body['venueId'] ?? '', 80);
        $featuredMenu = dineease_featured_menu($body['featuredMenu'] ?? []);
        $found = false;
        foreach ($state['venues'] as &$venue) {
            if (!is_array($venue) || (string) ($venue['id'] ?? '') !== $menuVenueId) {
                continue;
            }
            $venue['featuredMenu'] = $featuredMenu;
            $found = true;
            break;
        }
        unset($venue);
        if ($menuVenueId === '' || !$found) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Venue not found']);
            exit;
        }
        $state['version'] = ((int) ($state['version'] ?? 0)) + 1;
        if (!dineease_write($dataFile, $state)) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'Could not save featured menu']);
            exit;
        }
        echo json_encode(['ok' => true, 'state' => dineease_public_state($state)]);
        exit;
    }

    if ($action === 'snapshot' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        if ($state === null) {
            echo json_encode(['ok' => true, 'empty' => true, 'state' => null]);
            exit;
        }
        if ($pin !== '' && !$hostOk) {
            if ($venueId !== '' && dineease_pin_locked($rateFile, $venueId, $pinLimit, $pinWindow)) {
                http_response_code(429);
                echo json_encode(['ok' => false, 'error' => 'Too many PIN attempts. Try again later.']);
                exit;
            }
            if ($venueId !== '') {
                dineease_pin_fail($rateFile, $venueId, $pinWindow);
            }
            http_response_code(401);
            echo json_encode(['ok' => false, 'error' => 'Host PIN required']);
            exit;
        }
        echo json_encode([
            'ok' => true,
            'empty' => false,
            'state' => $hostOk ? dineease_host_state($state, $venueId) : dineease_public_state($state),
        ]);
        exit;
    }

    if ($action === 'unlock' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        $body = dineease_body($maxBytes);
        $tryVenue = dineease_text($body['venueId'] ?? '', 80);
        $tryPin = dineease_text($body['pin'] ?? $pin, 4);
        $createPin = !empty($body['create']);
        if ($tryVenue === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Venue required']);
            exit;
        }
        if (dineease_pin_locked($rateFile, $tryVenue, $pinLimit, $pinWindow)) {
            http_response_code(429);
            echo json_encode(['ok' => false, 'error' => 'Too many PIN attempts. Try again later.']);
            exit;
        }
        $needsPin = true;
        if (is_array($state)) {
            foreach ($state['venues'] as $venue) {
                if (is_array($venue) && (string) ($venue['id'] ?? '') === $tryVenue) {
                    $needsPin = !preg_match('/^\d{4}$/', (string) ($venue['hostPin'] ?? ''));
                    break;
                }
            }
        }
        if ($needsPin) {
            http_response_code(403);
            echo json_encode(['ok' => false, 'error' => "This venue's PIN hasn't been set yet — ask the DineEase owner."]);
            exit;
        }
        if (!dineease_pin_matches($state, $tryPin, $tryVenue)) {
            dineease_pin_fail($rateFile, $tryVenue, $pinWindow);
            http_response_code(401);
            echo json_encode(['ok' => false, 'error' => 'PIN does not match']);
            exit;
        }
        dineease_pin_clear($rateFile, $tryVenue);
        echo json_encode(['ok' => true, 'state' => dineease_host_state($state, $tryVenue)]);
        exit;
    }

    if ($action === 'booking' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        if (!dineease_rate_allow($rateFile, 'booking_lookup', $lookupLimit, $lookupWindow)) {
            http_response_code(429);
            echo json_encode(['ok' => false, 'error' => 'Please wait a moment and try again']);
            exit;
        }
        $code = strtoupper(dineease_text($_GET['code'] ?? '', 20));
        if ($state === null || $code === '') {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Reservation not found']);
            exit;
        }
        foreach ($state['reservations'] as $reservation) {
            if (is_array($reservation) && strtoupper((string) ($reservation['code'] ?? '')) === $code) {
                echo json_encode(['ok' => true, 'reservation' => $reservation]);
                exit;
            }
        }
        http_response_code(404);
        echo json_encode(['ok' => false, 'error' => 'Reservation not found']);
        exit;
    }

    if ($action === 'waitlist' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        if (!dineease_rate_allow($rateFile, 'waitlist_lookup', $lookupLimit, $lookupWindow)) {
            http_response_code(429);
            echo json_encode(['ok' => false, 'error' => 'Please wait a moment and try again']);
            exit;
        }
        $id = dineease_text($_GET['id'] ?? '', 80);
        if ($state === null || $id === '') {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Waitlist spot not found']);
            exit;
        }
        foreach ($state['waitlist'] as $entry) {
            if (is_array($entry) && (string) ($entry['id'] ?? '') === $id) {
                echo json_encode(['ok' => true, 'entry' => $entry]);
                exit;
            }
        }
        http_response_code(404);
        echo json_encode(['ok' => false, 'error' => 'Waitlist spot not found']);
        exit;
    }

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        http_response_code(405);
        echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
        exit;
    }

    $body = dineease_body($maxBytes);

    if ($action === 'snapshot') {
        if (!dineease_valid_state($body['state'] ?? null)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Invalid snapshot']);
            exit;
        }
        $currentVersion = is_array($state) && isset($state['version']) ? (int) $state['version'] : 0;
        $bootstrap = $state === null;
        if ($bootstrap) {
            dineease_require_owner();
        }
        if (!$bootstrap && !$hostOk && !$ownerOk) {
            if ($venueId !== '' && $pin !== '') {
                if (dineease_pin_locked($rateFile, $venueId, $pinLimit, $pinWindow)) {
                    http_response_code(429);
                    echo json_encode(['ok' => false, 'error' => 'Too many PIN attempts. Try again later.']);
                    exit;
                }
                dineease_pin_fail($rateFile, $venueId, $pinWindow);
            }
            http_response_code(401);
            echo json_encode(['ok' => false, 'error' => 'Host PIN required']);
            exit;
        }
        $expected = isset($body['expectedVersion']) ? (int) $body['expectedVersion'] : $currentVersion;
        if (!$bootstrap && $expected !== $currentVersion) {
            http_response_code(409);
            echo json_encode(['ok' => false, 'error' => 'Version conflict', 'state' => $hostOk ? dineease_host_state($state, $venueId) : dineease_public_state($state ?? [])]);
            exit;
        }
        $currentIds = [];
        $incomingIds = [];
        if (is_array($state)) {
            foreach ($state['venues'] as $venue) {
                if (is_array($venue)) {
                    $currentIds[(string) ($venue['id'] ?? '')] = true;
                }
            }
        }
        foreach ($body['state']['venues'] as $venue) {
            if (is_array($venue)) {
                $incomingIds[(string) ($venue['id'] ?? '')] = true;
            }
        }
        $venueSetChanged = !$bootstrap && (array_diff_key($currentIds, $incomingIds) || array_diff_key($incomingIds, $currentIds));
        if ($venueSetChanged && !$ownerOk) {
            http_response_code(403);
            echo json_encode(['ok' => false, 'error' => 'Owner key required to add or remove a venue']);
            exit;
        }
        $replaceAll = !$bootstrap && $ownerOk && $venueSetChanged;
        $next = $bootstrap || $replaceAll ? $body['state'] : dineease_merge_host_save($state, $body['state'], $venueId);
        $next = dineease_prune_guest_data($next);
        $next['version'] = $currentVersion + 1;
        if (!dineease_write($dataFile, $next)) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'Could not write snapshot']);
            exit;
        }
        echo json_encode(['ok' => true, 'state' => $bootstrap ? $next : dineease_host_state($next, $venueId)]);
        exit;
    }

    if ($state === null) {
        http_response_code(409);
        echo json_encode(['ok' => false, 'error' => 'Store is empty']);
        exit;
    }

    $guestWrite = in_array($action, ['create_reservation', 'join_waitlist', 'cancel_reservation', 'cancel_waitlist'], true);
    if ($guestWrite && !$hostOk) {
        if (dineease_honeypot_tripped($body)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Could not save that request']);
            exit;
        }
        if (!dineease_rate_allow($rateFile, $action, $guestLimit, $guestWindow)) {
            http_response_code(429);
            echo json_encode(['ok' => false, 'error' => 'Please wait a moment and try again']);
            exit;
        }
    }

    if ($action === 'create_reservation') {
        $venueIdIn = dineease_text($body['venueId'] ?? '', 80);
        $guestName = dineease_text($body['guestName'] ?? '', 80);
        $partySize = (int) ($body['partySize'] ?? 0);
        $date = dineease_text($body['date'] ?? '', 10);
        $time = dineease_text($body['time'] ?? '', 5);
        if ($guestName === '' || $partySize < 1 || $partySize > 12 || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || !preg_match('/^\d{2}:\d{2}$/', $time)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Invalid reservation']);
            exit;
        }
        $venueExists = false;
        foreach ($state['venues'] as $venue) {
            if (is_array($venue) && (string) ($venue['id'] ?? '') === $venueIdIn) {
                $venueExists = true;
                break;
            }
        }
        if (!$venueExists) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Venue not found']);
            exit;
        }
        $reservation = [
            'id' => 'res_' . bin2hex(random_bytes(6)),
            'code' => 'DE-' . strtoupper(substr(bin2hex(random_bytes(4)), 0, 6)),
            'venueId' => $venueIdIn,
            'guestName' => $guestName,
            'partySize' => $partySize,
            'date' => $date,
            'time' => $time,
            'notes' => dineease_text($body['notes'] ?? '', 200),
            'phone' => dineease_text($body['phone'] ?? '', 40),
            'email' => dineease_text($body['email'] ?? '', 120),
            'status' => 'confirmed',
            'createdAt' => gmdate('c'),
        ];
        array_unshift($state['reservations'], $reservation);
        $state['version'] = ((int) ($state['version'] ?? 0)) + 1;
        if (!dineease_write($dataFile, $state)) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'Could not save reservation']);
            exit;
        }
        echo json_encode(['ok' => true, 'reservation' => $reservation, 'state' => dineease_public_state($state)]);
        exit;
    }

    if ($action === 'cancel_reservation') {
        $code = strtoupper(dineease_text($body['code'] ?? '', 20));
        $found = false;
        foreach ($state['reservations'] as &$reservation) {
            if (!is_array($reservation) || strtoupper((string) ($reservation['code'] ?? '')) !== $code) {
                continue;
            }
            $status = (string) ($reservation['status'] ?? '');
            if ($status === 'pending' || $status === 'confirmed') {
                $reservation['status'] = 'cancelled';
            }
            $found = true;
            break;
        }
        unset($reservation);
        if (!$found) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Reservation not found']);
            exit;
        }
        $state['version'] = ((int) ($state['version'] ?? 0)) + 1;
        dineease_write($dataFile, $state);
        echo json_encode(['ok' => true, 'state' => dineease_public_state($state)]);
        exit;
    }

    if ($action === 'join_waitlist') {
        $venueIdIn = dineease_text($body['venueId'] ?? '', 80);
        $guestName = dineease_text($body['guestName'] ?? '', 80);
        $partySize = (int) ($body['partySize'] ?? 0);
        if ($guestName === '' || $partySize < 1 || $partySize > 12) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Invalid waitlist entry']);
            exit;
        }
        $tags = [];
        if (isset($body['tags']) && is_array($body['tags'])) {
            foreach ($body['tags'] as $tag) {
                $clean = dineease_text($tag, 40);
                if ($clean !== '') {
                    $tags[] = $clean;
                }
            }
        }
        $entry = [
            'id' => 'wl_' . bin2hex(random_bytes(6)),
            'venueId' => $venueIdIn,
            'guestName' => $guestName,
            'partySize' => $partySize,
            'phone' => dineease_text($body['phone'] ?? '', 40),
            'email' => dineease_text($body['email'] ?? '', 120),
            'tags' => $tags,
            'notes' => dineease_text($body['notes'] ?? '', 200),
            'status' => 'waiting',
            'joinedAt' => gmdate('c'),
        ];
        $state['waitlist'][] = $entry;
        $state['version'] = ((int) ($state['version'] ?? 0)) + 1;
        if (!dineease_write($dataFile, $state)) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'Could not join waitlist']);
            exit;
        }
        echo json_encode(['ok' => true, 'entry' => $entry, 'state' => dineease_public_state($state)]);
        exit;
    }

    if ($action === 'cancel_waitlist') {
        $id = dineease_text($body['id'] ?? '', 80);
        $found = false;
        foreach ($state['waitlist'] as &$entry) {
            if (!is_array($entry) || (string) ($entry['id'] ?? '') !== $id) {
                continue;
            }
            $status = (string) ($entry['status'] ?? '');
            if ($status === 'waiting' || $status === 'notified') {
                $entry['status'] = 'cancelled';
            }
            $found = true;
            break;
        }
        unset($entry);
        if (!$found) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Waitlist spot not found']);
            exit;
        }
        $state['version'] = ((int) ($state['version'] ?? 0)) + 1;
        dineease_write($dataFile, $state);
        echo json_encode(['ok' => true, 'state' => dineease_public_state($state)]);
        exit;
    }

    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Unknown action']);
} finally {
    flock($lock, LOCK_UN);
    fclose($lock);
}
