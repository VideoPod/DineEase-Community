<?php
declare(strict_types=1);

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

function dineease_write(string $dataFile, array $state): bool
{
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

function dineease_host_pin_header(): string
{
    $pin = dineease_header('X-Host-Pin');
    if ($pin === '') {
        $pin = dineease_header('X-DineEase-Host-Pin');
    }
    return $pin;
}

function dineease_pin_matches(?array $state, string $pin, string $venueId = ''): bool
{
    if (!preg_match('/^\d{4}$/', $pin)) {
        return false;
    }
    if ($state === null) {
        return hash_equals('1234', $pin);
    }
    foreach ($state['venues'] as $venue) {
        if (!is_array($venue)) {
            continue;
        }
        if ($venueId !== '' && (string) ($venue['id'] ?? '') !== $venueId) {
            continue;
        }
        $expected = (string) ($venue['hostPin'] ?? '1234');
        if (hash_equals($expected, $pin)) {
            return true;
        }
    }
    return false;
}

function dineease_public_state(array $state): array
{
    $venues = [];
    foreach ($state['venues'] as $venue) {
        if (!is_array($venue)) {
            continue;
        }
        $pin = (string) ($venue['hostPin'] ?? '1234');
        unset($venue['hostPin']);
        $venue['defaultPinHint'] = $pin === '1234';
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

    $pin = dineease_host_pin_header();
    $venueId = dineease_header('X-DineEase-Venue-Id');
    $hostOk = $pin !== '' && dineease_pin_matches($state, $pin, $venueId);
    if (!$hostOk && $pin !== '' && $venueId !== '') {
        $hostOk = dineease_pin_matches($state, $pin);
    }

    if ($action === 'snapshot' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        if ($state === null) {
            echo json_encode(['ok' => true, 'empty' => true, 'state' => null]);
            exit;
        }
        if ($pin !== '' && !$hostOk) {
            http_response_code(401);
            echo json_encode(['ok' => false, 'error' => 'Host PIN required']);
            exit;
        }
        echo json_encode([
            'ok' => true,
            'empty' => false,
            'state' => $hostOk ? $state : dineease_public_state($state),
        ]);
        exit;
    }

    if ($action === 'unlock' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        $body = dineease_body($maxBytes);
        $tryVenue = dineease_text($body['venueId'] ?? '', 80);
        $tryPin = dineease_text($body['pin'] ?? $pin, 4);
        if (!dineease_pin_matches($state, $tryPin, $tryVenue)) {
            http_response_code(401);
            echo json_encode(['ok' => false, 'error' => 'PIN does not match']);
            exit;
        }
        echo json_encode(['ok' => true, 'state' => $state]);
        exit;
    }

    if ($action === 'booking' && $_SERVER['REQUEST_METHOD'] === 'GET') {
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
        if (!$bootstrap && !$hostOk) {
            http_response_code(401);
            echo json_encode(['ok' => false, 'error' => 'Host PIN required']);
            exit;
        }
        $expected = isset($body['expectedVersion']) ? (int) $body['expectedVersion'] : $currentVersion;
        if (!$bootstrap && $expected !== $currentVersion) {
            http_response_code(409);
            echo json_encode(['ok' => false, 'error' => 'Version conflict', 'state' => $hostOk ? $state : dineease_public_state($state ?? [])]);
            exit;
        }
        $next = $body['state'];
        $next['version'] = $currentVersion + 1;
        if (!dineease_write($dataFile, $next)) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'Could not write snapshot']);
            exit;
        }
        echo json_encode(['ok' => true, 'state' => $hostOk || $bootstrap ? $next : dineease_public_state($next)]);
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
