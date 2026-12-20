<?php
declare(strict_types=1);

function base64UrlEncode(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode(string $data): string|false
{
    $remainder = strlen($data) % 4;
    if ($remainder !== 0) {
        $data .= str_repeat('=', 4 - $remainder);
    }
    return base64_decode(strtr($data, '-_', '+/'), true);
}

function signToken(array $payload): string
{
    $encoded = base64UrlEncode(json_encode($payload, JSON_UNESCAPED_SLASHES));
    $sig = base64UrlEncode(hash_hmac('sha256', $encoded, getJwtSecret(), true));
    return $encoded . '.' . $sig;
}

function isTokenRevoked(string $token): bool
{
    $file = __DIR__ . '/.revoked_tokens.json';
    if (!is_file($file)) {
        return false;
    }
    $data = json_decode((string) file_get_contents($file), true);
    if (!is_array($data)) {
        return false;
    }
    return isset($data[hash('sha256', $token)]);
}

function revokeToken(string $token): void
{
    $file = __DIR__ . '/.revoked_tokens.json';
    $data = [];
    if (is_file($file)) {
        $parsed = json_decode((string) file_get_contents($file), true);
        if (is_array($parsed)) {
            $data = $parsed;
        }
    }
    $now = time();
    foreach ($data as $k => $exp) {
        if (!is_int($exp) || $exp <= $now) {
            unset($data[$k]);
        }
    }
    $data[hash('sha256', $token)] = $now + TOKEN_TTL_SEC;
    @file_put_contents($file, json_encode($data), LOCK_EX);
}

function verifyToken(string $token): ?array
{
    if ($token === '' || isTokenRevoked($token)) {
        return null;
    }
    $parts = explode('.', $token);
    if (count($parts) !== 2) {
        return null;
    }
    [$encoded, $sig] = $parts;
    if ($encoded === '' || $sig === '') {
        return null;
    }

    $expectedSig = base64UrlEncode(hash_hmac('sha256', $encoded, getJwtSecret(), true));
    if (!hash_equals($expectedSig, $sig)) {
        return null;
    }

    $raw = base64UrlDecode($encoded);
    if ($raw === false) {
        return null;
    }
    $parsed = json_decode($raw, true);
    if (
        !is_array($parsed) ||
        !isset($parsed['uid'], $parsed['role'], $parsed['ver'], $parsed['exp']) ||
        !in_array($parsed['role'], ['Admin', 'Staff'], true)
    ) {
        return null;
    }

    if (time() * 1000 >= (int) $parsed['exp']) {
        return null;
    }

    return $parsed;
}

function extractBearerToken(): ?string
{
    $header = $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
        ?? '';
    if ($header === '' && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        foreach ($headers as $k => $v) {
            if (strtolower((string) $k) === 'authorization') {
                $header = (string) $v;
                break;
            }
        }
    }
    if (!str_starts_with($header, 'Bearer ')) {
        return null;
    }
    $token = trim(substr($header, 7));
    return $token !== '' ? $token : null;
}

function toPublicUser(array $u): array
{
    $envPass = getEnvAdminPasscode();
    return [
        'id' => (int) $u['id'],
        'username' => (string) $u['username'],
        'displayName' => (string) $u['display_name'],
        'role' => $u['role'] === 'Admin' ? 'Admin' : 'Staff',
        'active' => (bool) ((int) $u['active']),
        'createdAt' => (string) $u['created_at'],
        'isEnvManaged' => $envPass !== '' && strtolower((string) $u['username']) === 'admin',
    ];
}

function requireAuth(PDO $pdo): array
{
    $token = extractBearerToken();
    if ($token === null) {
        jsonOut(401, ['error' => 'UNAUTHORIZED']);
    }
    $payload = verifyToken($token);
    if ($payload === null) {
        jsonOut(401, ['error' => 'INVALID_SESSION']);
    }

    $stmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([(int) $payload['uid']]);
    $user = $stmt->fetch();

    if (
        !$user ||
        !(bool) ((int) $user['active']) ||
        ((int) ($user['token_version'] ?: 1)) !== (int) $payload['ver']
    ) {
        jsonOut(401, ['error' => 'INVALID_SESSION']);
    }

    return ['user' => $user, 'token' => $token];
}

function requireAdmin(array $user): void
{
    if (($user['role'] ?? '') !== 'Admin') {
        jsonOut(403, ['error' => 'FORBIDDEN']);
    }
}

function getClientIpKey(): string
{
    return $_SERVER['REMOTE_ADDR'] ?? 'local';
}

function loadLoginFailures(): array
{
    $file = __DIR__ . '/.login_failures.json';
    if (!is_file($file)) {
        return [];
    }
    $data = json_decode((string) file_get_contents($file), true);
    return is_array($data) ? $data : [];
}

function saveLoginFailures(array $data): void
{
    $file = __DIR__ . '/.login_failures.json';
    @file_put_contents($file, json_encode($data), LOCK_EX);
}
