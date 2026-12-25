<?php
declare(strict_types=1);

$OWNER_CODE = 'CHANGE-ME-BEFORE-LIVE';
$NOTIFY_EMAIL = 'owner@example.com';
$MAIL_FROM = 'noreply@example.com';

$configFile = __DIR__ . '/owner-config.php';
if (is_file($configFile)) {
    require $configFile;
}

$OWNER_CODE = trim((string) $OWNER_CODE);
$NOTIFY_EMAIL = trim((string) $NOTIFY_EMAIL);
$MAIL_FROM = trim((string) $MAIL_FROM) ?: 'noreply@example.com';

function dineease_owner_configured(): bool
{
    global $OWNER_CODE;
    return $OWNER_CODE !== '' && $OWNER_CODE !== 'CHANGE-ME-BEFORE-LIVE';
}

function dineease_owner_setup_error(): string
{
    return 'Create api/store/owner-config.php before using Owner Admin';
}
