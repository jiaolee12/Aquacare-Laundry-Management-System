import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock,
  Copy,
  MessageSquare,
  Phone,
  Radio,
  Send,
  Smartphone,
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import {
  NotificationRecord,
  NotificationType,
  Order,
  ShopEngine,
  SmsProvider,
  buildPhoneSmsHref,
  formatDateTime,
  formatDeliveryTime,
  normalizeDisplayPhone,
  orderBalanceDue,
  orderNumber,
  peso,
} from '../engine/shopEngine';

export interface SmsGatewayStatus {
  configured: boolean;
  provider: SmsProvider;
  senderLabel: string;
}

interface NotificationsPageProps {
  shop: ShopEngine;
  tickVersion: number;
  preselectedOrderId?: number | null;
  preselectedType?: NotificationType;
  t: Translations;
  smsStatus: SmsGatewayStatus;
  history: NotificationRecord[];
  autoSmsOnReady: boolean;
  onToggleAutoSmsOnReady: (next: boolean) => void;
  onDispatchSms: (params: {
    order: Order;
    type: NotificationType;
    message: string;
    mode: 'GATEWAY' | 'PHONE_SMS' | 'LOG_ONLY';
  }) => Promise<{ ok: boolean; error?: string }>;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({
  shop,
  preselectedOrderId = null,
  preselectedType,
  t,
  smsStatus,
  history,
  autoSmsOnReady,
  onToggleAutoSmsOnReady,
  onDispatchSms,
  onNotify,
}) => {
  const activeOrders = shop.newestFirst().filter((o) => o.state !== 'VOID');
  const readyOrders = shop.orders.filter((o) => o.state === 'READY');

  const [selectedOrderId, setSelectedOrderId] = useState<number>(() => {
    if (preselectedOrderId && activeOrders.some((o) => o.id === preselectedOrderId)) {
      return preselectedOrderId;
    }
    return activeOrders[0]?.id ?? 0;
  });

  const [notifType, setNotifType] = useState<NotificationType>(
    preselectedType || 'READY_FOR_PICKUP'
  );
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendingReminderId, setSendingReminderId] = useState<number | null>(null);

  const formatOrderAmountForSms = (order: Order): string => {
    if (!order.paid && order.amountPaid > 0) {
      return `${peso(order.total)} (${t.balanceDueInline(peso(orderBalanceDue(order)))})`;
    }
    return peso(order.total);
  };

  const buildTemplate = (order: Order | undefined, type: NotificationType): string => {
    if (!order) return '';
    if (type === 'READY_FOR_PICKUP') {
      return t.notifTemplateReady(
        orderNumber(order),
        order.customerName,
        formatOrderAmountForSms(order),
        order.paid
      );
    }
    if (type === 'PICKUP_REMINDER') {
      return t.notifTemplateReminder(
        orderNumber(order),
        order.customerName,
        formatOrderAmountForSms(order),
        order.paid
      );
    }
    return t.notifTemplateDelivery(
      orderNumber(order),
      order.customerName,
      order.rider || '-',
      formatDeliveryTime(order.deliveryTime),
      order.address || '-'
    );
  };

  useEffect(() => {
    if (preselectedOrderId && activeOrders.some((o) => o.id === preselectedOrderId)) {
      setSelectedOrderId(preselectedOrderId);
    } else if (activeOrders.length > 0 && !activeOrders.some((o) => o.id === selectedOrderId)) {
      setSelectedOrderId(activeOrders[0].id);
    }
    if (preselectedType) {
      setNotifType(preselectedType);
    }
  }, [preselectedOrderId, preselectedType, shop.orders.length]);

  const selectedOrder = activeOrders.find((o) => o.id === selectedOrderId) || activeOrders[0];

  useEffect(() => {
    setMessage(buildTemplate(selectedOrder, notifType));
  }, [selectedOrder?.id, notifType, t]);

  const charCount = message.trim().length;
  const smsSegments = Math.max(1, Math.ceil(charCount / 160));
  const formattedPhone = selectedOrder
    ? normalizeDisplayPhone(selectedOrder.contact) || selectedOrder.contact
    : '';
  const phoneSmsHref =
    selectedOrder && message.trim()
      ? buildPhoneSmsHref(selectedOrder.contact, message.trim())
      : null;

  const handleCopy = async () => {
    if (!message.trim()) return;
    try {
      await navigator.clipboard.writeText(message);
      onNotify(t.notifCopiedMsg);
    } catch {
      onNotify(t.notifCopiedMsg);
    }
  };

  const handleSendMode = async (mode: 'GATEWAY' | 'PHONE_SMS' | 'LOG_ONLY') => {
    if (!selectedOrder) {
      onNotify(t.errSelectOrderFirst, true);
      return;
    }
    const cleanMessage = message.trim();
    if (!cleanMessage) return;

    if (!normalizeDisplayPhone(selectedOrder.contact)) {
      onNotify(t.smsInvalidPhoneErr, true);
      return;
    }

    if (mode === 'PHONE_SMS') {
      const href = buildPhoneSmsHref(selectedOrder.contact, cleanMessage);
      if (!href) {
        onNotify(t.smsInvalidPhoneErr, true);
        return;
      }
      const link = document.createElement('a');
      link.href = href;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }

    setSending(true);
    try {
      const res = await onDispatchSms({
        order: selectedOrder,
        type: notifType,
        message: cleanMessage,
        mode,
      });
      if (mode === 'GATEWAY') {
        if (res.ok) {
          onNotify(t.smsSentRealSuccess(formattedPhone, smsStatus.provider.toUpperCase()));
        } else {
          onNotify(t.smsFailedErr(res.error || 'Gateway error'), true);
        }
      } else if (mode === 'PHONE_SMS') {
        onNotify(t.smsPhoneOpenedMsg(formattedPhone));
      } else {
        onNotify(t.notifSentSuccess(orderNumber(selectedOrder), selectedOrder.customerName));
      }
    } finally {
      setSending(false);
    }
  };

  const handleQuickReminder = async (order: Order) => {
    const reminderText = t.notifTemplateReminder(
      orderNumber(order),
      order.customerName,
      formatOrderAmountForSms(order),
      order.paid
    );
    const phone = normalizeDisplayPhone(order.contact);
    if (!phone) {
      onNotify(t.smsInvalidPhoneErr, true);
      return;
    }

    setSelectedOrderId(order.id);
    setNotifType('PICKUP_REMINDER');
    setMessage(reminderText);

    if (smsStatus.configured) {
      setSendingReminderId(order.id);
      try {
        const res = await onDispatchSms({
          order,
          type: 'PICKUP_REMINDER',
          message: reminderText,
          mode: 'GATEWAY',
        });
        if (res.ok) {
          onNotify(t.smsSentRealSuccess(phone, smsStatus.provider.toUpperCase()));
        } else {
          onNotify(t.smsFailedErr(res.error || 'Gateway error'), true);
        }
      } finally {
        setSendingReminderId(null);
      }
      return;
    }

    const href = buildPhoneSmsHref(order.contact, reminderText);
    if (href) {
      const link = document.createElement('a');
      link.href = href;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      await onDispatchSms({
        order,
        type: 'PICKUP_REMINDER',
        message: reminderText,
        mode: 'PHONE_SMS',
      });
      onNotify(t.smsPhoneOpenedMsg(phone));
    }
  };

  const getReminderCountForOrder = (ordNo: string): number =>
    history.filter(
      (rec) =>
        rec.orderNo === ordNo &&
        (rec.type === 'PICKUP_REMINDER' || rec.type === 'READY_FOR_PICKUP') &&
        rec.status !== 'FAILED'
    ).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            {t.notifHeading}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t.notifSubtitle}</p>
        </div>
      </div>

      {/* SMS Gateway Status & Auto-Ready Toggle (only shown when a server SMS gateway is configured) */}
      {smsStatus.configured && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3 min-w-0">
            <Radio className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
            <div className="min-w-0 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                {t.smsGatewayStatusLabel}:
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
                {t.smsGatewayConnected(smsStatus.provider.toUpperCase(), smsStatus.senderLabel)}
              </span>
            </div>
          </div>

          <label className="flex items-center justify-between sm:justify-end gap-3 cursor-pointer shrink-0">
            <div className="sm:text-right">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {t.smsAutoOnReadyLabel}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.smsAutoOnReadyHint}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoSmsOnReady}
              onClick={() => onToggleAutoSmsOnReady(!autoSmsOnReady)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                autoSmsOnReady
                  ? 'bg-emerald-600 dark:bg-emerald-500'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  autoSmsOnReady ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </label>
        </div>
      )}

      {/* Pending Pick-up Reminders */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                {t.pickupRemindersTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.pickupRemindersSubtitle}
              </p>
            </div>
          </div>
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-amber-100 px-2 text-xs font-bold text-amber-800 tabular-nums dark:bg-amber-950/70 dark:text-amber-300">
            {readyOrders.length}
          </span>
        </div>

        {readyOrders.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            {t.pickupRemindersEmpty}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {readyOrders.map((o) => {
              const ordNo = orderNumber(o);
              const sentCount = getReminderCountForOrder(ordNo);
              const isSendingThis = sendingReminderId === o.id;
              return (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        {ordNo}
                      </span>
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {o.customerName}
                      </span>
                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {normalizeDisplayPhone(o.contact) || o.contact}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                        {peso(o.total)} ·{' '}
                        {o.paid
                          ? t.paidLabel
                          : o.amountPaid > 0
                          ? `${t.partialStatusLabel} (${t.balanceDueInline(peso(orderBalanceDue(o)))})`
                          : t.unpaidLabel}
                      </span>
                      <span className="text-slate-400 dark:text-slate-500">·</span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        {t.pickupRemindersSentCount(sentCount)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSendingThis}
                    onClick={() => void handleQuickReminder(o)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-400 disabled:opacity-50 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>{isSendingThis ? t.smsSendingBtn : t.pickupRemindersSendBtn}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Composer + History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="notif-order-select"
                className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
              >
                {t.notifSelectOrderLabel}
              </label>
              <select
                id="notif-order-select"
                value={selectedOrder?.id ?? ''}
                onChange={(e) => setSelectedOrderId(Number(e.target.value))}
                disabled={activeOrders.length === 0}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {activeOrders.length === 0 ? (
                  <option value="">{t.scanNoActiveOrders}</option>
                ) : (
                  activeOrders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {orderNumber(o)} · {o.customerName} ({o.contact})
                    </option>
                  ))
                )}
              </select>
              {selectedOrder && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  <Phone className="h-3 w-3 text-sky-600 dark:text-sky-400" />
                  <span>{formattedPhone}</span>
                </p>
              )}
            </div>

            <div>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                {t.notifTypeLabel}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-1.5">
                {(
                  [
                    { id: 'READY_FOR_PICKUP', label: t.notifTypeReady },
                    { id: 'PICKUP_REMINDER', label: t.notifTypeReminder },
                    { id: 'DELIVERY_UPDATE', label: t.notifTypeDelivery },
                  ] as const
                ).map((item) => {
                  const active = notifType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setNotifType(item.id)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold text-left transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-300'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="notif-message"
                  className="block text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                  {t.notifMessageLabel}
                </label>
                <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                  {t.smsCharCount(charCount, smsSegments)}
                </span>
              </div>
              <textarea
                id="notif-message"
                rows={4}
                maxLength={640}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="space-y-2 pt-1">
              {smsStatus.configured ? (
                <>
                  <button
                    type="button"
                    disabled={sending || !selectedOrder || !charCount}
                    onClick={() => void handleSendMode('GATEWAY')}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-45 disabled:cursor-not-allowed dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{sending ? t.smsSendingBtn : t.smsSendRealBtn}</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={sending || !selectedOrder || !phoneSmsHref}
                      onClick={() => void handleSendMode('PHONE_SMS')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800 hover:bg-sky-100 disabled:opacity-45 disabled:cursor-not-allowed dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:hover:bg-sky-900/60 cursor-pointer whitespace-nowrap"
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      <span>{t.smsOpenPhoneBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      disabled={!charCount}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>{t.notifCopyBtn}</span>
                    </button>
                    <button
                      type="button"
                      disabled={sending || !selectedOrder || !charCount}
                      onClick={() => void handleSendMode('LOG_ONLY')}
                      className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                    >
                      {t.smsRecordOnlyBtn}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={sending || !selectedOrder || !phoneSmsHref}
                    onClick={() => void handleSendMode('PHONE_SMS')}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-45 disabled:cursor-not-allowed dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>{t.smsOpenPhoneBtn}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      disabled={!charCount}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>{t.notifCopyBtn}</span>
                    </button>
                    <button
                      type="button"
                      disabled={sending || !selectedOrder || !charCount}
                      onClick={() => void handleSendMode('LOG_ONLY')}
                      className="flex-1 inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                    >
                      {t.smsRecordOnlyBtn}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                {t.notifHistoryTitle}
              </h3>
            </div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {history.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.notifColTime}
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.colOrder}
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.colCustomer}
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.notifColType}
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.notifColDeliveryStatus}
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.notifColMessage}
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.notifColSentBy}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {history.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-16 px-4 text-center text-sm text-slate-500 dark:text-slate-400"
                    >
                      {t.notifNoHistory}
                    </td>
                  </tr>
                ) : (
                  history.map((rec) => {
                    const typeLabel =
                      rec.type === 'READY_FOR_PICKUP'
                        ? t.notifTypeReady
                        : rec.type === 'PICKUP_REMINDER'
                        ? t.notifTypeReminder
                        : t.notifTypeDelivery;

                    const typeClass =
                      rec.type === 'READY_FOR_PICKUP'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : rec.type === 'PICKUP_REMINDER'
                        ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300'
                        : 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-300';

                    return (
                      <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {formatDateTime(rec.sentAt)}
                        </td>
                        <td className="py-3 px-4 text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                          {rec.orderNo}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          <div className="font-semibold">{rec.customerName}</div>
                          <div className="text-slate-500 dark:text-slate-400 tabular-nums">
                            {rec.contact}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 font-semibold ${typeClass}`}
                          >
                            {typeLabel}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          {rec.status === 'SENT' ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              <span>{t.notifStatusSent((rec.provider || 'sms').toUpperCase())}</span>
                            </span>
                          ) : rec.status === 'FAILED' ? (
                            <span
                              title={rec.errorReason}
                              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300"
                            >
                              <AlertCircle className="h-3 w-3" />
                              <span>{t.notifStatusFailed}</span>
                            </span>
                          ) : rec.status === 'OPENED_IN_PHONE' ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-semibold text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-300">
                              <Smartphone className="h-3 w-3" />
                              <span>{t.notifStatusPhone}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {t.notifStatusLogged}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 max-w-xs">
                          {rec.message}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {rec.sentBy}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
