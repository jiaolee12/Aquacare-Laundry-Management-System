import React, { useState } from 'react';
import { Bell, Bike, CalendarClock, CheckCircle2, MapPin, Pencil, ScanLine } from 'lucide-react';
import { Translations } from '../i18n/translations';
import {
  DispatchStatus,
  Order,
  ShopEngine,
  formatDeliveryTime,
  orderDisplayStatus,
  orderNumber,
} from '../engine/shopEngine';
import { StatusLabel } from './Controls';

interface DeliveriesPageProps {
  shop: ShopEngine;
  tickVersion: number;
  t: Translations;
  onEditSchedule: (order: Order) => void;
  onDispatchRider: (order: Order) => void;
  onMarkDelivered: (order: Order) => void;
  onSendDeliveryUpdate: (order: Order) => void;
  onOpenScanModal: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const DeliveriesPage: React.FC<DeliveriesPageProps> = ({
  shop,
  t,
  onEditSchedule,
  onDispatchRider,
  onMarkDelivered,
  onSendDeliveryUpdate,
  onOpenScanModal,
  onNotify,
}) => {
  const [riderFilter, setRiderFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | DispatchStatus>('ALL');

  const deliveryOrders = shop
    .newestFirst()
    .filter((o) => o.fulfillment === 'PICKUP_DELIVERY' && o.state !== 'VOID');

  const ridersInUse = Array.from(new Set(deliveryOrders.map((o) => o.rider).filter(Boolean)));

  const scheduledCount = deliveryOrders.filter((o) => o.dispatchStatus === 'SCHEDULED').length;
  const enRouteCount = deliveryOrders.filter((o) => o.dispatchStatus === 'EN_ROUTE').length;
  const deliveredCount = deliveryOrders.filter((o) => o.dispatchStatus === 'DELIVERED').length;

  const filtered = deliveryOrders.filter((o) => {
    if (riderFilter !== 'ALL' && o.rider !== riderFilter) return false;
    if (statusFilter !== 'ALL' && o.dispatchStatus !== statusFilter) return false;
    return true;
  });

  const dispatchBadge = (status: DispatchStatus) => {
    if (status === 'DELIVERED') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300 whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {t.delStatusDelivered}
        </span>
      );
    }
    if (status === 'EN_ROUTE') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-300 whitespace-nowrap">
          <Bike className="h-3.5 w-3.5" />
          {t.delStatusEnRoute}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300 whitespace-nowrap">
        <CalendarClock className="h-3.5 w-3.5" />
        {t.delStatusScheduled}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
          {t.delHeading}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t.delSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.delScheduledCount}
          </p>
          <p className="font-display text-3xl font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-2">
            {scheduledCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.delEnRouteCount}
          </p>
          <p className="font-display text-3xl font-bold text-sky-600 dark:text-sky-400 tabular-nums mt-2">
            {enRouteCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.delCompletedCount}
          </p>
          <p className="font-display text-3xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-2">
            {deliveredCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.delActiveRiders}
          </p>
          <p className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2">
            {ridersInUse.length}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800/80">
          {(
            [
              { id: 'ALL', label: t.filterAll },
              { id: 'SCHEDULED', label: t.delStatusScheduled },
              { id: 'EN_ROUTE', label: t.delStatusEnRoute },
              { id: 'DELIVERED', label: t.delStatusDelivered },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={riderFilter}
            onChange={(e) => setRiderFilter(e.target.value)}
            aria-label={t.assignedRiderLabel}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="ALL">{t.delFilterAllRiders}</option>
            {ridersInUse.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenScanModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap"
          >
            <ScanLine className="h-3.5 w-3.5" />
            <span>{t.scanTicketBtn}</span>
          </button>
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
                  {t.colAddress}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colRider}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colDeliveryTime}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colStatus}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.colDispatch}
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                  {t.editScheduleBtn}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t.noScheduledDeliveries}
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="text-sm font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                        {orderNumber(o)}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {t.bagCountShort(o.bagCount)}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-800 dark:text-slate-200">
                      <div className="font-medium">{o.customerName}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {o.contact}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-700 dark:text-slate-300 max-w-xs">
                      <div className="flex items-start gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{o.address}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {o.rider}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {formatDeliveryTime(o.deliveryTime)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel state={o.state} processingStep={o.processingStep} t={t} />
                    </td>
                    <td className="py-3 px-4">{dispatchBadge(o.dispatchStatus)}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSendDeliveryUpdate(o)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                        >
                          <Bell className="h-3 w-3 text-sky-600 dark:text-sky-400" />
                          <span>{t.sendDeliveryUpdateBtn}</span>
                        </button>
                        {o.dispatchStatus !== 'DELIVERED' && (
                          <button
                            type="button"
                            onClick={() => onEditSchedule(o)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>{t.editScheduleBtn}</span>
                          </button>
                        )}
                        {o.dispatchStatus === 'SCHEDULED' && o.state !== 'PICKED_UP' && (
                          <button
                            type="button"
                            onClick={() => onDispatchRider(o)}
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap"
                          >
                            <Bike className="h-3 w-3" />
                            <span>{t.dispatchRiderBtn}</span>
                          </button>
                        )}
                        {o.dispatchStatus !== 'DELIVERED' && o.state !== 'PICKED_UP' && (
                          <button
                            type="button"
                            onClick={() => {
                              if (o.state !== 'READY') {
                                onNotify(
                                  t.errOnlyReadyDeliver(
                                    orderDisplayStatus(o.state, t, o.processingStep)
                                  ),
                                  true
                                );
                                return;
                              }
                              onMarkDelivered(o);
                            }}
                            className="rounded-lg bg-cyan-400 px-2.5 py-1.5 text-xs font-bold text-cyan-950 hover:bg-cyan-300 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 cursor-pointer whitespace-nowrap"
                          >
                            {t.completeDeliveryBtn}
                          </button>
                        )}
                      </div>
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
