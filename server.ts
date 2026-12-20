import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import zlib from 'node:zlib';

export type UserRole = 'Admin' | 'Staff';

interface StoredUser {
  id: number;
  username: string;
  displayName: string;
  role: UserRole;
  passwordHash: string;
  active: boolean;
  tokenVersion: number;
  createdAt: string;
}

interface PublicUser {
  id: number;
  username: string;
  displayName: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  isEnvManaged: boolean;
}

interface TokenPayload {
  uid: number;
  role: UserRole;
  ver: number;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: StoredUser;
  authToken?: string;
}

const PORT = Number(process.env.PORT) || 3000;
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const BACKUPS_DIR = path.resolve(DATA_DIR, 'backups');
const DB_FILE = path.resolve(DATA_DIR, 'aquacare.sqlite');
const SESSION_SECRET_FILE = path.resolve(DATA_DIR, '.session_secret');
const LEGACY_USERS_FILE = path.resolve(DATA_DIR, 'users.json');
const LEGACY_NOTIFICATIONS_FILE = path.resolve(DATA_DIR, 'notifications.json');
const BACKUP_FILE_RE = /^backup-[a-zA-Z0-9._-]+\.json$/;
const MAX_BACKUPS = 25;

function loadOrCreateSessionSecret(): string {
  const fromEnv = (process.env.SESSION_SECRET || '').trim();
  if (fromEnv) return fromEnv;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  try {
    if (fs.existsSync(SESSION_SECRET_FILE)) {
      const existing = fs.readFileSync(SESSION_SECRET_FILE, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
  } catch {
    // ignore read error and generate new secret
  }
  const generated = crypto.randomBytes(32).toString('hex');
  try {
    fs.writeFileSync(SESSION_SECRET_FILE, generated, { mode: 0o600 });
  } catch {
    // ignore write error on read-only filesystem
  }
  return generated;
}

const SESSION_SECRET = loadOrCreateSessionSecret();

type BackupKind = 'auto' | 'manual' | 'pre-restore';

interface BackupMeta {
  id: string;
  createdAt: string;
  kind: BackupKind;
  ordersCount: number;
  customersCount: number;
  expensesCount: number;
  sizeBytes: number;
}

type SmsProvider = 'semaphore' | 'twilio' | 'none';
type NotificationType = 'READY_FOR_PICKUP' | 'PICKUP_REMINDER' | 'DELIVERY_UPDATE';
type NotificationChannel = 'SMS_GATEWAY' | 'PHONE_SMS' | 'LOG_ONLY';
type NotificationDeliveryStatus = 'SENT' | 'FAILED' | 'OPENED_IN_PHONE' | 'LOGGED';

interface StoredNotification {
  id: number;
  orderId: number;
  orderNo: string;
  customerName: string;
  contact: string;
  type: NotificationType;
  channel: NotificationChannel;
  status: NotificationDeliveryStatus;
  provider: SmsProvider;
  providerMessageId?: string;
  errorReason?: string;
  message: string;
  sentBy: string;
  sentAt: string;
}

const revokedTokens = new Set<string>();
const loginFailures = new Map<string, { count: number; lockedUntil: number }>();

if (!DB_FILE.startsWith(DATA_DIR + path.sep) || !BACKUPS_DIR.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid SQLite database path');
}
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(BACKUPS_DIR, { recursive: true });
const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('Admin', 'Staff')),
      password_hash TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      token_version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      contact TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY,
      customer_id INTEGER NULL,
      customer_name TEXT NOT NULL,
      contact TEXT NOT NULL,
      service_id TEXT NOT NULL,
      temperature TEXT NOT NULL,
      weight_kg REAL NOT NULL DEFAULT 0,
      item_count INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      pickup_time TEXT NULL,
      paid_at TEXT NULL,
      total REAL NOT NULL DEFAULT 0,
      amount_paid REAL NOT NULL DEFAULT 0,
      state TEXT NOT NULL,
      processing_step TEXT NOT NULL,
      manual_hold INTEGER NOT NULL DEFAULT 0,
      stage_index INTEGER NOT NULL DEFAULT 0,
      machine_name TEXT NULL,
      paid INTEGER NOT NULL DEFAULT 0,
      pay_method TEXT NULL,
      fulfillment TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      rider TEXT NOT NULL DEFAULT '',
      delivery_time TEXT NOT NULL DEFAULT '',
      dispatch_status TEXT NOT NULL DEFAULT 'NONE',
      bag_count INTEGER NOT NULL DEFAULT 1,
      bag_tags_json TEXT NOT NULL DEFAULT '[]',
      add_ons_json TEXT NOT NULL DEFAULT '[]',
      add_ons_total REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS order_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      payment_seq INTEGER NOT NULL,
      amount REAL NOT NULL,
      method TEXT NOT NULL,
      paid_at TEXT NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id TEXT PRIMARY KEY,
      stock REAL NOT NULL,
      max_capacity REAL NOT NULL,
      low_threshold REAL NOT NULL,
      unit_type TEXT NOT NULL,
      total_used REAL NOT NULL DEFAULT 0,
      last_restocked TEXT NULL
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      expense_date TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      recorded_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      order_no TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      contact TEXT NOT NULL,
      type TEXT NOT NULL,
      channel TEXT NOT NULL,
      status TEXT NOT NULL,
      provider TEXT NOT NULL DEFAULT 'none',
      provider_message_id TEXT NULL,
      error_reason TEXT NULL,
      message TEXT NOT NULL,
      sent_by TEXT NOT NULL,
      sent_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shop_state_meta (
      meta_key TEXT PRIMARY KEY,
      meta_value TEXT NOT NULL
    );
  `);

  const invCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM inventory').get() as { cnt: number };
  if (!invCountRow || invCountRow.cnt === 0) {
    const insertInv = db.prepare(
      'INSERT INTO inventory (id, stock, max_capacity, low_threshold, unit_type, total_used, last_restocked) VALUES (?, ?, ?, ?, ?, ?, NULL)'
    );
    insertInv.run('DETERGENT', 2500, 5000, 500, 'ml', 0);
    insertInv.run('SOFTENER', 2000, 4000, 400, 'ml', 0);
    insertInv.run('BAGS', 40, 100, 12, 'pcs', 0);
  }

  migrateLegacyJsonFiles();
  ensureStartupAutoBackup();
}

function migrateLegacyJsonFiles(): void {
  const userCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number };
  if (
    (!userCountRow || userCountRow.cnt === 0) &&
    LEGACY_USERS_FILE.startsWith(DATA_DIR + path.sep) &&
    fs.existsSync(LEGACY_USERS_FILE)
  ) {
    try {
      const raw = fs.readFileSync(LEGACY_USERS_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const insertUser = db.prepare(
          'INSERT OR IGNORE INTO users (id, username, display_name, role, password_hash, active, token_version, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        for (const item of parsed) {
          if (
            item &&
            typeof item.id === 'number' &&
            typeof item.username === 'string' &&
            typeof item.displayName === 'string' &&
            (item.role === 'Admin' || item.role === 'Staff') &&
            typeof item.passwordHash === 'string'
          ) {
            insertUser.run(
              item.id,
              item.username,
              item.displayName,
              item.role,
              item.passwordHash,
              item.active === false ? 0 : 1,
              typeof item.tokenVersion === 'number' ? item.tokenVersion : 1,
              typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString()
            );
          }
        }
      }
    } catch {
      // ignore malformed legacy json
    }
  }

  const notifCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM notifications').get() as { cnt: number };
  if (
    (!notifCountRow || notifCountRow.cnt === 0) &&
    LEGACY_NOTIFICATIONS_FILE.startsWith(DATA_DIR + path.sep) &&
    fs.existsSync(LEGACY_NOTIFICATIONS_FILE)
  ) {
    try {
      const raw = fs.readFileSync(LEGACY_NOTIFICATIONS_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const insertNotif = db.prepare(
          `INSERT INTO notifications
            (order_id, order_no, customer_name, contact, type, channel, status, provider, provider_message_id, error_reason, message, sent_by, sent_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        );
        for (const n of parsed) {
          if (n && typeof n.orderNo === 'string' && typeof n.message === 'string') {
            insertNotif.run(
              Number(n.orderId) || 0,
              String(n.orderNo),
              String(n.customerName || ''),
              String(n.contact || ''),
              String(n.type || 'READY_FOR_PICKUP'),
              String(n.channel || 'LOG_ONLY'),
              String(n.status || 'LOGGED'),
              String(n.provider || 'none'),
              typeof n.providerMessageId === 'string' ? n.providerMessageId : null,
              typeof n.errorReason === 'string' ? n.errorReason : null,
              String(n.message),
              String(n.sentBy || 'Staff'),
              typeof n.sentAt === 'string' ? n.sentAt : new Date().toISOString()
            );
          }
        }
      }
    } catch {
      // ignore malformed legacy json
    }
  }
}

initDatabase();

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function mapUserRow(row: Record<string, unknown>): StoredUser {
  return {
    id: Number(row.id),
    username: String(row.username),
    displayName: String(row.display_name),
    role: row.role === 'Admin' ? 'Admin' : 'Staff',
    passwordHash: String(row.password_hash || ''),
    active: Boolean(Number(row.active)),
    tokenVersion: Number(row.token_version) || 1,
    createdAt: String(row.created_at),
  };
}

function listUsers(): StoredUser[] {
  const rows = db
    .prepare(
      'SELECT id, username, display_name, role, password_hash, active, token_version, created_at FROM users ORDER BY id ASC'
    )
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapUserRow);
}

function findUserById(id: number): StoredUser | null {
  const row = db
    .prepare(
      'SELECT id, username, display_name, role, password_hash, active, token_version, created_at FROM users WHERE id = ?'
    )
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapUserRow(row) : null;
}

function findUserByUsername(username: string): StoredUser | null {
  const row = db
    .prepare(
      'SELECT id, username, display_name, role, password_hash, active, token_version, created_at FROM users WHERE LOWER(username) = LOWER(?)'
    )
    .get(username) as Record<string, unknown> | undefined;
  return row ? mapUserRow(row) : null;
}

function hasActiveAdmin(): boolean {
  const row = db
    .prepare("SELECT 1 AS ok FROM users WHERE role = 'Admin' AND active = 1 LIMIT 1")
    .get() as Record<string, unknown> | undefined;
  return Boolean(row);
}

function getOwnerRecoveryHash(): string {
  const row = db
    .prepare('SELECT meta_value FROM shop_state_meta WHERE meta_key = ?')
    .get('owner_recovery_hash') as { meta_value?: unknown } | undefined;
  return typeof row?.meta_value === 'string' ? row.meta_value : '';
}

function setOwnerRecoveryHash(hash: string): void {
  db.prepare(
    'INSERT INTO shop_state_meta (meta_key, meta_value) VALUES (?, ?) ON CONFLICT(meta_key) DO UPDATE SET meta_value = excluded.meta_value'
  ).run('owner_recovery_hash', hash);
}

function hasRecoveryConfigured(): boolean {
  return Boolean(getOwnerRecoveryHash()) || Boolean(getEnvAdminPasscode());
}

function toPublicUser(u: StoredUser): PublicUser {
  const envPass = getEnvAdminPasscode();
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    role: u.role,
    active: u.active,
    createdAt: u.createdAt,
    isEnvManaged: Boolean(envPass) && u.username.toLowerCase() === 'admin',
  };
}

function signToken(payload: TokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (
      typeof parsed.uid !== 'number' ||
      (parsed.role !== 'Admin' && parsed.role !== 'Staff') ||
      typeof parsed.ver !== 'number' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() >= parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'UNAUTHORIZED' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'INVALID_SESSION' });
    return;
  }
  const user = findUserById(payload.uid);
  if (!user || !user.active || (user.tokenVersion || 1) !== payload.ver) {
    res.status(401).json({ error: 'INVALID_SESSION' });
    return;
  }
  req.authUser = user;
  req.authToken = token;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'Admin') {
    res.status(403).json({ error: 'FORBIDDEN' });
    return;
  }
  next();
}

const USERNAME_RE = /^[a-zA-Z0-9_.-]{3,32}$/;
const TWILIO_SID_RE = /^AC[a-fA-F0-9]{32}$/;

function mapNotificationRow(row: Record<string, unknown>): StoredNotification {
  return {
    id: Number(row.id),
    orderId: Number(row.order_id),
    orderNo: String(row.order_no),
    customerName: String(row.customer_name),
    contact: String(row.contact),
    type: (String(row.type) as NotificationType) || 'READY_FOR_PICKUP',
    channel: (String(row.channel) as NotificationChannel) || 'LOG_ONLY',
    status: (String(row.status) as NotificationDeliveryStatus) || 'LOGGED',
    provider: (String(row.provider) as SmsProvider) || 'none',
    providerMessageId: row.provider_message_id ? String(row.provider_message_id) : undefined,
    errorReason: row.error_reason ? String(row.error_reason) : undefined,
    message: String(row.message),
    sentBy: String(row.sent_by),
    sentAt: String(row.sent_at),
  };
}

function listNotificationsNewestFirst(): StoredNotification[] {
  const rows = db
    .prepare(
      `SELECT id, order_id, order_no, customer_name, contact, type, channel, status, provider, provider_message_id, error_reason, message, sent_by, sent_at
       FROM notifications
       ORDER BY id DESC
       LIMIT 500`
    )
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapNotificationRow);
}

function insertNotificationRecord(rec: Omit<StoredNotification, 'id'>): StoredNotification {
  const info = db
    .prepare(
      `INSERT INTO notifications
        (order_id, order_no, customer_name, contact, type, channel, status, provider, provider_message_id, error_reason, message, sent_by, sent_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      rec.orderId,
      rec.orderNo,
      rec.customerName,
      rec.contact,
      rec.type,
      rec.channel,
      rec.status,
      rec.provider,
      rec.providerMessageId ?? null,
      rec.errorReason ?? null,
      rec.message,
      rec.sentBy,
      rec.sentAt
    );

  return {
    id: Number(info.lastInsertRowid),
    ...rec,
  };
}

function getMetaValue(key: string): string | null {
  const row = db
    .prepare('SELECT meta_value FROM shop_state_meta WHERE meta_key = ?')
    .get(key) as { meta_value?: string } | undefined;
  return row && typeof row.meta_value === 'string' ? row.meta_value : null;
}

function readShopSnapshot() {
  const customers = (
    db
      .prepare('SELECT id, name, contact, address, notes, created_at FROM customers ORDER BY id ASC')
      .all() as Array<Record<string, unknown>>
  ).map((c) => ({
    id: Number(c.id),
    name: String(c.name),
    contact: String(c.contact),
    address: String(c.address || ''),
    notes: String(c.notes || ''),
    createdAt: String(c.created_at),
  }));

  const paymentsByOrder = new Map<
    number,
    Array<{ id: number; amount: number; method: string; paidAt: string }>
  >();
  const paymentRows = db
    .prepare(
      'SELECT order_id, payment_seq, amount, method, paid_at FROM order_payments ORDER BY order_id ASC, payment_seq ASC'
    )
    .all() as Array<Record<string, unknown>>;
  for (const p of paymentRows) {
    const oid = Number(p.order_id);
    const list = paymentsByOrder.get(oid) || [];
    list.push({
      id: Number(p.payment_seq),
      amount: Number(p.amount),
      method: String(p.method),
      paidAt: String(p.paid_at),
    });
    paymentsByOrder.set(oid, list);
  }

  const orders = (
    db.prepare('SELECT * FROM orders ORDER BY id ASC').all() as Array<Record<string, unknown>>
  ).map((o) => {
    let bagTags: string[] = [];
    let addOns: string[] = [];
    try {
      bagTags = JSON.parse(String(o.bag_tags_json || '[]'));
    } catch {
      bagTags = [];
    }
    try {
      addOns = JSON.parse(String(o.add_ons_json || '[]'));
    } catch {
      addOns = [];
    }
    const oid = Number(o.id);
    return {
      id: oid,
      customerName: String(o.customer_name),
      contact: String(o.contact),
      serviceId: String(o.service_id),
      temperature: String(o.temperature),
      weightKg: Number(o.weight_kg),
      itemCount: Number(o.item_count),
      notes: String(o.notes || ''),
      createdAt: String(o.created_at),
      pickupTime: o.pickup_time ? String(o.pickup_time) : null,
      paidAt: o.paid_at ? String(o.paid_at) : null,
      total: Number(o.total),
      amountPaid: Number(o.amount_paid),
      payments: paymentsByOrder.get(oid) || [],
      state: String(o.state),
      processingStep: String(o.processing_step),
      manualHold: Boolean(Number(o.manual_hold)),
      stageIndex: Number(o.stage_index),
      machineName: o.machine_name ? String(o.machine_name) : null,
      paid: Boolean(Number(o.paid)),
      payMethod: o.pay_method ? String(o.pay_method) : null,
      fulfillment: String(o.fulfillment),
      address: String(o.address || ''),
      rider: String(o.rider || ''),
      deliveryTime: String(o.delivery_time || ''),
      dispatchStatus: String(o.dispatch_status || 'NONE'),
      bagCount: Number(o.bag_count) || 1,
      bagTags,
      addOns,
      addOnsTotal: Number(o.add_ons_total) || 0,
    };
  });

  const inventory = (
    db
      .prepare(
        'SELECT id, stock, max_capacity, low_threshold, unit_type, total_used, last_restocked FROM inventory ORDER BY id ASC'
      )
      .all() as Array<Record<string, unknown>>
  ).map((i) => ({
    id: String(i.id),
    stock: Number(i.stock),
    maxCapacity: Number(i.max_capacity),
    lowThreshold: Number(i.low_threshold),
    unitType: String(i.unit_type) === 'pcs' ? 'pcs' : 'ml',
    totalUsed: Number(i.total_used),
    lastRestocked: i.last_restocked ? String(i.last_restocked) : null,
  }));

  const expenses = (
    db
      .prepare(
        'SELECT id, category, description, amount, expense_date, notes, recorded_by, created_at FROM expenses ORDER BY id ASC'
      )
      .all() as Array<Record<string, unknown>>
  ).map((e) => ({
    id: Number(e.id),
    category: String(e.category),
    description: String(e.description),
    amount: Number(e.amount),
    date: String(e.expense_date),
    notes: String(e.notes || ''),
    recordedBy: String(e.recorded_by || ''),
    createdAt: String(e.created_at),
  }));

  let machines: unknown[] = [];
  let queues: Record<string, number[]> = { WASH: [], DRY: [], IRON: [] };
  try {
    const rawMachines = getMetaValue('machines_json');
    if (rawMachines) machines = JSON.parse(rawMachines);
  } catch {
    machines = [];
  }
  try {
    const rawQueues = getMetaValue('queues_json');
    if (rawQueues) queues = JSON.parse(rawQueues);
  } catch {
    queues = { WASH: [], DRY: [], IRON: [] };
  }

  let pricing: unknown = undefined;
  try {
    const rawPricing = getMetaValue('pricing_json');
    if (rawPricing) {
      const parsed = JSON.parse(rawPricing);
      if (parsed && typeof parsed === 'object') {
        pricing = parsed;
      }
    }
  } catch {
    pricing = undefined;
  }

  return {
    clockMinutes: Number(getMetaValue('clock_minutes') ?? 480),
    nextId: Number(getMetaValue('next_id') ?? 1),
    nextCustomerId: Number(getMetaValue('next_customer_id') ?? 1),
    nextExpenseId: Number(getMetaValue('next_expense_id') ?? 1),
    paused: getMetaValue('paused') === '1',
    speedIdx: Number(getMetaValue('speed_idx') ?? 1),
    customers,
    orders,
    inventory,
    expenses,
    machines,
    queues,
    ...(pricing ? { pricing } : {}),
  };
}

function writeShopSnapshot(snapshot: Record<string, unknown>): void {
  const customers = Array.isArray(snapshot.customers)
    ? (snapshot.customers as Array<Record<string, unknown>>)
    : [];
  const orders = Array.isArray(snapshot.orders)
    ? (snapshot.orders as Array<Record<string, unknown>>)
    : [];
  const inventory = Array.isArray(snapshot.inventory)
    ? (snapshot.inventory as Array<Record<string, unknown>>)
    : [];
  const expenses = Array.isArray(snapshot.expenses)
    ? (snapshot.expenses as Array<Record<string, unknown>>)
    : [];

  db.exec('BEGIN IMMEDIATE');
  try {
    db.exec('DELETE FROM order_payments');
    db.exec('DELETE FROM orders');
    db.exec('DELETE FROM customers');
    db.exec('DELETE FROM expenses');

    const insertCustomer = db.prepare(
      'INSERT INTO customers (id, name, contact, address, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const customerKeyToId = new Map<string, number>();
    for (const c of customers) {
      const cid = Number(c.id);
      if (!Number.isInteger(cid) || cid <= 0) continue;
      const name = String(c.name || '').trim();
      const contact = String(c.contact || '').trim();
      insertCustomer.run(
        cid,
        name,
        contact,
        String(c.address || ''),
        String(c.notes || ''),
        typeof c.createdAt === 'string' && c.createdAt ? c.createdAt : new Date().toISOString()
      );
      customerKeyToId.set(`${name.toLowerCase()}|${contact.toLowerCase()}`, cid);
    }

    const insertOrder = db.prepare(
      `INSERT INTO orders (
        id, customer_id, customer_name, contact, service_id, temperature, weight_kg, item_count, notes,
        created_at, pickup_time, paid_at, total, amount_paid, state, processing_step, manual_hold,
        stage_index, machine_name, paid, pay_method, fulfillment, address, rider, delivery_time,
        dispatch_status, bag_count, bag_tags_json, add_ons_json, add_ons_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertPayment = db.prepare(
      'INSERT INTO order_payments (order_id, payment_seq, amount, method, paid_at) VALUES (?, ?, ?, ?, ?)'
    );

    for (const o of orders) {
      const oid = Number(o.id);
      if (!Number.isInteger(oid) || oid <= 0) continue;
      const custName = String(o.customerName || '').trim();
      const custContact = String(o.contact || '').trim();
      const linkedCustomerId =
        customerKeyToId.get(`${custName.toLowerCase()}|${custContact.toLowerCase()}`) ?? null;

      insertOrder.run(
        oid,
        linkedCustomerId,
        custName,
        custContact,
        String(o.serviceId || 'WASH_DRY'),
        String(o.temperature || 'COLD'),
        Number(o.weightKg) || 0,
        Number(o.itemCount) || 0,
        String(o.notes || ''),
        typeof o.createdAt === 'string' && o.createdAt ? o.createdAt : new Date().toISOString(),
        typeof o.pickupTime === 'string' && o.pickupTime ? o.pickupTime : null,
        typeof o.paidAt === 'string' && o.paidAt ? o.paidAt : null,
        Number(o.total) || 0,
        Number(o.amountPaid) || 0,
        String(o.state || 'QUEUED'),
        String(o.processingStep || 'RECEIVED'),
        o.manualHold ? 1 : 0,
        Number(o.stageIndex) || 0,
        typeof o.machineName === 'string' && o.machineName ? o.machineName : null,
        o.paid ? 1 : 0,
        typeof o.payMethod === 'string' && o.payMethod ? o.payMethod : null,
        String(o.fulfillment || 'WALK_IN'),
        String(o.address || ''),
        String(o.rider || ''),
        String(o.deliveryTime || ''),
        String(o.dispatchStatus || 'NONE'),
        Math.max(1, Number(o.bagCount) || 1),
        JSON.stringify(Array.isArray(o.bagTags) ? o.bagTags : []),
        JSON.stringify(Array.isArray(o.addOns) ? o.addOns : []),
        Number(o.addOnsTotal) || 0
      );

      if (Array.isArray(o.payments)) {
        for (let idx = 0; idx < o.payments.length; idx++) {
          const p = o.payments[idx] as Record<string, unknown>;
          insertPayment.run(
            oid,
            Number(p.id) || idx + 1,
            Number(p.amount) || 0,
            String(p.method || 'CASH'),
            typeof p.paidAt === 'string' && p.paidAt ? p.paidAt : new Date().toISOString()
          );
        }
      }
    }

    if (inventory.length > 0) {
      db.exec('DELETE FROM inventory');
      const insertInv = db.prepare(
        'INSERT INTO inventory (id, stock, max_capacity, low_threshold, unit_type, total_used, last_restocked) VALUES (?, ?, ?, ?, ?, ?, ?)'
      );
      for (const item of inventory) {
        const sid = String(item.id || '');
        if (!sid) continue;
        insertInv.run(
          sid,
          Number(item.stock) || 0,
          Number(item.maxCapacity) || 100,
          Number(item.lowThreshold) || 0,
          item.unitType === 'pcs' ? 'pcs' : 'ml',
          Number(item.totalUsed) || 0,
          typeof item.lastRestocked === 'string' && item.lastRestocked ? item.lastRestocked : null
        );
      }
    }

    const insertExpense = db.prepare(
      'INSERT INTO expenses (id, category, description, amount, expense_date, notes, recorded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const e of expenses) {
      const eid = Number(e.id);
      if (!Number.isInteger(eid) || eid <= 0) continue;
      insertExpense.run(
        eid,
        String(e.category || 'OTHER'),
        String(e.description || ''),
        Number(e.amount) || 0,
        String(e.date || ''),
        String(e.notes || ''),
        String(e.recordedBy || ''),
        typeof e.createdAt === 'string' && e.createdAt ? e.createdAt : new Date().toISOString()
      );
    }

    const upsertMeta = db.prepare(
      'INSERT INTO shop_state_meta (meta_key, meta_value) VALUES (?, ?) ON CONFLICT(meta_key) DO UPDATE SET meta_value = excluded.meta_value'
    );
    upsertMeta.run('clock_minutes', String(Number(snapshot.clockMinutes ?? 480)));
    upsertMeta.run('next_id', String(Math.max(1, Number(snapshot.nextId ?? 1))));
    upsertMeta.run('next_customer_id', String(Math.max(1, Number(snapshot.nextCustomerId ?? 1))));
    upsertMeta.run('next_expense_id', String(Math.max(1, Number(snapshot.nextExpenseId ?? 1))));
    upsertMeta.run('paused', snapshot.paused ? '1' : '0');
    upsertMeta.run('speed_idx', String(Number(snapshot.speedIdx ?? 1)));
    upsertMeta.run(
      'machines_json',
      JSON.stringify(Array.isArray(snapshot.machines) ? snapshot.machines : [])
    );
    upsertMeta.run(
      'queues_json',
      JSON.stringify(
        snapshot.queues && typeof snapshot.queues === 'object'
          ? snapshot.queues
          : { WASH: [], DRY: [], IRON: [] }
      )
    );
    if (snapshot.pricing && typeof snapshot.pricing === 'object') {
      upsertMeta.run('pricing_json', JSON.stringify(snapshot.pricing));
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function resolveSafeBackupPath(id: string): string | null {
  const clean = path.basename(id.trim());
  if (!BACKUP_FILE_RE.test(clean)) return null;
  const fullPath = path.resolve(BACKUPS_DIR, clean);
  if (!fullPath.startsWith(BACKUPS_DIR + path.sep)) return null;
  return fullPath;
}

function isValidSnapshotPayload(raw: unknown): raw is Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const rec = raw as Record<string, unknown>;
  return Array.isArray(rec.orders) && Array.isArray(rec.customers);
}

function listShopBackups(): BackupMeta[] {
  if (!fs.existsSync(BACKUPS_DIR)) return [];
  const entries = fs.readdirSync(BACKUPS_DIR, { withFileTypes: true });
  const results: BackupMeta[] = [];

  for (const entry of entries) {
    if (!entry.isFile() || !BACKUP_FILE_RE.test(entry.name)) continue;
    const fullPath = resolveSafeBackupPath(entry.name);
    if (!fullPath) continue;
    try {
      const stat = fs.statSync(fullPath);
      const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8')) as {
        createdAt?: string;
        kind?: string;
        summary?: {
          ordersCount?: number;
          customersCount?: number;
          expensesCount?: number;
        };
        snapshot?: {
          orders?: unknown[];
          customers?: unknown[];
          expenses?: unknown[];
        };
      };
      const kind: BackupKind =
        parsed.kind === 'manual' || parsed.kind === 'pre-restore' ? parsed.kind : 'auto';
      const ordersCount =
        typeof parsed.summary?.ordersCount === 'number'
          ? parsed.summary.ordersCount
          : Array.isArray(parsed.snapshot?.orders)
          ? parsed.snapshot.orders.length
          : 0;
      const customersCount =
        typeof parsed.summary?.customersCount === 'number'
          ? parsed.summary.customersCount
          : Array.isArray(parsed.snapshot?.customers)
          ? parsed.snapshot.customers.length
          : 0;
      const expensesCount =
        typeof parsed.summary?.expensesCount === 'number'
          ? parsed.summary.expensesCount
          : Array.isArray(parsed.snapshot?.expenses)
          ? parsed.snapshot.expenses.length
          : 0;

      results.push({
        id: entry.name,
        createdAt:
          typeof parsed.createdAt === 'string' && parsed.createdAt
            ? parsed.createdAt
            : stat.mtime.toISOString(),
        kind,
        ordersCount,
        customersCount,
        expensesCount,
        sizeBytes: stat.size,
      });
    } catch {
      // skip corrupt backup file
    }
  }

  return results.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function pruneOldBackups(limit = MAX_BACKUPS): void {
  const all = listShopBackups();
  if (all.length <= limit) return;
  for (const extra of all.slice(limit)) {
    const fullPath = resolveSafeBackupPath(extra.id);
    if (fullPath && fs.existsSync(fullPath)) {
      try {
        fs.unlinkSync(fullPath);
      } catch {
        // ignore prune failures
      }
    }
  }
}

function createShopBackup(
  kind: BackupKind,
  snapshotOverride?: Record<string, unknown>
): BackupMeta {
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  const snapshot = snapshotOverride ?? (readShopSnapshot() as unknown as Record<string, unknown>);
  const createdAt = new Date().toISOString();
  const stamp = createdAt.replace(/[:.]/g, '-');
  const suffix = crypto.randomBytes(2).toString('hex');
  const filename = `backup-${stamp}-${kind}-${suffix}.json`;
  const fullPath = resolveSafeBackupPath(filename);
  if (!fullPath) {
    throw new Error('Invalid backup filename');
  }

  const ordersCount = Array.isArray(snapshot.orders) ? snapshot.orders.length : 0;
  const customersCount = Array.isArray(snapshot.customers) ? snapshot.customers.length : 0;
  const expensesCount = Array.isArray(snapshot.expenses) ? snapshot.expenses.length : 0;

  const payload = {
    version: 1,
    app: 'AquaCare',
    engine: 'sqlite',
    kind,
    createdAt,
    summary: {
      ordersCount,
      customersCount,
      expensesCount,
    },
    snapshot,
  };

  const jsonText = JSON.stringify(payload, null, 2);
  fs.writeFileSync(fullPath, jsonText, 'utf8');
  pruneOldBackups(MAX_BACKUPS);

  return {
    id: filename,
    createdAt,
    kind,
    ordersCount,
    customersCount,
    expensesCount,
    sizeBytes: Buffer.byteLength(jsonText, 'utf8'),
  };
}

function hasAnyShopData(snapshot?: Record<string, unknown>): boolean {
  const s = snapshot ?? (readShopSnapshot() as unknown as Record<string, unknown>);
  const ordersLen = Array.isArray(s.orders) ? s.orders.length : 0;
  const custLen = Array.isArray(s.customers) ? s.customers.length : 0;
  const expLen = Array.isArray(s.expenses) ? s.expenses.length : 0;
  return ordersLen > 0 || custLen > 0 || expLen > 0;
}

function ensureStartupAutoBackup(): void {
  try {
    if (!hasAnyShopData()) return;
    const existing = listShopBackups();
    if (existing.length === 0) {
      createShopBackup('auto');
      return;
    }
    const latest = existing[0];
    const ageMs = Date.now() - new Date(latest.createdAt).getTime();
    const snap = readShopSnapshot();
    if (
      Number.isNaN(ageMs) ||
      ageMs >= 6 * 60 * 60 * 1000 ||
      latest.ordersCount !== snap.orders.length
    ) {
      createShopBackup('auto', snap as unknown as Record<string, unknown>);
    }
  } catch {
    // non-fatal on startup
  }
}

function maybeAutoBackupAfterSave(snapshot: Record<string, unknown>): void {
  try {
    if (!hasAnyShopData(snapshot)) return;
    const existing = listShopBackups();
    if (existing.length === 0) {
      createShopBackup('auto', snapshot);
      return;
    }
    const latest = existing[0];
    const ageMs = Date.now() - new Date(latest.createdAt).getTime();
    const ordersLen = Array.isArray(snapshot.orders) ? snapshot.orders.length : 0;
    if (
      Number.isNaN(ageMs) ||
      ageMs >= 15 * 60 * 1000 ||
      (ordersLen !== latest.ordersCount && ageMs >= 2 * 60 * 1000)
    ) {
      createShopBackup('auto', snapshot);
    }
  } catch {
    // non-fatal during save
  }
}

function sqlString(val: unknown): string {
  if (val === null || val === undefined) return 'NULL';
  const s = String(val)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\0/g, '')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
  return `'${s}'`;
}

function sqlNumber(val: unknown): string {
  const n = Number(val);
  return Number.isFinite(n) ? String(n) : '0';
}

function buildMysqlExportDump(): string {
  const snapshot = readShopSnapshot();
  const notifications = [...listNotificationsNewestFirst()].reverse();
  const lines: string[] = [
    '-- AquaCare Laundry Management System - MySQL / MariaDB (XAMPP) Export',
    `-- Generated: ${new Date().toISOString()}`,
    '',
    'SET NAMES utf8mb4;',
    'SET FOREIGN_KEY_CHECKS = 0;',
    '',
    'CREATE DATABASE IF NOT EXISTS `aquacare_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;',
    'USE `aquacare_db`;',
    '',
    'CREATE TABLE IF NOT EXISTS `users` (',
    '  `id` INT NOT NULL AUTO_INCREMENT,',
    '  `username` VARCHAR(64) NOT NULL,',
    '  `display_name` VARCHAR(100) NOT NULL,',
    "  `role` ENUM('Admin', 'Staff') NOT NULL DEFAULT 'Staff',",
    '  `password_hash` VARCHAR(255) NOT NULL,',
    '  `active` TINYINT(1) NOT NULL DEFAULT 1,',
    '  `token_version` INT NOT NULL DEFAULT 1,',
    '  `created_at` VARCHAR(40) NOT NULL,',
    '  PRIMARY KEY (`id`),',
    '  UNIQUE KEY `uq_users_username` (`username`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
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
  for (const c of snapshot.customers) {
    customerMap.set(`${c.name.toLowerCase()}|${c.contact.toLowerCase()}`, c.id);
    lines.push(
      `INSERT INTO \`customers\` (\`id\`, \`name\`, \`contact\`, \`address\`, \`notes\`, \`created_at\`) VALUES (${sqlNumber(
        c.id
      )}, ${sqlString(c.name)}, ${sqlString(c.contact)}, ${sqlString(c.address)}, ${sqlString(
        c.notes
      )}, ${sqlString(c.createdAt)});`
    );
  }

  for (const o of snapshot.orders) {
    const cid = customerMap.get(`${o.customerName.toLowerCase()}|${o.contact.toLowerCase()}`) ?? null;
    lines.push(
      `INSERT INTO \`orders\` (\`id\`, \`customer_id\`, \`customer_name\`, \`contact\`, \`service_id\`, \`temperature\`, \`weight_kg\`, \`item_count\`, \`notes\`, \`created_at\`, \`pickup_time\`, \`paid_at\`, \`total\`, \`amount_paid\`, \`state\`, \`processing_step\`, \`manual_hold\`, \`stage_index\`, \`machine_name\`, \`paid\`, \`pay_method\`, \`fulfillment\`, \`address\`, \`rider\`, \`delivery_time\`, \`dispatch_status\`, \`bag_count\`, \`bag_tags_json\`, \`add_ons_json\`, \`add_ons_total\`) VALUES (${sqlNumber(
        o.id
      )}, ${cid ? sqlNumber(cid) : 'NULL'}, ${sqlString(o.customerName)}, ${sqlString(
        o.contact
      )}, ${sqlString(o.serviceId)}, ${sqlString(o.temperature)}, ${sqlNumber(
        o.weightKg
      )}, ${sqlNumber(o.itemCount)}, ${sqlString(o.notes)}, ${sqlString(o.createdAt)}, ${sqlString(
        o.pickupTime
      )}, ${sqlString(o.paidAt)}, ${sqlNumber(o.total)}, ${sqlNumber(o.amountPaid)}, ${sqlString(
        o.state
      )}, ${sqlString(o.processingStep)}, ${o.manualHold ? 1 : 0}, ${sqlNumber(
        o.stageIndex
      )}, ${sqlString(o.machineName)}, ${o.paid ? 1 : 0}, ${sqlString(o.payMethod)}, ${sqlString(
        o.fulfillment
      )}, ${sqlString(o.address)}, ${sqlString(o.rider)}, ${sqlString(
        o.deliveryTime
      )}, ${sqlString(o.dispatchStatus)}, ${sqlNumber(o.bagCount)}, ${sqlString(
        JSON.stringify(o.bagTags)
      )}, ${sqlString(JSON.stringify(o.addOns))}, ${sqlNumber(o.addOnsTotal)});`
    );
    for (const p of o.payments) {
      lines.push(
        `INSERT INTO \`order_payments\` (\`order_id\`, \`payment_seq\`, \`amount\`, \`method\`, \`paid_at\`) VALUES (${sqlNumber(
          o.id
        )}, ${sqlNumber(p.id)}, ${sqlNumber(p.amount)}, ${sqlString(p.method)}, ${sqlString(
          p.paidAt
        )});`
      );
    }
  }

  for (const inv of snapshot.inventory) {
    lines.push(
      `INSERT INTO \`inventory\` (\`id\`, \`stock\`, \`max_capacity\`, \`low_threshold\`, \`unit_type\`, \`total_used\`, \`last_restocked\`) VALUES (${sqlString(
        inv.id
      )}, ${sqlNumber(inv.stock)}, ${sqlNumber(inv.maxCapacity)}, ${sqlNumber(
        inv.lowThreshold
      )}, ${sqlString(inv.unitType)}, ${sqlNumber(inv.totalUsed)}, ${sqlString(inv.lastRestocked)});`
    );
  }

  for (const exp of snapshot.expenses) {
    lines.push(
      `INSERT INTO \`expenses\` (\`id\`, \`category\`, \`description\`, \`amount\`, \`expense_date\`, \`notes\`, \`recorded_by\`, \`created_at\`) VALUES (${sqlNumber(
        exp.id
      )}, ${sqlString(exp.category)}, ${sqlString(exp.description)}, ${sqlNumber(
        exp.amount
      )}, ${sqlString(exp.date)}, ${sqlString(exp.notes)}, ${sqlString(
        exp.recordedBy
      )}, ${sqlString(exp.createdAt)});`
    );
  }

  for (const n of notifications) {
    lines.push(
      `INSERT INTO \`notifications\` (\`id\`, \`order_id\`, \`order_no\`, \`customer_name\`, \`contact\`, \`type\`, \`channel\`, \`status\`, \`provider\`, \`provider_message_id\`, \`error_reason\`, \`message\`, \`sent_by\`, \`sent_at\`) VALUES (${sqlNumber(
        n.id
      )}, ${sqlNumber(n.orderId)}, ${sqlString(n.orderNo)}, ${sqlString(
        n.customerName
      )}, ${sqlString(n.contact)}, ${sqlString(n.type)}, ${sqlString(n.channel)}, ${sqlString(
        n.status
      )}, ${sqlString(n.provider)}, ${sqlString(n.providerMessageId ?? null)}, ${sqlString(
        n.errorReason ?? null
      )}, ${sqlString(n.message)}, ${sqlString(n.sentBy)}, ${sqlString(n.sentAt)});`
    );
  }

  const metaPairs: Array<[string, string]> = [
    ['clock_minutes', String(snapshot.clockMinutes)],
    ['next_id', String(snapshot.nextId)],
    ['next_customer_id', String(snapshot.nextCustomerId)],
    ['next_expense_id', String(snapshot.nextExpenseId)],
    ['paused', snapshot.paused ? '1' : '0'],
    ['speed_idx', String(snapshot.speedIdx)],
    ['machines_json', JSON.stringify(snapshot.machines)],
    ['queues_json', JSON.stringify(snapshot.queues)],
  ];
  const pricingVal = (snapshot as { pricing?: unknown }).pricing;
  if (pricingVal && typeof pricingVal === 'object') {
    metaPairs.push(['pricing_json', JSON.stringify(pricingVal)]);
  }
  for (const [k, v] of metaPairs) {
    lines.push(
      `INSERT INTO \`shop_state_meta\` (\`meta_key\`, \`meta_value\`) VALUES (${sqlString(
        k
      )}, ${sqlString(v)});`
    );
  }

  lines.push('', 'SET FOREIGN_KEY_CHECKS = 1;', '');
  return lines.join('\n');
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((Math.floor(now.getSeconds() / 2) & 0x1f));
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const cleanName = entry.name.replace(/^\/+/, '');
    const nameBuf = Buffer.from(cleanName, 'utf8');
    const uncompressed = entry.data;
    const compressed = zlib.deflateRawSync(uncompressed);
    const crc = crc32(uncompressed);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8
    localHeader.writeUInt16LE(8, 8); // DEFLATE
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(uncompressed.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(uncompressed.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    localParts.push(localHeader, nameBuf, compressed);
    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

function collectFilesRecursive(
  baseDir: string,
  zipPrefix: string,
  out: Map<string, Buffer>
): void {
  if (!fs.existsSync(baseDir)) return;
  const walk = (dir: string) => {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
      if (item.name.startsWith('.') && item.name !== '.htaccess') continue;
      const fullPath = path.resolve(dir, item.name);
      if (!fullPath.startsWith(baseDir + path.sep)) continue;
      if (item.isDirectory()) {
        walk(fullPath);
      } else if (item.isFile()) {
        const rel = path.relative(baseDir, fullPath).split(path.sep).join('/');
        out.set(`${zipPrefix}/${rel}`, fs.readFileSync(fullPath));
      }
    }
  };
  walk(baseDir);
}

function buildXamppBundleZip(): Buffer {
  const distDir = path.resolve(process.cwd(), 'dist');
  const xamppDir = path.resolve(process.cwd(), 'xampp-php');

  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error('Frontend production build not found. Run npm run build first.');
  }

  const entryMap = new Map<string, Buffer>();
  collectFilesRecursive(distDir, 'aquacare', entryMap);
  collectFilesRecursive(xamppDir, 'aquacare', entryMap);
  entryMap.set('aquacare/database/aquacare_mysql.sql', Buffer.from(buildMysqlExportDump(), 'utf8'));

  const entries = Array.from(entryMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, data]) => ({ name, data }));

  return buildZipBuffer(entries);
}

function getSmsGatewayConfig(): {
  provider: SmsProvider;
  configured: boolean;
  senderLabel: string;
} {
  const semaphoreKey = (process.env.SEMAPHORE_API_KEY || '').trim();
  const semaphoreSender = (process.env.SEMAPHORE_SENDER_NAME || '').trim();
  if (semaphoreKey) {
    return {
      provider: 'semaphore',
      configured: true,
      senderLabel: semaphoreSender || 'Semaphore',
    };
  }

  const twilioSid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
  const twilioToken = (process.env.TWILIO_AUTH_TOKEN || '').trim();
  const twilioFrom = (process.env.TWILIO_FROM_NUMBER || '').trim();
  if (TWILIO_SID_RE.test(twilioSid) && twilioToken && twilioFrom) {
    return {
      provider: 'twilio',
      configured: true,
      senderLabel: twilioFrom,
    };
  }

  return {
    provider: 'none',
    configured: false,
    senderLabel: '',
  };
}

function normalizePhoneNumber(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s\-().]/g, '');
  if (!cleaned) return null;
  const hasPlus = cleaned.startsWith('+');
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;

  if (!hasPlus && digits.length === 11 && digits.startsWith('09')) {
    return `+63${digits.slice(1)}`;
  }
  if (!hasPlus && digits.length === 12 && digits.startsWith('639')) {
    return `+${digits}`;
  }
  return `+${digits}`;
}

async function dispatchSmsViaGateway(
  toE164: string,
  message: string
): Promise<{
  ok: boolean;
  provider: SmsProvider;
  providerMessageId?: string;
  errorReason?: string;
}> {
  const cfg = getSmsGatewayConfig();

  if (cfg.provider === 'semaphore') {
    const apiKey = (process.env.SEMAPHORE_API_KEY || '').trim();
    const senderName = (process.env.SEMAPHORE_SENDER_NAME || '').trim();
    const body = new URLSearchParams({
      apikey: apiKey,
      number: toE164.replace(/^\+/, ''),
      message,
    });
    if (senderName) {
      body.set('sendername', senderName);
    }

    const resp = await fetch('https://api.semaphore.co/api/v4/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: AbortSignal.timeout(10000),
    });
    const text = await resp.text();
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    if (!resp.ok) {
      return {
        ok: false,
        provider: 'semaphore',
        errorReason: `HTTP ${resp.status}: ${text.slice(0, 180)}`,
      };
    }
    const first = Array.isArray(parsed) ? parsed[0] : parsed;
    const msgId =
      first && typeof first === 'object' && 'message_id' in first
        ? String((first as { message_id: unknown }).message_id)
        : undefined;
    return {
      ok: true,
      provider: 'semaphore',
      providerMessageId: msgId,
    };
  }

  if (cfg.provider === 'twilio') {
    const sid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
    const token = (process.env.TWILIO_AUTH_TOKEN || '').trim();
    const from = (process.env.TWILIO_FROM_NUMBER || '').trim();
    if (!TWILIO_SID_RE.test(sid)) {
      return { ok: false, provider: 'twilio', errorReason: 'Invalid Twilio Account SID' };
    }
    const authHeader = Buffer.from(`${sid}:${token}`, 'utf8').toString('base64');
    const body = new URLSearchParams({
      To: toE164,
      From: from,
      Body: message,
    });
    const resp = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
        signal: AbortSignal.timeout(10000),
      }
    );
    const data = (await resp.json().catch(() => null)) as
      | { sid?: string; message?: string }
      | null;
    if (!resp.ok) {
      return {
        ok: false,
        provider: 'twilio',
        errorReason: data?.message || `HTTP ${resp.status}`,
      };
    }
    return {
      ok: true,
      provider: 'twilio',
      providerMessageId: data?.sid,
    };
  }

  return {
    ok: false,
    provider: 'none',
    errorReason: 'SMS gateway is not configured',
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10mb' }));

  app.get(['/healthz', '/api/health'], (_req: Request, res: Response) => {
    res.json({ ok: true, status: 'healthy' });
  });

  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const envPass = getEnvAdminPasscode();
    res.json({
      needsSetup: !hasActiveAdmin() && !envPass,
      envAdminActive: Boolean(envPass),
      recoveryConfigured: hasRecoveryConfigured(),
    });
  });

  app.post('/api/auth/setup', (req: Request, res: Response) => {
    const envPass = getEnvAdminPasscode();
    if (envPass || hasActiveAdmin()) {
      res.status(409).json({ error: 'SETUP_ALREADY_COMPLETED' });
      return;
    }

    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const displayName =
      typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const recoveryCode =
      typeof req.body?.recoveryCode === 'string' ? req.body.recoveryCode.trim() : '';

    if (!USERNAME_RE.test(username)) {
      res.status(400).json({ error: 'INVALID_USERNAME' });
      return;
    }
    if (!displayName || displayName.length > 60) {
      res.status(400).json({ error: 'INVALID_DISPLAY_NAME' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'INVALID_PASSWORD_LENGTH' });
      return;
    }
    if (recoveryCode && (recoveryCode.length < 6 || recoveryCode.length > 128)) {
      res.status(400).json({ error: 'INVALID_RECOVERY_CODE_LENGTH' });
      return;
    }

    const createdAt = new Date().toISOString();
    const info = db
      .prepare(
        'INSERT INTO users (username, display_name, role, password_hash, active, token_version, created_at) VALUES (?, ?, ?, ?, 1, 1, ?)'
      )
      .run(username, displayName, 'Admin', hashPassword(password), createdAt);

    if (recoveryCode) {
      setOwnerRecoveryHash(hashPassword(recoveryCode));
    }

    const adminUser = findUserById(Number(info.lastInsertRowid))!;
    const token = signToken({
      uid: adminUser.id,
      role: adminUser.role,
      ver: adminUser.tokenVersion,
      exp: Date.now() + TOKEN_TTL_MS,
    });

    res.status(201).json({ token, user: toPublicUser(adminUser) });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const clientKey = req.ip || 'local';
    const record = loginFailures.get(clientKey);
    const now = Date.now();
    if (record && record.lockedUntil > now) {
      res.status(429).json({ error: 'TOO_MANY_ATTEMPTS', retryAfterMs: record.lockedUntil - now });
      return;
    }

    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'INVALID_CREDENTIALS' });
      return;
    }

    const envPass = getEnvAdminPasscode();
    let matchedUser = findUserByUsername(username);
    let authenticated = false;

    if (envPass && username.toLowerCase() === 'admin') {
      if (timingSafeTextEqual(password, envPass)) {
        if (!matchedUser) {
          const info = db
            .prepare(
              'INSERT INTO users (username, display_name, role, password_hash, active, token_version, created_at) VALUES (?, ?, ?, ?, 1, 1, ?)'
            )
            .run('admin', 'Store Admin', 'Admin', '', new Date().toISOString());
          matchedUser = findUserById(Number(info.lastInsertRowid));
        }
        authenticated = true;
      }
    } else if (matchedUser && matchedUser.passwordHash) {
      authenticated = verifyPassword(password, matchedUser.passwordHash);
    }

    if (!authenticated || !matchedUser) {
      const prevCount = record && record.lockedUntil <= now ? record.count : 0;
      const nextCount = prevCount + 1;
      if (nextCount >= 3) {
        loginFailures.set(clientKey, { count: 0, lockedUntil: now + 5000 });
        res.status(429).json({ error: 'TOO_MANY_ATTEMPTS', retryAfterMs: 5000 });
      } else {
        loginFailures.set(clientKey, { count: nextCount, lockedUntil: 0 });
        res.status(401).json({ error: 'INVALID_CREDENTIALS' });
      }
      return;
    }

    if (!matchedUser.active) {
      res.status(403).json({ error: 'ACCOUNT_DISABLED' });
      return;
    }

    loginFailures.delete(clientKey);
    const token = signToken({
      uid: matchedUser.id,
      role: matchedUser.role,
      ver: matchedUser.tokenVersion || 1,
      exp: now + TOKEN_TTL_MS,
    });

    res.json({ token, user: toPublicUser(matchedUser) });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      revokedTokens.add(token);
      if (revokedTokens.size > 5000) {
        revokedTokens.clear();
      }
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: toPublicUser(req.authUser!) });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const authUser = req.authUser!;
    const envPass = getEnvAdminPasscode();
    if (envPass && authUser.username.toLowerCase() === 'admin') {
      res.status(400).json({ error: 'ENV_ADMIN_PASSWORD_MANAGED' });
      return;
    }

    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || !authUser.passwordHash || !verifyPassword(currentPassword, authUser.passwordHash)) {
      res.status(400).json({ error: 'INVALID_CURRENT_PASSWORD' });
      return;
    }

    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'INVALID_PASSWORD_LENGTH' });
      return;
    }

    const nextVer = (authUser.tokenVersion || 1) + 1;
    db.prepare('UPDATE users SET password_hash = ?, token_version = ? WHERE id = ?').run(
      hashPassword(newPassword),
      nextVer,
      authUser.id
    );
    const updated = findUserById(authUser.id);
    if (!updated) {
      res.status(404).json({ error: 'USER_NOT_FOUND' });
      return;
    }

    if (req.authToken) {
      revokedTokens.add(req.authToken);
    }

    const nextToken = signToken({
      uid: updated.id,
      role: updated.role,
      ver: updated.tokenVersion,
      exp: Date.now() + TOKEN_TTL_MS,
    });

    res.json({ token: nextToken, user: toPublicUser(updated) });
  });

  app.post('/api/auth/recover-admin', (req: Request, res: Response) => {
    const clientKey = req.ip || 'local';
    const record = loginFailures.get(clientKey);
    const now = Date.now();
    if (record && record.lockedUntil > now) {
      res.status(429).json({ error: 'TOO_MANY_ATTEMPTS', retryAfterMs: record.lockedUntil - now });
      return;
    }

    const storedHash = getOwnerRecoveryHash();
    const envPass = getEnvAdminPasscode();
    if (!storedHash && !envPass) {
      res.status(400).json({ error: 'RECOVERY_NOT_CONFIGURED' });
      return;
    }

    const recoveryCode =
      typeof req.body?.recoveryCode === 'string' ? req.body.recoveryCode.trim() : '';
    const newUsername =
      typeof req.body?.newUsername === 'string' ? req.body.newUsername.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!USERNAME_RE.test(newUsername)) {
      res.status(400).json({ error: 'INVALID_USERNAME' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'INVALID_PASSWORD_LENGTH' });
      return;
    }

    const matchesStored = Boolean(storedHash && recoveryCode && verifyPassword(recoveryCode, storedHash));
    const matchesEnv = Boolean(envPass && recoveryCode && timingSafeTextEqual(recoveryCode, envPass));
    if (!matchesStored && !matchesEnv) {
      const prevCount = record && record.lockedUntil <= now ? record.count : 0;
      const nextCount = prevCount + 1;
      if (nextCount >= 3) {
        loginFailures.set(clientKey, { count: 0, lockedUntil: now + 5000 });
        res.status(429).json({ error: 'TOO_MANY_ATTEMPTS', retryAfterMs: 5000 });
      } else {
        loginFailures.set(clientKey, { count: nextCount, lockedUntil: 0 });
        res.status(401).json({ error: 'INVALID_RECOVERY_CODE' });
      }
      return;
    }

    const primaryAdminRow = db
      .prepare(
        "SELECT id, username, display_name, role, password_hash, active, token_version, created_at FROM users WHERE role = 'Admin' ORDER BY active DESC, id ASC LIMIT 1"
      )
      .get() as Record<string, unknown> | undefined;

    let updatedAdmin: StoredUser | null = null;
    if (primaryAdminRow) {
      const primaryAdmin = mapUserRow(primaryAdminRow);
      const conflict = findUserByUsername(newUsername);
      if (conflict && conflict.id !== primaryAdmin.id) {
        res.status(409).json({ error: 'USERNAME_TAKEN' });
        return;
      }
      const nextVer = (primaryAdmin.tokenVersion || 1) + 1;
      db.prepare(
        'UPDATE users SET username = ?, password_hash = ?, active = 1, token_version = ? WHERE id = ?'
      ).run(newUsername, hashPassword(newPassword), nextVer, primaryAdmin.id);
      updatedAdmin = findUserById(primaryAdmin.id);
    } else {
      const conflict = findUserByUsername(newUsername);
      if (conflict) {
        res.status(409).json({ error: 'USERNAME_TAKEN' });
        return;
      }
      const info = db
        .prepare(
          'INSERT INTO users (username, display_name, role, password_hash, active, token_version, created_at) VALUES (?, ?, ?, ?, 1, 1, ?)'
        )
        .run(newUsername, 'Store Admin', 'Admin', hashPassword(newPassword), new Date().toISOString());
      updatedAdmin = findUserById(Number(info.lastInsertRowid));
    }

    if (!updatedAdmin) {
      res.status(500).json({ error: 'RECOVERY_FAILED' });
      return;
    }

    loginFailures.delete(clientKey);
    const token = signToken({
      uid: updatedAdmin.id,
      role: updatedAdmin.role,
      ver: updatedAdmin.tokenVersion,
      exp: now + TOKEN_TTL_MS,
    });
    res.json({ token, user: toPublicUser(updatedAdmin) });
  });

  app.post(
    '/api/auth/recovery-code',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const authUser = req.authUser!;
      const envPass = getEnvAdminPasscode();
      const currentPassword =
        typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const recoveryCode =
        typeof req.body?.recoveryCode === 'string' ? req.body.recoveryCode.trim() : '';

      const isEnvAdmin = Boolean(envPass) && authUser.username.toLowerCase() === 'admin';
      const passwordOk = isEnvAdmin
        ? Boolean(currentPassword && timingSafeTextEqual(currentPassword, envPass))
        : Boolean(currentPassword && authUser.passwordHash && verifyPassword(currentPassword, authUser.passwordHash));

      if (!passwordOk) {
        res.status(400).json({ error: 'INVALID_CURRENT_PASSWORD' });
        return;
      }
      if (recoveryCode.length < 6 || recoveryCode.length > 128) {
        res.status(400).json({ error: 'INVALID_RECOVERY_CODE_LENGTH' });
        return;
      }

      setOwnerRecoveryHash(hashPassword(recoveryCode));
      res.json({ ok: true, recoveryConfigured: true });
    }
  );

  app.get('/api/users', requireAuth, requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    res.json({ users: listUsers().map(toPublicUser) });
  });

  app.post('/api/users', requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const displayName =
      typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';
    const role: UserRole = req.body?.role === 'Admin' ? 'Admin' : 'Staff';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!USERNAME_RE.test(username)) {
      res.status(400).json({ error: 'INVALID_USERNAME' });
      return;
    }
    if (!displayName || displayName.length > 60) {
      res.status(400).json({ error: 'INVALID_DISPLAY_NAME' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'INVALID_PASSWORD_LENGTH' });
      return;
    }

    const envPass = getEnvAdminPasscode();
    if ((envPass && username.toLowerCase() === 'admin') || findUserByUsername(username)) {
      res.status(409).json({ error: 'USERNAME_TAKEN' });
      return;
    }

    const info = db
      .prepare(
        'INSERT INTO users (username, display_name, role, password_hash, active, token_version, created_at) VALUES (?, ?, ?, ?, 1, 1, ?)'
      )
      .run(username, displayName, role, hashPassword(password), new Date().toISOString());

    const created = findUserById(Number(info.lastInsertRowid))!;
    res.status(201).json({ user: toPublicUser(created) });
  });

  app.patch(
    '/api/users/:id',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const targetId = Number(req.params.id);
      if (!Number.isInteger(targetId) || targetId <= 0) {
        res.status(400).json({ error: 'INVALID_USER_ID' });
        return;
      }

      const target = findUserById(targetId);
      if (!target) {
        res.status(404).json({ error: 'USER_NOT_FOUND' });
        return;
      }

      const envPass = getEnvAdminPasscode();
      const isEnvRoot = Boolean(envPass) && target.username.toLowerCase() === 'admin';

      const nextDisplayName =
        typeof req.body?.displayName === 'string'
          ? req.body.displayName.trim()
          : target.displayName;
      const nextRole: UserRole =
        req.body?.role === 'Admin' || req.body?.role === 'Staff' ? req.body.role : target.role;
      const nextActive =
        typeof req.body?.active === 'boolean' ? req.body.active : target.active;
      const nextPassword = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!nextDisplayName || nextDisplayName.length > 60) {
        res.status(400).json({ error: 'INVALID_DISPLAY_NAME' });
        return;
      }

      if (isEnvRoot && nextPassword) {
        res.status(400).json({ error: 'ENV_ADMIN_PASSWORD_MANAGED' });
        return;
      }

      if (isEnvRoot && (nextRole !== 'Admin' || !nextActive)) {
        res.status(400).json({ error: 'ENV_ADMIN_LOCKED' });
        return;
      }

      if (req.authUser!.id === target.id && !nextActive) {
        res.status(400).json({ error: 'CANNOT_DISABLE_SELF' });
        return;
      }

      const users = listUsers();
      const activeAdminsAfter = users.filter((u) => {
        const r = u.id === target.id ? nextRole : u.role;
        const a = u.id === target.id ? nextActive : u.active;
        return r === 'Admin' && a;
      }).length;

      if (activeAdminsAfter < 1) {
        res.status(400).json({ error: 'LAST_ADMIN_REQUIRED' });
        return;
      }

      if (nextPassword && (nextPassword.length < 6 || nextPassword.length > 128)) {
        res.status(400).json({ error: 'INVALID_PASSWORD_LENGTH' });
        return;
      }

      const sensitiveChanged =
        nextRole !== target.role || nextActive !== target.active || Boolean(nextPassword);
      const nextPasswordHash = nextPassword ? hashPassword(nextPassword) : target.passwordHash;
      const nextVer = sensitiveChanged ? (target.tokenVersion || 1) + 1 : target.tokenVersion || 1;

      db.prepare(
        'UPDATE users SET display_name = ?, role = ?, active = ?, password_hash = ?, token_version = ? WHERE id = ?'
      ).run(nextDisplayName, nextRole, nextActive ? 1 : 0, nextPasswordHash, nextVer, target.id);

      const updated = findUserById(target.id)!;
      res.json({ user: toPublicUser(updated) });
    }
  );

  app.delete(
    '/api/users/:id',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const targetId = Number(req.params.id);
      if (!Number.isInteger(targetId) || targetId <= 0) {
        res.status(400).json({ error: 'INVALID_USER_ID' });
        return;
      }

      const target = findUserById(targetId);
      if (!target) {
        res.status(404).json({ error: 'USER_NOT_FOUND' });
        return;
      }

      if (req.authUser!.id === target.id) {
        res.status(400).json({ error: 'CANNOT_DELETE_SELF' });
        return;
      }

      const envPass = getEnvAdminPasscode();
      if (envPass && target.username.toLowerCase() === 'admin') {
        res.status(400).json({ error: 'ENV_ADMIN_LOCKED' });
        return;
      }

      const remainingAdmins = listUsers().filter(
        (u) => u.id !== target.id && u.role === 'Admin' && u.active
      ).length;
      if (remainingAdmins < 1) {
        res.status(400).json({ error: 'LAST_ADMIN_REQUIRED' });
        return;
      }

      db.prepare('DELETE FROM users WHERE id = ?').run(target.id);
      res.json({ ok: true });
    }
  );

  app.get('/api/shop/state', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
    res.json({
      ok: true,
      engine: 'sqlite',
      snapshot: readShopSnapshot(),
    });
  });

  app.put('/api/shop/state', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'INVALID_SNAPSHOT' });
      return;
    }
    try {
      const snapObj = body as Record<string, unknown>;
      writeShopSnapshot(snapObj);
      maybeAutoBackupAfterSave(snapObj);
      res.json({ ok: true, engine: 'sqlite' });
    } catch {
      res.status(500).json({ error: 'DATABASE_SAVE_FAILED' });
    }
  });

  app.get('/api/database/status', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
    const countOf = (table: string) => {
      const row = db.prepare(`SELECT COUNT(*) AS cnt FROM ${table}`).get() as { cnt: number };
      return Number(row?.cnt || 0);
    };
    const backups = listShopBackups();
    res.json({
      engine: 'sqlite',
      counts: {
        users: countOf('users'),
        customers: countOf('customers'),
        orders: countOf('orders'),
        payments: countOf('order_payments'),
        expenses: countOf('expenses'),
        notifications: countOf('notifications'),
        backups: backups.length,
      },
      latestBackupAt: backups[0]?.createdAt ?? null,
    });
  });

  app.get(
    '/api/database/backups',
    requireAuth,
    requireAdmin,
    (_req: AuthenticatedRequest, res: Response) => {
      res.json({ backups: listShopBackups() });
    }
  );

  app.post(
    '/api/database/backups',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      try {
        if (isValidSnapshotPayload(req.body?.snapshot)) {
          writeShopSnapshot(req.body.snapshot);
        }
        const backup = createShopBackup('manual');
        res.status(201).json({ ok: true, backup, backups: listShopBackups() });
      } catch {
        res.status(500).json({ error: 'BACKUP_CREATE_FAILED' });
      }
    }
  );

  app.post(
    '/api/database/backups/import',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const raw = req.body;
      const candidate =
        raw && typeof raw === 'object' && 'snapshot' in raw
          ? (raw as { snapshot: unknown }).snapshot
          : raw;
      if (!isValidSnapshotPayload(candidate)) {
        res.status(400).json({ error: 'INVALID_BACKUP_FILE' });
        return;
      }
      try {
        if (hasAnyShopData()) {
          createShopBackup('pre-restore');
        }
        writeShopSnapshot(candidate);
        const restored = readShopSnapshot();
        createShopBackup('manual', restored as unknown as Record<string, unknown>);
        res.json({ ok: true, snapshot: restored, backups: listShopBackups() });
      } catch {
        res.status(500).json({ error: 'BACKUP_RESTORE_FAILED' });
      }
    }
  );

  app.get(
    '/api/database/backups/:id/download',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const rawId = typeof req.params.id === 'string' ? req.params.id : '';
      const fullPath = resolveSafeBackupPath(rawId);
      if (!fullPath || !fs.existsSync(fullPath)) {
        res.status(404).json({ error: 'BACKUP_NOT_FOUND' });
        return;
      }
      const safeDownloadName = path.basename(fullPath);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeDownloadName}"`);
      res.send(fs.readFileSync(fullPath, 'utf8'));
    }
  );

  app.post(
    '/api/database/backups/:id/restore',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const rawId = typeof req.params.id === 'string' ? req.params.id : '';
      const fullPath = resolveSafeBackupPath(rawId);
      if (!fullPath || !fs.existsSync(fullPath)) {
        res.status(404).json({ error: 'BACKUP_NOT_FOUND' });
        return;
      }
      try {
        const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8')) as { snapshot?: unknown };
        const candidate = parsed?.snapshot ?? parsed;
        if (!isValidSnapshotPayload(candidate)) {
          res.status(400).json({ error: 'INVALID_BACKUP_FILE' });
          return;
        }
        if (hasAnyShopData()) {
          createShopBackup('pre-restore');
        }
        writeShopSnapshot(candidate);
        const restored = readShopSnapshot();
        res.json({ ok: true, snapshot: restored, backups: listShopBackups() });
      } catch {
        res.status(500).json({ error: 'BACKUP_RESTORE_FAILED' });
      }
    }
  );

  app.delete(
    '/api/database/backups/:id',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const rawId = typeof req.params.id === 'string' ? req.params.id : '';
      const fullPath = resolveSafeBackupPath(rawId);
      if (!fullPath || !fs.existsSync(fullPath)) {
        res.status(404).json({ error: 'BACKUP_NOT_FOUND' });
        return;
      }
      try {
        fs.unlinkSync(fullPath);
        res.json({ ok: true, backups: listShopBackups() });
      } catch {
        res.status(500).json({ error: 'BACKUP_DELETE_FAILED' });
      }
    }
  );

  app.get(
    '/api/database/export-sql',
    requireAuth,
    requireAdmin,
    (_req: AuthenticatedRequest, res: Response) => {
      const dump = buildMysqlExportDump();
      res.setHeader('Content-Type', 'application/sql; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="aquacare_mysql.sql"');
      res.send(dump);
    }
  );

  app.get(
    '/api/database/export-xampp-zip',
    requireAuth,
    requireAdmin,
    (_req: AuthenticatedRequest, res: Response) => {
      try {
        const zipBuffer = buildXamppBundleZip();
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', 'attachment; filename="aquacare_xampp_php.zip"');
        res.setHeader('Content-Length', String(zipBuffer.length));
        res.send(zipBuffer);
      } catch (err) {
        res.status(500).json({
          error: 'XAMPP_BUNDLE_FAILED',
          details: err instanceof Error ? err.message : 'Unable to build XAMPP bundle',
        });
      }
    }
  );

  app.get('/api/sms/status', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
    res.json(getSmsGatewayConfig());
  });

  app.get('/api/notifications', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
    res.json({ notifications: listNotificationsNewestFirst() });
  });

  app.post('/api/sms/send', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const orderId = Number(req.body?.orderId);
    const orderNo =
      typeof req.body?.orderNo === 'string' ? req.body.orderNo.trim().slice(0, 40) : '';
    const customerName =
      typeof req.body?.customerName === 'string' ? req.body.customerName.trim().slice(0, 100) : '';
    const rawTo = typeof req.body?.to === 'string' ? req.body.to.trim() : '';
    const rawType = req.body?.type;
    const type: NotificationType =
      rawType === 'PICKUP_REMINDER' || rawType === 'DELIVERY_UPDATE'
        ? rawType
        : 'READY_FOR_PICKUP';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const rawMode = req.body?.mode;
    const mode: 'GATEWAY' | 'PHONE_SMS' | 'LOG_ONLY' =
      rawMode === 'PHONE_SMS' || rawMode === 'LOG_ONLY' ? rawMode : 'GATEWAY';

    if (!Number.isInteger(orderId) || orderId <= 0 || !orderNo || !customerName) {
      res.status(400).json({ error: 'INVALID_ORDER_DETAILS' });
      return;
    }

    const normalizedTo = normalizePhoneNumber(rawTo);
    if (!normalizedTo) {
      res.status(400).json({ error: 'INVALID_PHONE_NUMBER' });
      return;
    }

    if (!message || message.length > 640) {
      res.status(400).json({ error: 'INVALID_MESSAGE_LENGTH' });
      return;
    }

    if (mode === 'GATEWAY') {
      const cfg = getSmsGatewayConfig();
      if (!cfg.configured) {
        res.status(422).json({ error: 'SMS_GATEWAY_NOT_CONFIGURED' });
        return;
      }

      let result: Awaited<ReturnType<typeof dispatchSmsViaGateway>>;
      try {
        result = await dispatchSmsViaGateway(normalizedTo, message);
      } catch (err) {
        result = {
          ok: false,
          provider: cfg.provider,
          errorReason: err instanceof Error ? err.message : 'Network error',
        };
      }

      const rec = insertNotificationRecord({
        orderId,
        orderNo,
        customerName,
        contact: normalizedTo,
        type,
        channel: 'SMS_GATEWAY',
        status: result.ok ? 'SENT' : 'FAILED',
        provider: result.provider,
        providerMessageId: result.providerMessageId,
        errorReason: result.errorReason,
        message,
        sentBy: req.authUser!.displayName,
        sentAt: new Date().toISOString(),
      });

      if (!result.ok) {
        res.status(502).json({
          error: 'SMS_GATEWAY_FAILED',
          details: result.errorReason || 'Failed to send SMS',
          notification: rec,
        });
        return;
      }

      res.status(201).json({ ok: true, notification: rec });
      return;
    }

    const rec = insertNotificationRecord({
      orderId,
      orderNo,
      customerName,
      contact: normalizedTo,
      type,
      channel: mode === 'PHONE_SMS' ? 'PHONE_SMS' : 'LOG_ONLY',
      status: mode === 'PHONE_SMS' ? 'OPENED_IN_PHONE' : 'LOGGED',
      provider: 'none',
      message,
      sentBy: req.authUser!.displayName,
      sentAt: new Date().toISOString(),
    });
    res.status(201).json({ ok: true, notification: rec });
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'NOT_FOUND' });
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const isDevServer =
    process.env.NODE_ENV !== 'production' &&
    (process.env.npm_lifecycle_event === 'dev' || !fs.existsSync(distIndex));

  if (isDevServer) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (!fs.existsSync(distIndex)) {
        res.status(503).send('Production build missing. Run "npm run build" first.');
        return;
      }
      res.sendFile(distIndex);
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`AquaCare server listening on port ${PORT}`);
  });

  const shutdown = () => {
    server.close(() => {
      try {
        db.close();
      } catch {
        // ignore close error
      }
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

void startServer();
