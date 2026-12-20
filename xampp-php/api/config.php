<?php
declare(strict_types=1);

/**
 * AquaCare XAMPP MySQL / MariaDB Database & Runtime Configuration
 * Update DB_HOST / DB_NAME / DB_USER / DB_PASS or set environment variables.
 */

define('DB_HOST', getenv('DB_HOST') ?: '127.0.0.1');
define('DB_PORT', getenv('DB_PORT') ?: '3306');
define('DB_NAME', getenv('DB_NAME') ?: 'aquacare_db');
define('DB_USER', getenv('DB_USER') ?: 'root');
define('DB_PASS', getenv('DB_PASS') !== false ? (string) getenv('DB_PASS') : '');

define('TOKEN_TTL_SEC', 12 * 60 * 60);

function getEnvAdminPasscode(): string
{
    return trim((string) (getenv('ADMIN_PASSCODE') ?: ''));
}

function getJwtSecret(): string
{
    $envSecret = trim((string) (getenv('SESSION_SECRET') ?: ''));
    if ($envSecret !== '') {
        return $envSecret;
    }

    $secretFile = __DIR__ . '/.jwt_secret';
    if (is_file($secretFile)) {
        $stored = trim((string) file_get_contents($secretFile));
        if (strlen($stored) >= 32) {
            return $stored;
        }
    }

    $generated = bin2hex(random_bytes(32));
    @file_put_contents($secretFile, $generated, LOCK_EX);
    return $generated;
}

function getPdo(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        DB_HOST,
        DB_PORT,
        DB_NAME
    );

    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $pdo;
}
