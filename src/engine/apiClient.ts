import {
  NotificationRecord,
  ShopSnapshot,
  User,
  UserRole,
  defaultPricingConfig,
} from './shopEngine';

const LOCAL_DB_KEY = 'aquacare_browser_db_v1';
const USERNAME_RE = /^[a-zA-Z0-9_.-]{3,32}$/;
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

interface LocalStoredUser {
  id: number;
  username: string;
  displayName: string;
  role: UserRole;
  salt: string;
  passwordHash: string;
  active: boolean;
  tokenVersion: number;
  createdAt: string;
}

interface LocalSession {
  token: string;
  uid: number;
  ver: number;
  exp: number;
}

interface LocalBackupRecord {
  id: string;
  createdAt: string;
  kind: 'auto' | 'manual' | 'pre-restore';
  ordersCount: number;
  customersCount: number;
  expensesCount: number;
  sizeBytes: number;
  snapshot: Partial<ShopSnapshot>;
}

interface LocalStoredNotification {
  id: number;
  orderId: number;
  orderNo: string;
  customerName: string;
  contact: string;
  type: NotificationRecord['type'];
  channel: NotificationRecord['channel'];
  status: NotificationRecord['status'];
  provider: NotificationRecord['provider'];
  errorReason?: string;
  message: string;
  sentBy: string;
  sentAt: string;
}

interface LocalBrowserDb {
  nextUserId: number;
  nextNotifId: number;
  users: LocalStoredUser[];
  sessions: LocalSession[];
  snapshot: Partial<ShopSnapshot> | null;
  notifications: LocalStoredNotification[];
  backups: LocalBackupRecord[];
  ownerRecovery?: { salt: string; hash: string } | null;
}

let detectedStaticHost: boolean | null = null;
let detectedPhpDirectPrefix: string | null = null;
const localLoginFailures = new Map<string, { count: number; lockedUntil: number }>();

function emptyDb(): LocalBrowserDb {
  return {
    nextUserId: 1,
    nextNotifId: 1,
    users: [],
    sessions: [],
    snapshot: null,
    notifications: [],
    backups: [],
    ownerRecovery: null,
  };
}

function readLocalDb(): LocalBrowserDb {
  try {
    const raw = localStorage.getItem(LOCAL_DB_KEY);
    if (!raw) return emptyDb();
    const parsed = JSON.parse(raw) as Partial<LocalBrowserDb>;
    return {
      nextUserId: typeof parsed.nextUserId === 'number' ? parsed.nextUserId : 1,
      nextNotifId: typeof parsed.nextNotifId === 'number' ? parsed.nextNotifId : 1,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      snapshot: parsed.snapshot && typeof parsed.snapshot === 'object' ? parsed.snapshot : null,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      backups: Array.isArray(parsed.backups) ? parsed.backups : [],
      ownerRecovery:
        parsed.ownerRecovery &&
        typeof parsed.ownerRecovery === 'object' &&
        typeof parsed.ownerRecovery.salt === 'string' &&
        typeof parsed.ownerRecovery.hash === 'string'
          ? parsed.ownerRecovery
          : null,
    };
  } catch {
    return emptyDb();
  }
}

function writeLocalDb(db: LocalBrowserDb): void {
  try {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
}

function randomHex(byteLen = 16): string {
  const bytes = new Uint8Array(byteLen);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLen; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function toPublicUser(u: LocalStoredUser): User {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    role: u.role,
    active: u.active,
    createdAt: u.createdAt,
    isEnvManaged: false,
  };
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function textResponse(status: number, contentType: string, text: string): Response {
  return new Response(text, {
    status,
    headers: { 'Content-Type': contentType },
  });
}

function getAuthToken(init?: RequestInit): string | null {
  if (!init?.headers) return null;
  let auth = '';
  if (init.headers instanceof Headers) {
    auth = init.headers.get('Authorization') || init.headers.get('authorization') || '';
  } else if (Array.isArray(init.headers)) {
    const found = init.headers.find(([k]) => k.toLowerCase() === 'authorization');
    auth = found ? found[1] : '';
  } else {
    const rec = init.headers as Record<string, string>;
    auth = rec.Authorization || rec.authorization || '';
  }
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token || null;
}

function parseBody(init?: RequestInit): Record<string, unknown> {
  if (typeof init?.body !== 'string' || !init.body.trim()) return {};
  try {
    const parsed = JSON.parse(init.body) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function authenticateRequest(db: LocalBrowserDb, init?: RequestInit): LocalStoredUser | null {
  const token = getAuthToken(init);
  if (!token) return null;
  const now = Date.now();
  const session = db.sessions.find((s) => s.token === token && s.exp > now);
  if (!session) return null;
  const user = db.users.find((u) => u.id === session.uid && u.active && u.tokenVersion === session.ver);
  return user || null;
}

function createSession(db: LocalBrowserDb, user: LocalStoredUser): string {
  const now = Date.now();
  db.sessions = db.sessions.filter((s) => s.exp > now);
  const token = `local_${randomHex(24)}`;
  db.sessions.push({
    token,
    uid: user.id,
    ver: user.tokenVersion,
    exp: now + TOKEN_TTL_MS,
  });
  return token;
}

function sqlEsc(val: unknown): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '0';
  if (typeof val === 'boolean') return val ? '1' : '0';
  const s = String(val)
    .replace(/\\/g, '\\\\')
    .replace(/\0/g, '')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/'/g, "\\'");
  return `'${s}'`;
}

function sqlNum(val: unknown): string {
  const n = Number(val);
  return Number.isFinite(n) ? String(n) : '0';
}

function hasLocalShopData(snap?: Partial<ShopSnapshot> | null): boolean {
  if (!snap) return false;
  const ordersLen = Array.isArray(snap.orders) ? snap.orders.length : 0;
  const custLen = Array.isArray(snap.customers) ? snap.customers.length : 0;
  const expLen = Array.isArray(snap.expenses) ? snap.expenses.length : 0;
  return ordersLen > 0 || custLen > 0 || expLen > 0;
}

function createLocalBackupEntry(
  db: LocalBrowserDb,
  kind: LocalBackupRecord['kind'],
  snap: Partial<ShopSnapshot>
): LocalBackupRecord {
  const serialized = JSON.stringify(snap);
  const entry: LocalBackupRecord = {
    id: `backup-${kind}-${Date.now()}.json`,
    createdAt: new Date().toISOString(),
    kind,
    ordersCount: Array.isArray(snap.orders) ? snap.orders.length : 0,
    customersCount: Array.isArray(snap.customers) ? snap.customers.length : 0,
    expensesCount: Array.isArray(snap.expenses) ? snap.expenses.length : 0,
    sizeBytes: serialized.length,
    snapshot: snap,
  };
  db.backups = [entry, ...db.backups].slice(0, 25);
  return entry;
}

function buildLocalSqlDump(db: LocalBrowserDb): string {
  const snap = db.snapshot || {};
  const customers = Array.isArray(snap.customers) ? snap.customers : [];
  const orders = Array.isArray(snap.orders) ? snap.orders : [];
  const inventory = Array.isArray(snap.inventory) ? snap.inventory : [];
  const expenses = Array.isArray(snap.expenses) ? snap.expenses : [];
  const notifications = [...db.notifications].reverse();

  const lines: string[] = [
    '-- AquaCare Laundry Management System - MySQL / MariaDB (XAMPP) Export',
    `-- Generated from browser persistence: ${new Date().toISOString()}`,
    '',
    'SET NAMES utf8mb4;',
    'SET FOREIGN_KEY_CHECKS = 0;',
    '',
    'CREATE DATABASE IF NOT EXISTS `aquacare_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;',
    'USE `aquacare_db`;',
    '',
    'CREATE TABLE IF NOT EXISTS `customers` (',
    '  `id` INT NOT NULL AUTO_INCREMENT,',
    '  `name` VARCHAR(150) NOT NULL,',
    '  `contact` VARCHAR(64) NOT NULL,',
    '  `address` TEXT NOT NULL,',
    '  `notes` TEXT NOT NULL,',
    '  `created_at` VARCHAR(40) NOT NULL,',
    '  PRIMARY KEY (`id`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
    'CREATE TABLE IF NOT EXISTS `orders` (',
    '  `id` INT NOT NULL AUTO_INCREMENT,',
    '  `customer_id` INT NULL,',
    '  `customer_name` VARCHAR(150) NOT NULL,',
    '  `contact` VARCHAR(64) NOT NULL,',
    '  `service_id` VARCHAR(32) NOT NULL,',
    '  `temperature` VARCHAR(16) NOT NULL,',
    '  `weight_kg` DECIMAL(10,2) NOT NULL DEFAULT 0.00,',
    '  `item_count` INT NOT NULL DEFAULT 0,',
    '  `notes` TEXT NOT NULL,',
    '  `created_at` VARCHAR(40) NOT NULL,',
    '  `pickup_time` VARCHAR(40) NULL,',
    '  `paid_at` VARCHAR(40) NULL,',
    '  `total` DECIMAL(10,2) NOT NULL DEFAULT 0.00,',
    '  `amount_paid` DECIMAL(10,2) NOT NULL DEFAULT 0.00,',
    '  `state` VARCHAR(32) NOT NULL,',
    '  `processing_step` VARCHAR(32) NOT NULL,',
    '  `manual_hold` TINYINT(1) NOT NULL DEFAULT 0,',
    '  `stage_index` INT NOT NULL DEFAULT 0,',
    '  `machine_name` VARCHAR(64) NULL,',
    '  `paid` TINYINT(1) NOT NULL DEFAULT 0,',
    '  `pay_method` VARCHAR(32) NULL,',
    '  `fulfillment` VARCHAR(32) NOT NULL,',
    '  `address` TEXT NOT NULL,',
    '  `rider` VARCHAR(100) NOT NULL,',
    '  `delivery_time` VARCHAR(64) NOT NULL,',
    "  `dispatch_status` VARCHAR(32) NOT NULL DEFAULT 'NONE',",
    '  `bag_count` INT NOT NULL DEFAULT 1,',
    '  `bag_tags_json` TEXT NOT NULL,',
    '  `add_ons_json` TEXT NOT NULL,',
    '  `add_ons_total` DECIMAL(10,2) NOT NULL DEFAULT 0.00,',
    '  PRIMARY KEY (`id`),',
    '  KEY `idx_orders_customer` (`customer_id`),',
    '  CONSTRAINT `fk_orders_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE SET NULL',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
    'CREATE TABLE IF NOT EXISTS `order_payments` (',
    '  `id` INT NOT NULL AUTO_INCREMENT,',
    '  `order_id` INT NOT NULL,',
    '  `payment_seq` INT NOT NULL,',
    '  `amount` DECIMAL(10,2) NOT NULL,',
    '  `method` VARCHAR(32) NOT NULL,',
    '  `paid_at` VARCHAR(40) NOT NULL,',
    '  PRIMARY KEY (`id`),',
    '  KEY `idx_payments_order` (`order_id`),',
    '  CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
    'CREATE TABLE IF NOT EXISTS `inventory` (',
    '  `id` VARCHAR(32) NOT NULL,',
    '  `stock` DECIMAL(10,2) NOT NULL DEFAULT 0.00,',
    '  `max_capacity` DECIMAL(10,2) NOT NULL DEFAULT 100.00,',
    '  `low_threshold` DECIMAL(10,2) NOT NULL DEFAULT 0.00,',
    '  `unit_type` VARCHAR(16) NOT NULL,',
    '  `total_used` DECIMAL(10,2) NOT NULL DEFAULT 0.00,',
    '  `last_restocked` VARCHAR(40) NULL,',
    '  PRIMARY KEY (`id`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
    'CREATE TABLE IF NOT EXISTS `expenses` (',
    '  `id` INT NOT NULL AUTO_INCREMENT,',
    '  `category` VARCHAR(32) NOT NULL,',
    '  `description` VARCHAR(255) NOT NULL,',
    '  `amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,',
    '  `expense_date` VARCHAR(16) NOT NULL,',
    '  `notes` TEXT NOT NULL,',
    '  `recorded_by` VARCHAR(100) NOT NULL,',
    '  `created_at` VARCHAR(40) NOT NULL,',
    '  PRIMARY KEY (`id`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
    'CREATE TABLE IF NOT EXISTS `notifications` (',
    '  `id` INT NOT NULL AUTO_INCREMENT,',
    '  `order_id` INT NOT NULL,',
    '  `order_no` VARCHAR(40) NOT NULL,',
    '  `customer_name` VARCHAR(150) NOT NULL,',
    '  `contact` VARCHAR(64) NOT NULL,',
    '  `type` VARCHAR(32) NOT NULL,',
    '  `channel` VARCHAR(32) NOT NULL,',
    '  `status` VARCHAR(32) NOT NULL,',
    "  `provider` VARCHAR(32) NOT NULL DEFAULT 'none',",
    '  `provider_message_id` VARCHAR(128) NULL,',
    '  `error_reason` TEXT NULL,',
    '  `message` TEXT NOT NULL,',
    '  `sent_by` VARCHAR(100) NOT NULL,',
    '  `sent_at` VARCHAR(40) NOT NULL,',
    '  PRIMARY KEY (`id`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
    'CREATE TABLE IF NOT EXISTS `shop_state_meta` (',
    '  `meta_key` VARCHAR(64) NOT NULL,',
    '  `meta_value` LONGTEXT NOT NULL,',
    '  PRIMARY KEY (`meta_key`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
    'DELETE FROM `order_payments`;',
    'DELETE FROM `orders`;',
    'DELETE FROM `customers`;',
    'DELETE FROM `expenses`;',
    'DELETE FROM `inventory`;',
    'DELETE FROM `notifications`;',
    'DELETE FROM `shop_state_meta`;',
    '',
  ];

  const customerMap = new Map<string, number>();
  for (const c of customers) {
    customerMap.set(`${String(c.name || '').toLowerCase()}|${String(c.contact || '').toLowerCase()}`, c.id);
    lines.push(
      `INSERT INTO \`customers\` (\`id\`, \`name\`, \`contact\`, \`address\`, \`notes\`, \`created_at\`) VALUES (${sqlNum(
        c.id
      )}, ${sqlEsc(c.name)}, ${sqlEsc(c.contact)}, ${sqlEsc(c.address)}, ${sqlEsc(c.notes)}, ${sqlEsc(
        c.createdAt
      )});`
    );
  }

  for (const o of orders) {
    const cid =
      customerMap.get(
        `${String(o.customerName || '').toLowerCase()}|${String(o.contact || '').toLowerCase()}`
      ) ?? null;
    lines.push(
      `INSERT INTO \`orders\` (\`id\`, \`customer_id\`, \`customer_name\`, \`contact\`, \`service_id\`, \`temperature\`, \`weight_kg\`, \`item_count\`, \`notes\`, \`created_at\`, \`pickup_time\`, \`paid_at\`, \`total\`, \`amount_paid\`, \`state\`, \`processing_step\`, \`manual_hold\`, \`stage_index\`, \`machine_name\`, \`paid\`, \`pay_method\`, \`fulfillment\`, \`address\`, \`rider\`, \`delivery_time\`, \`dispatch_status\`, \`bag_count\`, \`bag_tags_json\`, \`add_ons_json\`, \`add_ons_total\`) VALUES (${sqlNum(
        o.id
      )}, ${cid ? sqlNum(cid) : 'NULL'}, ${sqlEsc(o.customerName)}, ${sqlEsc(o.contact)}, ${sqlEsc(
        o.serviceId
      )}, ${sqlEsc(o.temperature)}, ${sqlNum(o.weightKg)}, ${sqlNum(o.itemCount)}, ${sqlEsc(
        o.notes
      )}, ${sqlEsc(o.createdAt)}, ${sqlEsc(o.pickupTime)}, ${sqlEsc(o.paidAt)}, ${sqlNum(
        o.total
      )}, ${sqlNum(o.amountPaid)}, ${sqlEsc(o.state)}, ${sqlEsc(o.processingStep)}, ${
        o.manualHold ? 1 : 0
      }, ${sqlNum(o.stageIndex)}, ${sqlEsc(o.machineName)}, ${o.paid ? 1 : 0}, ${sqlEsc(
        o.payMethod
      )}, ${sqlEsc(o.fulfillment)}, ${sqlEsc(o.address)}, ${sqlEsc(o.rider)}, ${sqlEsc(
        o.deliveryTime
      )}, ${sqlEsc(o.dispatchStatus)}, ${sqlNum(o.bagCount)}, ${sqlEsc(
        JSON.stringify(o.bagTags || [])
      )}, ${sqlEsc(JSON.stringify(o.addOns || []))}, ${sqlNum(o.addOnsTotal)});`
    );
    if (Array.isArray(o.payments)) {
      for (const p of o.payments) {
        lines.push(
          `INSERT INTO \`order_payments\` (\`order_id\`, \`payment_seq\`, \`amount\`, \`method\`, \`paid_at\`) VALUES (${sqlNum(
            o.id
          )}, ${sqlNum(p.id)}, ${sqlNum(p.amount)}, ${sqlEsc(p.method)}, ${sqlEsc(p.paidAt)});`
        );
      }
    }
  }

  for (const inv of inventory) {
    lines.push(
      `INSERT INTO \`inventory\` (\`id\`, \`stock\`, \`max_capacity\`, \`low_threshold\`, \`unit_type\`, \`total_used\`, \`last_restocked\`) VALUES (${sqlEsc(
        inv.id
      )}, ${sqlNum(inv.stock)}, ${sqlNum(inv.maxCapacity)}, ${sqlNum(inv.lowThreshold)}, ${sqlEsc(
        inv.unitType
      )}, ${sqlNum(inv.totalUsed)}, ${sqlEsc(inv.lastRestocked)});`
    );
  }

  for (const exp of expenses) {
    lines.push(
      `INSERT INTO \`expenses\` (\`id\`, \`category\`, \`description\`, \`amount\`, \`expense_date\`, \`notes\`, \`recorded_by\`, \`created_at\`) VALUES (${sqlNum(
        exp.id
      )}, ${sqlEsc(exp.category)}, ${sqlEsc(exp.description)}, ${sqlNum(exp.amount)}, ${sqlEsc(
        exp.date
      )}, ${sqlEsc(exp.notes)}, ${sqlEsc(exp.recordedBy)}, ${sqlEsc(exp.createdAt)});`
    );
  }

  for (const n of notifications) {
    lines.push(
      `INSERT INTO \`notifications\` (\`id\`, \`order_id\`, \`order_no\`, \`customer_name\`, \`contact\`, \`type\`, \`channel\`, \`status\`, \`provider\`, \`provider_message_id\`, \`error_reason\`, \`message\`, \`sent_by\`, \`sent_at\`) VALUES (${sqlNum(
        n.id
      )}, ${sqlNum(n.orderId)}, ${sqlEsc(n.orderNo)}, ${sqlEsc(n.customerName)}, ${sqlEsc(
        n.contact
      )}, ${sqlEsc(n.type)}, ${sqlEsc(n.channel || 'LOG_ONLY')}, ${sqlEsc(
        n.status || 'LOGGED'
      )}, ${sqlEsc(n.provider || 'none')}, NULL, ${sqlEsc(n.errorReason ?? null)}, ${sqlEsc(
        n.message
      )}, ${sqlEsc(n.sentBy)}, ${sqlEsc(n.sentAt)});`
    );
  }

  const metaPairs: Array<[string, string]> = [
    ['clock_minutes', String(snap.clockMinutes ?? 480)],
    ['next_id', String(snap.nextId ?? 1)],
    ['next_customer_id', String(snap.nextCustomerId ?? 1)],
    ['next_expense_id', String(snap.nextExpenseId ?? 1)],
    ['paused', snap.paused ? '1' : '0'],
    ['speed_idx', String(snap.speedIdx ?? 1)],
    ['machines_json', JSON.stringify(snap.machines || [])],
    ['queues_json', JSON.stringify(snap.queues || { WASH: [], DRY: [], IRON: [] })],
    ['pricing_json', JSON.stringify(snap.pricing || defaultPricingConfig())],
  ];
  for (const [k, v] of metaPairs) {
    lines.push(
      `INSERT INTO \`shop_state_meta\` (\`meta_key\`, \`meta_value\`) VALUES (${sqlEsc(k)}, ${sqlEsc(v)});`
    );
  }

  lines.push('', 'SET FOREIGN_KEY_CHECKS = 1;', '');
  return lines.join('\n');
}

async function handleLocalApi(path: string, init?: RequestInit): Promise<Response> {
  const cleanPath = path.replace(/^\/+/, '');
  const method = (init?.method || 'GET').toUpperCase();
  const db = readLocalDb();
  const body = parseBody(init);

  if (cleanPath === 'api/auth/status' && method === 'GET') {
    const hasActiveAdmin = db.users.some((u) => u.role === 'Admin' && u.active);
    return jsonResponse(200, {
      needsSetup: !hasActiveAdmin,
      envAdminActive: false,
      recoveryConfigured: Boolean(db.ownerRecovery?.hash),
    });
  }

  if (cleanPath === 'api/auth/setup' && method === 'POST') {
    if (db.users.some((u) => u.role === 'Admin' && u.active)) {
      return jsonResponse(409, { error: 'SETUP_ALREADY_COMPLETED' });
    }
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const recoveryCode = typeof body.recoveryCode === 'string' ? body.recoveryCode.trim() : '';

    if (!USERNAME_RE.test(username)) return jsonResponse(400, { error: 'INVALID_USERNAME' });
    if (!displayName || displayName.length > 60) return jsonResponse(400, { error: 'INVALID_DISPLAY_NAME' });
    if (password.length < 6 || password.length > 128) {
      return jsonResponse(400, { error: 'INVALID_PASSWORD_LENGTH' });
    }
    if (recoveryCode && (recoveryCode.length < 6 || recoveryCode.length > 128)) {
      return jsonResponse(400, { error: 'INVALID_RECOVERY_CODE_LENGTH' });
    }

    const salt = randomHex(16);
    const passwordHash = await hashPassword(password, salt);
    const user: LocalStoredUser = {
      id: db.nextUserId++,
      username,
      displayName,
      role: 'Admin',
      salt,
      passwordHash,
      active: true,
      tokenVersion: 1,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    if (recoveryCode) {
      const recSalt = randomHex(16);
      db.ownerRecovery = {
        salt: recSalt,
        hash: await hashPassword(recoveryCode, recSalt),
      };
    }
    const token = createSession(db, user);
    writeLocalDb(db);
    return jsonResponse(201, { user: toPublicUser(user), token });
  }

  if (cleanPath === 'api/auth/recover-admin' && method === 'POST') {
    const now = Date.now();
    const failKey = '__recover_admin__';
    const failEntry = localLoginFailures.get(failKey);
    if (failEntry && now < failEntry.lockedUntil) {
      return jsonResponse(429, {
        error: 'TOO_MANY_ATTEMPTS',
        retryAfterMs: failEntry.lockedUntil - now,
      });
    }

    if (!db.ownerRecovery?.hash) {
      return jsonResponse(400, { error: 'RECOVERY_NOT_CONFIGURED' });
    }

    const recoveryCode = typeof body.recoveryCode === 'string' ? body.recoveryCode.trim() : '';
    const newUsername = typeof body.newUsername === 'string' ? body.newUsername.trim() : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!USERNAME_RE.test(newUsername)) return jsonResponse(400, { error: 'INVALID_USERNAME' });
    if (newPassword.length < 6 || newPassword.length > 128) {
      return jsonResponse(400, { error: 'INVALID_PASSWORD_LENGTH' });
    }

    const candidateHash = await hashPassword(recoveryCode, db.ownerRecovery.salt);
    if (!recoveryCode || candidateHash !== db.ownerRecovery.hash) {
      const nextCount = (failEntry?.count || 0) + 1;
      if (nextCount >= 3) {
        localLoginFailures.set(failKey, { count: 0, lockedUntil: now + 5000 });
        return jsonResponse(429, { error: 'TOO_MANY_ATTEMPTS', retryAfterMs: 5000 });
      }
      localLoginFailures.set(failKey, { count: nextCount, lockedUntil: 0 });
      return jsonResponse(401, { error: 'INVALID_RECOVERY_CODE' });
    }

    const primaryAdmin =
      db.users.find((u) => u.role === 'Admin' && u.active) ||
      db.users.find((u) => u.role === 'Admin');

    if (primaryAdmin) {
      const conflict = db.users.find(
        (u) => u.username.toLowerCase() === newUsername.toLowerCase() && u.id !== primaryAdmin.id
      );
      if (conflict) return jsonResponse(409, { error: 'USERNAME_TAKEN' });

      const newSalt = randomHex(16);
      primaryAdmin.username = newUsername;
      primaryAdmin.salt = newSalt;
      primaryAdmin.passwordHash = await hashPassword(newPassword, newSalt);
      primaryAdmin.active = true;
      primaryAdmin.tokenVersion += 1;

      localLoginFailures.delete(failKey);
      const token = createSession(db, primaryAdmin);
      writeLocalDb(db);
      return jsonResponse(200, { token, user: toPublicUser(primaryAdmin) });
    }

    const conflict = db.users.find((u) => u.username.toLowerCase() === newUsername.toLowerCase());
    if (conflict) return jsonResponse(409, { error: 'USERNAME_TAKEN' });

    const newSalt = randomHex(16);
    const created: LocalStoredUser = {
      id: db.nextUserId++,
      username: newUsername,
      displayName: 'Store Admin',
      role: 'Admin',
      salt: newSalt,
      passwordHash: await hashPassword(newPassword, newSalt),
      active: true,
      tokenVersion: 1,
      createdAt: new Date().toISOString(),
    };
    db.users.push(created);
    localLoginFailures.delete(failKey);
    const token = createSession(db, created);
    writeLocalDb(db);
    return jsonResponse(200, { token, user: toPublicUser(created) });
  }

  if (cleanPath === 'api/auth/login' && method === 'POST') {
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const failKey = username.toLowerCase() || '__blank__';
    const now = Date.now();
    const failEntry = localLoginFailures.get(failKey);
    if (failEntry && now < failEntry.lockedUntil) {
      return jsonResponse(429, {
        error: 'TOO_MANY_ATTEMPTS',
        retryAfterMs: failEntry.lockedUntil - now,
      });
    }

    const user = db.users.find((u) => u.username.toLowerCase() === username.toLowerCase());
    if (!user) {
      const nextCount = (failEntry?.count || 0) + 1;
      if (nextCount >= 5) {
        localLoginFailures.set(failKey, { count: 0, lockedUntil: now + 5000 });
        return jsonResponse(429, { error: 'TOO_MANY_ATTEMPTS', retryAfterMs: 5000 });
      }
      localLoginFailures.set(failKey, { count: nextCount, lockedUntil: 0 });
      return jsonResponse(401, { error: 'INVALID_CREDENTIALS' });
    }

    if (!user.active) {
      return jsonResponse(403, { error: 'ACCOUNT_DISABLED' });
    }

    const expectedHash = await hashPassword(password, user.salt);
    if (expectedHash !== user.passwordHash) {
      const nextCount = (failEntry?.count || 0) + 1;
      if (nextCount >= 5) {
        localLoginFailures.set(failKey, { count: 0, lockedUntil: now + 5000 });
        return jsonResponse(429, { error: 'TOO_MANY_ATTEMPTS', retryAfterMs: 5000 });
      }
      localLoginFailures.set(failKey, { count: nextCount, lockedUntil: 0 });
      return jsonResponse(401, { error: 'INVALID_CREDENTIALS' });
    }

    localLoginFailures.delete(failKey);
    const token = createSession(db, user);
    writeLocalDb(db);
    return jsonResponse(200, { user: toPublicUser(user), token });
  }

  if (cleanPath === 'api/auth/logout' && method === 'POST') {
    const token = getAuthToken(init);
    if (token) {
      db.sessions = db.sessions.filter((s) => s.token !== token);
      writeLocalDb(db);
    }
    return jsonResponse(200, { ok: true });
  }

  const authUser = authenticateRequest(db, init);
  if (!authUser) {
    return jsonResponse(401, { error: 'UNAUTHORIZED' });
  }

  if (cleanPath === 'api/auth/me' && method === 'GET') {
    return jsonResponse(200, { user: toPublicUser(authUser) });
  }

  if (cleanPath === 'api/auth/change-password' && method === 'POST') {
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    const currentHash = await hashPassword(currentPassword, authUser.salt);
    if (currentHash !== authUser.passwordHash) {
      return jsonResponse(400, { error: 'INVALID_CURRENT_PASSWORD' });
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      return jsonResponse(400, { error: 'INVALID_PASSWORD_LENGTH' });
    }
    const newSalt = randomHex(16);
    authUser.salt = newSalt;
    authUser.passwordHash = await hashPassword(newPassword, newSalt);
    authUser.tokenVersion += 1;
    const token = createSession(db, authUser);
    writeLocalDb(db);
    return jsonResponse(200, { token, user: toPublicUser(authUser) });
  }

  if (cleanPath === 'api/shop/state' && method === 'GET') {
    return jsonResponse(200, { engine: 'sqlite', snapshot: db.snapshot });
  }

  if (cleanPath === 'api/shop/state' && method === 'PUT') {
    db.snapshot = body as Partial<ShopSnapshot>;
    writeLocalDb(db);
    return jsonResponse(200, { ok: true });
  }

  if (cleanPath === 'api/sms/status' && method === 'GET') {
    return jsonResponse(200, { provider: 'none', configured: false, senderLabel: '' });
  }

  if (cleanPath === 'api/notifications' && method === 'GET') {
    return jsonResponse(200, { notifications: db.notifications });
  }

  if (cleanPath === 'api/sms/send' && method === 'POST') {
    const mode = body.mode === 'PHONE_SMS' ? 'PHONE_SMS' : 'LOG_ONLY';
    const rec: LocalStoredNotification = {
      id: db.nextNotifId++,
      orderId: Number(body.orderId) || 0,
      orderNo: String(body.orderNo || ''),
      customerName: String(body.customerName || ''),
      contact: String(body.to || ''),
      type:
        body.type === 'PICKUP_REMINDER' || body.type === 'DELIVERY_UPDATE'
          ? body.type
          : 'READY_FOR_PICKUP',
      channel: mode,
      status: mode === 'PHONE_SMS' ? 'OPENED_IN_PHONE' : 'LOGGED',
      provider: 'none',
      message: String(body.message || ''),
      sentBy: authUser.displayName,
      sentAt: new Date().toISOString(),
    };
    db.notifications = [rec, ...db.notifications].slice(0, 300);
    writeLocalDb(db);
    return jsonResponse(201, { ok: true, notification: rec });
  }

  if (cleanPath === 'api/database/status' && method === 'GET') {
    const snap = db.snapshot || {};
    const orders = Array.isArray(snap.orders) ? snap.orders : [];
    const paymentsCount = orders.reduce(
      (sum, o) => sum + (Array.isArray(o.payments) ? o.payments.length : o.paid ? 1 : 0),
      0
    );
    return jsonResponse(200, {
      engine: 'browser',
      counts: {
        users: db.users.length,
        customers: Array.isArray(snap.customers) ? snap.customers.length : 0,
        orders: orders.length,
        payments: paymentsCount,
        expenses: Array.isArray(snap.expenses) ? snap.expenses.length : 0,
        notifications: db.notifications.length,
        backups: db.backups.length,
      },
      latestBackupAt: db.backups[0]?.createdAt ?? null,
    });
  }

  if (authUser.role !== 'Admin') {
    return jsonResponse(403, { error: 'FORBIDDEN' });
  }

  if (cleanPath === 'api/auth/recovery-code' && method === 'POST') {
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const recoveryCode = typeof body.recoveryCode === 'string' ? body.recoveryCode.trim() : '';
    const currentHash = await hashPassword(currentPassword, authUser.salt);
    if (!currentPassword || currentHash !== authUser.passwordHash) {
      return jsonResponse(400, { error: 'INVALID_CURRENT_PASSWORD' });
    }
    if (recoveryCode.length < 6 || recoveryCode.length > 128) {
      return jsonResponse(400, { error: 'INVALID_RECOVERY_CODE_LENGTH' });
    }
    const recSalt = randomHex(16);
    db.ownerRecovery = {
      salt: recSalt,
      hash: await hashPassword(recoveryCode, recSalt),
    };
    writeLocalDb(db);
    return jsonResponse(200, { ok: true, recoveryConfigured: true });
  }

  if (cleanPath === 'api/users' && method === 'GET') {
    return jsonResponse(200, { users: db.users.map(toPublicUser) });
  }

  if (cleanPath === 'api/users' && method === 'POST') {
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role: UserRole = body.role === 'Admin' ? 'Admin' : 'Staff';

    if (!USERNAME_RE.test(username)) return jsonResponse(400, { error: 'INVALID_USERNAME' });
    if (!displayName || displayName.length > 60) return jsonResponse(400, { error: 'INVALID_DISPLAY_NAME' });
    if (password.length < 6 || password.length > 128) {
      return jsonResponse(400, { error: 'INVALID_PASSWORD_LENGTH' });
    }
    if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      return jsonResponse(409, { error: 'USERNAME_TAKEN' });
    }

    const salt = randomHex(16);
    const passwordHash = await hashPassword(password, salt);
    const created: LocalStoredUser = {
      id: db.nextUserId++,
      username,
      displayName,
      role,
      salt,
      passwordHash,
      active: true,
      tokenVersion: 1,
      createdAt: new Date().toISOString(),
    };
    db.users.push(created);
    writeLocalDb(db);
    return jsonResponse(201, { user: toPublicUser(created) });
  }

  const userMatch = /^api\/users\/(\d+)$/.exec(cleanPath);
  if (userMatch) {
    const targetId = Number(userMatch[1]);
    const target = db.users.find((u) => u.id === targetId);
    if (!target) return jsonResponse(404, { error: 'USER_NOT_FOUND' });

    if (method === 'PATCH') {
      if (typeof body.active === 'boolean') {
        if (!body.active && target.id === authUser.id) {
          return jsonResponse(400, { error: 'CANNOT_DISABLE_SELF' });
        }
        if (
          !body.active &&
          target.role === 'Admin' &&
          db.users.filter((u) => u.role === 'Admin' && u.active).length <= 1
        ) {
          return jsonResponse(400, { error: 'LAST_ADMIN_REQUIRED' });
        }
        target.active = body.active;
      }
      if (body.role === 'Admin' || body.role === 'Staff') {
        if (
          target.role === 'Admin' &&
          body.role === 'Staff' &&
          db.users.filter((u) => u.role === 'Admin' && u.active).length <= 1
        ) {
          return jsonResponse(400, { error: 'LAST_ADMIN_REQUIRED' });
        }
        target.role = body.role;
      }
      if (typeof body.password === 'string' && body.password.length > 0) {
        if (body.password.length < 6 || body.password.length > 128) {
          return jsonResponse(400, { error: 'INVALID_PASSWORD_LENGTH' });
        }
        const salt = randomHex(16);
        target.salt = salt;
        target.passwordHash = await hashPassword(body.password, salt);
        target.tokenVersion += 1;
      }
      writeLocalDb(db);
      return jsonResponse(200, { user: toPublicUser(target) });
    }

    if (method === 'DELETE') {
      if (target.id === authUser.id) {
        return jsonResponse(400, { error: 'CANNOT_DELETE_SELF' });
      }
      if (
        target.role === 'Admin' &&
        db.users.filter((u) => u.role === 'Admin' && u.active).length <= 1
      ) {
        return jsonResponse(400, { error: 'LAST_ADMIN_REQUIRED' });
      }
      db.users = db.users.filter((u) => u.id !== target.id);
      writeLocalDb(db);
      return jsonResponse(200, { ok: true });
    }
  }

  const mapBackupMeta = (b: LocalBackupRecord) => ({
    id: b.id,
    createdAt: b.createdAt,
    kind: b.kind,
    ordersCount: b.ordersCount,
    customersCount: b.customersCount,
    expensesCount: b.expensesCount,
    sizeBytes: b.sizeBytes,
  });

  if (cleanPath === 'api/database/backups' && method === 'GET') {
    return jsonResponse(200, { backups: db.backups.map(mapBackupMeta) });
  }

  if (cleanPath === 'api/database/backups' && method === 'POST') {
    const snap = (body.snapshot as Partial<ShopSnapshot>) || db.snapshot || {};
    if (body.snapshot && typeof body.snapshot === 'object') {
      db.snapshot = snap;
    }
    const backup = createLocalBackupEntry(db, 'manual', snap);
    writeLocalDb(db);
    return jsonResponse(201, { ok: true, backup: mapBackupMeta(backup), backups: db.backups.map(mapBackupMeta) });
  }

  const downloadMatch = /^api\/database\/backups\/([^/]+)\/download$/.exec(cleanPath);
  if (downloadMatch && method === 'GET') {
    const id = decodeURIComponent(downloadMatch[1]);
    const found = db.backups.find((b) => b.id === id);
    if (!found) return jsonResponse(404, { error: 'BACKUP_NOT_FOUND' });
    return textResponse(
      200,
      'application/json; charset=utf-8',
      JSON.stringify({ id: found.id, createdAt: found.createdAt, snapshot: found.snapshot }, null, 2)
    );
  }

  const restoreMatch = /^api\/database\/backups\/([^/]+)\/restore$/.exec(cleanPath);
  if (restoreMatch && method === 'POST') {
    const id = decodeURIComponent(restoreMatch[1]);
    const found = db.backups.find((b) => b.id === id);
    if (!found) return jsonResponse(404, { error: 'BACKUP_NOT_FOUND' });
    if (hasLocalShopData(db.snapshot)) {
      createLocalBackupEntry(db, 'pre-restore', db.snapshot || {});
    }
    db.snapshot = found.snapshot;
    writeLocalDb(db);
    return jsonResponse(200, {
      ok: true,
      snapshot: found.snapshot,
      backups: db.backups.map(mapBackupMeta),
    });
  }

  const deleteBackupMatch = /^api\/database\/backups\/([^/]+)$/.exec(cleanPath);
  if (deleteBackupMatch && method === 'DELETE') {
    const id = decodeURIComponent(deleteBackupMatch[1]);
    const prevLen = db.backups.length;
    db.backups = db.backups.filter((b) => b.id !== id);
    if (db.backups.length === prevLen) {
      return jsonResponse(404, { error: 'BACKUP_NOT_FOUND' });
    }
    writeLocalDb(db);
    return jsonResponse(200, { ok: true, backups: db.backups.map(mapBackupMeta) });
  }

  if (cleanPath === 'api/database/backups/import' && method === 'POST') {
    const candidate =
      body && typeof body === 'object' && 'snapshot' in body && body.snapshot && typeof body.snapshot === 'object'
        ? (body.snapshot as Partial<ShopSnapshot>)
        : (body as Partial<ShopSnapshot>);
    if (!candidate || !Array.isArray(candidate.orders) || !Array.isArray(candidate.customers)) {
      return jsonResponse(400, { error: 'INVALID_BACKUP_FILE' });
    }
    if (hasLocalShopData(db.snapshot)) {
      createLocalBackupEntry(db, 'pre-restore', db.snapshot || {});
    }
    db.snapshot = candidate;
    createLocalBackupEntry(db, 'manual', candidate);
    writeLocalDb(db);
    return jsonResponse(200, {
      ok: true,
      snapshot: candidate,
      backups: db.backups.map(mapBackupMeta),
    });
  }

  if (cleanPath === 'api/database/export-sql' && method === 'GET') {
    return textResponse(200, 'application/sql; charset=utf-8', buildLocalSqlDump(db));
  }

  if (cleanPath === 'api/database/export-xampp-zip' && method === 'GET') {
    return jsonResponse(400, { error: 'XAMPP_BUNDLE_REQUIRES_NODE_SERVER' });
  }

  return jsonResponse(404, { error: 'NOT_FOUND' });
}

function buildPhpDirectUrl(prefix: string, path: string): string {
  const clean = path.replace(/^\/+/, '');
  const withoutApi = clean.startsWith('api/') ? clean.slice(4) : clean;
  const qIdx = withoutApi.indexOf('?');
  if (qIdx === -1) {
    return `${prefix}?route=${encodeURIComponent(withoutApi)}`;
  }
  const routePart = withoutApi.slice(0, qIdx);
  const queryPart = withoutApi.slice(qIdx + 1);
  return `${prefix}?route=${encodeURIComponent(routePart)}&${queryPart}`;
}

async function detectPhpDirectPrefix(): Promise<string | null> {
  const candidates = ['api/index.php', 'xampp-php/api/index.php'];
  for (const prefix of candidates) {
    try {
      const probe = await fetch(`${prefix}?route=auth%2Fstatus`, { method: 'GET' });
      const ct = (probe.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        return prefix;
      }
    } catch {
      // try next candidate
    }
  }
  return null;
}

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  if (detectedStaticHost === true) {
    return handleLocalApi(path, init);
  }

  if (detectedPhpDirectPrefix !== null) {
    return fetch(buildPhpDirectUrl(detectedPhpDirectPrefix, path), init);
  }

  try {
    const resp = await fetch(path, init);
    const contentType = (resp.headers.get('content-type') || '').toLowerCase();
    const isBinarySqlOrZip =
      path.includes('export-sql') ||
      path.includes('export-xampp-zip') ||
      path.endsWith('/download');
    const isJson = contentType.includes('application/json');
    const isExpectedBinary =
      isBinarySqlOrZip &&
      resp.ok &&
      (contentType.includes('application/sql') ||
        contentType.includes('application/zip') ||
        isJson ||
        contentType.includes('application/octet-stream'));

    const looksLikeStaticFallback =
      contentType.includes('text/html') ||
      (!isJson &&
        !isExpectedBinary &&
        (resp.status === 404 || resp.status === 405 || !isBinarySqlOrZip));

    if (looksLikeStaticFallback) {
      if (detectedStaticHost === null && detectedPhpDirectPrefix === null) {
        const phpPrefix = await detectPhpDirectPrefix();
        if (phpPrefix !== null) {
          detectedPhpDirectPrefix = phpPrefix;
          return fetch(buildPhpDirectUrl(phpPrefix, path), init);
        }
      }
      detectedStaticHost = true;
      return handleLocalApi(path, init);
    }

    detectedStaticHost = false;
    return resp;
  } catch {
    if (detectedStaticHost === true) {
      return handleLocalApi(path, init);
    }
    throw new Error('NETWORK_ERROR');
  }
}
