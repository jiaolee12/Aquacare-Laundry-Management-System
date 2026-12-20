import { Translations } from '../i18n/translations';

export const WASHERS = 3;
export const DRYERS = 3;
export const IRONING_STATIONS = 2;
export const SPEEDS = [1, 5, 15, 60] as const;

export type UserRole = 'Admin' | 'Staff';

export interface User {
  id: number;
  username: string;
  displayName: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  isEnvManaged?: boolean;
}

export type StageId = 'WASH' | 'DRY' | 'IRON';

export interface StageConfig {
  id: StageId;
  baseMinutes: number;
}

const STAGES: Record<StageId, StageConfig> = {
  WASH: { id: 'WASH', baseMinutes: 40 },
  DRY: { id: 'DRY', baseMinutes: 45 },
  IRON: { id: 'IRON', baseMinutes: 20 },
};

export type ServiceId =
  | 'WASH_ONLY'
  | 'DRY_ONLY'
  | 'IRON_ONLY'
  | 'WASH_DRY'
  | 'WASH_DRY_IRON'
  | 'FULL';

export interface ServiceConfig {
  id: ServiceId;
  ratePerKg: number;
  stages: StageId[];
  hasPerks: boolean;
}

export const SERVICES: ServiceConfig[] = [
  { id: 'WASH_ONLY', ratePerKg: 40, stages: ['WASH'], hasPerks: false },
  { id: 'DRY_ONLY', ratePerKg: 30, stages: ['DRY'], hasPerks: false },
  { id: 'IRON_ONLY', ratePerKg: 25, stages: ['IRON'], hasPerks: false },
  { id: 'WASH_DRY', ratePerKg: 60, stages: ['WASH', 'DRY'], hasPerks: false },
  { id: 'WASH_DRY_IRON', ratePerKg: 85, stages: ['WASH', 'DRY', 'IRON'], hasPerks: false },
  { id: 'FULL', ratePerKg: 110, stages: ['WASH', 'DRY', 'IRON'], hasPerks: true },
];

export type AddOnId = 'SOFTENER' | 'EXTRA_RINSE' | 'STAIN_TREATMENT' | 'SCENT_BOOSTER';

export interface AddOnConfig {
  id: AddOnId;
  price: number;
}

export const ADD_ONS: AddOnConfig[] = [
  { id: 'SOFTENER', price: 25 },
  { id: 'EXTRA_RINSE', price: 30 },
  { id: 'STAIN_TREATMENT', price: 50 },
  { id: 'SCENT_BOOSTER', price: 35 },
];

export interface ShopPricingConfig {
  serviceRates: Record<ServiceId, number>;
  addOnPrices: Record<AddOnId, number>;
}

export function defaultPricingConfig(): ShopPricingConfig {
  return {
    serviceRates: {
      WASH_ONLY: 40,
      DRY_ONLY: 30,
      IRON_ONLY: 25,
      WASH_DRY: 60,
      WASH_DRY_IRON: 85,
      FULL: 110,
    },
    addOnPrices: {
      SOFTENER: 25,
      EXTRA_RINSE: 30,
      STAIN_TREATMENT: 50,
      SCENT_BOOSTER: 35,
    },
  };
}

function normalizePricingConfig(
  raw?: Partial<ShopPricingConfig> | null
): ShopPricingConfig {
  const defaults = defaultPricingConfig();
  const serviceRates = { ...defaults.serviceRates };
  const addOnPrices = { ...defaults.addOnPrices };

  if (raw && raw.serviceRates && typeof raw.serviceRates === 'object') {
    for (const svc of SERVICES) {
      const candidate = Number(raw.serviceRates[svc.id]);
      if (Number.isFinite(candidate) && candidate >= 0 && candidate <= 100000) {
        serviceRates[svc.id] = Math.round(candidate * 100) / 100;
      }
    }
  }
  if (raw && raw.addOnPrices && typeof raw.addOnPrices === 'object') {
    for (const addon of ADD_ONS) {
      const candidate = Number(raw.addOnPrices[addon.id]);
      if (Number.isFinite(candidate) && candidate >= 0 && candidate <= 100000) {
        addOnPrices[addon.id] = Math.round(candidate * 100) / 100;
      }
    }
  }

  return { serviceRates, addOnPrices };
}

let activePricing: ShopPricingConfig = defaultPricingConfig();

function getActivePricing(): ShopPricingConfig {
  return {
    serviceRates: { ...activePricing.serviceRates },
    addOnPrices: { ...activePricing.addOnPrices },
  };
}

function setActivePricing(next?: Partial<ShopPricingConfig> | null): ShopPricingConfig {
  activePricing = normalizePricingConfig(next);
  return getActivePricing();
}

export type TemperatureId = 'COLD' | 'WARM' | 'HOT';
export const TEMPERATURES: TemperatureId[] = ['COLD', 'WARM', 'HOT'];

export type PayMethodId = 'CASH' | 'CARD' | 'EWALLET';
export const PAY_METHODS: PayMethodId[] = ['CASH', 'CARD', 'EWALLET'];

export type OrderStateId = 'QUEUED' | 'RUNNING' | 'READY' | 'PICKED_UP' | 'VOID';
export type ProcessingStep =
  | 'RECEIVED'
  | 'WASHING'
  | 'DRYING'
  | 'IRONING'
  | 'READY'
  | 'DELIVERED'
  | 'VOID';

export type FulfillmentMode = 'WALK_IN' | 'PICKUP_DELIVERY';
export type DispatchStatus = 'NONE' | 'SCHEDULED' | 'EN_ROUTE' | 'DELIVERED';

export const RIDERS = ['Marco Reyes', 'Carlo Mendoza', 'Jomar Villanueva'] as const;

export interface CustomerRecord {
  id: number;
  name: string;
  contact: string;
  address: string;
  notes: string;
  createdAt: Date;
}

export interface CustomerProfile {
  id: number | null;
  name: string;
  contact: string;
  address: string;
  notes: string;
  ordersCount: number;
  totalSpent: number;
  lastOrder: Date | null;
  orders: Order[];
}

export type NotificationType = 'READY_FOR_PICKUP' | 'PICKUP_REMINDER' | 'DELIVERY_UPDATE';
export type NotificationChannel = 'SMS_GATEWAY' | 'PHONE_SMS' | 'LOG_ONLY';
export type NotificationDeliveryStatus = 'SENT' | 'FAILED' | 'OPENED_IN_PHONE' | 'LOGGED';
export type SmsProvider = 'semaphore' | 'twilio' | 'none';

export interface NotificationRecord {
  id: number;
  orderId: number;
  orderNo: string;
  customerName: string;
  contact: string;
  type: NotificationType;
  channel?: NotificationChannel;
  status?: NotificationDeliveryStatus;
  provider?: SmsProvider;
  errorReason?: string;
  message: string;
  sentBy: string;
  sentAt: Date;
}

export interface PaymentEntry {
  id: number;
  amount: number;
  method: PayMethodId;
  paidAt: Date;
}

export interface Order {
  id: number;
  customerName: string;
  contact: string;
  serviceId: ServiceId;
  temperature: TemperatureId;
  weightKg: number;
  itemCount: number;
  notes: string;
  createdAt: Date;
  pickupTime: Date | null;
  paidAt: Date | null;
  total: number;
  amountPaid: number;
  payments: PaymentEntry[];
  state: OrderStateId;
  processingStep: ProcessingStep;
  manualHold?: boolean;
  stageIndex: number;
  machineName: string | null;
  paid: boolean;
  payMethod: PayMethodId | null;
  fulfillment: FulfillmentMode;
  address: string;
  rider: string;
  deliveryTime: string;
  dispatchStatus: DispatchStatus;
  bagCount: number;
  bagTags: string[];
  addOns: AddOnId[];
  addOnsTotal: number;
}

export interface Machine {
  name: string;
  index: number;
  stage: StageId;
  order: Order | null;
  remaining: number;
  totalMinutes: number;
  lastDone: string | null;
}

export interface LogEntry {
  id: number;
  clockText: string;
  day: number;
  timeStr: string;
  format: (t: Translations) => string;
}

export type SupplyId = 'DETERGENT' | 'SOFTENER' | 'BAGS';

export interface InventoryItem {
  id: SupplyId;
  stock: number;
  maxCapacity: number;
  lowThreshold: number;
  unitType: 'ml' | 'pcs';
  totalUsed: number;
  lastRestocked: Date | null;
}

export type ExpenseCategory = 'UTILITIES' | 'SUPPLIES' | 'WAGES' | 'OTHER';
export const EXPENSE_CATEGORIES: ExpenseCategory[] = ['UTILITIES', 'SUPPLIES', 'WAGES', 'OTHER'];

export interface Expense {
  id: number;
  category: ExpenseCategory;
  description: string;
  amount: number;
  date: string;
  notes: string;
  recordedBy: string;
  createdAt: Date;
}

export interface FinancialSummary {
  grossSales: number;
  collectedSales: number;
  uncollectedSales: number;
  totalExpenses: number;
  netProfit: number;
  grossProfit: number;
  profitMarginPct: number;
  byCategory: Record<ExpenseCategory, number>;
}

export interface ShopSnapshot {
  clockMinutes: number;
  nextId: number;
  nextCustomerId: number;
  nextExpenseId: number;
  paused: boolean;
  speedIdx: number;
  customers: Array<{
    id: number;
    name: string;
    contact: string;
    address: string;
    notes: string;
    createdAt: string;
  }>;
  orders: Array<{
    id: number;
    customerName: string;
    contact: string;
    serviceId: ServiceId;
    temperature: TemperatureId;
    weightKg: number;
    itemCount: number;
    notes: string;
    createdAt: string;
    pickupTime: string | null;
    paidAt: string | null;
    total: number;
    amountPaid: number;
    payments: Array<{
      id: number;
      amount: number;
      method: PayMethodId;
      paidAt: string;
    }>;
    state: OrderStateId;
    processingStep: ProcessingStep;
    manualHold?: boolean;
    stageIndex: number;
    machineName: string | null;
    paid: boolean;
    payMethod: PayMethodId | null;
    fulfillment: FulfillmentMode;
    address: string;
    rider: string;
    deliveryTime: string;
    dispatchStatus: DispatchStatus;
    bagCount: number;
    bagTags: string[];
    addOns: AddOnId[];
    addOnsTotal: number;
  }>;
  inventory: Array<{
    id: SupplyId;
    stock: number;
    maxCapacity: number;
    lowThreshold: number;
    unitType: 'ml' | 'pcs';
    totalUsed: number;
    lastRestocked: string | null;
  }>;
  expenses: Array<{
    id: number;
    category: ExpenseCategory;
    description: string;
    amount: number;
    date: string;
    notes: string;
    recordedBy: string;
    createdAt: string;
  }>;
  machines: Array<{
    name: string;
    index: number;
    stage: StageId;
    orderId: number | null;
    remaining: number;
    totalMinutes: number;
    lastDone: string | null;
  }>;
  queues: Record<StageId, number[]>;
  pricing?: ShopPricingConfig;
}

// ======================================================================
//  CUSTOM FIFO QUEUE (Linked-node implementation matching Aqua.java)
// ======================================================================
class QueueNode<T> {
  readonly data: T;
  next: QueueNode<T> | null = null;

  constructor(data: T) {
    this.data = data;
  }
}

export class OrderQueue {
  private head: QueueNode<Order> | null = null;
  private tail: QueueNode<Order> | null = null;
  private _size = 0;

  /** Add an order at the back of the line. O(1) */
  enqueue(order: Order): void {
    const node = new QueueNode(order);
    if (!this.tail) {
      this.head = node;
      this.tail = node;
    } else {
      this.tail.next = node;
      this.tail = node;
    }
    this._size++;
  }

  /** Remove and return the order at the front, or null if empty. O(1) */
  dequeue(): Order | null {
    if (!this.head) return null;
    const node = this.head;
    this.head = node.next;
    if (!this.head) {
      this.tail = null;
    }
    this._size--;
    return node.data;
  }

  /** Look at the front order without removing it. O(1) */
  peek(): Order | null {
    return this.head ? this.head.data : null;
  }

  isEmpty(): boolean {
    return this._size === 0;
  }

  size(): number {
    return this._size;
  }

  /** Remove a specific order from anywhere in the line (used by Void). O(n) */
  remove(order: Order): boolean {
    let prev: QueueNode<Order> | null = null;
    let cur = this.head;
    while (cur) {
      if (cur.data === order) {
        if (!prev) {
          this.head = cur.next;
        } else {
          prev.next = cur.next;
        }
        if (cur === this.tail) {
          this.tail = prev;
        }
        this._size--;
        return true;
      }
      prev = cur;
      cur = cur.next;
    }
    return false;
  }

  /** Position in line (1 = front), or -1 if not in this queue. O(n) */
  positionOf(order: Order): number {
    let pos = 1;
    let cur = this.head;
    while (cur) {
      if (cur.data === order) return pos;
      pos++;
      cur = cur.next;
    }
    return -1;
  }

  toArray(): Order[] {
    const result: Order[] = [];
    let cur = this.head;
    while (cur) {
      result.push(cur.data);
      cur = cur.next;
    }
    return result;
  }
}

// ======================================================================
//  HELPERS & TRANSLATED FORMATTERS
// ======================================================================
export function peso(amount: number): string {
  return `₱${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const DEFAULT_TIME_ZONE = 'Asia/Manila';

let activeTimeZone: string = DEFAULT_TIME_ZONE;

export function getActiveTimeZone(): string {
  return activeTimeZone;
}

export function setActiveTimeZone(_tz?: string): void {
  activeTimeZone = DEFAULT_TIME_ZONE;
  try {
    localStorage.setItem('aquacare_timezone', DEFAULT_TIME_ZONE);
  } catch {
    // ignore storage access issues
  }
}

function getTimeZoneShortName(date: Date, timeZone = activeTimeZone): string {
  if (timeZone === 'Asia/Manila') return 'PHT';
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'short',
    }).formatToParts(date);
    const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value;
    if (tzPart) return tzPart;
  } catch {
    // fallback below
  }
  return 'PHT';
}

export function formatLiveDateTime(
  date: Date,
  timeZone = DEFAULT_TIME_ZONE
): { dateText: string; timeText: string; tzShort: string } {
  const tz = DEFAULT_TIME_ZONE || timeZone;
  try {
    const dateText = date.toLocaleDateString('en-US', {
      timeZone: tz,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const timeText = date.toLocaleTimeString('en-US', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
    return {
      dateText,
      timeText,
      tzShort: 'PHT, UTC+8',
    };
  } catch {
    return {
      dateText: date.toDateString(),
      timeText: date.toLocaleTimeString(),
      tzShort: 'PHT, UTC+8',
    };
  }
}

export function formatDateTime(date: Date, timeZone = activeTimeZone): string {
  try {
    return date.toLocaleString('en-GB', {
      timeZone,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return date.toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }
}

export function getServiceCatalog(): ServiceConfig[] {
  return SERVICES.map((s) => ({
    ...s,
    ratePerKg: activePricing.serviceRates[s.id] ?? s.ratePerKg,
  }));
}

export function getAddOnCatalog(): AddOnConfig[] {
  return ADD_ONS.map((a) => ({
    ...a,
    price: activePricing.addOnPrices[a.id] ?? a.price,
  }));
}

export function getServiceConfig(id: ServiceId): ServiceConfig {
  const base = SERVICES.find((s) => s.id === id) || SERVICES[0];
  return {
    ...base,
    ratePerKg: activePricing.serviceRates[base.id] ?? base.ratePerKg,
  };
}

function getAddOnConfig(id: AddOnId): AddOnConfig {
  const base = ADD_ONS.find((a) => a.id === id) || ADD_ONS[0];
  return {
    ...base,
    price: activePricing.addOnPrices[base.id] ?? base.price,
  };
}

export function calculateBaseOrderTotal(
  serviceId: ServiceId,
  weightKg: number,
  itemCount: number
): number {
  const svc = getServiceConfig(serviceId);
  const raw = weightKg > 0 ? weightKg * svc.ratePerKg : itemCount * svc.ratePerKg * 0.3;
  return Math.round(raw * 100) / 100;
}

export function calculateAddOnsTotal(addOns: AddOnId[] = []): number {
  let sum = 0;
  for (const id of addOns) {
    sum += getAddOnConfig(id).price;
  }
  return Math.round(sum * 100) / 100;
}

export function calculateOrderTotal(
  serviceId: ServiceId,
  weightKg: number,
  itemCount: number,
  addOns: AddOnId[] = []
): number {
  const base = calculateBaseOrderTotal(serviceId, weightKg, itemCount);
  const extras = calculateAddOnsTotal(addOns);
  return Math.round((base + extras) * 100) / 100;
}

export function orderBalanceDue(order: Order): number {
  return Math.max(0, Math.round((order.total - order.amountPaid) * 100) / 100);
}

export function orderNumber(order: Order): string {
  const { year } = getManilaParts(order.createdAt);
  return `AC-${year}-${String(order.id).padStart(5, '0')}`;
}

export function currentStageOf(order: Order): StageId {
  const svc = getServiceConfig(order.serviceId);
  const idx = Math.min(order.stageIndex, svc.stages.length - 1);
  return svc.stages[idx];
}

function minutesForStage(order: Order, stage: StageId): number {
  const load = order.weightKg > 0 ? order.weightKg * 2.0 : order.itemCount * 0.5;
  return Math.round(STAGES[stage].baseMinutes + load);
}

export function stageLabel(stage: StageId, t: Translations): string {
  if (stage === 'WASH') return t.stageWash;
  if (stage === 'DRY') return t.stageDry;
  return t.stageIron;
}

export function machineStageLabel(stage: StageId, t: Translations): string {
  if (stage === 'WASH') return t.machineWasher;
  if (stage === 'DRY') return t.machineDryer;
  return t.machineIron;
}

export function machineDisplayName(m: Machine, t: Translations): string {
  return `${machineStageLabel(m.stage, t)} ${m.index}`;
}

export function serviceLabel(id: ServiceId, t: Translations): string {
  switch (id) {
    case 'WASH_ONLY':
      return t.svcWashOnly;
    case 'DRY_ONLY':
      return t.svcDryOnly;
    case 'IRON_ONLY':
      return t.svcIronOnly;
    case 'WASH_DRY':
      return t.svcWashDry;
    case 'WASH_DRY_IRON':
      return t.svcWashDryIron;
    case 'FULL':
      return t.svcFull;
  }
}

export function serviceStageSummary(id: ServiceId, t: Translations): string {
  return getServiceConfig(id)
    .stages.map((st) => stageLabel(st, t))
    .join(' > ');
}

export function addOnLabel(id: AddOnId, t: Translations): string {
  switch (id) {
    case 'SOFTENER':
      return t.addOnSoftener;
    case 'EXTRA_RINSE':
      return t.addOnExtraRinse;
    case 'STAIN_TREATMENT':
      return t.addOnStainTreatment;
    case 'SCENT_BOOSTER':
      return t.addOnScentBooster;
  }
}

export function addOnSummary(ids: AddOnId[], t: Translations): string {
  return ids.map((id) => addOnLabel(id, t)).join(', ');
}

export function tempLabel(temp: TemperatureId, t: Translations): string {
  if (temp === 'COLD') return t.tempCold;
  if (temp === 'WARM') return t.tempWarm;
  return t.tempHot;
}

export function payMethodLabel(method: PayMethodId, t: Translations): string {
  if (method === 'CASH') return t.payCash;
  if (method === 'CARD') return t.payCard;
  return t.payEwallet;
}

function stageToProcessingStep(stage: StageId): ProcessingStep {
  if (stage === 'WASH') return 'WASHING';
  if (stage === 'DRY') return 'DRYING';
  return 'IRONING';
}

export function processingStepLabel(step: ProcessingStep, t: Translations): string {
  switch (step) {
    case 'RECEIVED':
      return t.stepReceived;
    case 'WASHING':
      return t.stepWashing;
    case 'DRYING':
      return t.stepDrying;
    case 'IRONING':
      return t.stepIroning;
    case 'READY':
      return t.stepReady;
    case 'DELIVERED':
      return t.stepDelivered;
    case 'VOID':
      return t.statusVoid;
  }
}

export function orderDisplayStatus(
  state: OrderStateId,
  t: Translations,
  processingStep?: ProcessingStep
): string {
  if (processingStep) return processingStepLabel(processingStep, t);
  if (state === 'QUEUED' || state === 'RUNNING') return t.statusOpen;
  if (state === 'READY') return t.statusReady;
  if (state === 'PICKED_UP') return t.statusDelivered;
  return t.statusVoid;
}

export function formatDeliveryTime(value: string): string {
  if (!value) return '-';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return formatDateTime(parsed);
}

export function normalizeDisplayPhone(raw: string): string | null {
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

export function buildPhoneSmsHref(phone: string, body: string): string | null {
  const normalized = normalizeDisplayPhone(phone);
  if (!normalized) return null;
  return `sms:${normalized}?body=${encodeURIComponent(body)}`;
}

function getManilaParts(date: Date): {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
} {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: DEFAULT_TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
    const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
    const year = get('year');
    const month = get('month');
    const day = get('day');
    const hour = get('hour').padStart(2, '0');
    const minute = get('minute').padStart(2, '0');
    if (year && month && day) {
      return { year, month, day, hour, minute };
    }
  } catch {
    // fallback below
  }
  return {
    year: String(date.getFullYear()),
    month: String(date.getMonth() + 1).padStart(2, '0'),
    day: String(date.getDate()).padStart(2, '0'),
    hour: String(date.getHours()).padStart(2, '0'),
    minute: String(date.getMinutes()).padStart(2, '0'),
  };
}

export function toManilaYmd(date: Date): string {
  const { year, month, day } = getManilaParts(date);
  return `${year}-${month}-${day}`;
}

export function toManilaYm(date: Date): string {
  const { year, month } = getManilaParts(date);
  return `${year}-${month}`;
}

export function defaultDeliveryDateTime(): string {
  const d = new Date(Date.now() + 4 * 60 * 60 * 1000);
  const { year, month, day, hour } = getManilaParts(d);
  return `${year}-${month}-${day}T${hour}:00`;
}

export function buildReceiptText(order: Order, t: Translations): string {
  const svc = getServiceConfig(order.serviceId);
  const lines = [
    '============== AQUACARE ==============',
    t.receiptHeader,
    `${t.receiptOrderNo} : ${orderNumber(order)}`,
    '--------------------------------------',
    `${t.receiptCustomer} : ${order.customerName}`,
    `${t.receiptContact}  : ${order.contact}`,
    `${t.receiptService}  : ${serviceLabel(order.serviceId, t)}`,
    `${t.receiptSteps}    : ${serviceStageSummary(order.serviceId, t)}`,
  ];
  if (svc.hasPerks) {
    lines.push(`${t.receiptIncludes} : ${t.svcFullPerks}`);
  }
  if (order.addOns.length > 0) {
    const formatted = order.addOns
      .map((id) => `${addOnLabel(id, t)} (${peso(getAddOnConfig(id).price)})`)
      .join(', ');
    lines.push(`${t.receiptAddOns} : ${formatted}`);
  }
  lines.push(
    `${t.receiptTemp}: ${tempLabel(order.temperature, t)}`,
    `${t.receiptWeight}   : ${order.weightKg} kg`,
    `${t.receiptItems}    : ${order.itemCount}`,
  );
  if (order.fulfillment === 'PICKUP_DELIVERY') {
    lines.push(
      `${t.receiptAddress}  : ${order.address}`,
      `${t.receiptRider}    : ${order.rider}`,
      `${t.receiptDeliveryTime} : ${formatDeliveryTime(order.deliveryTime)}`,
    );
  }
  if (order.notes.trim()) {
    lines.push(`${t.receiptNotes}    : ${order.notes.trim()}`);
  }
  const balanceDue = orderBalanceDue(order);
  lines.push(
    `${t.receiptBagsTagged} : ${order.bagTags.join(', ')}`,
    `${t.receiptReceived} : ${formatDateTime(order.createdAt)} (${getTimeZoneShortName(order.createdAt)})`,
    '--------------------------------------',
    `${t.receiptTotal}    : ${peso(order.total)}`,
  );
  if (order.amountPaid > 0) {
    lines.push(`${t.receiptAmountPaid}     : ${peso(order.amountPaid)}`);
    if (balanceDue > 0) {
      lines.push(`${t.receiptBalanceDue} : ${peso(balanceDue)}`);
    }
  }
  lines.push(
    `${t.receiptStatus}   : ${orderDisplayStatus(order.state, t, order.processingStep)}`,
    `${t.receiptPayment}  : ${
      order.paid && order.payMethod
        ? t.receiptPaidVia(payMethodLabel(order.payMethod, t))
        : order.amountPaid > 0
        ? t.receiptPartialPaid(peso(order.amountPaid), peso(balanceDue))
        : t.receiptUnpaidPickup
    }`,
    '======================================',
    t.receiptFooter,
  );
  return lines.join('\n');
}

export function supplyLabel(id: SupplyId, t: Translations): string {
  if (id === 'DETERGENT') return t.invDetergent;
  if (id === 'SOFTENER') return t.invSoftener;
  return t.invBags;
}

export function supplyUnitLabel(unitType: 'ml' | 'pcs', t: Translations): string {
  return unitType === 'ml' ? t.invUnitMl : t.invUnitPcs;
}

export function estimateSupplyUsage(
  serviceId: ServiceId,
  weightKg: number,
  itemCount: number,
  addOns: AddOnId[] = []
): Record<SupplyId, number> {
  const svc = getServiceConfig(serviceId);
  const effectiveKg = weightKg > 0 ? weightKg : itemCount * 0.3;
  const hasWash = svc.stages.includes('WASH');

  let detergent = hasWash
    ? Math.max(40, Math.round(effectiveKg * (serviceId === 'FULL' ? 22 : 15)))
    : 0;
  let softener = hasWash
    ? Math.max(30, Math.round(effectiveKg * (serviceId === 'FULL' ? 15 : 10)))
    : 0;
  if (addOns.includes('SOFTENER')) {
    softener += 30;
  }
  if (addOns.includes('STAIN_TREATMENT')) {
    detergent += 25;
  }
  const bags = Math.max(1, Math.ceil(effectiveKg / 6));

  return {
    DETERGENT: detergent,
    SOFTENER: softener,
    BAGS: bags,
  };
}

export function expenseCategoryLabel(category: ExpenseCategory, t: Translations): string {
  switch (category) {
    case 'UTILITIES':
      return t.expCatUtilities;
    case 'SUPPLIES':
      return t.expCatSupplies;
    case 'WAGES':
      return t.expCatWages;
    case 'OTHER':
      return t.expCatOther;
  }
}

export function todayDateInputValue(): string {
  return toManilaYmd(new Date());
}

export function formatExpenseDate(dateStr: string): string {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// ======================================================================
//  SHOP SIMULATION ENGINE
// ======================================================================
export class ShopEngine {
  machines: Machine[] = [];
  orders: Order[] = [];
  customers: CustomerRecord[] = [];
  notifications: NotificationRecord[] = [];
  inventory: InventoryItem[] = [];
  expenses: Expense[] = [];
  queues: Record<StageId, OrderQueue> = {
    WASH: new OrderQueue(),
    DRY: new OrderQueue(),
    IRON: new OrderQueue(),
  };
  pricing: ShopPricingConfig = defaultPricingConfig();
  logLines: LogEntry[] = [];
  clockMinutes = 8 * 60;
  nextId = 1;
  nextCustomerId = 1;
  nextNotificationId = 1;
  nextExpenseId = 1;
  paused = false;
  speedIdx = 1;
  private logSeq = 1;

  constructor() {
    this.initMachines();
    this.initInventory();
    this.addLog((t) => t.logCleanStart);
  }

  private initInventory(): void {
    this.inventory = [
      {
        id: 'DETERGENT',
        stock: 2500,
        maxCapacity: 5000,
        lowThreshold: 500,
        unitType: 'ml',
        totalUsed: 0,
        lastRestocked: null,
      },
      {
        id: 'SOFTENER',
        stock: 2000,
        maxCapacity: 4000,
        lowThreshold: 400,
        unitType: 'ml',
        totalUsed: 0,
        lastRestocked: null,
      },
      {
        id: 'BAGS',
        stock: 40,
        maxCapacity: 100,
        lowThreshold: 12,
        unitType: 'pcs',
        totalUsed: 0,
        lastRestocked: null,
      },
    ];
  }

  private initMachines(): void {
    this.machines = [];
    for (let i = 1; i <= WASHERS; i++) {
      this.machines.push({
        name: `Washer ${i}`,
        index: i,
        stage: 'WASH',
        order: null,
        remaining: 0,
        totalMinutes: 0,
        lastDone: null,
      });
    }
    for (let i = 1; i <= DRYERS; i++) {
      this.machines.push({
        name: `Dryer ${i}`,
        index: i,
        stage: 'DRY',
        order: null,
        remaining: 0,
        totalMinutes: 0,
        lastDone: null,
      });
    }
    for (let i = 1; i <= IRONING_STATIONS; i++) {
      this.machines.push({
        name: `Ironing ${i}`,
        index: i,
        stage: 'IRON',
        order: null,
        remaining: 0,
        totalMinutes: 0,
        lastDone: null,
      });
    }
  }

  getClockParts(): { day: number; timeStr: string } {
    const m = Math.floor(this.clockMinutes);
    const day = Math.floor(m / 1440) + 1;
    const hh = String(Math.floor(m / 60) % 24).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    return { day, timeStr: `${hh}:${mm}` };
  }

  clockText(t: Translations): string {
    const { day, timeStr } = this.getClockParts();
    return `${t.dayPrefix} ${day}  ${timeStr}`;
  }

  private addLog(format: (t: Translations) => string): void {
    const { day, timeStr } = this.getClockParts();
    this.logLines.push({
      id: this.logSeq++,
      clockText: `Day ${day} ${timeStr}`,
      day,
      timeStr,
      format,
    });
    if (this.logLines.length > 300) {
      this.logLines.shift();
    }
  }

  reset(isAdminReset = true): void {
    this.orders = [];
    this.customers = [];
    this.notifications = [];
    this.expenses = [];
    this.queues = {
      WASH: new OrderQueue(),
      DRY: new OrderQueue(),
      IRON: new OrderQueue(),
    };
    this.initMachines();
    this.initInventory();
    this.logLines = [];
    this.nextId = 1;
    this.nextCustomerId = 1;
    this.nextNotificationId = 1;
    this.nextExpenseId = 1;
    this.clockMinutes = 8 * 60;
    this.addLog((t) => (isAdminReset ? t.logResetAdmin : t.logCleanStart));
  }

  addCustomer(params: {
    name: string;
    contact: string;
    address: string;
    notes: string;
  }): { customer: CustomerRecord; created: boolean } {
    const cleanName = params.name.trim();
    const cleanContact = params.contact.trim();
    const cleanAddress = params.address.trim();
    const cleanNotes = params.notes.trim();
    const key = `${cleanName.toLowerCase()}|${cleanContact.toLowerCase()}`;

    const existing = this.customers.find(
      (c) => `${c.name.toLowerCase()}|${c.contact.toLowerCase()}` === key
    );
    if (existing) {
      return { customer: existing, created: false };
    }

    const customer: CustomerRecord = {
      id: this.nextCustomerId++,
      name: cleanName,
      contact: cleanContact,
      address: cleanAddress,
      notes: cleanNotes,
      createdAt: new Date(),
    };
    this.customers.push(customer);
    this.addLog((t) => t.logCustomerAdded(customer.name, customer.contact));
    return { customer, created: true };
  }

  private upsertCustomerFromOrder(name: string, contact: string, address: string): void {
    const cleanName = name.trim();
    const cleanContact = contact.trim();
    const cleanAddress = address.trim();
    const key = `${cleanName.toLowerCase()}|${cleanContact.toLowerCase()}`;
    const existing = this.customers.find(
      (c) => `${c.name.toLowerCase()}|${c.contact.toLowerCase()}` === key
    );
    if (existing) {
      if (cleanAddress && !existing.address) {
        existing.address = cleanAddress;
      }
      return;
    }
    this.customers.push({
      id: this.nextCustomerId++,
      name: cleanName,
      contact: cleanContact,
      address: cleanAddress,
      notes: '',
      createdAt: new Date(),
    });
  }

  getCustomerProfiles(): CustomerProfile[] {
    const map = new Map<string, CustomerProfile>();

    for (const c of this.customers) {
      const key = `${c.name.toLowerCase()}|${c.contact.toLowerCase()}`;
      map.set(key, {
        id: c.id,
        name: c.name,
        contact: c.contact,
        address: c.address,
        notes: c.notes,
        ordersCount: 0,
        totalSpent: 0,
        lastOrder: null,
        orders: [],
      });
    }

    for (const o of this.newestFirst()) {
      const key = `${o.customerName.toLowerCase()}|${o.contact.toLowerCase()}`;
      let entry = map.get(key);
      if (!entry) {
        entry = {
          id: null,
          name: o.customerName,
          contact: o.contact,
          address: o.address || '',
          notes: '',
          ordersCount: 0,
          totalSpent: 0,
          lastOrder: null,
          orders: [],
        };
        map.set(key, entry);
      }
      entry.orders.push(o);
      if (o.state !== 'VOID') {
        entry.ordersCount += 1;
        entry.totalSpent += o.total;
        if (!entry.lastOrder || o.createdAt > entry.lastOrder) {
          entry.lastOrder = o.createdAt;
        }
        if (!entry.address && o.address) {
          entry.address = o.address;
        }
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      const ta = a.lastOrder ? a.lastOrder.getTime() : 0;
      const tb = b.lastOrder ? b.lastOrder.getTime() : 0;
      if (tb !== ta) return tb - ta;
      return a.name.localeCompare(b.name);
    });
  }

  addOrder(params: {
    customerName: string;
    contact: string;
    serviceId: ServiceId;
    temperature: TemperatureId;
    weightKg: number;
    itemCount: number;
    notes: string;
    fulfillment: FulfillmentMode;
    address: string;
    rider: string;
    deliveryTime: string;
    addOns?: AddOnId[];
  }): Order {
    const isDelivery = params.fulfillment === 'PICKUP_DELIVERY';
    const orderId = this.nextId++;
    const createdAt = new Date();
    const selectedAddOns = Array.from(new Set(params.addOns || []));
    const usage = estimateSupplyUsage(
      params.serviceId,
      params.weightKg,
      params.itemCount,
      selectedAddOns
    );
    const bagCount = Math.max(1, usage.BAGS);
    const { year } = getManilaParts(createdAt);
    const baseNo = `AC-${year}-${String(orderId).padStart(5, '0')}`;
    const bagTags = Array.from({ length: bagCount }, (_, idx) => `${baseNo}-B${idx + 1}`);
    const addOnsTotal = calculateAddOnsTotal(selectedAddOns);

    this.upsertCustomerFromOrder(
      params.customerName,
      params.contact,
      isDelivery ? params.address : ''
    );

    const order: Order = {
      id: orderId,
      customerName: params.customerName,
      contact: params.contact,
      serviceId: params.serviceId,
      temperature: params.temperature,
      weightKg: params.weightKg,
      itemCount: params.itemCount,
      notes: params.notes,
      createdAt,
      pickupTime: null,
      paidAt: null,
      total: calculateOrderTotal(params.serviceId, params.weightKg, params.itemCount, selectedAddOns),
      amountPaid: 0,
      payments: [],
      state: 'QUEUED',
      processingStep: 'RECEIVED',
      manualHold: false,
      stageIndex: 0,
      machineName: null,
      paid: false,
      payMethod: null,
      fulfillment: params.fulfillment,
      address: isDelivery ? params.address : '',
      rider: isDelivery ? params.rider : '',
      deliveryTime: isDelivery ? params.deliveryTime : '',
      dispatchStatus: isDelivery ? 'SCHEDULED' : 'NONE',
      bagCount,
      bagTags,
      addOns: selectedAddOns,
      addOnsTotal,
    };
    this.orders.push(order);
    const firstStage = currentStageOf(order);
    this.queues[firstStage].enqueue(order);
    this.addLog((t) =>
      t.logOrderReceived(orderNumber(order), order.customerName, serviceStageSummary(order.serviceId, t))
    );
    if (isDelivery) {
      this.addLog((t) =>
        t.logDeliveryScheduled(orderNumber(order), order.rider, formatDeliveryTime(order.deliveryTime))
      );
    }
    this.consumeForOrder(params.serviceId, params.weightKg, params.itemCount, selectedAddOns);
    this.assignWaiting();
    return order;
  }

  scheduleDelivery(
    order: Order,
    params: { address: string; rider: string; deliveryTime: string }
  ): void {
    order.fulfillment = 'PICKUP_DELIVERY';
    order.address = params.address.trim();
    order.rider = params.rider.trim();
    order.deliveryTime = params.deliveryTime;
    if (order.state === 'PICKED_UP') {
      order.dispatchStatus = 'DELIVERED';
    } else if (order.dispatchStatus === 'NONE') {
      order.dispatchStatus = 'SCHEDULED';
    }
    this.addLog((t) =>
      t.logDeliveryScheduled(orderNumber(order), order.rider, formatDeliveryTime(order.deliveryTime))
    );
  }

  dispatchRider(order: Order): void {
    if (order.fulfillment !== 'PICKUP_DELIVERY' || order.state === 'VOID') return;
    order.dispatchStatus = 'EN_ROUTE';
    this.addLog((t) => t.logRiderDispatched(orderNumber(order), order.rider, order.address));
  }

  private consumeForOrder(
    serviceId: ServiceId,
    weightKg: number,
    itemCount: number,
    addOns: AddOnId[] = []
  ): void {
    const usage = estimateSupplyUsage(serviceId, weightKg, itemCount, addOns);
    for (const item of this.inventory) {
      const amount = usage[item.id];
      if (amount <= 0) continue;
      const wasAbove = item.stock > item.lowThreshold;
      const used = Math.min(item.stock, amount);
      item.stock = Math.max(0, item.stock - amount);
      item.totalUsed += used;
      if (wasAbove && item.stock <= item.lowThreshold) {
        const snap = item.stock;
        this.addLog((t) => t.logLowStock(supplyLabel(item.id, t), snap, supplyUnitLabel(item.unitType, t)));
      }
    }
  }

  lowStockItems(): InventoryItem[] {
    return this.inventory.filter((item) => item.stock <= item.lowThreshold);
  }

  restockSupply(id: SupplyId, amount: number): void {
    if (amount <= 0) return;
    const item = this.inventory.find((i) => i.id === id);
    if (!item) return;
    item.stock += amount;
    if (item.stock > item.maxCapacity) {
      item.maxCapacity = item.stock;
    }
    item.lastRestocked = new Date();
    this.addLog((t) => t.logRestocked(supplyLabel(item.id, t), amount, supplyUnitLabel(item.unitType, t)));
  }

  updateSupplyThreshold(id: SupplyId, threshold: number): void {
    const item = this.inventory.find((i) => i.id === id);
    if (!item) return;
    item.lowThreshold = Math.max(0, Math.round(threshold));
  }

  recordPayment(order: Order, method: PayMethodId, amountToPay?: number): number {
    const due = orderBalanceDue(order);
    if (due <= 0) return 0;
    const rawApplied =
      amountToPay !== undefined ? Math.min(due, Math.max(0, Math.round(amountToPay * 100) / 100)) : due;
    if (rawApplied <= 0) return 0;

    const now = new Date();
    order.amountPaid = Math.min(order.total, Math.round((order.amountPaid + rawApplied) * 100) / 100);
    order.payMethod = method;
    order.paidAt = now;
    const remaining = orderBalanceDue(order);
    order.paid = remaining <= 0.009;
    order.payments.push({
      id: order.payments.length + 1,
      amount: rawApplied,
      method,
      paidAt: now,
    });

    if (order.paid) {
      this.addLog((t) => t.logOrderPaid(orderNumber(order), payMethodLabel(method, t)));
    } else {
      this.addLog((t) =>
        t.logPartialPayment(orderNumber(order), peso(rawApplied), peso(remaining), payMethodLabel(method, t))
      );
    }
    return rawApplied;
  }

  private detachOrderFromMachinesAndQueues(order: Order): void {
    this.queues.WASH.remove(order);
    this.queues.DRY.remove(order);
    this.queues.IRON.remove(order);
    for (const m of this.machines) {
      if (m.order === order) {
        m.order = null;
        m.remaining = 0;
        m.totalMinutes = 0;
      }
    }
    order.machineName = null;
  }

  setProcessingStep(
    order: Order,
    step: 'RECEIVED' | 'WASHING' | 'DRYING' | 'IRONING' | 'READY'
  ): void {
    if (order.state === 'VOID') return;
    this.detachOrderFromMachinesAndQueues(order);

    if (step === 'RECEIVED') {
      order.state = 'QUEUED';
      order.processingStep = 'RECEIVED';
      order.manualHold = true;
      order.stageIndex = 0;
      order.pickupTime = null;
      this.addLog((t) => t.logProcessingUpdated(orderNumber(order), t.stepReceived));
      this.assignWaiting();
      return;
    }

    if (step === 'READY') {
      order.state = 'READY';
      order.processingStep = 'READY';
      order.manualHold = false;
      order.stageIndex = getServiceConfig(order.serviceId).stages.length;
      this.addLog((t) => t.logOrderReady(orderNumber(order), order.customerName, order.contact));
      this.assignWaiting();
      return;
    }

    const stage: StageId = step === 'WASHING' ? 'WASH' : step === 'DRYING' ? 'DRY' : 'IRON';
    const svc = getServiceConfig(order.serviceId);
    const matchingIdx = svc.stages.indexOf(stage);
    if (matchingIdx !== -1) {
      order.stageIndex = matchingIdx;
    } else {
      order.stageIndex = svc.stages.length - 1;
    }
    order.manualHold = false;
    order.pickupTime = null;
    order.processingStep = step;

    const freeMachine = this.machines.find((m) => m.stage === stage && m.order === null);
    if (freeMachine) {
      freeMachine.order = order;
      freeMachine.totalMinutes = minutesForStage(order, stage);
      freeMachine.remaining = freeMachine.totalMinutes;
      order.state = 'RUNNING';
      order.machineName = freeMachine.name;
    } else {
      order.state = 'QUEUED';
      this.queues[stage].enqueue(order);
    }

    this.addLog((t) =>
      t.logProcessingUpdated(orderNumber(order), processingStepLabel(step, t))
    );
    this.assignWaiting();
  }

  sendNotification(params: {
    order: Order;
    type: NotificationType;
    message: string;
    sentBy: string;
    channel?: NotificationChannel;
    status?: NotificationDeliveryStatus;
    provider?: SmsProvider;
    errorReason?: string;
  }): NotificationRecord {
    const rec: NotificationRecord = {
      id: this.nextNotificationId++,
      orderId: params.order.id,
      orderNo: orderNumber(params.order),
      customerName: params.order.customerName,
      contact: params.order.contact,
      type: params.type,
      channel: params.channel || 'LOG_ONLY',
      status: params.status || 'LOGGED',
      provider: params.provider || 'none',
      errorReason: params.errorReason,
      message: params.message.trim(),
      sentBy: params.sentBy,
      sentAt: new Date(),
    };
    this.notifications.push(rec);
    this.addLog((t) => {
      const label =
        rec.type === 'READY_FOR_PICKUP'
          ? t.notifTypeReady
          : rec.type === 'PICKUP_REMINDER'
          ? t.notifTypeReminder
          : t.notifTypeDelivery;
      return t.logNotificationSent(label, rec.orderNo, rec.customerName);
    });
    return rec;
  }

  notificationsNewestFirst(): NotificationRecord[] {
    return [...this.notifications].reverse();
  }

  deliver(order: Order, verifiedPickup = false): void {
    this.detachOrderFromMachinesAndQueues(order);
    order.state = 'PICKED_UP';
    order.processingStep = 'DELIVERED';
    order.manualHold = false;
    order.pickupTime = new Date();
    if (order.fulfillment === 'PICKUP_DELIVERY') {
      order.dispatchStatus = 'DELIVERED';
    }
    if (verifiedPickup) {
      this.addLog((t) => t.logPickupVerified(orderNumber(order), order.customerName));
    } else {
      this.addLog((t) => t.logOrderDelivered(orderNumber(order), order.customerName));
    }
    this.assignWaiting();
  }

  voidOrder(order: Order): void {
    if (order.state === 'PICKED_UP' || order.state === 'VOID') return;
    this.detachOrderFromMachinesAndQueues(order);
    order.state = 'VOID';
    order.processingStep = 'VOID';
    order.manualHold = false;
    this.addLog((t) => t.logOrderVoided(orderNumber(order)));
    this.assignWaiting();
  }

  tick(minutes: number): void {
    const steps = Math.max(1, Math.round(minutes));
    for (let i = 0; i < steps; i++) {
      this.step();
    }
  }

  private step(): void {
    this.clockMinutes += 1;
    for (const m of this.machines) {
      if (m.order) {
        m.remaining -= 1;
        if (m.remaining <= 0) {
          this.finish(m);
        }
      }
    }
    this.assignWaiting();
  }

  private finish(m: Machine): void {
    const order = m.order;
    if (!order) return;
    const finishedStage = m.stage;
    m.order = null;
    m.remaining = 0;
    m.totalMinutes = 0;
    m.lastDone = `#${order.id} ${order.customerName}`;
    order.machineName = null;
    order.stageIndex += 1;

    const svc = getServiceConfig(order.serviceId);
    if (order.stageIndex >= svc.stages.length) {
      order.state = 'READY';
      order.processingStep = 'READY';
      this.addLog((t) => t.logOrderReady(orderNumber(order), order.customerName, order.contact));
    } else {
      order.state = 'QUEUED';
      const nextStage = currentStageOf(order);
      order.processingStep = stageToProcessingStep(nextStage);
      this.queues[nextStage].enqueue(order);
      this.addLog((t) =>
        t.logFinishedStage(orderNumber(order), stageLabel(finishedStage, t), stageLabel(nextStage, t))
      );
    }
  }

  private assignWaiting(): void {
    for (const m of this.machines) {
      if (!m.order) {
        const next = this.queues[m.stage].dequeue();
        if (next) {
          m.order = next;
          m.totalMinutes = minutesForStage(next, m.stage);
          m.remaining = m.totalMinutes;
          next.state = 'RUNNING';
          next.processingStep = stageToProcessingStep(m.stage);
          next.machineName = m.name;
          this.addLog((t) =>
            t.logStartedStage(
              orderNumber(next),
              stageLabel(m.stage, t),
              machineDisplayName(m, t),
              Math.round(m.totalMinutes)
            )
          );
        }
      }
    }
  }

  queuePosition(order: Order): number {
    return this.queues[currentStageOf(order)].positionOf(order);
  }

  minutesLeft(order: Order): number {
    for (const m of this.machines) {
      if (m.order === order) return m.remaining;
    }
    return 0;
  }

  busyCount(stage: StageId): number {
    return this.machines.filter((m) => m.stage === stage && m.order !== null).length;
  }

  machineCount(stage: StageId): number {
    return this.machines.filter((m) => m.stage === stage).length;
  }

  newestFirst(): Order[] {
    return [...this.orders].reverse();
  }

  findOrderByScanCode(rawCode: string): { order: Order; scannedBagIndex: number | null } | null {
    const code = rawCode.trim().toUpperCase();
    if (!code) return null;

    for (const o of this.orders) {
      const ordNo = orderNumber(o).toUpperCase();
      if (code === ordNo || code === `#${o.id}` || code === String(o.id)) {
        return { order: o, scannedBagIndex: null };
      }
      const bagIdx = o.bagTags.findIndex((tag) => tag.toUpperCase() === code);
      if (bagIdx !== -1) {
        return { order: o, scannedBagIndex: bagIdx + 1 };
      }
      const shortBagMatch = code.match(/^#?(\d+)-B(\d+)$/);
      if (shortBagMatch && Number(shortBagMatch[1]) === o.id) {
        const b = Number(shortBagMatch[2]);
        if (b >= 1 && b <= o.bagTags.length) {
          return { order: o, scannedBagIndex: b };
        }
      }
    }
    return null;
  }

  addExpense(params: {
    category: ExpenseCategory;
    description: string;
    amount: number;
    date: string;
    notes: string;
    recordedBy: string;
  }): Expense {
    const rounded = Math.round(params.amount * 100) / 100;
    const expense: Expense = {
      id: this.nextExpenseId++,
      category: params.category,
      description: params.description.trim(),
      amount: rounded,
      date: params.date || todayDateInputValue(),
      notes: params.notes.trim(),
      recordedBy: params.recordedBy,
      createdAt: new Date(),
    };
    this.expenses.push(expense);
    this.addLog((t) =>
      t.logExpenseAdded(expenseCategoryLabel(expense.category, t), expense.description, peso(expense.amount))
    );
    return expense;
  }

  deleteExpense(id: number): boolean {
    const idx = this.expenses.findIndex((e) => e.id === id);
    if (idx === -1) return false;
    const [removed] = this.expenses.splice(idx, 1);
    this.addLog((t) => t.logExpenseDeleted(removed.description, peso(removed.amount)));
    return true;
  }

  expensesNewestFirst(): Expense[] {
    return [...this.expenses].reverse();
  }

  getFinancialSummary(): FinancialSummary {
    let grossSales = 0;
    let collectedSales = 0;
    let uncollectedSales = 0;

    for (const o of this.orders) {
      if (o.state === 'VOID') continue;
      grossSales += o.total;
      collectedSales += o.amountPaid;
      uncollectedSales += orderBalanceDue(o);
    }

    const byCategory: Record<ExpenseCategory, number> = {
      UTILITIES: 0,
      SUPPLIES: 0,
      WAGES: 0,
      OTHER: 0,
    };

    let totalExpenses = 0;
    for (const exp of this.expenses) {
      totalExpenses += exp.amount;
      byCategory[exp.category] += exp.amount;
    }

    const netProfit = Math.round((collectedSales - totalExpenses) * 100) / 100;
    const grossProfit = Math.round((grossSales - totalExpenses) * 100) / 100;
    const profitMarginPct =
      collectedSales > 0 ? Math.round((netProfit / collectedSales) * 1000) / 10 : 0;

    return {
      grossSales: Math.round(grossSales * 100) / 100,
      collectedSales: Math.round(collectedSales * 100) / 100,
      uncollectedSales: Math.round(uncollectedSales * 100) / 100,
      totalExpenses: Math.round(totalExpenses * 100) / 100,
      netProfit,
      grossProfit,
      profitMarginPct,
      byCategory,
    };
  }

  recordUserLog(format: (t: Translations) => string): void {
    this.addLog(format);
  }

  getPricing(): ShopPricingConfig {
    return {
      serviceRates: { ...this.pricing.serviceRates },
      addOnPrices: { ...this.pricing.addOnPrices },
    };
  }

  updatePricing(next: Partial<ShopPricingConfig>, updatedBy?: string): ShopPricingConfig {
    this.pricing = normalizePricingConfig(next);
    setActivePricing(this.pricing);
    this.addLog((t) => t.logPriceListUpdated(updatedBy || 'Admin'));
    return this.getPricing();
  }

  resetPricing(updatedBy?: string): ShopPricingConfig {
    this.pricing = defaultPricingConfig();
    setActivePricing(this.pricing);
    this.addLog((t) => t.logPriceListUpdated(updatedBy || 'Admin'));
    return this.getPricing();
  }

  exportSnapshot(): ShopSnapshot {
    return {
      clockMinutes: this.clockMinutes,
      nextId: this.nextId,
      nextCustomerId: this.nextCustomerId,
      nextExpenseId: this.nextExpenseId,
      paused: this.paused,
      speedIdx: this.speedIdx,
      customers: this.customers.map((c) => ({
        id: c.id,
        name: c.name,
        contact: c.contact,
        address: c.address,
        notes: c.notes,
        createdAt: c.createdAt.toISOString(),
      })),
      orders: this.orders.map((o) => ({
        id: o.id,
        customerName: o.customerName,
        contact: o.contact,
        serviceId: o.serviceId,
        temperature: o.temperature,
        weightKg: o.weightKg,
        itemCount: o.itemCount,
        notes: o.notes,
        createdAt: o.createdAt.toISOString(),
        pickupTime: o.pickupTime ? o.pickupTime.toISOString() : null,
        paidAt: o.paidAt ? o.paidAt.toISOString() : null,
        total: o.total,
        amountPaid: o.amountPaid,
        payments: o.payments.map((p) => ({
          id: p.id,
          amount: p.amount,
          method: p.method,
          paidAt: p.paidAt.toISOString(),
        })),
        state: o.state,
        processingStep: o.processingStep,
        manualHold: Boolean(o.manualHold),
        stageIndex: o.stageIndex,
        machineName: o.machineName,
        paid: o.paid,
        payMethod: o.payMethod,
        fulfillment: o.fulfillment,
        address: o.address,
        rider: o.rider,
        deliveryTime: o.deliveryTime,
        dispatchStatus: o.dispatchStatus,
        bagCount: o.bagCount,
        bagTags: [...o.bagTags],
        addOns: [...o.addOns],
        addOnsTotal: o.addOnsTotal,
      })),
      inventory: this.inventory.map((i) => ({
        id: i.id,
        stock: i.stock,
        maxCapacity: i.maxCapacity,
        lowThreshold: i.lowThreshold,
        unitType: i.unitType,
        totalUsed: i.totalUsed,
        lastRestocked: i.lastRestocked ? i.lastRestocked.toISOString() : null,
      })),
      expenses: this.expenses.map((e) => ({
        id: e.id,
        category: e.category,
        description: e.description,
        amount: e.amount,
        date: e.date,
        notes: e.notes,
        recordedBy: e.recordedBy,
        createdAt: e.createdAt.toISOString(),
      })),
      machines: this.machines.map((m) => ({
        name: m.name,
        index: m.index,
        stage: m.stage,
        orderId: m.order ? m.order.id : null,
        remaining: m.remaining,
        totalMinutes: m.totalMinutes,
        lastDone: m.lastDone,
      })),
      queues: {
        WASH: this.queues.WASH.toArray().map((o) => o.id),
        DRY: this.queues.DRY.toArray().map((o) => o.id),
        IRON: this.queues.IRON.toArray().map((o) => o.id),
      },
      pricing: this.getPricing(),
    };
  }

  loadSnapshot(snapshot: Partial<ShopSnapshot> | null | undefined): void {
    if (!snapshot || typeof snapshot !== 'object') return;

    const parseDate = (val: unknown, fallback: Date): Date => {
      if (typeof val !== 'string' || !val) return fallback;
      const d = new Date(val);
      return Number.isNaN(d.getTime()) ? fallback : d;
    };
    const parseNullableDate = (val: unknown): Date | null => {
      if (typeof val !== 'string' || !val) return null;
      const d = new Date(val);
      return Number.isNaN(d.getTime()) ? null : d;
    };

    const now = new Date();
    this.customers = Array.isArray(snapshot.customers)
      ? snapshot.customers.map((c) => ({
          id: Number(c.id),
          name: String(c.name || ''),
          contact: String(c.contact || ''),
          address: String(c.address || ''),
          notes: String(c.notes || ''),
          createdAt: parseDate(c.createdAt, now),
        }))
      : [];

    this.orders = Array.isArray(snapshot.orders)
      ? snapshot.orders.map((o) => {
          const total = Number(o.total) || 0;
          const payments: PaymentEntry[] = Array.isArray(o.payments)
            ? o.payments.map((p, idx) => ({
                id: Number(p.id) || idx + 1,
                amount: Number(p.amount) || 0,
                method: (p.method as PayMethodId) || 'CASH',
                paidAt: parseDate(p.paidAt, now),
              }))
            : [];
          const amountPaid =
            typeof o.amountPaid === 'number'
              ? Math.max(0, Math.min(total, o.amountPaid))
              : o.paid
              ? total
              : 0;
          return {
            id: Number(o.id),
            customerName: String(o.customerName || ''),
            contact: String(o.contact || ''),
            serviceId: (o.serviceId as ServiceId) || 'WASH_DRY',
            temperature: (o.temperature as TemperatureId) || 'COLD',
            weightKg: Number(o.weightKg) || 0,
            itemCount: Number(o.itemCount) || 0,
            notes: String(o.notes || ''),
            createdAt: parseDate(o.createdAt, now),
            pickupTime: parseNullableDate(o.pickupTime),
            paidAt: parseNullableDate(o.paidAt),
            total,
            amountPaid,
            payments,
            state: (o.state as OrderStateId) || 'QUEUED',
            processingStep: (o.processingStep as ProcessingStep) || 'RECEIVED',
            manualHold: Boolean(o.manualHold),
            stageIndex: Number(o.stageIndex) || 0,
            machineName: o.machineName ? String(o.machineName) : null,
            paid: Boolean(o.paid),
            payMethod: (o.payMethod as PayMethodId | null) || null,
            fulfillment: (o.fulfillment as FulfillmentMode) || 'WALK_IN',
            address: String(o.address || ''),
            rider: String(o.rider || ''),
            deliveryTime: String(o.deliveryTime || ''),
            dispatchStatus: (o.dispatchStatus as DispatchStatus) || 'NONE',
            bagCount: Math.max(1, Number(o.bagCount) || 1),
            bagTags: Array.isArray(o.bagTags) ? o.bagTags.map(String) : [],
            addOns: Array.isArray(o.addOns) ? (o.addOns as AddOnId[]) : [],
            addOnsTotal: Number(o.addOnsTotal) || 0,
          };
        })
      : [];

    if (Array.isArray(snapshot.inventory) && snapshot.inventory.length > 0) {
      this.inventory = snapshot.inventory.map((i) => ({
        id: i.id as SupplyId,
        stock: Math.max(0, Number(i.stock) || 0),
        maxCapacity: Math.max(1, Number(i.maxCapacity) || 100),
        lowThreshold: Math.max(0, Number(i.lowThreshold) || 0),
        unitType: i.unitType === 'pcs' ? 'pcs' : 'ml',
        totalUsed: Math.max(0, Number(i.totalUsed) || 0),
        lastRestocked: parseNullableDate(i.lastRestocked),
      }));
    } else {
      this.initInventory();
    }

    this.expenses = Array.isArray(snapshot.expenses)
      ? snapshot.expenses.map((e) => ({
          id: Number(e.id),
          category: (e.category as ExpenseCategory) || 'OTHER',
          description: String(e.description || ''),
          amount: Number(e.amount) || 0,
          date: String(e.date || todayDateInputValue()),
          notes: String(e.notes || ''),
          recordedBy: String(e.recordedBy || ''),
          createdAt: parseDate(e.createdAt, now),
        }))
      : [];

    const orderMap = new Map<number, Order>();
    for (const o of this.orders) {
      orderMap.set(o.id, o);
    }

    this.initMachines();
    if (Array.isArray(snapshot.machines)) {
      for (const saved of snapshot.machines) {
        const target = this.machines.find(
          (m) => m.name === saved.name || (m.stage === saved.stage && m.index === saved.index)
        );
        if (!target) continue;
        target.order = saved.orderId ? orderMap.get(Number(saved.orderId)) || null : null;
        target.remaining = Math.max(0, Number(saved.remaining) || 0);
        target.totalMinutes = Math.max(0, Number(saved.totalMinutes) || 0);
        target.lastDone = saved.lastDone ? String(saved.lastDone) : null;
      }
    }

    this.queues = {
      WASH: new OrderQueue(),
      DRY: new OrderQueue(),
      IRON: new OrderQueue(),
    };
    if (snapshot.queues && typeof snapshot.queues === 'object') {
      (['WASH', 'DRY', 'IRON'] as StageId[]).forEach((stage) => {
        const ids = snapshot.queues?.[stage];
        if (!Array.isArray(ids)) return;
        for (const id of ids) {
          const ord = orderMap.get(Number(id));
          if (ord && ord.state === 'QUEUED') {
            this.queues[stage].enqueue(ord);
          }
        }
      });
    }

    let maxOrderId = 0;
    for (const o of this.orders) if (o.id > maxOrderId) maxOrderId = o.id;
    let maxCustId = 0;
    for (const c of this.customers) if (c.id > maxCustId) maxCustId = c.id;
    let maxExpId = 0;
    for (const e of this.expenses) if (e.id > maxExpId) maxExpId = e.id;

    this.clockMinutes =
      typeof snapshot.clockMinutes === 'number' && snapshot.clockMinutes >= 0
        ? snapshot.clockMinutes
        : 8 * 60;
    this.nextId = Math.max(Number(snapshot.nextId) || 1, maxOrderId + 1);
    this.nextCustomerId = Math.max(Number(snapshot.nextCustomerId) || 1, maxCustId + 1);
    this.nextExpenseId = Math.max(Number(snapshot.nextExpenseId) || 1, maxExpId + 1);
    this.paused = Boolean(snapshot.paused);
    this.speedIdx =
      typeof snapshot.speedIdx === 'number' &&
      snapshot.speedIdx >= 0 &&
      snapshot.speedIdx < SPEEDS.length
        ? snapshot.speedIdx
        : 1;
    this.pricing = normalizePricingConfig(snapshot.pricing);
    setActivePricing(this.pricing);
  }
}
