import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Printer,
  QrCode,
  ScanLine,
  Search,
  Tag,
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import {
  Order,
  ProcessingStep,
  ShopEngine,
  addOnSummary,
  currentStageOf,
  formatDateTime,
  formatDeliveryTime,
  machineDisplayName,
  orderBalanceDue,
  orderDisplayStatus,
  orderNumber,
  payMethodLabel,
  peso,
  processingStepLabel,
  serviceLabel,
} from '../engine/shopEngine';
import { StatusLabel } from './Controls';

interface OrderTrackingPageProps {
  shop: ShopEngine;
  tickVersion: number;
  initialQuery?: string;
  t: Translations;
  onOpenScanModal: () => void;
  onViewReceipt: (order: Order, tab?: 'receipt' | 'tags') => void;
  onNotifyOrder: (order: Order) => void;
  onUpdateStep: (
    order: Order,
    step: 'RECEIVED' | 'WASHING' | 'DRYING' | 'IRONING' | 'READY'
  ) => void;
  onMarkDelivered: (order: Order) => void;
}

const TIMELINE_STEPS: Exclude<ProcessingStep, 'VOID'>[] = [
  'RECEIVED',
  'WASHING',
  'DRYING',
  'IRONING',
  'READY',
  'DELIVERED',
];

export const OrderTrackingPage: React.FC<OrderTrackingPageProps> = ({
  shop,
  initialQuery = '',
  t,
  onOpenScanModal,
  onViewReceipt,
  onNotifyOrder,
  onUpdateStep,
  onMarkDelivered,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);
  const [matchedOrderId, setMatchedOrderId] = useState<number | null>(() => {
    if (initialQuery.trim()) {
      const hit = shop.findOrderByScanCode(initialQuery.trim());
      return hit ? hit.order.id : null;
    }
    const latest = shop.newestFirst()[0];
    return latest ? latest.id : null;
  });

  useEffect(() => {
    if (initialQuery.trim()) {
      setQuery(initialQuery);
      setSubmittedQuery(initialQuery);
      const hit = shop.findOrderByScanCode(initialQuery.trim());
      setMatchedOrderId(hit ? hit.order.id : null);
    }
  }, [initialQuery, shop]);

  const lookupClaim = (raw: string) => {
    const clean = raw.trim();
    setSubmittedQuery(clean);
    if (!clean) {
      setMatchedOrderId(null);
      return;
    }
    const hit = shop.findOrderByScanCode(clean);
    if (hit) {
      setMatchedOrderId(hit.order.id);
      return;
    }
    const q = clean.toLowerCase();
    const byName = shop
      .newestFirst()
      .find(
        (o) =>
          o.customerName.toLowerCase().includes(q) ||
          o.contact.toLowerCase().includes(q) ||
          orderNumber(o).toLowerCase().includes(q)
      );
    setMatchedOrderId(byName ? byName.id : null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookupClaim(query);
  };

  const order =
    matchedOrderId !== null ? shop.orders.find((o) => o.id === matchedOrderId) || null : null;
  const recentOrders = shop.newestFirst().slice(0, 8);

  const currentIdx =
    order && order.processingStep !== 'VOID'
      ? TIMELINE_STEPS.indexOf(order.processingStep)
      : -1;

  const machineObj = order ? shop.machines.find((m) => m.order === order) || null : null;
  const queuePos =
    order && order.state === 'QUEUED' && !order.manualHold ? shop.queuePosition(order) : -1;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            {t.trackHeading}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t.trackSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={onOpenScanModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap"
        >
          <ScanLine className="h-3.5 w-3.5" />
          <span>{t.trackScanQrBtn}</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <form onSubmit={handleSubmit} className="flex flex-wrap sm:flex-nowrap gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.trackSearchPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm font-mono text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-sky-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap shrink-0"
          >
            {t.trackCheckBtn}
          </button>
        </form>

        {recentOrders.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t.trackRecentTicketsLabel}:
            </span>
            {recentOrders.map((o) => {
              const active = order?.id === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    const num = orderNumber(o);
                    setQuery(num);
                    setSubmittedQuery(num);
                    setMatchedOrderId(o.id);
                  }}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {orderNumber(o)} · {o.customerName}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {!order ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          {submittedQuery.trim() ? t.trackNoMatch(submittedQuery.trim()) : t.trackEmptyPrompt}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                {t.trackCurrentStatusTitle}
              </p>
              <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                {orderNumber(order)} · {order.customerName}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {order.contact} · {serviceLabel(order.serviceId, t)} ·{' '}
                {t.bagCountShort(order.bagCount)}
              </p>
              {order.addOns.length > 0 && (
                <p className="text-xs font-medium text-teal-700 dark:text-teal-400 mt-1 tabular-nums">
                  {t.addOnsSubtotalLabel}: {addOnSummary(order.addOns, t)} ({peso(order.addOnsTotal)})
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <StatusLabel state={order.state} processingStep={order.processingStep} t={t} />
            </div>
          </div>

          {order.state !== 'VOID' && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                {t.trackStepTimelineTitle}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {TIMELINE_STEPS.map((step, idx) => {
                  const completed = currentIdx > idx || (currentIdx === idx && step === 'DELIVERED');
                  const current = currentIdx === idx && step !== 'DELIVERED';
                  return (
                    <div
                      key={step}
                      className={`rounded-xl border p-3 transition-colors ${
                        current
                          ? 'border-sky-500 bg-sky-50 dark:border-sky-400 dark:bg-sky-950/60'
                          : completed
                          ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800/70 dark:bg-emerald-950/40'
                          : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-slate-400 tabular-nums">
                          0{idx + 1}
                        </span>
                        {(completed || current) && (
                          <CheckCircle2
                            className={`h-4 w-4 ${
                              current
                                ? 'text-sky-600 dark:text-sky-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          />
                        )}
                      </div>
                      <p
                        className={`mt-2 text-xs font-bold ${
                          current
                            ? 'text-sky-800 dark:text-sky-200'
                            : completed
                            ? 'text-emerald-800 dark:text-emerald-300'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {processingStepLabel(step, t)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
              <p className="text-slate-500 dark:text-slate-400">{t.trackCreatedLabel}</p>
              <p className="font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                {formatDateTime(order.createdAt)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
              <p className="text-slate-500 dark:text-slate-400">{t.colPaymentStatus}</p>
              <p
                className={`font-semibold mt-1 tabular-nums ${
                  order.paid
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : order.amountPaid > 0
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {order.paid && order.payMethod
                  ? `${t.paidLabel} (${payMethodLabel(order.payMethod, t)})`
                  : order.amountPaid > 0
                  ? `${t.partialStatusLabel} · ${t.depositPaidSummary(peso(order.amountPaid))} · ${t.balanceDueInline(peso(orderBalanceDue(order)))}`
                  : `${t.trackNotPaidYet} · ${peso(order.total)}`}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
              <p className="text-slate-500 dark:text-slate-400">
                {machineObj ? t.trackMachineLabel : t.trackQueuePosLabel}
              </p>
              <p className="font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                {machineObj
                  ? `${machineDisplayName(machineObj, t)} · ${t.minLeft(
                      Math.ceil(shop.minutesLeft(order))
                    )}`
                  : queuePos > 0
                  ? `${t.queuePos(queuePos)} (${processingStepLabel(
                      order.processingStep,
                      t
                    )})`
                  : orderDisplayStatus(order.state, t, order.processingStep)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
              <p className="text-slate-500 dark:text-slate-400">
                {order.pickupTime
                  ? t.trackDeliveredLabel
                  : order.fulfillment === 'PICKUP_DELIVERY'
                  ? t.colDeliveryTime
                  : order.paid
                  ? t.trackPaidLabel
                  : t.balanceDueLabel}
              </p>
              <p className="font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                {order.pickupTime
                  ? formatDateTime(order.pickupTime)
                  : order.fulfillment === 'PICKUP_DELIVERY'
                  ? `${order.rider} · ${formatDeliveryTime(order.deliveryTime)}`
                  : order.paid && order.paidAt
                  ? formatDateTime(order.paidAt)
                  : `${peso(orderBalanceDue(order))}`}
              </p>
            </div>
          </div>

          {order.state !== 'VOID' && order.state !== 'PICKED_UP' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {t.processingHeading}
              </p>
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
                  const active = order.processingStep === btn.step;
                  return (
                    <button
                      key={btn.step}
                      type="button"
                      onClick={() => onUpdateStep(order, btn.step)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => onMarkDelivered(order)}
                  className="rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-bold text-cyan-950 hover:bg-cyan-300 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 cursor-pointer whitespace-nowrap"
                >
                  {t.markDeliveredBtn}
                </button>
              </div>
              {order.state === 'RUNNING' && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {t.colCurrentStep}: {processingStepLabel(order.processingStep, t)} ({currentStageOf(order)})
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              {order.bagTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Tag className="h-3 w-3 text-sky-600 dark:text-sky-400" />
                  <span>{tag}</span>
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onViewReceipt(order, 'tags')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
              >
                <QrCode className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                <span>{t.generateClaimTicketBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => onViewReceipt(order, 'receipt')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{t.viewReceiptBtn}</span>
              </button>
              {order.state !== 'VOID' && (
                <button
                  type="button"
                  onClick={() => onNotifyOrder(order)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap"
                >
                  <Bell className="h-3.5 w-3.5" />
                  <span>{t.notifyCustomerBtn}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
