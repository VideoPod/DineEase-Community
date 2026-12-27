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

function signup_write_compact(string $file, array $data): bool
{
    $encoded = json_encode($data, JSON_UNESCAPED_SLASHES);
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

function signup_header_safe(string $value): string
{
    return trim(str_replace(["\r", "\n"], ' ', $value));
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

function signup_base_url(): string
{
    $host = trim((string) ($_SERVER['HTTP_HOST'] ?? ''));
    $host = preg_replace('/[^a-zA-Z0-9\.\-:]/', '', $host);
    if (
        !is_string($host)
        || $host === ''
        || stripos($host, 'localhost') === 0
        || strpos($host, '127.0.0.1') === 0
    ) {
        return 'https://dineease.realwis.com';
    }
    return 'https://' . $host;
}

function signup_recipients(array $entry): array
{
    $emails = [];
    $seen = [];
    foreach (['ownerEmail', 'managerEmail'] as $field) {
        $email = signup_header_safe((string) ($entry[$field] ?? ''));
        if (!signup_email_ok($email)) {
            continue;
        }
        $lower = strtolower($email);
        if (!isset($seen[$lower])) {
            $seen[$lower] = true;
            $emails[] = $email;
        }
    }
    return $emails;
}

function signup_slugify(string $name): string
{
    $slug = strtolower(trim($name));
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug);
    $slug = is_string($slug) ? trim($slug, '-') : '';
    return $slug !== '' ? $slug : 'new-venue';
}

function signup_generate_pin(): string
{
    $blocked = [
        '0000', '1111', '2222', '3333', '4444', '5555',
        '6666', '7777', '8888', '9999', '1234', '4321',
    ];
    for ($i = 0; $i < 20; $i += 1) {
        $pin = str_pad((string) random_int(1000, 9999), 4, '0', STR_PAD_LEFT);
        if (!in_array($pin, $blocked, true)) {
            return $pin;
        }
    }
    return '4829';
}

function signup_make_tables(int $tableCount): array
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

function signup_ensure_venue(string $storeDir, array $entry): array
{
    $stateFile = $storeDir . '/dineease-state.json';
    $seedFile = $storeDir . '/seed-state.json';
    $stateLockFile = $storeDir . '/dineease-state.lock';

    $stateLock = fopen($stateLockFile, 'c+');
    if ($stateLock === false || !flock($stateLock, LOCK_EX)) {
        return ['ok' => false, 'error' => 'Could not lock venue store'];
    }

    try {
        $state = signup_read($stateFile);
        if (!isset($state['venues']) || !is_array($state['venues'])) {
            $seed = signup_read($seedFile);
            if (isset($seed['venues']) && is_array($seed['venues'])) {
                $state = $seed;
            } else {
                $state = ['venues' => [], 'reservations' => [], 'waitlist' => [], 'version' => 0];
            }
        }
        if (!isset($state['reservations']) || !is_array($state['reservations'])) {
            $state['reservations'] = [];
        }
        if (!isset($state['waitlist']) || !is_array($state['waitlist'])) {
            $state['waitlist'] = [];
        }

        $restaurantName = signup_text($entry['restaurantName'] ?? '', 120);
        if ($restaurantName === '') {
            return ['ok' => false, 'error' => 'Restaurant name is missing on signup'];
        }
        $existingSlug = signup_text($entry['venueSlug'] ?? '', 80);
        $targetSlug = signup_slugify($restaurantName);
        $targetLower = strtolower($restaurantName);

        foreach ($state['venues'] as &$venue) {
            if (!is_array($venue)) {
                continue;
            }
            $vSlug = (string) ($venue['slug'] ?? '');
            $vNameLower = strtolower(trim((string) ($venue['name'] ?? '')));
            if (
                ($existingSlug !== '' && $vSlug === $existingSlug)
                || $vSlug === $targetSlug
                || ($vNameLower !== '' && $vNameLower === $targetLower)
            ) {
                $pin = (string) ($venue['hostPin'] ?? '');
                if (!preg_match('/^\d{4}$/', $pin)) {
                    $pin = signup_generate_pin();
                    $venue['hostPin'] = $pin;
                    $state['version'] = ((int) ($state['version'] ?? 0)) + 1;
                    if (!signup_write_compact($stateFile, $state)) {
                        return ['ok' => false, 'error' => 'Could not update venue PIN'];
                    }
                }
                unset($venue);
                return [
                    'ok' => true,
                    'venueSlug' => $vSlug !== '' ? $vSlug : $targetSlug,
                    'hostPin' => $pin,
                    'createdVenue' => false,
                ];
            }
        }
        unset($venue);

        $taken = [];
        foreach ($state['venues'] as $venue) {
            if (is_array($venue)) {
                $taken[(string) ($venue['slug'] ?? '')] = true;
            }
        }
        $slug = $targetSlug;
        $n = 2;
        while (isset($taken[$slug])) {
            $slug = $targetSlug . '-' . $n;
            $n += 1;
        }

        $tableCount = (int) ($entry['tableCount'] ?? 8);
        if ($tableCount <= 0) {
            $tableCount = 8;
        }
        $city = signup_text($entry['cityState'] ?? '', 80);
        if ($city === '') {
            $city = 'Green Bay, WI';
        }
        $address = signup_text($entry['streetAddress'] ?? '', 160);
        if ($address === '') {
            $address = $city;
        }
        $phone = signup_text($entry['restaurantPhone'] ?? '', 40);
        if ($phone === '') {
            $phone = signup_text($entry['managerPhone'] ?? '', 40);
        }
        if ($phone === '') {
            $phone = signup_text($entry['ownerPhone'] ?? '', 40);
        }
        $tagline = signup_text($entry['cuisine'] ?? '', 160);
        if ($tagline === '') {
            $tagline = 'Neighborhood dining';
        }
        $hoursNote = signup_text($entry['hours'] ?? '', 120);
        $hostPin = signup_generate_pin();

        $hours = [];
        for ($day = 0; $day <= 6; $day += 1) {
            $hours[] = ['day' => $day, 'open' => '11:00', 'close' => '21:00', 'closed' => $day === 1];
        }

        $newVenue = [
            'id' => 'ven_' . bin2hex(random_bytes(5)),
            'slug' => $slug,
            'name' => $restaurantName,
            'address' => $address,
            'city' => $city,
            'tagline' => $tagline,
            'description' => $tagline,
            'phone' => $phone,
            'hoursNote' => $hoursNote,
            'badges' => [],
            'hours' => $hours,
            'maxCoversPerSlot' => max(8, $tableCount * 2),
            'packersGameDayMode' => false,
            'fridayFishFryMode' => false,
            'hostPin' => $hostPin,
            'sections' => ['Main Dining', 'Bar & Lounge'],
            'blackouts' => [],
            'tables' => signup_make_tables($tableCount),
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

        $state['venues'][] = $newVenue;
        $state['version'] = ((int) ($state['version'] ?? 0)) + 1;
        if (!signup_write_compact($stateFile, $state)) {
            return ['ok' => false, 'error' => 'Could not save new venue'];
        }

        return [
            'ok' => true,
            'venueSlug' => $slug,
            'hostPin' => $hostPin,
            'createdVenue' => true,
        ];
    } finally {
        flock($stateLock, LOCK_UN);
        fclose($stateLock);
    }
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
    $restaurant = signup_header_safe((string) ($entry['restaurantName'] ?? 'Restaurant'));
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
    $reply = signup_header_safe((string) ($entry['ownerEmail'] ?? $MAIL_FROM));
    $headers = [
        'From: ' . signup_header_safe($MAIL_FROM),
        'Reply-To: ' . $reply,
        'Content-Type: text/plain; charset=UTF-8',
    ];
    return @mail($NOTIFY_EMAIL, $subject, implode("\n", $lines), implode("\r\n", $headers));
}

function signup_send_received(array $entry): bool
{
    $recipients = signup_recipients($entry);
    if ($recipients === []) {
        return false;
    }
    global $NOTIFY_EMAIL, $MAIL_FROM;
    $restaurant = signup_header_safe((string) ($entry['restaurantName'] ?? 'your restaurant'));
    $ownerName = trim((string) ($entry['ownerName'] ?? ''));
    $greeting = $ownerName !== '' ? 'Hi ' . $ownerName . ',' : 'Hello,';
    $contactEmail = signup_email_ok($NOTIFY_EMAIL) && $NOTIFY_EMAIL !== 'owner@example.com'
        ? $NOTIFY_EMAIL
        : 'murph@realwis.com';

    $subject = 'Welcome to DineEase — We received your signup for ' . $restaurant;
    $lines = [
        $greeting,
        '',
        'Thank you for signing up ' . $restaurant . ' for DineEase! I have your details and will review everything so we can get your free restaurant page set up.',
        '',
        'Next Step — Your Dish Photos (Completely Up to You):',
        'One of the best parts of your DineEase page is the clean, easy-to-read photo menu that makes your food look irresistible. Whenever you are ready, you have two easy choices:',
        '',
        '1. Reply to this email — or text (920) 785-1219 — with 4 to 6 photos of your favorite dishes, OR',
        '2. Reply and let me know it is okay to use the food photos you are currently using on your own website or Facebook page.',
        '',
        'You are completely in charge of your business and your listing. Nothing goes on your menu or goes live without your approval, and you can swap or update photos anytime you like.',
        '',
        'Once I have your page ready, I will send over your live links and 4-digit Host PIN. If you have any questions in the meantime, just reply to this email or give me a call or text.',
        '',
        'Best,',
        'Jim Murphy',
        'Real Wisconsin Website Design',
        '(920) 785-1219 | ' . $contactEmail,
        'https://realwis.com/',
    ];
    $headers = [
        'From: ' . signup_header_safe($MAIL_FROM),
        'Reply-To: ' . signup_header_safe($contactEmail),
        'Content-Type: text/plain; charset=UTF-8',
    ];
    return @mail(implode(', ', $recipients), $subject, implode("\n", $lines), implode("\r\n", $headers));
}

function signup_send_welcome(array $entry, string $venueSlug, string $hostPin, string $baseUrl): bool
{
    $recipients = signup_recipients($entry);
    if ($recipients === []) {
        return false;
    }
    global $NOTIFY_EMAIL, $MAIL_FROM;
    $restaurant = signup_header_safe((string) ($entry['restaurantName'] ?? 'your restaurant'));
    $ownerName = trim((string) ($entry['ownerName'] ?? ''));
    $greeting = $ownerName !== '' ? 'Hi ' . $ownerName . ',' : 'Hello,';
    $contactEmail = signup_email_ok($NOTIFY_EMAIL) && $NOTIFY_EMAIL !== 'owner@example.com'
        ? $NOTIFY_EMAIL
        : 'murph@realwis.com';
    $publicUrl = $baseUrl . '/venue/' . $venueSlug;
    $hostUrl = $baseUrl . '/host/' . $venueSlug;

    $subject = 'Your DineEase page is live — ' . $restaurant;
    $lines = [
        $greeting,
        '',
        'Great news — your DineEase page for ' . $restaurant . ' is live!',
        '',
        'Your Public Restaurant Page:',
        $publicUrl,
        '',
        'Your Host Dashboard (reservations, live waitlist & tables):',
        $hostUrl,
        '',
        'Your 4-Digit Host PIN: ' . $hostPin,
        '',
        'Keep that Host PIN handy at your host stand so your team can manage bookings, walk-ins, and wait times anytime.',
        '',
        'Your Dish Photos (Completely Up to You):',
        'If you have not sent dish photos yet — or ever want to swap them out — you have two easy choices:',
        '',
        '1. Reply to this email — or text (920) 785-1219 — with 4 to 6 photos of your favorite dishes, OR',
        '2. Reply and let me know it is okay to use the food photos you are currently using on your own website or Facebook page.',
        '',
        'You are completely in charge of your business and your listing. Nothing goes on your menu without your approval, and you can request tweaks to your hours, tables, or menu photos anytime.',
        '',
        'Best,',
        'Jim Murphy',
        'Real Wisconsin Website Design',
        '(920) 785-1219 | ' . $contactEmail,
        'https://realwis.com/',
    ];
    $headers = [
        'From: ' . signup_header_safe($MAIL_FROM),
        'Reply-To: ' . signup_header_safe($contactEmail),
        'Content-Type: text/plain; charset=UTF-8',
    ];
    return @mail(implode(', ', $recipients), $subject, implode("\n", $lines), implode("\r\n", $headers));
}

function signup_send_changes(array $entry, string $note, string $baseUrl): bool
{
    $recipients = signup_recipients($entry);
    if ($recipients === []) {
        return false;
    }
    global $NOTIFY_EMAIL, $MAIL_FROM;
    $restaurant = signup_header_safe((string) ($entry['restaurantName'] ?? 'your restaurant'));
    $ownerName = trim((string) ($entry['ownerName'] ?? ''));
    $greeting = $ownerName !== '' ? 'Hi ' . $ownerName . ',' : 'Hello,';
    $contactEmail = signup_email_ok($NOTIFY_EMAIL) && $NOTIFY_EMAIL !== 'owner@example.com'
        ? $NOTIFY_EMAIL
        : 'murph@realwis.com';
    $signupUrl = $baseUrl . '/signup';

    $subject = 'Quick update needed for your DineEase listing — ' . $restaurant;
    $lines = [
        $greeting,
        '',
        'Thanks for submitting ' . $restaurant . ' to DineEase! Before we flip your page live, could you send over a quick update?',
        '',
        'Note from Jim:',
        $note,
        '',
        'You can reply directly to this email (' . $contactEmail . '), call/text (920) 785-1219, or resubmit the quick form here:',
        $signupUrl,
        '',
        'Once we have that, I will get your listing right up and live.',
        '',
        'Best,',
        'Jim Murphy',
        'Real Wisconsin Website Design',
        '(920) 785-1219 | ' . $contactEmail,
    ];
    $headers = [
        'From: ' . signup_header_safe($MAIL_FROM),
        'Reply-To: ' . signup_header_safe($contactEmail),
        'Content-Type: text/plain; charset=UTF-8',
    ];
    return @mail(implode(', ', $recipients), $subject, implode("\n", $lines), implode("\r\n", $headers));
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
        $action = signup_text($body['action'] ?? '', 40);
        if ($id === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Missing signup id']);
            exit;
        }

        $targetIndex = -1;
        foreach ($signups['entries'] as $idx => $entry) {
            if (is_array($entry) && (string) ($entry['id'] ?? '') === $id) {
                $targetIndex = (int) $idx;
                break;
            }
        }
        if ($targetIndex < 0) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Signup not found']);
            exit;
        }

        if ($action === 'approve') {
            $entry = $signups['entries'][$targetIndex];
            $venueResult = signup_ensure_venue($storeDir, $entry);
            if (empty($venueResult['ok'])) {
                http_response_code(500);
                echo json_encode([
                    'ok' => false,
                    'error' => (string) ($venueResult['error'] ?? 'Could not activate venue'),
                ]);
                exit;
            }
            $now = gmdate('c');
            $venueSlug = (string) $venueResult['venueSlug'];
            $hostPin = (string) $venueResult['hostPin'];
            $createdVenue = !empty($venueResult['createdVenue']);

            $entry['status'] = 'approved';
            $entry['approvedAt'] = $now;
            $entry['updatedAt'] = $now;
            $entry['venueSlug'] = $venueSlug;
            $entry['hostPin'] = $hostPin;
            $signups['entries'][$targetIndex] = $entry;

            if (!signup_write($signupFile, $signups)) {
                http_response_code(500);
                echo json_encode(['ok' => false, 'error' => 'Could not save approved signup']);
                exit;
            }

            $mailed = signup_send_welcome($entry, $venueSlug, $hostPin, signup_base_url());
            echo json_encode([
                'ok' => true,
                'signups' => $signups['entries'],
                'entry' => $entry,
                'venueSlug' => $venueSlug,
                'hostPin' => $hostPin,
                'createdVenue' => $createdVenue,
                'mailed' => $mailed,
            ]);
            exit;
        }

        if ($action === 'request_changes') {
            $note = signup_text($body['note'] ?? '', 1000);
            if ($note === '') {
                http_response_code(400);
                echo json_encode(['ok' => false, 'error' => 'Please enter a short note for the restaurant owner']);
                exit;
            }
            $now = gmdate('c');
            $entry = $signups['entries'][$targetIndex];
            $entry['status'] = 'needs_changes';
            $entry['reviewNote'] = $note;
            $entry['reviewedAt'] = $now;
            $entry['updatedAt'] = $now;
            $signups['entries'][$targetIndex] = $entry;

            if (!signup_write($signupFile, $signups)) {
                http_response_code(500);
                echo json_encode(['ok' => false, 'error' => 'Could not save review note']);
                exit;
            }

            $mailed = signup_send_changes($entry, $note, signup_base_url());
            echo json_encode([
                'ok' => true,
                'signups' => $signups['entries'],
                'entry' => $entry,
                'mailed' => $mailed,
            ]);
            exit;
        }

        $status = signup_text($body['status'] ?? '', 20);
        if (!in_array($status, ['approved', 'archived', 'new', 'needs_changes'], true)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Invalid signup update']);
            exit;
        }
        $signups['entries'][$targetIndex]['status'] = $status;
        $signups['entries'][$targetIndex]['updatedAt'] = gmdate('c');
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
    $ownerMailed = signup_send_received($entry);
    echo json_encode(['ok' => true, 'id' => $entry['id'], 'mailed' => $mailed, 'ownerMailed' => $ownerMailed]);
} finally {
    flock($lock, LOCK_UN);
    fclose($lock);
}
