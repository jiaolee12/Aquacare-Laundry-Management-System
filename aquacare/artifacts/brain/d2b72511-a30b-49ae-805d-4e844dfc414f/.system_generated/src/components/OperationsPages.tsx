import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Bell,
  Database,
  Download,
  Eye,
  Pause,
  Play,
  Printer,
  QrCode,
  RotateCcw,
  ScanLine,
  Search,
  Upload,
  UserPlus,
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import {
  CustomerProfile,
  Order,
  SPEEDS,
  ShopEngine,
  ShopSnapshot,
  User,
  addOnSummary,
  currentStageOf,
  formatDateTime,
  formatDeliveryTime,
  getServiceConfig,
  machineDisplayName,
  machineStageLabel,
  orderBalanceDue,
  orderDisplayStatus,
  orderNumber,
  payMethodLabel,
  peso,
  serviceLabel,
  stageLabel,
  toManilaYm,
  toManilaYmd,
} from '../engine/shopEngine';
import { apiFetch } from '../engine/apiClient';
import { StatusLabel } from './Controls';
import { ReportsAnalytics } from './ReportsAnalytics';

// ======================================================================
//  ORDERS PAGE
// ======================================================================
interface OrdersPageProps {
  shop: ShopEngine;
  user: User;
  tickVersion: number;
  t: Translations;
  onCollectPayment: (order: Order) => void;
  onMarkDelivered: (order: Order) => void;
  onUpdateProcessingStep: (
    order: Order,
    step: 'RECEIVED' | 'WASHING' | 'DRYING' | 'IRONING' | 'READY'
  ) => void;
  onViewReceipt: (order: Order, tab?: 'receipt' | 'tags') => void;
  onScheduleDelivery: (order: Order) => void;
  onNotifyCustomer: (order: Order) => void;
  onRequestVoid: (order: Order) => void;
  onOpenScanModal: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({
  shop,
  user,
  t,
  onCollectPayment,
  onMarkDelivered,
  onUpdateProcessingStep,
  onViewReceipt,
  onScheduleDelivery,
  onNotifyCustomer,
  onRequestVoid,
  onOpenScanModal,
  onNotify,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<number>(0);
  const [periodFilter, setPeriodFilter] = useState<number>(2);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  const now = new Date();
  const todayYmd = toManilaYmd(now);
  const thisMonthYm = toManilaYm(now);
  const filtered = shop.newestFirst().filter((o) => {
    if (statusFilter === 1 && !(o.state === 'QUEUED' || o.state === 'RUNNING')) return false;
    if (statusFilter === 2 && o.state !== 'READY') return false;
    if (statusFilter === 3 && o.state !== 'PICKED_UP') return false;
    if (statusFilter === 4 && o.state !== 'VOID') return false;

    if (periodFilter === 0 && toManilaYmd(o.createdAt) !== todayYmd) return false;
    if (periodFilter === 1 && toManilaYm(o.createdAt) !== thisMonthYm) {
      return false;
    }

    const q = query.trim().toLowerCase();
    if (q) {
      const hay = `${orderNumber(o)} ${o.bagTags.join(' ')} ${o.customerName} ${o.contact}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  const selectedOrder = filtered.find((o) => o.id === selectedOrderId) || null;

  const needSelection = (): Order | null => {
    if (!selectedOrder) {
      onNotify(t.errSelectOrderFirst, true);
      return null;
    }
    return selectedOrder;
  };

  const handleCollectPayment = () => {
    const o = needSelection();
    if (!o) return;
    if (o.state === 'VOID') {
      onNotify(t.errOrderVoided, true);
      return;
    }
    if (o.paid) {
      onNotify(t.infoAlreadyPaid(orderNumber(o)), false);
      return;
    }
    onCollectPayment(o);
  };

  const handleDeliver = () => {
    const o = needSelection();
    if (!o) return;
    if (o.state !== 'READY') {
      onNotify(t.errOnlyReadyDeliver(orderDisplayStatus(o.state, t, o.processingStep)), true);
      return;
    }
    onMarkDelivered(o);
  };

  const handleVoid = () => {
    const o = needSelection();
    if (!o) return;
    if (o.state === 'PICKED_UP' || o.state === 'VOID') {
      onNotify(t.errCannotVoid, true);
      return;
    }
    onRequestVoid(o);
  };

  const handleExportCsv = () => {
    const csvCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = [
      'order_no,customer,contact,service,add_ons,date,total,amount_paid,balance_due,payment,status,fulfillment,address,rider,delivery_time',
      ...filtered.map((o) => {
        const bal = orderBalanceDue(o);
        const payLabel =
          o.paid && o.payMethod
            ? payMethodLabel(o.payMethod, t)
            : o.amountPaid > 0
            ? `${t.partialStatusLabel}${o.payMethod ? ` (${payMethodLabel(o.payMethod, t)})` : ''}`
            : t.unpaidLabel;
        return [
          csvCell(orderNumber(o)),
          csvCell(o.customerName),
          csvCell(o.contact),
          csvCell(serviceLabel(o.serviceId, t)),
          csvCell(o.addOns.length > 0 ? addOnSummary(o.addOns, t) : ''),
          csvCell(formatDateTime(o.createdAt)),
          String(o.total),
          String(o.amountPaid),
          String(bal),
          csvCell(payLabel),
          csvCell(orderDisplayStatus(o.state, t, o.processingStep)),
          csvCell(o.fulfillment === 'PICKUP_DELIVERY' ? t.fulfillmentPickupDelivery : t.fulfillmentWalkIn),
          csvCell(o.address || ''),
          csvCell(o.rider || ''),
          csvCell(o.deliveryTime ? formatDeliveryTime(o.deliveryTime) : ''),
        ].join(',');
      }),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aquacare_orders.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const statusTabs = [t.filterAll, t.filterOpen, t.filterReady, t.filterDelivered, t.filterVoid];
  const periodTabs = [t.periodToday, t.periodThisMonth, t.periodAllTime];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchOrdersPlaceholder}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={onOpenScanModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap"
          >
            <ScanLine className="h-3.5 w-3.5" />
            <span>{t.scanTicketBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{t.printBtn}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 no-print">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800/80">
          {statusTabs.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStatusFilter(idx)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === idx
                  ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800/80">
          {periodTabs.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setPeriodFilter(idx)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                periodFilter === idx
                  ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colOrder}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colCustomer}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colDate}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                  {t.colTotal}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                  {t.colPaymentStatus}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colStatus}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t.noMatchingOrders}
                  </td>
                </tr>
              ) : (
                filtered.map((o) => {
                  const selected = o.id === selectedOrderId;
                  const balanceDue = orderBalanceDue(o);
                  const isPartial = !o.paid && o.amountPaid > 0;
                  const balanceText =
                    o.state === 'VOID'
                      ? '-'
                      : o.paid && o.payMethod
                      ? `${t.paidLabel} (${payMethodLabel(o.payMethod, t)})`
                      : `${peso(balanceDue)} ${t.dueSuffix}`;
                  const balanceColor =
                    o.state === 'VOID'
                      ? 'text-slate-400 dark:text-slate-500'
                      : o.paid
                      ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                      : isPartial
                      ? 'text-amber-700 dark:text-amber-400 font-semibold'
                      : 'text-rose-600 dark:text-rose-400 font-semibold';

                  return (
                    <tr
                      key={o.id}
                      onClick={() => setSelectedOrderId(o.id)}
                      onDoubleClick={() => onViewReceipt(o)}
                      className={`cursor-pointer transition-colors ${
                        selected
                          ? 'bg-sky-50 dark:bg-sky-950/50'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-sm font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                          {orderNumber(o)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {t.bagCountShort(o.bagCount)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-slate-800 dark:text-slate-200">
                        <div>{o.customerName}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{o.contact}</div>
                        {o.addOns.length > 0 && (
                          <div className="text-xs text-teal-700 dark:text-teal-400 mt-0.5 tabular-nums">
                            + {addOnSummary(o.addOns, t)} ({peso(o.addOnsTotal)})
                          </div>
                        )}
                        {o.fulfillment === 'PICKUP_DELIVERY' && (
                          <div className="text-xs text-sky-700 dark:text-sky-400 mt-0.5 truncate max-w-xs">
                            {o.rider} · {formatDeliveryTime(o.deliveryTime)} · {o.address}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {formatDateTime(o.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-sm font-medium text-slate-900 dark:text-slate-100 text-right tabular-nums whitespace-nowrap">
                        {peso(o.total)}
                      </td>
                      <td className={`py-3 px-4 text-sm text-right tabular-nums whitespace-nowrap ${balanceColor}`}>
                        <div>{balanceText}</div>
                        {o.state !== 'VOID' && isPartial && (
                          <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                            {t.depositPaidSummary(peso(o.amountPaid))}
                            {o.payMethod ? ` (${payMethodLabel(o.payMethod, t)})` : ''}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <StatusLabel state={o.state} processingStep={o.processingStep} t={t} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && selectedOrder.state !== 'VOID' && selectedOrder.state !== 'PICKED_UP' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5 dark:border-slate-800 dark:bg-slate-900 no-print">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {t.processingHeading} ·{' '}
              <span className="font-mono text-sky-700 dark:text-sky-400">
                {orderNumber(selectedOrder)}
              </span>
            </p>
            <StatusLabel
              state={selectedOrder.state}
              processingStep={selectedOrder.processingStep}
              t={t}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { step: 'RECEIVED', label: t.markReceivedBtn },
                { step: 'WASHING', label: t.markWashingBtn },
                { step: 'DRYING', label: t.markDryingBtn },
                { step: 'IRONING', label: t.markIroningBtn },
                { step: 'READY', label: t.markReadyBtn },
              ] as const
            ).map((btn) => {
              const active = selectedOrder.processingStep === btn.step;
              return (
                <button
                  key={btn.step}
                  type="button"
                  onClick={() => onUpdateProcessingStep(selectedOrder, btn.step)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onMarkDelivered(selectedOrder)}
              className="rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-bold text-cyan-950 hover:bg-cyan-300 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 cursor-pointer whitespace-nowrap"
            >
              {t.markDeliveredBtn}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCollectPayment}
            className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap"
          >
            {t.collectPaymentBtn}
          </button>
          <button
            type="button"
            onClick={handleDeliver}
            className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-cyan-950 hover:bg-cyan-300 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 cursor-pointer whitespace-nowrap"
          >
            {t.markDeliveredBtn}
          </button>
          <button
            type="button"
            onClick={() => {
              const o = needSelection();
              if (o) onViewReceipt(o, 'tags');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <QrCode className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            <span>{t.generateClaimTicketBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const o = needSelection();
              if (o) onViewReceipt(o, 'receipt');
            }}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            {t.viewReceiptBtn}
          </button>
          <button
            type="button"
            onClick={() => {
              const o = needSelection();
              if (!o) return;
              if (o.state === 'VOID') {
                onNotify(t.errOrderVoided, true);
                return;
              }
              onScheduleDelivery(o);
            }}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            {t.scheduleDeliveryBtn}
          </button>
          <button
            type="button"
            onClick={() => {
              const o = needSelection();
              if (!o) return;
              if (o.state === 'VOID') {
                onNotify(t.errOrderVoided, true);
                return;
              }
              onNotifyCustomer(o);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Bell className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            <span>{t.notifyCustomerBtn}</span>
          </button>
          {user.role === 'Admin' && (
            <button
              type="button"
              onClick={handleVoid}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap"
            >
              {t.voidOrderBtn}
            </button>
          )}
        </div>

        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
          {t.orderCountText(filtered.length)}
        </p>
      </div>
    </div>
  );
};

// ======================================================================
//  MACHINES PAGE
// ======================================================================
interface MachinesPageProps {
  shop: ShopEngine;
  tickVersion: number;
  t: Translations;
  onTogglePause: () => void;
  onChangeSpeed: (idx: number) => void;
}

export const MachinesPage: React.FC<MachinesPageProps> = ({
  shop,
  t,
  onTogglePause,
  onChangeSpeed,
}) => {
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [shop.logLines.length]);

  const readyOrders = shop.orders.filter((o) => o.state === 'READY');
  const activeOrders = shop.orders.filter((o) => o.state === 'QUEUED' || o.state === 'RUNNING');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <label
            htmlFor="sim-speed"
            className="text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap"
          >
            {t.simulationSpeed}
          </label>
          <select
            id="sim-speed"
            value={shop.speedIdx}
            onChange={(e) => onChangeSpeed(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {SPEEDS.map((sp, idx) => (
              <option key={sp} value={idx}>
                {t.minPerSec(sp)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            {shop.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            <span>{shop.paused ? t.resumeBtn : t.pauseBtn}</span>
          </button>
        </div>

        <p className="text-xs font-bold text-sky-700 dark:text-sky-400 tabular-nums">
          {t.waitingSummary(
            shop.queues.WASH.size(),
            shop.queues.DRY.size(),
            shop.queues.IRON.size(),
            readyOrders.length
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {shop.machines.map((m) => {
          const isFree = m.order === null;
          const pct =
            !isFree && m.totalMinutes > 0
              ? Math.max(0, Math.min(100, Math.round((1 - m.remaining / m.totalMinutes) * 100)))
              : 0;

          const titleColor =
            m.stage === 'WASH'
              ? 'text-sky-600 dark:text-sky-400'
              : m.stage === 'DRY'
              ? 'text-orange-500 dark:text-orange-400'
              : 'text-teal-600 dark:text-teal-400';

          const barColor =
            m.stage === 'WASH'
              ? 'bg-sky-600 dark:bg-sky-400'
              : m.stage === 'DRY'
              ? 'bg-orange-500 dark:bg-orange-400'
              : 'bg-teal-600 dark:bg-teal-400';

          return (
            <div
              key={m.name}
              className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <p className={`font-display text-sm font-bold ${titleColor}`}>
                {machineDisplayName(m, t)}
              </p>
              <p
                className={`mt-1 text-xs truncate ${
                  isFree
                    ? 'text-slate-500 dark:text-slate-400'
                    : 'font-semibold text-slate-900 dark:text-slate-100'
                }`}
              >
                {isFree
                  ? m.lastDone
                    ? t.idleLast(m.lastDone)
                    : t.idleAvailable
                  : `#${m.order!.id}  ${m.order!.customerName}`}
              </p>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {isFree ? t.freeLabel : t.minLeft(Math.ceil(m.remaining))}
              </p>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 mb-3">
          {t.ordersInShopTitle}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colOrder}
                </th>
                <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colCustomer}
                </th>
                <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colCurrentStep}
                </th>
                <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colStatus}
                </th>
                <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colTimePos}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {activeOrders.length === 0 && readyOrders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t.noActiveQueue}
                  </td>
                </tr>
              ) : (
                <>
                  {activeOrders.map((o) => {
                    const svc = getServiceConfig(o.serviceId);
                    const curStage = currentStageOf(o);
                    const stepText = t.stepProgress(
                      stageLabel(curStage, t),
                      o.stageIndex + 1,
                      svc.stages.length
                    );
                    const machineObj = shop.machines.find((m) => m.order === o);
                    const statusText =
                      o.state === 'RUNNING' && machineObj
                        ? t.runningOn(machineDisplayName(machineObj, t))
                        : t.waitingFor(machineStageLabel(curStage, t));
                    const detailText =
                      o.state === 'RUNNING'
                        ? t.minLeft(Math.ceil(shop.minutesLeft(o)))
                        : t.queuePos(shop.queuePosition(o));

                    return (
                      <tr key={o.id}>
                        <td className="py-2.5 px-3 text-sm font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                          {orderNumber(o)}
                        </td>
                        <td className="py-2.5 px-3 text-sm text-slate-800 dark:text-slate-200">
                          {o.customerName}
                        </td>
                        <td className="py-2.5 px-3 text-sm text-slate-600 dark:text-slate-300">
                          {stepText}
                        </td>
                        <td className="py-2.5 px-3 text-sm font-medium text-sky-700 dark:text-sky-400">
                          {statusText}
                        </td>
                        <td className="py-2.5 px-3 text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                          {detailText}
                        </td>
                      </tr>
                    );
                  })}
                  {readyOrders.map((o) => (
                    <tr key={o.id} className="bg-amber-50/40 dark:bg-amber-950/20">
                      <td className="py-2.5 px-3 text-sm font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        {orderNumber(o)}
                      </td>
                      <td className="py-2.5 px-3 text-sm text-slate-800 dark:text-slate-200">
                        {o.customerName}
                      </td>
                      <td className="py-2.5 px-3 text-sm text-slate-600 dark:text-slate-300">
                        {t.allStepsDone}
                      </td>
                      <td className="py-2.5 px-3 text-sm font-semibold text-amber-700 dark:text-amber-400">
                        {t.readyPickupLabel}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                        {o.paid ? t.paidDeliverHint : t.unpaidPayHint}
                      </td>
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="font-display text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
          {t.activityLogTitle}
        </h3>
        <div
          ref={logRef}
          className="h-36 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
        >
          {shop.logLines.map((entry) => (
            <div key={entry.id}>
              [{t.dayPrefix} {entry.day} {entry.timeStr}] {entry.format(t)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ======================================================================
//  CUSTOMERS PAGE
// ======================================================================
interface CustomersPageProps {
  shop: ShopEngine;
  tickVersion: number;
  t: Translations;
  onAddCustomer: () => void;
  onViewCustomer: (profile: CustomerProfile) => void;
}

export const CustomersPage: React.FC<CustomersPageProps> = ({
  shop,
  t,
  onAddCustomer,
  onViewCustomer,
}) => {
  const [query, setQuery] = useState('');

  const profiles = shop.getCustomerProfiles();
  const q = query.trim().toLowerCase();
  const rows = profiles.filter((r) => {
    if (!q) return true;
    return `${r.name} ${r.contact} ${r.address}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchCustomersPlaceholder}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        <button
          type="button"
          onClick={onAddCustomer}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap"
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>{t.addCustomerBtn}</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colCustomer}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colContact}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                  {t.colOrders}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                  {t.colTotalSpent}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colLastOrder}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                  {t.usersColActions}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t.noCustomersYet}
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr
                    key={`${r.name}-${r.contact}`}
                    onClick={() => onViewCustomer(r)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {r.name}
                      </div>
                      {r.address && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">
                          {r.address}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                      {r.contact}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-800 dark:text-slate-200 text-right tabular-nums">
                      {r.ordersCount}
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-slate-900 dark:text-slate-100 text-right tabular-nums">
                      {peso(r.totalSpent)}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {r.lastOrder ? formatDateTime(r.lastOrder) : '-'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewCustomer(r);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <Eye className="h-3 w-3" />
                        <span>{t.viewCustomerBtn}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ======================================================================
//  REPORTS PAGE (Admin only)
// ======================================================================
interface BackupEntry {
  id: string;
  createdAt: string;
  kind: 'auto' | 'manual' | 'pre-restore';
  ordersCount: number;
  customersCount: number;
  expensesCount: number;
  sizeBytes: number;
}

interface ReportsPageProps {
  shop: ShopEngine;
  tickVersion: number;
  token: string | null;
  dbEngine: 'sqlite' | 'mysql';
  t: Translations;
  onRestoreSnapshot: (snapshot: Partial<ShopSnapshot>) => void;
  onRequestReset: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({
  shop,
  tickVersion,
  token,
  dbEngine,
  t,
  onRestoreSnapshot,
  onRequestReset,
  onNotify,
}) => {
  const [exportingSql, setExportingSql] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);
  const [backups, setBackups] = useState<BackupEntry[]>([]);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [importingBackup, setImportingBackup] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [confirmRestoreEntry, setConfirmRestoreEntry] = useState<BackupEntry | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const loadBackups = async () => {
    if (!token) return;
    try {
      const resp = await apiFetch('api/database/backups', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as { backups?: BackupEntry[] };
      if (Array.isArray(data.backups)) {
        setBackups(data.backups);
      }
    } catch {
      // ignore transient errors
    }
  };

  useEffect(() => {
    void loadBackups();
  }, [token]);

  const handleCreateBackup = async () => {
    if (!token || creatingBackup) return;
    setCreatingBackup(true);
    try {
      const resp = await apiFetch('api/database/backups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ snapshot: shop.exportSnapshot() }),
      });
      const data = (await resp.json().catch(() => null)) as {
        ok?: boolean;
        backups?: BackupEntry[];
      } | null;
      if (!resp.ok || !data?.ok) {
        onNotify(t.dbBackupCreateErr, true);
        return;
      }
      if (Array.isArray(data.backups)) {
        setBackups(data.backups);
      } else {
        await loadBackups();
      }
      onNotify(t.dbBackupCreatedMsg);
    } catch {
      onNotify(t.dbBackupCreateErr, true);
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleDownloadBackup = async (backupId: string) => {
    if (!token) return;
    try {
      const resp = await apiFetch(`api/database/backups/${encodeURIComponent(backupId)}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) {
        onNotify(t.dbBackupDownloadErr, true);
        return;
      }
      const text = await resp.text();
      const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = backupId;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      onNotify(t.dbBackupDownloadErr, true);
    }
  };

  const handleConfirmRestore = async () => {
    if (!token || !confirmRestoreEntry || restoringId) return;
    const target = confirmRestoreEntry;
    setRestoringId(target.id);
    try {
      const resp = await apiFetch(`api/database/backups/${encodeURIComponent(target.id)}/restore`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await resp.json().catch(() => null)) as {
        ok?: boolean;
        snapshot?: Partial<ShopSnapshot>;
        backups?: BackupEntry[];
      } | null;
      if (!resp.ok || !data?.ok || !data.snapshot) {
        onNotify(t.dbBackupRestoreErr, true);
        return;
      }
      onRestoreSnapshot(data.snapshot);
      if (Array.isArray(data.backups)) {
        setBackups(data.backups);
      }
      setConfirmRestoreEntry(null);
      onNotify(t.dbBackupRestoreSuccess);
    } catch {
      onNotify(t.dbBackupRestoreErr, true);
    } finally {
      setRestoringId(null);
    }
  };

  const handleImportBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !token || importingBackup) return;
    setImportingBackup(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const resp = await apiFetch('api/database/backups/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(parsed),
      });
      const data = (await resp.json().catch(() => null)) as {
        ok?: boolean;
        snapshot?: Partial<ShopSnapshot>;
        backups?: BackupEntry[];
      } | null;
      if (!resp.ok || !data?.ok || !data.snapshot) {
        onNotify(t.dbBackupRestoreErr, true);
        return;
      }
      onRestoreSnapshot(data.snapshot);
      if (Array.isArray(data.backups)) {
        setBackups(data.backups);
      }
      onNotify(t.dbBackupRestoreSuccess);
    } catch {
      onNotify(t.dbBackupRestoreErr, true);
    } finally {
      setImportingBackup(false);
    }
  };

  const handleDownloadMysql = async () => {
    if (!token || exportingSql) return;
    setExportingSql(true);
    try {
      const resp = await apiFetch('api/database/export-sql', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) {
        onNotify(t.dbExportSqlError, true);
        return;
      }
      const sqlText = await resp.text();
      const blob = new Blob([sqlText], { type: 'application/sql;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'aquacare_mysql.sql';
      a.click();
      URL.revokeObjectURL(url);
      onNotify(t.dbExportSqlSuccess);
    } catch {
      onNotify(t.dbExportSqlError, true);
    } finally {
      setExportingSql(false);
    }
  };

  const handleDownloadXamppZip = async () => {
    if (!token || exportingZip) return;
    setExportingZip(true);
    try {
      const resp = await apiFetch('api/database/export-xampp-zip', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) {
        onNotify(t.dbExportZipError, true);
        return;
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'aquacare_xampp_php.zip';
      a.click();
      URL.revokeObjectURL(url);
      onNotify(t.dbExportZipSuccess);
    } catch {
      onNotify(t.dbExportZipError, true);
    } finally {
      setExportingZip(false);
    }
  };
  return (
    <div className="space-y-5">
      <ReportsAnalytics shop={shop} tickVersion={tickVersion} t={t} />

      {/* Saved Data & Automatic Backups */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Archive className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                {t.dbBackupsTitle}
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.dbBackupsSubtitle}</p>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
              {t.dbRecordsSummary(shop.orders.length, shop.customers.length, shop.expenses.length)}
            </p>
          </div>

          {token && (
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                ref={importInputRef}
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleImportBackupFile(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => void handleCreateBackup()}
                disabled={creatingBackup}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap"
              >
                <Archive className="h-3.5 w-3.5" />
                <span>{creatingBackup ? t.dbCreatingBackupBtn : t.dbCreateBackupBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                disabled={importingBackup}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{importingBackup ? t.dbImportingBackupBtn : t.dbImportBackupBtn}</span>
              </button>
            </div>
          )}
        </div>

        {backups.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
            {t.dbNoBackupsYet}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left border-collapse">
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {backups.slice(0, 8).map((b) => {
                  const kindLabel =
                    b.kind === 'manual'
                      ? t.dbBackupKindManual
                      : b.kind === 'pre-restore'
                      ? t.dbBackupKindSafety
                      : t.dbBackupKindAuto;
                  const kindClass =
                    b.kind === 'manual'
                      ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800'
                      : b.kind === 'pre-restore'
                      ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
                  const kb = Math.max(1, Math.round(b.sizeBytes / 1024));
                  return (
                    <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-3.5 text-xs font-medium text-slate-800 dark:text-slate-200 tabular-nums whitespace-nowrap">
                        {formatDateTime(new Date(b.createdAt))}
                      </td>
                      <td className="py-2.5 px-3 text-xs whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${kindClass}`}
                        >
                          {kindLabel}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {t.dbRecordsSummary(b.ordersCount, b.customersCount, b.expensesCount)}
                      </td>
                      <td className="py-2.5 px-3 text-xs font-mono text-slate-400 dark:text-slate-500 tabular-nums whitespace-nowrap">
                        {kb} KB
                      </td>
                      <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDownloadBackup(b.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                          >
                            <Download className="h-3 w-3" />
                            <span>{t.dbDownloadBackupBtn}</span>
                          </button>
                          <button
                            type="button"
                            disabled={restoringId === b.id}
                            onClick={() => setConfirmRestoreEntry(b)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/60 cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>
                              {restoringId === b.id ? t.dbRestoringBackupBtn : t.dbRestoreBackupBtn}
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Database & XAMPP PHP */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                {t.dbSectionTitle}
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.dbSectionSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <span className="text-slate-400 dark:text-slate-400">{t.dbConnectedLabel}:</span>
              <span className="text-emerald-700 dark:text-emerald-400">
                {dbEngine === 'mysql' ? t.dbEngineMysql : t.dbEngineSqlite}
              </span>
            </span>

            {token && (
              <>
                {dbEngine !== 'mysql' && (
                  <button
                    type="button"
                    onClick={() => void handleDownloadXamppZip()}
                    disabled={exportingZip}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{exportingZip ? t.dbExportingZipBtn : t.dbExportZipBtn}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleDownloadMysql()}
                  disabled={exportingSql}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{exportingSql ? t.dbExportingSqlBtn : t.dbExportSqlBtn}</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
            {t.dbXamppStepsTitle}
          </p>
          <ol className="list-decimal list-inside space-y-1 text-xs text-slate-600 dark:text-slate-300">
            <li>{t.dbXamppStep1}</li>
            <li>{t.dbXamppStep2}</li>
            <li>{t.dbXamppStep3}</li>
            <li>{t.dbXamppStep4}</li>
          </ol>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-1">
        <button
          type="button"
          onClick={onRequestReset}
          className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap"
        >
          {t.resetAllData}
        </button>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t.resetNoteFresh}</p>
      </div>

      {confirmRestoreEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              {t.dbRestoreConfirmTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.dbRestoreConfirmBody(
                formatDateTime(new Date(confirmRestoreEntry.createdAt)),
                confirmRestoreEntry.ordersCount
              )}
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmRestoreEntry(null)}
                disabled={Boolean(restoringId)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                disabled={Boolean(restoringId)}
                onClick={() => void handleConfirmRestore()}
                className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
              >
                {restoringId ? t.dbRestoringBackupBtn : t.dbConfirmRestoreBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
