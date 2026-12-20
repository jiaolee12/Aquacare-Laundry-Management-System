<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/auth.php';

function jsonOut(int $status, array $data): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function isoNow(): string
{
    return gmdate('Y-m-d\TH:i:s.000\Z');
}

function utf8Len(string $value): int
{
    return function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : strlen($value);
}

function getSmsGatewayConfig(): array
{
    $semaphoreKey = trim((string) (getenv('SEMAPHORE_API_KEY') ?: ''));
    $semaphoreSender = trim((string) (getenv('SEMAPHORE_SENDER_NAME') ?: ''));
    if ($semaphoreKey !== '') {
        return [
            'provider' => 'semaphore',
            'configured' => true,
            'senderLabel' => $semaphoreSender !== '' ? $semaphoreSender : 'Semaphore',
        ];
    }

    $twilioSid = trim((string) (getenv('TWILIO_ACCOUNT_SID') ?: ''));
    $twilioToken = trim((string) (getenv('TWILIO_AUTH_TOKEN') ?: ''));
    $twilioFrom = trim((string) (getenv('TWILIO_FROM_NUMBER') ?: ''));
    if (preg_match('/^AC[a-fA-F0-9]{32}$/', $twilioSid) && $twilioToken !== '' && $twilioFrom !== '') {
        return [
            'provider' => 'twilio',
            'configured' => true,
            'senderLabel' => $twilioFrom,
        ];
    }

    return [
        'provider' => 'none',
        'configured' => false,
        'senderLabel' => '',
    ];
}

function normalizePhoneNumber(string $raw): ?string
{
    $cleaned = preg_replace('/[\s\-().]/', '', trim($raw));
    if ($cleaned === null || $cleaned === '') {
        return null;
    }
    $hasPlus = str_starts_with($cleaned, '+');
    $digits = preg_replace('/\D/', '', $cleaned) ?? '';
    if (strlen($digits) < 7 || strlen($digits) > 15) {
        return null;
    }
    if (!$hasPlus && strlen($digits) === 11 && str_starts_with($digits, '09')) {
        return '+63' . substr($digits, 1);
    }
    if (!$hasPlus && strlen($digits) === 12 && str_starts_with($digits, '639')) {
        return '+' . $digits;
    }
    return '+' . $digits;
}

function dispatchSmsViaGateway(string $toE164, string $message): array
{
    $cfg = getSmsGatewayConfig();
    if (!function_exists('curl_init')) {
        return [
            'ok' => false,
            'provider' => $cfg['provider'],
            'errorReason' => 'PHP cURL extension is not enabled in XAMPP php.ini',
        ];
    }

    if ($cfg['provider'] === 'semaphore') {
        $apiKey = trim((string) (getenv('SEMAPHORE_API_KEY') ?: ''));
        $senderName = trim((string) (getenv('SEMAPHORE_SENDER_NAME') ?: ''));
        $fields = [
            'apikey' => $apiKey,
            'number' => ltrim($toE164, '+'),
            'message' => $message,
        ];
        if ($senderName !== '') {
            $fields['sendername'] = $senderName;
        }

        $ch = curl_init('https://api.semaphore.co/api/v4/messages');
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => http_build_query($fields),
            CURLOPT_HTTPHEADER => ['Content-Type: application/x-www-form-urlencoded'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 10,
        ]);
        $respBody = curl_exec($ch);
        $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlErr = curl_error($ch);
        curl_close($ch);

        if ($respBody === false) {
            return ['ok' => false, 'provider' => 'semaphore', 'errorReason' => $curlErr ?: 'Network error'];
        }
        if ($httpCode < 200 || $httpCode >= 300) {
            return [
                'ok' => false,
                'provider' => 'semaphore',
                'errorReason' => 'HTTP ' . $httpCode . ': ' . substr((string) $respBody, 0, 180),
            ];
        }
        $parsed = json_decode((string) $respBody, true);
        $first = (is_array($parsed) && isset($parsed[0])) ? $parsed[0] : $parsed;
        $msgId = (is_array($first) && isset($first['message_id'])) ? (string) $first['message_id'] : null;
        return ['ok' => true, 'provider' => 'semaphore', 'providerMessageId' => $msgId];
    }

    if ($cfg['provider'] === 'twilio') {
        $sid = trim((string) (getenv('TWILIO_ACCOUNT_SID') ?: ''));
        $token = trim((string) (getenv('TWILIO_AUTH_TOKEN') ?: ''));
        $from = trim((string) (getenv('TWILIO_FROM_NUMBER') ?: ''));
        if (!preg_match('/^AC[a-fA-F0-9]{32}$/', $sid)) {
            return ['ok' => false, 'provider' => 'twilio', 'errorReason' => 'Invalid Twilio Account SID'];
        }
        $ch = curl_init("https://api.twilio.com/2010-04-01/Accounts/{$sid}/Messages.json");
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_USERPWD => $sid . ':' . $token,
            CURLOPT_POSTFIELDS => http_build_query([
                'To' => $toE164,
                'From' => $from,
                'Body' => $message,
            ]),
            CURLOPT_HTTPHEADER => ['Content-Type: application/x-www-form-urlencoded'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 10,
        ]);
        $respBody = curl_exec($ch);
        $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlErr = curl_error($ch);
        curl_close($ch);

        if ($respBody === false) {
            return ['ok' => false, 'provider' => 'twilio', 'errorReason' => $curlErr ?: 'Network error'];
        }
        $data = json_decode((string) $respBody, true);
        if ($httpCode < 200 || $httpCode >= 300) {
            return [
                'ok' => false,
                'provider' => 'twilio',
                'errorReason' => (is_array($data) && isset($data['message'])) ? (string) $data['message'] : ('HTTP ' . $httpCode),
            ];
        }
        return [
            'ok' => true,
            'provider' => 'twilio',
            'providerMessageId' => (is_array($data) && isset($data['sid'])) ? (string) $data['sid'] : null,
        ];
    }

    return ['ok' => false, 'provider' => 'none', 'errorReason' => 'SMS gateway is not configured'];
}

function readShopSnapshotMysql(PDO $pdo): array
{
    $customers = [];
    foreach ($pdo->query('SELECT id, name, contact, address, notes, created_at FROM customers ORDER BY id ASC') as $c) {
        $customers[] = [
            'id' => (int) $c['id'],
            'name' => (string) $c['name'],
            'contact' => (string) $c['contact'],
            'address' => (string) ($c['address'] ?? ''),
            'notes' => (string) ($c['notes'] ?? ''),
            'createdAt' => (string) $c['created_at'],
        ];
    }

    $paymentsByOrder = [];
    foreach ($pdo->query('SELECT order_id, payment_seq, amount, method, paid_at FROM order_payments ORDER BY order_id ASC, payment_seq ASC') as $p) {
        $oid = (int) $p['order_id'];
        $paymentsByOrder[$oid][] = [
            'id' => (int) $p['payment_seq'],
            'amount' => (float) $p['amount'],
            'method' => (string) $p['method'],
            'paidAt' => (string) $p['paid_at'],
        ];
    }

    $orders = [];
    foreach ($pdo->query('SELECT * FROM orders ORDER BY id ASC') as $o) {
        $oid = (int) $o['id'];
        $bagTags = json_decode((string) ($o['bag_tags_json'] ?? '[]'), true);
        $addOns = json_decode((string) ($o['add_ons_json'] ?? '[]'), true);
        $orders[] = [
            'id' => $oid,
            'customerName' => (string) $o['customer_name'],
            'contact' => (string) $o['contact'],
            'serviceId' => (string) $o['service_id'],
            'temperature' => (string) $o['temperature'],
            'weightKg' => (float) $o['weight_kg'],
            'itemCount' => (int) $o['item_count'],
            'notes' => (string) ($o['notes'] ?? ''),
            'createdAt' => (string) $o['created_at'],
            'pickupTime' => $o['pickup_time'] !== null ? (string) $o['pickup_time'] : null,
            'paidAt' => $o['paid_at'] !== null ? (string) $o['paid_at'] : null,
            'total' => (float) $o['total'],
            'amountPaid' => (float) $o['amount_paid'],
            'payments' => $paymentsByOrder[$oid] ?? [],
            'state' => (string) $o['state'],
            'processingStep' => (string) $o['processing_step'],
            'manualHold' => (bool) ((int) $o['manual_hold']),
            'stageIndex' => (int) $o['stage_index'],
            'machineName' => $o['machine_name'] !== null ? (string) $o['machine_name'] : null,
            'paid' => (bool) ((int) $o['paid']),
            'payMethod' => $o['pay_method'] !== null ? (string) $o['pay_method'] : null,
            'fulfillment' => (string) $o['fulfillment'],
            'address' => (string) ($o['address'] ?? ''),
            'rider' => (string) ($o['rider'] ?? ''),
            'deliveryTime' => (string) ($o['delivery_time'] ?? ''),
            'dispatchStatus' => (string) ($o['dispatch_status'] ?? 'NONE'),
            'bagCount' => max(1, (int) $o['bag_count']),
            'bagTags' => is_array($bagTags) ? $bagTags : [],
            'addOns' => is_array($addOns) ? $addOns : [],
            'addOnsTotal' => (float) $o['add_ons_total'],
        ];
    }

    $inventory = [];
    foreach ($pdo->query('SELECT id, stock, max_capacity, low_threshold, unit_type, total_used, last_restocked FROM inventory ORDER BY id ASC') as $inv) {
        $inventory[] = [
            'id' => (string) $inv['id'],
            'stock' => (float) $inv['stock'],
            'maxCapacity' => (float) $inv['max_capacity'],
            'lowThreshold' => (float) $inv['low_threshold'],
            'unitType' => ((string) $inv['unit_type']) === 'pcs' ? 'pcs' : 'ml',
            'totalUsed' => (float) $inv['total_used'],
            'lastRestocked' => $inv['last_restocked'] !== null ? (string) $inv['last_restocked'] : null,
        ];
    }

    $expenses = [];
    foreach ($pdo->query('SELECT id, category, description, amount, expense_date, notes, recorded_by, created_at FROM expenses ORDER BY id ASC') as $exp) {
        $expenses[] = [
            'id' => (int) $exp['id'],
            'category' => (string) $exp['category'],
            'description' => (string) $exp['description'],
            'amount' => (float) $exp['amount'],
            'date' => (string) $exp['expense_date'],
            'notes' => (string) ($exp['notes'] ?? ''),
            'recordedBy' => (string) ($exp['recorded_by'] ?? ''),
            'createdAt' => (string) $exp['created_at'],
        ];
    }

    $meta = [];
    foreach ($pdo->query('SELECT meta_key, meta_value FROM shop_state_meta') as $row) {
        $meta[(string) $row['meta_key']] = (string) $row['meta_value'];
    }

    $machines = json_decode($meta['machines_json'] ?? '[]', true);
    $queues = json_decode($meta['queues_json'] ?? '{"WASH":[],"DRY":[],"IRON":[]}', true);
    $pricing = isset($meta['pricing_json']) ? json_decode($meta['pricing_json'], true) : null;

    $out = [
        'clockMinutes' => isset($meta['clock_minutes']) ? (float) $meta['clock_minutes'] : 480,
        'nextId' => isset($meta['next_id']) ? (int) $meta['next_id'] : 1,
        'nextCustomerId' => isset($meta['next_customer_id']) ? (int) $meta['next_customer_id'] : 1,
        'nextExpenseId' => isset($meta['next_expense_id']) ? (int) $meta['next_expense_id'] : 1,
        'paused' => ($meta['paused'] ?? '0') === '1',
        'speedIdx' => isset($meta['speed_idx']) ? (int) $meta['speed_idx'] : 1,
        'customers' => $customers,
        'orders' => $orders,
        'inventory' => $inventory,
        'expenses' => $expenses,
        'machines' => is_array($machines) ? $machines : [],
        'queues' => is_array($queues) ? $queues : ['WASH' => [], 'DRY' => [], 'IRON' => []],
    ];
    if (is_array($pricing)) {
        $out['pricing'] = $pricing;
    }
    return $out;
}

function writeShopSnapshotMysql(PDO $pdo, array $snapshot): void
{
    $customers = isset($snapshot['customers']) && is_array($snapshot['customers']) ? $snapshot['customers'] : [];
    $orders = isset($snapshot['orders']) && is_array($snapshot['orders']) ? $snapshot['orders'] : [];
    $inventory = isset($snapshot['inventory']) && is_array($snapshot['inventory']) ? $snapshot['inventory'] : [];
    $expenses = isset($snapshot['expenses']) && is_array($snapshot['expenses']) ? $snapshot['expenses'] : [];

    $pdo->beginTransaction();
    try {
        $pdo->exec('DELETE FROM order_payments');
        $pdo->exec('DELETE FROM orders');
        $pdo->exec('DELETE FROM customers');
        $pdo->exec('DELETE FROM expenses');

        $insCust = $pdo->prepare(
            'INSERT INTO customers (id, name, contact, address, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)'
        );
        $customerKeyToId = [];
        foreach ($customers as $c) {
            if (!is_array($c)) {
                continue;
            }
            $cid = (int) ($c['id'] ?? 0);
            if ($cid <= 0) {
                continue;
            }
            $name = trim((string) ($c['name'] ?? ''));
            $contact = trim((string) ($c['contact'] ?? ''));
            $insCust->execute([
                $cid,
                $name,
                $contact,
                (string) ($c['address'] ?? ''),
                (string) ($c['notes'] ?? ''),
                !empty($c['createdAt']) ? (string) $c['createdAt'] : isoNow(),
            ]);
            $customerKeyToId[strtolower($name) . '|' . strtolower($contact)] = $cid;
        }

        $insOrder = $pdo->prepare(
            'INSERT INTO orders (
                id, customer_id, customer_name, contact, service_id, temperature, weight_kg, item_count, notes,
                created_at, pickup_time, paid_at, total, amount_paid, state, processing_step, manual_hold,
                stage_index, machine_name, paid, pay_method, fulfillment, address, rider, delivery_time,
                dispatch_status, bag_count, bag_tags_json, add_ons_json, add_ons_total
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $insPayment = $pdo->prepare(
            'INSERT INTO order_payments (order_id, payment_seq, amount, method, paid_at) VALUES (?, ?, ?, ?, ?)'
        );

        foreach ($orders as $o) {
            if (!is_array($o)) {
                continue;
            }
            $oid = (int) ($o['id'] ?? 0);
            if ($oid <= 0) {
                continue;
            }
            $custName = trim((string) ($o['customerName'] ?? ''));
            $custContact = trim((string) ($o['contact'] ?? ''));
            $linkedCustomerId = $customerKeyToId[strtolower($custName) . '|' . strtolower($custContact)] ?? null;

            $insOrder->execute([
                $oid,
                $linkedCustomerId,
                $custName,
                $custContact,
                (string) ($o['serviceId'] ?? 'WASH_DRY'),
                (string) ($o['temperature'] ?? 'COLD'),
                (float) ($o['weightKg'] ?? 0),
                (int) ($o['itemCount'] ?? 0),
                (string) ($o['notes'] ?? ''),
                !empty($o['createdAt']) ? (string) $o['createdAt'] : isoNow(),
                !empty($o['pickupTime']) ? (string) $o['pickupTime'] : null,
                !empty($o['paidAt']) ? (string) $o['paidAt'] : null,
                (float) ($o['total'] ?? 0),
                (float) ($o['amountPaid'] ?? 0),
                (string) ($o['state'] ?? 'QUEUED'),
                (string) ($o['processingStep'] ?? 'RECEIVED'),
                !empty($o['manualHold']) ? 1 : 0,
                (int) ($o['stageIndex'] ?? 0),
                !empty($o['machineName']) ? (string) $o['machineName'] : null,
                !empty($o['paid']) ? 1 : 0,
                !empty($o['payMethod']) ? (string) $o['payMethod'] : null,
                (string) ($o['fulfillment'] ?? 'WALK_IN'),
                (string) ($o['address'] ?? ''),
                (string) ($o['rider'] ?? ''),
                (string) ($o['deliveryTime'] ?? ''),
                (string) ($o['dispatchStatus'] ?? 'NONE'),
                max(1, (int) ($o['bagCount'] ?? 1)),
                json_encode(isset($o['bagTags']) && is_array($o['bagTags']) ? $o['bagTags'] : []),
                json_encode(isset($o['addOns']) && is_array($o['addOns']) ? $o['addOns'] : []),
                (float) ($o['addOnsTotal'] ?? 0),
            ]);

            if (!empty($o['payments']) && is_array($o['payments'])) {
                foreach ($o['payments'] as $idx => $p) {
                    if (!is_array($p)) {
                        continue;
                    }
                    $insPayment->execute([
                        $oid,
                        (int) ($p['id'] ?? ($idx + 1)),
                        (float) ($p['amount'] ?? 0),
                        (string) ($p['method'] ?? 'CASH'),
                        !empty($p['paidAt']) ? (string) $p['paidAt'] : isoNow(),
                    ]);
                }
            }
        }

        if (count($inventory) > 0) {
            $pdo->exec('DELETE FROM inventory');
            $insInv = $pdo->prepare(
                'INSERT INTO inventory (id, stock, max_capacity, low_threshold, unit_type, total_used, last_restocked) VALUES (?, ?, ?, ?, ?, ?, ?)'
            );
            foreach ($inventory as $item) {
                if (!is_array($item) || empty($item['id'])) {
                    continue;
                }
                $insInv->execute([
                    (string) $item['id'],
                    (float) ($item['stock'] ?? 0),
                    (float) ($item['maxCapacity'] ?? 100),
                    (float) ($item['lowThreshold'] ?? 0),
                    (($item['unitType'] ?? 'ml') === 'pcs') ? 'pcs' : 'ml',
                    (float) ($item['totalUsed'] ?? 0),
                    !empty($item['lastRestocked']) ? (string) $item['lastRestocked'] : null,
                ]);
            }
        }

        $insExp = $pdo->prepare(
            'INSERT INTO expenses (id, category, description, amount, expense_date, notes, recorded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        foreach ($expenses as $exp) {
            if (!is_array($exp)) {
                continue;
            }
            $eid = (int) ($exp['id'] ?? 0);
            if ($eid <= 0) {
                continue;
            }
            $insExp->execute([
                $eid,
                (string) ($exp['category'] ?? 'OTHER'),
                (string) ($exp['description'] ?? ''),
                (float) ($exp['amount'] ?? 0),
                (string) ($exp['date'] ?? ''),
                (string) ($exp['notes'] ?? ''),
                (string) ($exp['recordedBy'] ?? ''),
                !empty($exp['createdAt']) ? (string) $exp['createdAt'] : isoNow(),
            ]);
        }

        $upsertMeta = $pdo->prepare(
            'INSERT INTO shop_state_meta (meta_key, meta_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE meta_value = VALUES(meta_value)'
        );
        $metaPairs = [
            ['clock_minutes', (string) ($snapshot['clockMinutes'] ?? 480)],
            ['next_id', (string) max(1, (int) ($snapshot['nextId'] ?? 1))],
            ['next_customer_id', (string) max(1, (int) ($snapshot['nextCustomerId'] ?? 1))],
            ['next_expense_id', (string) max(1, (int) ($snapshot['nextExpenseId'] ?? 1))],
            ['paused', !empty($snapshot['paused']) ? '1' : '0'],
            ['speed_idx', (string) ((int) ($snapshot['speedIdx'] ?? 1))],
            ['machines_json', json_encode($snapshot['machines'] ?? [])],
            ['queues_json', json_encode($snapshot['queues'] ?? ['WASH' => [], 'DRY' => [], 'IRON' => []])],
        ];
        if (isset($snapshot['pricing']) && is_array($snapshot['pricing'])) {
            $metaPairs[] = ['pricing_json', json_encode($snapshot['pricing'])];
        }
        foreach ($metaPairs as [$k, $v]) {
            $upsertMeta->execute([$k, (string) $v]);
        }

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
}

try {
    $pdo = getPdo();
} catch (Throwable $e) {
    jsonOut(500, ['error' => 'DATABASE_CONNECTION_FAILED']);
}

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$route = trim((string) ($_GET['route'] ?? ''), '/');
if ($route === '' && !empty($_SERVER['PATH_INFO'])) {
    $route = trim((string) $_SERVER['PATH_INFO'], '/');
}

// ============================================================================
// AUTH ROUTES
// ============================================================================
if ($method === 'GET' && $route === 'auth/status') {
    $envPass = getEnvAdminPasscode();
    $hasAdmin = (bool) $pdo->query("SELECT 1 FROM users WHERE role = 'Admin' AND active = 1 LIMIT 1")->fetchColumn();
    $recStmt = $pdo->prepare('SELECT meta_value FROM shop_state_meta WHERE meta_key = ? LIMIT 1');
    $recStmt->execute(['owner_recovery_hash']);
    $recHash = (string) ($recStmt->fetchColumn() ?: '');
    jsonOut(200, [
        'needsSetup' => !$hasAdmin && $envPass === '',
        'envAdminActive' => $envPass !== '',
        'recoveryConfigured' => $recHash !== '' || $envPass !== '',
    ]);
}

if ($method === 'POST' && $route === 'auth/setup') {
    $envPass = getEnvAdminPasscode();
    $hasAdmin = (bool) $pdo->query("SELECT 1 FROM users WHERE role = 'Admin' AND active = 1 LIMIT 1")->fetchColumn();
    if ($envPass !== '' || $hasAdmin) {
        jsonOut(409, ['error' => 'SETUP_ALREADY_COMPLETED']);
    }

    $body = readJsonBody();
    $username = trim((string) ($body['username'] ?? ''));
    $displayName = trim((string) ($body['displayName'] ?? ''));
    $password = (string) ($body['password'] ?? '');
    $recoveryCode = trim((string) ($body['recoveryCode'] ?? ''));

    if (!preg_match('/^[a-zA-Z0-9_.-]{3,32}$/', $username)) {
        jsonOut(400, ['error' => 'INVALID_USERNAME']);
    }
    if ($displayName === '' || utf8Len($displayName) > 60) {
        jsonOut(400, ['error' => 'INVALID_DISPLAY_NAME']);
    }
    if (strlen($password) < 6 || strlen($password) > 128) {
        jsonOut(400, ['error' => 'INVALID_PASSWORD_LENGTH']);
    }
    if ($recoveryCode !== '' && (strlen($recoveryCode) < 6 || strlen($recoveryCode) > 128)) {
        jsonOut(400, ['error' => 'INVALID_RECOVERY_CODE_LENGTH']);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $pdo->prepare(
        "INSERT INTO users (username, display_name, role, password_hash, active, token_version, created_at) VALUES (?, ?, 'Admin', ?, 1, 1, ?)"
    );
    $stmt->execute([$username, $displayName, $hash, isoNow()]);
    $uid = (int) $pdo->lastInsertId();

    if ($recoveryCode !== '') {
        $upMeta = $pdo->prepare(
            'INSERT INTO shop_state_meta (meta_key, meta_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE meta_value = VALUES(meta_value)'
        );
        $upMeta->execute(['owner_recovery_hash', password_hash($recoveryCode, PASSWORD_DEFAULT)]);
    }

    $uStmt = $pdo->prepare('SELECT * FROM users WHERE id = ?');
    $uStmt->execute([$uid]);
    $user = $uStmt->fetch();

    $token = signToken([
        'uid' => $uid,
        'role' => 'Admin',
        'ver' => 1,
        'exp' => (time() + TOKEN_TTL_SEC) * 1000,
    ]);
    jsonOut(201, ['token' => $token, 'user' => toPublicUser($user)]);
}

if ($method === 'POST' && $route === 'auth/login') {
    $ipKey = getClientIpKey();
    $failures = loadLoginFailures();
    $rec = $failures[$ipKey] ?? null;
    $nowMs = (int) round(microtime(true) * 1000);
    if (is_array($rec) && ($rec['lockedUntil'] ?? 0) > $nowMs) {
        jsonOut(429, ['error' => 'TOO_MANY_ATTEMPTS', 'retryAfterMs' => $rec['lockedUntil'] - $nowMs]);
    }

    $body = readJsonBody();
    $username = trim((string) ($body['username'] ?? ''));
    $password = (string) ($body['password'] ?? '');
    if ($username === '' || $password === '') {
        jsonOut(400, ['error' => 'INVALID_CREDENTIALS']);
    }

    $stmt = $pdo->prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1');
    $stmt->execute([$username]);
    $matchedUser = $stmt->fetch();

    $envPass = getEnvAdminPasscode();
    $authenticated = false;

    if ($envPass !== '' && strtolower($username) === 'admin') {
        if (hash_equals(hash('sha256', $envPass), hash('sha256', $password))) {
            if (!$matchedUser) {
                $ins = $pdo->prepare(
                    "INSERT INTO users (username, display_name, role, password_hash, active, token_version, created_at) VALUES ('admin', 'Store Admin', 'Admin', '', 1, 1, ?)"
                );
                $ins->execute([isoNow()]);
                $uid = (int) $pdo->lastInsertId();
                $uStmt = $pdo->prepare('SELECT * FROM users WHERE id = ?');
                $uStmt->execute([$uid]);
                $matchedUser = $uStmt->fetch();
            }
            $authenticated = true;
        }
    } elseif ($matchedUser && !empty($matchedUser['password_hash'])) {
        $authenticated = password_verify($password, (string) $matchedUser['password_hash']);
    }

    if (!$authenticated || !$matchedUser) {
        $prevCount = (is_array($rec) && ($rec['lockedUntil'] ?? 0) <= $nowMs) ? (int) ($rec['count'] ?? 0) : 0;
        $nextCount = $prevCount + 1;
        if ($nextCount >= 3) {
            $failures[$ipKey] = ['count' => 0, 'lockedUntil' => $nowMs + 5000];
            saveLoginFailures($failures);
            jsonOut(429, ['error' => 'TOO_MANY_ATTEMPTS', 'retryAfterMs' => 5000]);
        }
        $failures[$ipKey] = ['count' => $nextCount, 'lockedUntil' => 0];
        saveLoginFailures($failures);
        jsonOut(401, ['error' => 'INVALID_CREDENTIALS']);
    }

    if (!(bool) ((int) $matchedUser['active'])) {
        jsonOut(403, ['error' => 'ACCOUNT_DISABLED']);
    }

    unset($failures[$ipKey]);
    saveLoginFailures($failures);

    $token = signToken([
        'uid' => (int) $matchedUser['id'],
        'role' => $matchedUser['role'],
        'ver' => (int) ($matchedUser['token_version'] ?: 1),
        'exp' => (time() + TOKEN_TTL_SEC) * 1000,
    ]);
    jsonOut(200, ['token' => $token, 'user' => toPublicUser($matchedUser)]);
}

if ($method === 'POST' && $route === 'auth/logout') {
    $token = extractBearerToken();
    if ($token !== null) {
        revokeToken($token);
    }
    jsonOut(200, ['ok' => true]);
}

if ($method === 'GET' && $route === 'auth/me') {
    $auth = requireAuth($pdo);
    jsonOut(200, ['user' => toPublicUser($auth['user'])]);
}

if ($method === 'POST' && $route === 'auth/change-password') {
    $auth = requireAuth($pdo);
    $authUser = $auth['user'];
    $envPass = getEnvAdminPasscode();
    if ($envPass !== '' && strtolower((string) $authUser['username']) === 'admin') {
        jsonOut(400, ['error' => 'ENV_ADMIN_PASSWORD_MANAGED']);
    }

    $body = readJsonBody();
    $currentPassword = (string) ($body['currentPassword'] ?? '');
    $newPassword = (string) ($body['newPassword'] ?? '');

    if ($currentPassword === '' || empty($authUser['password_hash']) || !password_verify($currentPassword, (string) $authUser['password_hash'])) {
        jsonOut(400, ['error' => 'INVALID_CURRENT_PASSWORD']);
    }
    if (strlen($newPassword) < 6 || strlen($newPassword) > 128) {
        jsonOut(400, ['error' => 'INVALID_PASSWORD_LENGTH']);
    }

    $nextVer = ((int) ($authUser['token_version'] ?: 1)) + 1;
    $upd = $pdo->prepare('UPDATE users SET password_hash = ?, token_version = ? WHERE id = ?');
    $upd->execute([password_hash($newPassword, PASSWORD_DEFAULT), $nextVer, (int) $authUser['id']]);

    revokeToken($auth['token']);
    $uStmt = $pdo->prepare('SELECT * FROM users WHERE id = ?');
    $uStmt->execute([(int) $authUser['id']]);
    $updated = $uStmt->fetch();

    $nextToken = signToken([
        'uid' => (int) $updated['id'],
        'role' => $updated['role'],
        'ver' => (int) $updated['token_version'],
        'exp' => (time() + TOKEN_TTL_SEC) * 1000,
    ]);
    jsonOut(200, ['token' => $nextToken, 'user' => toPublicUser($updated)]);
}

if ($method === 'POST' && $route === 'auth/recover-admin') {
    $ipKey = getClientIpKey();
    $failures = loadLoginFailures();
    $rec = $failures[$ipKey] ?? null;
    $nowMs = (int) round(microtime(true) * 1000);
    if (is_array($rec) && ($rec['lockedUntil'] ?? 0) > $nowMs) {
        jsonOut(429, ['error' => 'TOO_MANY_ATTEMPTS', 'retryAfterMs' => $rec['lockedUntil'] - $nowMs]);
    }

    $recStmt = $pdo->prepare('SELECT meta_value FROM shop_state_meta WHERE meta_key = ? LIMIT 1');
    $recStmt->execute(['owner_recovery_hash']);
    $storedHash = (string) ($recStmt->fetchColumn() ?: '');
    $envPass = getEnvAdminPasscode();

    if ($storedHash === '' && $envPass === '') {
        jsonOut(400, ['error' => 'RECOVERY_NOT_CONFIGURED']);
    }

    $body = readJsonBody();
    $recoveryCode = trim((string) ($body['recoveryCode'] ?? ''));
    $newUsername = trim((string) ($body['newUsername'] ?? ''));
    $newPassword = (string) ($body['newPassword'] ?? '');

    if (!preg_match('/^[a-zA-Z0-9_.-]{3,32}$/', $newUsername)) {
        jsonOut(400, ['error' => 'INVALID_USERNAME']);
    }
    if (strlen($newPassword) < 6 || strlen($newPassword) > 128) {
        jsonOut(400, ['error' => 'INVALID_PASSWORD_LENGTH']);
    }

    $matchesStored = $storedHash !== '' && $recoveryCode !== '' && password_verify($recoveryCode, $storedHash);
    $matchesEnv = $envPass !== '' && $recoveryCode !== '' && hash_equals(hash('sha256', $envPass), hash('sha256', $recoveryCode));
    if (!$matchesStored && !$matchesEnv) {
        $prevCount = (is_array($rec) && ($rec['lockedUntil'] ?? 0) <= $nowMs) ? (int) ($rec['count'] ?? 0) : 0;
        $nextCount = $prevCount + 1;
        if ($nextCount >= 3) {
            $failures[$ipKey] = ['count' => 0, 'lockedUntil' => $nowMs + 5000];
            saveLoginFailures($failures);
            jsonOut(429, ['error' => 'TOO_MANY_ATTEMPTS', 'retryAfterMs' => 5000]);
        }
        $failures[$ipKey] = ['count' => $nextCount, 'lockedUntil' => 0];
        saveLoginFailures($failures);
        jsonOut(401, ['error' => 'INVALID_RECOVERY_CODE']);
    }

    $adminRow = $pdo->query("SELECT * FROM users WHERE role = 'Admin' ORDER BY active DESC, id ASC LIMIT 1")->fetch();
    $newHash = password_hash($newPassword, PASSWORD_DEFAULT);

    if ($adminRow) {
        $conflictStmt = $pdo->prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND id <> ? LIMIT 1');
        $conflictStmt->execute([$newUsername, (int) $adminRow['id']]);
        if ($conflictStmt->fetch()) {
            jsonOut(409, ['error' => 'USERNAME_TAKEN']);
        }
        $nextVer = ((int) ($adminRow['token_version'] ?: 1)) + 1;
        $upd = $pdo->prepare('UPDATE users SET username = ?, password_hash = ?, active = 1, token_version = ? WHERE id = ?');
        $upd->execute([$newUsername, $newHash, $nextVer, (int) $adminRow['id']]);
        $uid = (int) $adminRow['id'];
    } else {
        $conflictStmt = $pdo->prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1');
        $conflictStmt->execute([$newUsername]);
        if ($conflictStmt->fetch()) {
            jsonOut(409, ['error' => 'USERNAME_TAKEN']);
        }
        $ins = $pdo->prepare(
            "INSERT INTO users (username, display_name, role, password_hash, active, token_version, created_at) VALUES (?, 'Store Admin', 'Admin', ?, 1, 1, ?)"
        );
        $ins->execute([$newUsername, $newHash, isoNow()]);
        $uid = (int) $pdo->lastInsertId();
    }

    unset($failures[$ipKey]);
    saveLoginFailures($failures);

    $uStmt = $pdo->prepare('SELECT * FROM users WHERE id = ?');
    $uStmt->execute([$uid]);
    $updated = $uStmt->fetch();
    $token = signToken([
        'uid' => (int) $updated['id'],
        'role' => $updated['role'],
        'ver' => (int) ($updated['token_version'] ?: 1),
        'exp' => (time() + TOKEN_TTL_SEC) * 1000,
    ]);
    jsonOut(200, ['token' => $token, 'user' => toPublicUser($updated)]);
}

if ($method === 'POST' && $route === 'auth/recovery-code') {
    $auth = requireAuth($pdo);
    requireAdmin($auth['user']);
    $authUser = $auth['user'];

    $body = readJsonBody();
    $currentPassword = (string) ($body['currentPassword'] ?? '');
    $recoveryCode = trim((string) ($body['recoveryCode'] ?? ''));

    $envPass = getEnvAdminPasscode();
    $isEnvAdmin = $envPass !== '' && strtolower((string) $authUser['username']) === 'admin';
    $passwordOk = $isEnvAdmin
        ? ($currentPassword !== '' && hash_equals(hash('sha256', $envPass), hash('sha256', $currentPassword)))
        : ($currentPassword !== '' && !empty($authUser['password_hash']) && password_verify($currentPassword, (string) $authUser['password_hash']));

    if (!$passwordOk) {
        jsonOut(400, ['error' => 'INVALID_CURRENT_PASSWORD']);
    }
    if (strlen($recoveryCode) < 6 || strlen($recoveryCode) > 128) {
        jsonOut(400, ['error' => 'INVALID_RECOVERY_CODE_LENGTH']);
    }

    $upMeta = $pdo->prepare(
        'INSERT INTO shop_state_meta (meta_key, meta_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE meta_value = VALUES(meta_value)'
    );
    $upMeta->execute(['owner_recovery_hash', password_hash($recoveryCode, PASSWORD_DEFAULT)]);
    jsonOut(200, ['ok' => true, 'recoveryConfigured' => true]);
}

// ============================================================================
// USERS ROUTES (Admin only)
// ============================================================================
if ($method === 'GET' && $route === 'users') {
    $auth = requireAuth($pdo);
    requireAdmin($auth['user']);
    $rows = $pdo->query('SELECT * FROM users ORDER BY id ASC')->fetchAll();
    jsonOut(200, ['users' => array_map('toPublicUser', $rows)]);
}

if ($method === 'POST' && $route === 'users') {
    $auth = requireAuth($pdo);
    requireAdmin($auth['user']);

    $body = readJsonBody();
    $username = trim((string) ($body['username'] ?? ''));
    $displayName = trim((string) ($body['displayName'] ?? ''));
    $role = ($body['role'] ?? 'Staff') === 'Admin' ? 'Admin' : 'Staff';
    $password = (string) ($body['password'] ?? '');

    if (!preg_match('/^[a-zA-Z0-9_.-]{3,32}$/', $username)) {
        jsonOut(400, ['error' => 'INVALID_USERNAME']);
    }
    if ($displayName === '' || utf8Len($displayName) > 60) {
        jsonOut(400, ['error' => 'INVALID_DISPLAY_NAME']);
    }
    if (strlen($password) < 6 || strlen($password) > 128) {
        jsonOut(400, ['error' => 'INVALID_PASSWORD_LENGTH']);
    }

    $envPass = getEnvAdminPasscode();
    $existsStmt = $pdo->prepare('SELECT 1 FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1');
    $existsStmt->execute([$username]);
    if (($envPass !== '' && strtolower($username) === 'admin') || $existsStmt->fetchColumn()) {
        jsonOut(409, ['error' => 'USERNAME_TAKEN']);
    }

    $ins = $pdo->prepare(
        'INSERT INTO users (username, display_name, role, password_hash, active, token_version, created_at) VALUES (?, ?, ?, ?, 1, 1, ?)'
    );
    $ins->execute([$username, $displayName, $role, password_hash($password, PASSWORD_DEFAULT), isoNow()]);
    $uid = (int) $pdo->lastInsertId();
    $uStmt = $pdo->prepare('SELECT * FROM users WHERE id = ?');
    $uStmt->execute([$uid]);
    $created = $uStmt->fetch();

    jsonOut(201, ['user' => toPublicUser($created)]);
}

if ($method === 'PATCH' && preg_match('#^users/(\d+)$#', $route, $m)) {
    $auth = requireAuth($pdo);
    requireAdmin($auth['user']);
    $targetId = (int) $m[1];

    $tStmt = $pdo->prepare('SELECT * FROM users WHERE id = ?');
    $tStmt->execute([$targetId]);
    $target = $tStmt->fetch();
    if (!$target) {
        jsonOut(404, ['error' => 'USER_NOT_FOUND']);
    }

    $body = readJsonBody();
    $envPass = getEnvAdminPasscode();
    $isEnvRoot = $envPass !== '' && strtolower((string) $target['username']) === 'admin';

    $nextDisplayName = isset($body['displayName']) && is_string($body['displayName'])
        ? trim($body['displayName'])
        : (string) $target['display_name'];
    $nextRole = (isset($body['role']) && ($body['role'] === 'Admin' || $body['role'] === 'Staff'))
        ? $body['role']
        : (string) $target['role'];
    $nextActive = isset($body['active']) && is_bool($body['active'])
        ? $body['active']
        : (bool) ((int) $target['active']);
    $nextPassword = isset($body['password']) && is_string($body['password']) ? $body['password'] : '';

    if ($nextDisplayName === '' || utf8Len($nextDisplayName) > 60) {
        jsonOut(400, ['error' => 'INVALID_DISPLAY_NAME']);
    }
    if ($isEnvRoot && $nextPassword !== '') {
        jsonOut(400, ['error' => 'ENV_ADMIN_PASSWORD_MANAGED']);
    }
    if ($isEnvRoot && ($nextRole !== 'Admin' || !$nextActive)) {
        jsonOut(400, ['error' => 'ENV_ADMIN_LOCKED']);
    }
    if ((int) $auth['user']['id'] === (int) $target['id'] && !$nextActive) {
        jsonOut(400, ['error' => 'CANNOT_DISABLE_SELF']);
    }

    $allUsers = $pdo->query('SELECT id, role, active FROM users')->fetchAll();
    $activeAdminsAfter = 0;
    foreach ($allUsers as $u) {
        $r = ((int) $u['id'] === $targetId) ? $nextRole : (string) $u['role'];
        $a = ((int) $u['id'] === $targetId) ? $nextActive : (bool) ((int) $u['active']);
        if ($r === 'Admin' && $a) {
            $activeAdminsAfter++;
        }
    }
    if ($activeAdminsAfter < 1) {
        jsonOut(400, ['error' => 'LAST_ADMIN_REQUIRED']);
    }
    if ($nextPassword !== '' && (strlen($nextPassword) < 6 || strlen($nextPassword) > 128)) {
        jsonOut(400, ['error' => 'INVALID_PASSWORD_LENGTH']);
    }

    $sensitiveChanged = ($nextRole !== $target['role'])
        || ($nextActive !== (bool) ((int) $target['active']))
        || ($nextPassword !== '');
    $nextHash = $nextPassword !== '' ? password_hash($nextPassword, PASSWORD_DEFAULT) : (string) $target['password_hash'];
    $nextVer = $sensitiveChanged ? ((int) ($target['token_version'] ?: 1)) + 1 : ((int) ($target['token_version'] ?: 1));

    $upd = $pdo->prepare(
        'UPDATE users SET display_name = ?, role = ?, active = ?, password_hash = ?, token_version = ? WHERE id = ?'
    );
    $upd->execute([$nextDisplayName, $nextRole, $nextActive ? 1 : 0, $nextHash, $nextVer, $targetId]);

    $uStmt = $pdo->prepare('SELECT * FROM users WHERE id = ?');
    $uStmt->execute([$targetId]);
    jsonOut(200, ['user' => toPublicUser($uStmt->fetch())]);
}

if ($method === 'DELETE' && preg_match('#^users/(\d+)$#', $route, $m)) {
    $auth = requireAuth($pdo);
    requireAdmin($auth['user']);
    $targetId = (int) $m[1];

    $tStmt = $pdo->prepare('SELECT * FROM users WHERE id = ?');
    $tStmt->execute([$targetId]);
    $target = $tStmt->fetch();
    if (!$target) {
        jsonOut(404, ['error' => 'USER_NOT_FOUND']);
    }
    if ((int) $auth['user']['id'] === $targetId) {
        jsonOut(400, ['error' => 'CANNOT_DELETE_SELF']);
    }
    $envPass = getEnvAdminPasscode();
    if ($envPass !== '' && strtolower((string) $target['username']) === 'admin') {
        jsonOut(400, ['error' => 'ENV_ADMIN_LOCKED']);
    }

    $remStmt = $pdo->prepare("SELECT COUNT(*) FROM users WHERE id <> ? AND role = 'Admin' AND active = 1");
    $remStmt->execute([$targetId]);
    if ((int) $remStmt->fetchColumn() < 1) {
        jsonOut(400, ['error' => 'LAST_ADMIN_REQUIRED']);
    }

    $del = $pdo->prepare('DELETE FROM users WHERE id = ?');
    $del->execute([$targetId]);
    jsonOut(200, ['ok' => true]);
}

// ============================================================================
// SHOP STATE & DATABASE EXPORT ROUTES
// ============================================================================
function ensureBackupsTableMysql(PDO $pdo): void
{
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS `shop_backups` (
            `id` INT NOT NULL AUTO_INCREMENT,
            `backup_name` VARCHAR(120) NOT NULL,
            `kind` VARCHAR(24) NOT NULL DEFAULT 'auto',
            `orders_count` INT NOT NULL DEFAULT 0,
            `customers_count` INT NOT NULL DEFAULT 0,
            `expenses_count` INT NOT NULL DEFAULT 0,
            `size_bytes` INT NOT NULL DEFAULT 0,
            `payload_json` LONGTEXT NOT NULL,
            `created_at` VARCHAR(40) NOT NULL,
            PRIMARY KEY (`id`),
            UNIQUE KEY `uq_backup_name` (`backup_name`),
            KEY `idx_backups_created` (`created_at`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
}

function listBackupsMysql(PDO $pdo): array
{
    ensureBackupsTableMysql($pdo);
    $rows = $pdo->query(
        'SELECT backup_name, created_at, kind, orders_count, customers_count, expenses_count, size_bytes
         FROM shop_backups ORDER BY id DESC LIMIT 25'
    )->fetchAll();
    $list = [];
    foreach ($rows as $r) {
        $list[] = [
            'id' => (string) $r['backup_name'],
            'createdAt' => (string) $r['created_at'],
            'kind' => in_array((string) $r['kind'], ['manual', 'pre-restore'], true) ? (string) $r['kind'] : 'auto',
            'ordersCount' => (int) $r['orders_count'],
            'customersCount' => (int) $r['customers_count'],
            'expensesCount' => (int) $r['expenses_count'],
            'sizeBytes' => (int) $r['size_bytes'],
        ];
    }
    return $list;
}

function createBackupMysql(PDO $pdo, string $kind, ?array $snapshotOverride = null): array
{
    ensureBackupsTableMysql($pdo);
    $snapshot = $snapshotOverride ?? readShopSnapshotMysql($pdo);
    $createdAt = isoNow();
    $stamp = str_replace([':', '.'], '-', $createdAt);
    $suffix = bin2hex(random_bytes(2));
    $name = "backup-{$stamp}-{$kind}-{$suffix}.json";

    $ordersCount = isset($snapshot['orders']) && is_array($snapshot['orders']) ? count($snapshot['orders']) : 0;
    $customersCount = isset($snapshot['customers']) && is_array($snapshot['customers']) ? count($snapshot['customers']) : 0;
    $expensesCount = isset($snapshot['expenses']) && is_array($snapshot['expenses']) ? count($snapshot['expenses']) : 0;

    $payload = [
        'version' => 1,
        'app' => 'AquaCare',
        'engine' => 'mysql',
        'kind' => $kind,
        'createdAt' => $createdAt,
        'summary' => [
            'ordersCount' => $ordersCount,
            'customersCount' => $customersCount,
            'expensesCount' => $expensesCount,
        ],
        'snapshot' => $snapshot,
    ];
    $json = (string) json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $sizeBytes = strlen($json);

    $stmt = $pdo->prepare(
        'INSERT INTO shop_backups (backup_name, kind, orders_count, customers_count, expenses_count, size_bytes, payload_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([$name, $kind, $ordersCount, $customersCount, $expensesCount, $sizeBytes, $json, $createdAt]);

    $pdo->exec('DELETE FROM shop_backups WHERE id NOT IN (SELECT id FROM (SELECT id FROM shop_backups ORDER BY id DESC LIMIT 25) t)');

    return [
        'id' => $name,
        'createdAt' => $createdAt,
        'kind' => $kind,
        'ordersCount' => $ordersCount,
        'customersCount' => $customersCount,
        'expensesCount' => $expensesCount,
        'sizeBytes' => $sizeBytes,
    ];
}

function maybeAutoBackupMysql(PDO $pdo, array $snapshot): void
{
    $hasData = (!empty($snapshot['orders'])) || (!empty($snapshot['customers'])) || (!empty($snapshot['expenses']));
    if (!$hasData) {
        return;
    }
    $existing = listBackupsMysql($pdo);
    if (empty($existing)) {
        createBackupMysql($pdo, 'auto', $snapshot);
        return;
    }
    $latest = $existing[0];
    $ageSec = time() - (strtotime((string) $latest['createdAt']) ?: 0);
    $ordersLen = isset($snapshot['orders']) && is_array($snapshot['orders']) ? count($snapshot['orders']) : 0;
    if ($ageSec >= 900 || ($ordersLen !== (int) $latest['ordersCount'] && $ageSec >= 120)) {
        createBackupMysql($pdo, 'auto', $snapshot);
    }
}

if ($method === 'GET' && $route === 'shop/state') {
    requireAuth($pdo);
    jsonOut(200, [
        'ok' => true,
        'engine' => 'mysql',
        'snapshot' => readShopSnapshotMysql($pdo),
    ]);
}

if ($method === 'PUT' && $route === 'shop/state') {
    requireAuth($pdo);
    $body = readJsonBody();
    try {
        writeShopSnapshotMysql($pdo, $body);
        maybeAutoBackupMysql($pdo, $body);
        jsonOut(200, ['ok' => true, 'engine' => 'mysql']);
    } catch (Throwable $e) {
        jsonOut(500, ['error' => 'DATABASE_SAVE_FAILED']);
    }
}

if ($method === 'GET' && $route === 'database/status') {
    requireAuth($pdo);
    ensureBackupsTableMysql($pdo);
    $backups = listBackupsMysql($pdo);
    jsonOut(200, [
        'engine' => 'mysql',
        'counts' => [
            'users' => (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn(),
            'customers' => (int) $pdo->query('SELECT COUNT(*) FROM customers')->fetchColumn(),
            'orders' => (int) $pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn(),
            'payments' => (int) $pdo->query('SELECT COUNT(*) FROM order_payments')->fetchColumn(),
            'expenses' => (int) $pdo->query('SELECT COUNT(*) FROM expenses')->fetchColumn(),
            'notifications' => (int) $pdo->query('SELECT COUNT(*) FROM notifications')->fetchColumn(),
            'backups' => count($backups),
        ],
        'latestBackupAt' => $backups[0]['createdAt'] ?? null,
    ]);
}

if ($method === 'GET' && $route === 'database/backups') {
    $auth = requireAuth($pdo);
    requireAdmin($auth['user']);
    jsonOut(200, ['backups' => listBackupsMysql($pdo)]);
}

if ($method === 'POST' && $route === 'database/backups') {
    $auth = requireAuth($pdo);
    requireAdmin($auth['user']);
    $body = readJsonBody();
    $snap = (isset($body['snapshot']) && is_array($body['snapshot']) && isset($body['snapshot']['orders']))
        ? $body['snapshot']
        : null;
    if ($snap !== null) {
        writeShopSnapshotMysql($pdo, $snap);
    }
    $backup = createBackupMysql($pdo, 'manual');
    jsonOut(201, ['ok' => true, 'backup' => $backup, 'backups' => listBackupsMysql($pdo)]);
}

if ($method === 'POST' && $route === 'database/backups/import') {
    $auth = requireAuth($pdo);
    requireAdmin($auth['user']);
    $body = readJsonBody();
    $candidate = (isset($body['snapshot']) && is_array($body['snapshot'])) ? $body['snapshot'] : $body;
    if (!is_array($candidate) || !isset($candidate['orders']) || !is_array($candidate['orders']) || !isset($candidate['customers']) || !is_array($candidate['customers'])) {
        jsonOut(400, ['error' => 'INVALID_BACKUP_FILE']);
    }
    $current = readShopSnapshotMysql($pdo);
    if (!empty($current['orders']) || !empty($current['customers']) || !empty($current['expenses'])) {
        createBackupMysql($pdo, 'pre-restore', $current);
    }
    writeShopSnapshotMysql($pdo, $candidate);
    $restored = readShopSnapshotMysql($pdo);
    createBackupMysql($pdo, 'manual', $restored);
    jsonOut(200, ['ok' => true, 'snapshot' => $restored, 'backups' => listBackupsMysql($pdo)]);
}

if ($method === 'GET' && preg_match('#^database/backups/([a-zA-Z0-9._-]+)/download$#', $route, $m)) {
    $auth = requireAuth($pdo);
    requireAdmin($auth['user']);
    ensureBackupsTableMysql($pdo);
    $stmt = $pdo->prepare('SELECT backup_name, payload_json FROM shop_backups WHERE backup_name = ? LIMIT 1');
    $stmt->execute([$m[1]]);
    $row = $stmt->fetch();
    if (!$row) {
        jsonOut(404, ['error' => 'BACKUP_NOT_FOUND']);
    }
    header('Content-Type: application/json; charset=utf-8');
    header('Content-Disposition: attachment; filename="' . basename((string) $row['backup_name']) . '"');
    echo (string) $row['payload_json'];
    exit;
}

if ($method === 'POST' && preg_match('#^database/backups/([a-zA-Z0-9._-]+)/restore$#', $route, $m)) {
    $auth = requireAuth($pdo);
    requireAdmin($auth['user']);
    ensureBackupsTableMysql($pdo);
    $stmt = $pdo->prepare('SELECT payload_json FROM shop_backups WHERE backup_name = ? LIMIT 1');
    $stmt->execute([$m[1]]);
    $row = $stmt->fetch();
    if (!$row) {
        jsonOut(404, ['error' => 'BACKUP_NOT_FOUND']);
    }
    $parsed = json_decode((string) $row['payload_json'], true);
    $candidate = (is_array($parsed) && isset($parsed['snapshot']) && is_array($parsed['snapshot'])) ? $parsed['snapshot'] : $parsed;
    if (!is_array($candidate) || !isset($candidate['orders']) || !is_array($candidate['orders'])) {
        jsonOut(400, ['error' => 'INVALID_BACKUP_FILE']);
    }
    $current = readShopSnapshotMysql($pdo);
    if (!empty($current['orders']) || !empty($current['customers']) || !empty($current['expenses'])) {
        createBackupMysql($pdo, 'pre-restore', $current);
    }
    writeShopSnapshotMysql($pdo, $candidate);
    $restored = readShopSnapshotMysql($pdo);
    jsonOut(200, ['ok' => true, 'snapshot' => $restored, 'backups' => listBackupsMysql($pdo)]);
}

if ($method === 'DELETE' && preg_match('#^database/backups/([a-zA-Z0-9._-]+)$#', $route, $m)) {
    $auth = requireAuth($pdo);
    requireAdmin($auth['user']);
    ensureBackupsTableMysql($pdo);
    $del = $pdo->prepare('DELETE FROM shop_backups WHERE backup_name = ?');
    $del->execute([$m[1]]);
    jsonOut(200, ['ok' => true, 'backups' => listBackupsMysql($pdo)]);
}

if ($method === 'GET' && $route === 'database/export-sql') {
    $auth = requireAuth($pdo);
    requireAdmin($auth['user']);
    $schemaPath = __DIR__ . '/../database/aquacare_mysql.sql';
    $sql = is_file($schemaPath) ? (string) file_get_contents($schemaPath) : '';
    header('Content-Type: application/sql; charset=utf-8');
    header('Content-Disposition: attachment; filename="aquacare_mysql.sql"');
    echo $sql;
    exit;
}

// ============================================================================
// SMS & NOTIFICATIONS ROUTES
// ============================================================================
if ($method === 'GET' && $route === 'sms/status') {
    requireAuth($pdo);
    jsonOut(200, getSmsGatewayConfig());
}

if ($method === 'GET' && $route === 'notifications') {
    requireAuth($pdo);
    $rows = $pdo->query('SELECT * FROM notifications ORDER BY id DESC LIMIT 500')->fetchAll();
    $list = [];
    foreach ($rows as $n) {
        $list[] = [
            'id' => (int) $n['id'],
            'orderId' => (int) $n['order_id'],
            'orderNo' => (string) $n['order_no'],
            'customerName' => (string) $n['customer_name'],
            'contact' => (string) $n['contact'],
            'type' => (string) $n['type'],
            'channel' => (string) $n['channel'],
            'status' => (string) $n['status'],
            'provider' => (string) $n['provider'],
            'providerMessageId' => $n['provider_message_id'] !== null ? (string) $n['provider_message_id'] : null,
            'errorReason' => $n['error_reason'] !== null ? (string) $n['error_reason'] : null,
            'message' => (string) $n['message'],
            'sentBy' => (string) $n['sent_by'],
            'sentAt' => (string) $n['sent_at'],
        ];
    }
    jsonOut(200, ['notifications' => $list]);
}

if ($method === 'POST' && $route === 'sms/send') {
    $auth = requireAuth($pdo);
    $body = readJsonBody();

    $orderId = (int) ($body['orderId'] ?? 0);
    $orderNo = substr(trim((string) ($body['orderNo'] ?? '')), 0, 40);
    $customerName = substr(trim((string) ($body['customerName'] ?? '')), 0, 100);
    $rawTo = trim((string) ($body['to'] ?? ''));
    $rawType = (string) ($body['type'] ?? 'READY_FOR_PICKUP');
    $type = in_array($rawType, ['READY_FOR_PICKUP', 'PICKUP_REMINDER', 'DELIVERY_UPDATE'], true)
        ? $rawType
        : 'READY_FOR_PICKUP';
    $message = trim((string) ($body['message'] ?? ''));
    $rawMode = (string) ($body['mode'] ?? 'GATEWAY');
    $mode = in_array($rawMode, ['GATEWAY', 'PHONE_SMS', 'LOG_ONLY'], true) ? $rawMode : 'GATEWAY';

    if ($orderId <= 0 || $orderNo === '' || $customerName === '') {
        jsonOut(400, ['error' => 'INVALID_ORDER_DETAILS']);
    }

    $normalizedTo = normalizePhoneNumber($rawTo);
    if ($normalizedTo === null) {
        jsonOut(400, ['error' => 'INVALID_PHONE_NUMBER']);
    }
    if ($message === '' || utf8Len($message) > 640) {
        jsonOut(400, ['error' => 'INVALID_MESSAGE_LENGTH']);
    }

    $ins = $pdo->prepare(
        'INSERT INTO notifications
          (order_id, order_no, customer_name, contact, type, channel, status, provider, provider_message_id, error_reason, message, sent_by, sent_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $sentBy = (string) $auth['user']['display_name'];
    $sentAt = isoNow();

    if ($mode === 'GATEWAY') {
        $cfg = getSmsGatewayConfig();
        if (!$cfg['configured']) {
            jsonOut(422, ['error' => 'SMS_GATEWAY_NOT_CONFIGURED']);
        }
        $result = dispatchSmsViaGateway($normalizedTo, $message);
        $status = $result['ok'] ? 'SENT' : 'FAILED';
        $ins->execute([
            $orderId,
            $orderNo,
            $customerName,
            $normalizedTo,
            $type,
            'SMS_GATEWAY',
            $status,
            $result['provider'],
            $result['providerMessageId'] ?? null,
            $result['errorReason'] ?? null,
            $message,
            $sentBy,
            $sentAt,
        ]);
        $rec = [
            'id' => (int) $pdo->lastInsertId(),
            'orderId' => $orderId,
            'orderNo' => $orderNo,
            'customerName' => $customerName,
            'contact' => $normalizedTo,
            'type' => $type,
            'channel' => 'SMS_GATEWAY',
            'status' => $status,
            'provider' => $result['provider'],
            'providerMessageId' => $result['providerMessageId'] ?? null,
            'errorReason' => $result['errorReason'] ?? null,
            'message' => $message,
            'sentBy' => $sentBy,
            'sentAt' => $sentAt,
        ];
        if (!$result['ok']) {
            jsonOut(502, [
                'error' => 'SMS_GATEWAY_FAILED',
                'details' => $result['errorReason'] ?? 'Failed to send SMS',
                'notification' => $rec,
            ]);
        }
        jsonOut(201, ['ok' => true, 'notification' => $rec]);
    }

    $channel = $mode === 'PHONE_SMS' ? 'PHONE_SMS' : 'LOG_ONLY';
    $status = $mode === 'PHONE_SMS' ? 'OPENED_IN_PHONE' : 'LOGGED';
    $ins->execute([
        $orderId,
        $orderNo,
        $customerName,
        $normalizedTo,
        $type,
        $channel,
        $status,
        'none',
        null,
        null,
        $message,
        $sentBy,
        $sentAt,
    ]);
    $rec = [
        'id' => (int) $pdo->lastInsertId(),
        'orderId' => $orderId,
        'orderNo' => $orderNo,
        'customerName' => $customerName,
        'contact' => $normalizedTo,
        'type' => $type,
        'channel' => $channel,
        'status' => $status,
        'provider' => 'none',
        'message' => $message,
        'sentBy' => $sentBy,
        'sentAt' => $sentAt,
    ];
    jsonOut(201, ['ok' => true, 'notification' => $rec]);
}

jsonOut(404, ['error' => 'NOT_FOUND']);
