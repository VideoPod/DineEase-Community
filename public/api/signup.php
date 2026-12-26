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
$signupFile = $storeDir . '/signups.json';
$lockFile = $storeDir . '/signups.lock';
$rateFile = $storeDir . '/signup-rate.json';
$maxBytes = 200000;
$signupLimit = 5;
$signupWindow = 900;

if (!is_dir($storeDir) && !mkdir($storeDir, 0755, true) && !is_dir($storeDir)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Could not create store directory']);
    exit;
}

function signup_read(string $file): array
{
    if (!is_file($file)) {
        return [];
    }
    $raw = file_get_contents($file);
    if ($raw === false || $raw === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function signup_write(string $file, array $data): bool
{
    $encoded = json_encode($data, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    if ($encoded === false) {
        return false;
    }
    $tmp = $file . '.tmp';
    return file_put_contents($tmp, $encoded, LOCK_EX) !== false && rename($tmp, $file);
}

function signup_header(string $name): string
{
    $key = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
    return isset($_SERVER[$key]) ? trim((string) $_SERVER[$key]) : '';
}

function signup_owner_ok(): bool
{
    global $OWNER_CODE;
    if (!dineease_owner_configured()) {
        return false;
    }
    $provided = signup_header('X-Owner-Key');
    return $provided !== '' && hash_equals($OWNER_CODE, $provided);
}

function signup_text($value, int $max = 160): string
{
    $text = trim((string) $value);
    if (strlen($text) > $max) {
        $text = substr($text, 0, $max);
    }
    return $text;
}

function signup_email_ok(string $email): bool
{
    return $email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

function signup_is_list(array $value): bool
{
    return $value === [] || array_keys($value) === range(0, count($value) - 1);
}

function signup_url($value): string
{
    $text = signup_text($value, 200);
    if ($text === '') {
        return '';
    }
    if (!preg_match('#^https?://#i', $text)) {
        $text = 'https://' . $text;
    }
    if (filter_var($text, FILTER_VALIDATE_URL) === false) {
        return '';
    }
    $scheme = strtolower((string) parse_url($text, PHP_URL_SCHEME));
    if ($scheme !== 'http' && $scheme !== 'https') {
        return '';
    }
    return $text;
}

function signup_client_ip(): string
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $clean = preg_replace('/[^0-9a-fA-F:\.]/', '', $ip);
    return is_string($clean) && $clean !== '' ? $clean : 'unknown';
}

function signup_rate_allow(string $rateFile, int $limit, int $window): bool
{
    $now = time();
    $data = signup_read($rateFile);
    $key = signup_client_ip();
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
        signup_write($rateFile, $data);
        return false;
    }
    $hits[] = $now;
    $data[$key] = $hits;
    signup_write($rateFile, $data);
    return true;
}

function signup_body(int $maxBytes): array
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

function signup_notify(array $entry): bool
{
    $restaurant = (string) ($entry['restaurantName'] ?? 'Restaurant');
    $subject = 'New Free DineEase Restaurant Signup: ' . $restaurant;
    $lines = [
        'A restaurant asked for free DineEase.',
        '',
        'Restaurant: ' . $restaurant,
        'City & State: ' . (string) ($entry['cityState'] ?? ''),
        'Approximate tables / seats: ' . (string) ($entry['tableCount'] ?? ''),
        'Website or Facebook: ' . (string) ($entry['websiteUrl'] ?? ''),
        'Permission to use public site info: ' . (!empty($entry['allowSiteImport']) ? 'yes' : 'no'),
        'Street Address: ' . (string) ($entry['streetAddress'] ?? ''),
        'Public Restaurant Phone: ' . (string) ($entry['restaurantPhone'] ?? ''),
        'Typical Hours: ' . (string) ($entry['hours'] ?? ''),
        'Food Style / Vibe: ' . (string) ($entry['cuisine'] ?? ''),
        'Notes: ' . (string) ($entry['notes'] ?? ''),
        '',
        'Business Owner',
        'Name: ' . (string) ($entry['ownerName'] ?? ''),
        'Phone: ' . (string) ($entry['ownerPhone'] ?? ''),
        'Email: ' . (string) ($entry['ownerEmail'] ?? ''),
        '',
        'Project Manager / Point of Contact',
        'Name: ' . (string) ($entry['managerName'] ?? ''),
        'Phone: ' . (string) ($entry['managerPhone'] ?? ''),
        'Email: ' . (string) ($entry['managerEmail'] ?? ''),
        'Same as Business Owner: ' . (!empty($entry['managerSameAsOwner']) ? 'yes' : 'no'),
    ];
    global $NOTIFY_EMAIL, $MAIL_FROM;
    $reply = (string) ($entry['ownerEmail'] ?? $MAIL_FROM);
    $headers = [
        'From: ' . $MAIL_FROM,
        'Reply-To: ' . $reply,
        'Content-Type: text/plain; charset=UTF-8',
    ];
    return @mail($NOTIFY_EMAIL, $subject, implode("\n", $lines), implode("\r\n", $headers));
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET' || $method === 'PATCH') {
    if (!dineease_owner_configured()) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => dineease_owner_setup_error()]);
        exit;
    }
    if (!signup_owner_ok()) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => 'Invalid owner code']);
        exit;
    }
}

$lock = fopen($lockFile, 'c+');
if ($lock === false || !flock($lock, LOCK_EX)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Could not lock signups']);
    exit;
}

try {
    $signups = signup_read($signupFile);
    if (!isset($signups['entries']) || !is_array($signups['entries'])) {
        $signups = ['entries' => signup_is_list($signups) ? $signups : []];
    }

    if ($method === 'GET') {
        echo json_encode(['ok' => true, 'signups' => $signups['entries']]);
        exit;
    }

    if ($method === 'PATCH') {
        $body = signup_body($maxBytes);
        $id = signup_text($body['id'] ?? '', 80);
        $status = signup_text($body['status'] ?? '', 20);
        if ($id === '' || !in_array($status, ['approved', 'archived', 'new'], true)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Invalid signup update']);
            exit;
        }
        $found = false;
        foreach ($signups['entries'] as &$entry) {
            if (!is_array($entry) || (string) ($entry['id'] ?? '') !== $id) {
                continue;
            }
            $entry['status'] = $status;
            $entry['updatedAt'] = gmdate('c');
            $found = true;
            break;
        }
        unset($entry);
        if (!$found) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Signup not found']);
            exit;
        }
        signup_write($signupFile, $signups);
        echo json_encode(['ok' => true, 'signups' => $signups['entries']]);
        exit;
    }

    if ($method !== 'POST') {
        http_response_code(405);
        echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
        exit;
    }

    $body = signup_body($maxBytes);
    $honeypot = signup_text($body['website'] ?? $body['company'] ?? '', 200);
    if ($honeypot !== '') {
        echo json_encode(['ok' => true, 'dropped' => true]);
        exit;
    }

    if (!signup_rate_allow($rateFile, $signupLimit, $signupWindow)) {
        http_response_code(429);
        echo json_encode(['ok' => false, 'error' => 'Please wait a few minutes and try again']);
        exit;
    }

    $restaurantName = signup_text($body['restaurantName'] ?? '', 120);
    $ownerName = signup_text($body['ownerName'] ?? '', 80);
    $ownerPhone = signup_text($body['ownerPhone'] ?? '', 40);
    $ownerEmail = signup_text($body['ownerEmail'] ?? '', 120);
    $sameAsOwner = !empty($body['managerSameAsOwner']);
    $managerName = $sameAsOwner ? $ownerName : signup_text($body['managerName'] ?? '', 80);
    $managerPhone = $sameAsOwner ? $ownerPhone : signup_text($body['managerPhone'] ?? '', 40);
    $managerEmail = $sameAsOwner ? $ownerEmail : signup_text($body['managerEmail'] ?? '', 120);
    $cityState = signup_text($body['cityState'] ?? '', 80);
    if ($cityState === '') {
        $cityState = 'Green Bay, WI';
    }
    $tableCount = (int) ($body['tableCount'] ?? 0);
    $rawUrl = signup_text($body['websiteUrl'] ?? '', 200);
    $websiteUrl = signup_url($rawUrl);
    if ($rawUrl !== '' && $websiteUrl === '') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Enter a website or Facebook URL that starts with http:// or https://']);
        exit;
    }
    $allowSiteImport = $websiteUrl !== '' && !empty($body['allowSiteImport']);
    $streetAddress = signup_text($body['streetAddress'] ?? '', 160);
    $restaurantPhone = signup_text($body['restaurantPhone'] ?? '', 40);
    $hours = signup_text($body['hours'] ?? '', 120);
    $cuisine = signup_text($body['cuisine'] ?? '', 120);
    $notes = signup_text($body['notes'] ?? '', 500);

    if ($restaurantName === '' || $ownerName === '' || $ownerPhone === '' || !signup_email_ok($ownerEmail)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Restaurant name, owner name, owner phone, and owner email are required']);
        exit;
    }
    if (!$sameAsOwner && ($managerName === '' || $managerPhone === '' || !signup_email_ok($managerEmail))) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Project manager name, phone, and email are required unless they match the owner']);
        exit;
    }

    $entry = [
        'id' => 'sig_' . bin2hex(random_bytes(6)),
        'restaurantName' => $restaurantName,
        'ownerName' => $ownerName,
        'ownerPhone' => $ownerPhone,
        'ownerEmail' => $ownerEmail,
        'managerName' => $managerName,
        'managerPhone' => $managerPhone,
        'managerEmail' => $managerEmail,
        'managerSameAsOwner' => $sameAsOwner,
        'cityState' => $cityState,
        'tableCount' => $tableCount > 0 ? $tableCount : null,
        'websiteUrl' => $websiteUrl,
        'allowSiteImport' => $allowSiteImport,
        'streetAddress' => $streetAddress,
        'restaurantPhone' => $restaurantPhone,
        'hours' => $hours,
        'cuisine' => $cuisine,
        'notes' => $notes,
        'status' => 'new',
        'createdAt' => gmdate('c'),
    ];
    array_unshift($signups['entries'], $entry);
    if (!signup_write($signupFile, $signups)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Could not save signup']);
        exit;
    }
    $mailed = signup_notify($entry);
    echo json_encode(['ok' => true, 'id' => $entry['id'], 'mailed' => $mailed]);
} finally {
    flock($lock, LOCK_UN);
    fclose($lock);
}
