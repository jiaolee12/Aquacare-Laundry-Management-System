import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  MapPin,
  Phone,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Tag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import {
  CustomerProfile,
  Order,
  PAY_METHODS,
  PayMethodId,
  ShopEngine,
  User,
  buildReceiptText,
  formatDateTime,
  formatDeliveryTime,
  orderBalanceDue,
  orderDisplayStatus,
  orderNumber,
  payMethodLabel,
  peso,
  serviceLabel,
} from '../engine/shopEngine';
import { apiFetch } from '../engine/apiClient';
import { AquaLogo } from './AquaLogo';
import { BagTagCard, ClaimTicketCodeStrip } from './BarcodeTags';
import { StatusLabel } from './Controls';

interface PaymentModalProps {
  order: Order;
  title: string;
  allowLater: boolean;
  requireFullPayment?: boolean;
  t: Translations;
  onConfirm: (method: PayMethodId, amountPaid: number, message: string) => void;
  onClose: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  order,
  title,
  allowLater,
  requireFullPayment = false,
  t,
  onConfirm,
  onClose,
}) => {
  const due = orderBalanceDue(order);
  const [payMode, setPayMode] = useState<'FULL' | 'DEPOSIT'>('FULL');
  const [depositInput, setDepositInput] = useState<string>(() =>
    (Math.round(due * 50) / 100).toFixed(2)
  );
  const [method, setMethod] = useState<PayMethodId>('CASH');
  const [tendered, setTendered] = useState('');
  const [error, setError] = useState('');

  const parsedDeposit = Number(depositInput.replace(/,/g, '').trim());
  const isDepositMode = !requireFullPayment && payMode === 'DEPOSIT';
  const effectiveAmount = isDepositMode ? parsedDeposit : due;
  const validEffective =
    !Number.isNaN(effectiveAmount) && effectiveAmount > 0 && effectiveAmount <= due + 0.001;
  const clampedApplied = validEffective
    ? Math.min(due, Math.round(effectiveAmount * 100) / 100)
    : 0;
  const remainingAfter = validEffective
    ? Math.max(0, Math.round((due - clampedApplied) * 100) / 100)
    : due;

  const parsedCash = Number(tendered.replace(/,/g, '').trim());
  const validCash = method === 'CASH' && tendered.trim() !== '' && !Number.isNaN(parsedCash);
  const liveChange =
    validCash && validEffective && parsedCash >= clampedApplied
      ? parsedCash - clampedApplied
      : null;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validEffective || clampedApplied <= 0) {
      setError(t.errInvalidDepositAmount(peso(due)));
      return;
    }
    const remStr = remainingAfter > 0.009 ? peso(remainingAfter) : undefined;
    const paidStr = peso(clampedApplied);

    if (method === 'CASH') {
      if (tendered.trim() === '' || Number.isNaN(parsedCash)) {
        setError(t.errEnterCash);
        return;
      }
      if (parsedCash + 0.001 < clampedApplied) {
        setError(t.errInsufficientCash(peso(clampedApplied)));
        return;
      }
      const changeStr = peso(Math.max(0, parsedCash - clampedApplied));
      onConfirm(
        method,
        clampedApplied,
        t.paymentReceivedMsg(payMethodLabel(method, t), changeStr, paidStr, remStr)
      );
      return;
    }
    onConfirm(
      method,
      clampedApplied,
      t.paymentReceivedMsg(payMethodLabel(method, t), undefined, paidStr, remStr)
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {orderNumber(order)} · {order.customerName}
            </p>
            <h2
              id="payment-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 mb-4 dark:border-slate-800 dark:bg-slate-950/70">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {order.amountPaid > 0 ? t.balanceDueLabel : t.amountDue}
            </p>
            {order.amountPaid > 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {t.colTotal}: {peso(order.total)} · {t.alreadyPaidLabel}:{' '}
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {peso(order.amountPaid)}
                </span>
              </p>
            )}
          </div>
          <p className="font-display text-3xl font-extrabold text-sky-600 dark:text-sky-400 tabular-nums mt-0.5">
            {peso(due)}
          </p>
        </div>

        <form onSubmit={handleConfirm} className="space-y-4">
          {!requireFullPayment && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPayMode('FULL');
                    setError('');
                  }}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    payMode === 'FULL'
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {t.payModeFullBtn} ({peso(due)})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPayMode('DEPOSIT');
                    setError('');
                  }}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    payMode === 'DEPOSIT'
                      ? 'border-amber-600 bg-amber-50 text-amber-800 dark:border-amber-400 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {t.payModeDepositBtn}
                </button>
              </div>

              {payMode === 'DEPOSIT' && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 space-y-2 dark:border-amber-900/60 dark:bg-amber-950/30">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="deposit-amount"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t.payDepositAmountLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setDepositInput((Math.round(due * 50) / 100).toFixed(2));
                        setError('');
                      }}
                      className="rounded-md border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-300 cursor-pointer"
                    >
                      {t.payHalfBtn}
                    </button>
                  </div>
                  <input
                    id="deposit-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={due}
                    value={depositInput}
                    onChange={(e) => {
                      setDepositInput(e.target.value);
                      setError('');
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  {validEffective && (
                    <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                      {t.remainingAfterPayLabel}: {peso(remainingAfter)}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <div>
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              {t.paymentMethodLabel}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {PAY_METHODS.map((pm) => {
                const active = method === pm;
                return (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => {
                      setMethod(pm);
                      setError('');
                    }}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {payMethodLabel(pm, t)}
                  </button>
                );
              })}
            </div>
          </div>

          {method === 'CASH' && (
            <div className="space-y-2">
              <label
                htmlFor="cash-tendered"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                {t.cashReceivedLabel}
              </label>
              <input
                id="cash-tendered"
                type="number"
                step="0.01"
                min="0"
                autoFocus
                value={tendered}
                onChange={(e) => {
                  setTendered(e.target.value);
                  setError('');
                }}
                placeholder={(validEffective ? clampedApplied : due).toFixed(2)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              {liveChange !== null && (
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {t.changeLabel}: {peso(liveChange)}
                </p>
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
            >
              {allowLater ? t.payAtPickupBtn : t.cancelBtn}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap tabular-nums"
            >
              {t.confirmPaymentBtn}
              {validEffective ? ` (${peso(clampedApplied)})` : ''}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ReceiptModalProps {
  order: Order;
  initialTab?: 'receipt' | 'tags';
  t: Translations;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  order,
  initialTab = 'receipt',
  t,
  onClose,
}) => {
  const [tab, setTab] = useState<'receipt' | 'tags'>(initialTab);
  const text = buildReceiptText(order, t);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, order.id]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3 mb-4 no-print">
          <h2 id="receipt-modal-title" className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            {t.receiptModalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="inline-flex w-full items-center gap-1 rounded-xl bg-slate-100 p-1 mb-4 dark:bg-slate-800 no-print">
          <button
            type="button"
            onClick={() => setTab('receipt')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'receipt'
                ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100'
            }`}
          >
            <QrCode className="h-3.5 w-3.5" />
            <span>{t.receiptTabReceipt}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('tags')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'tags'
                ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100'
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            <span>
              {t.receiptTabBagTags} ({order.bagCount})
            </span>
          </button>
        </div>

        {tab === 'receipt' ? (
          <div className="space-y-3">
            <div className="flex justify-center">
              <AquaLogo size={56} />
            </div>

            <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 whitespace-pre-wrap dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
              {text}
            </pre>

            <ClaimTicketCodeStrip order={order} t={t} />
          </div>
        ) : (
          <div className="space-y-3">
            <ClaimTicketCodeStrip order={order} t={t} />
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">{t.bagTagTitle}</span>
              <span className="font-mono tabular-nums">{orderNumber(order)}</span>
            </div>
            <div className="space-y-2.5">
              {order.bagTags.map((tagCode, idx) => (
                <BagTagCard
                  key={tagCode}
                  order={order}
                  bagNumber={idx + 1}
                  tagCode={tagCode}
                  t={t}
                />
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 mt-5 no-print">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            {t.closeBtn}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>{t.printBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface ConfirmModalProps {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label={cancelLabel}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{body}</p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700 cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

interface DeliveryScheduleModalProps {
  order: Order;
  t: Translations;
  defaultTime: string;
  riders: readonly string[];
  onSave: (params: { address: string; rider: string; deliveryTime: string }) => void;
  onClose: () => void;
}

export const DeliveryScheduleModal: React.FC<DeliveryScheduleModalProps> = ({
  order,
  t,
  defaultTime,
  riders,
  onSave,
  onClose,
}) => {
  const isPresetRider = riders.includes(order.rider);
  const [address, setAddress] = useState(order.address || '');
  const [riderChoice, setRiderChoice] = useState(
    order.rider ? (isPresetRider ? order.rider : '__CUSTOM__') : riders[0]
  );
  const [customRider, setCustomRider] = useState(order.rider && !isPresetRider ? order.rider : '');
  const [deliveryTime, setDeliveryTime] = useState(order.deliveryTime || defaultTime);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalRider = riderChoice === '__CUSTOM__' ? customRider.trim() : riderChoice;
    if (!address.trim() || !finalRider || !deliveryTime.trim()) {
      setError(t.errMissingDeliveryDetails);
      return;
    }
    onSave({
      address: address.trim(),
      rider: finalRider,
      deliveryTime,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delivery-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {orderNumber(order)} · {order.customerName}
            </p>
            <h2
              id="delivery-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5"
            >
              {t.delModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="modal-address"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              {t.customerAddressLabel}
            </label>
            <textarea
              id="modal-address"
              rows={2}
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                setError('');
              }}
              placeholder={t.customerAddressPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="modal-rider"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              {t.assignedRiderLabel}
            </label>
            <select
              id="modal-rider"
              value={riderChoice}
              onChange={(e) => {
                setRiderChoice(e.target.value);
                setError('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {riders.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
              <option value="__CUSTOM__">{t.customRiderOption}</option>
            </select>
          </div>

          {riderChoice === '__CUSTOM__' && (
            <div>
              <input
                type="text"
                value={customRider}
                onChange={(e) => {
                  setCustomRider(e.target.value);
                  setError('');
                }}
                placeholder={t.customRiderPlaceholder}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="modal-delivery-time"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              {t.deliveryTimeLabel}
            </label>
            <input
              id="modal-delivery-time"
              type="datetime-local"
              value={deliveryTime}
              onChange={(e) => {
                setDeliveryTime(e.target.value);
                setError('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              {t.cancelBtn}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer"
            >
              {t.delModalSave}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

interface ScanTicketModalProps {
  shop: ShopEngine;
  t: Translations;
  onDeliverOrder: (order: Order, verifiedPickup?: boolean) => void;
  onViewReceipt: (order: Order) => void;
  onClose: () => void;
}

export const ScanTicketModal: React.FC<ScanTicketModalProps> = ({
  shop,
  t,
  onDeliverOrder,
  onViewReceipt,
  onClose,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [matched, setMatched] = useState<{
    order: Order;
    scannedBagIndex: number | null;
    rawCode: string;
  } | null>(null);
  const [pickupVerified, setPickupVerified] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNotice, setCameraNotice] = useState('');

  const inputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    inputRef.current?.focus();
    return () => {
      stopCamera();
    };
  }, []);

  const verifyCode = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const hit = shop.findOrderByScanCode(trimmed);
    if (!hit) {
      setMatched(null);
      setPickupVerified(false);
      setVerifyError('');
      setErrorMsg(t.scanErrNotFound(trimmed));
      return;
    }
    setErrorMsg('');
    setPickupVerified(false);
    setVerifyError('');
    setMatched({
      order: hit.order,
      scannedBagIndex: hit.scannedBagIndex,
      rawCode: trimmed.toUpperCase(),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    verifyCode(codeInput);
  };

  const startCamera = async () => {
    setCameraNotice('');
    const DetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
      }
    ).BarcodeDetector;

    if (!DetectorCtor || !navigator.mediaDevices?.getUserMedia) {
      setCameraNotice(t.scanCameraUnsupported);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      const detector = new DetectorCtor({
        formats: ['qr_code', 'code_39', 'code_128'],
      });

      const scanFrame = async () => {
        if (!streamRef.current) return;
        const vid = videoRef.current;
        if (vid && vid.readyState >= 2) {
          try {
            const results = await detector.detect(vid);
            const first = results.find((r) => r.rawValue);
            if (first?.rawValue) {
              const detectedCode = first.rawValue.trim();
              setCodeInput(detectedCode);
              verifyCode(detectedCode);
              stopCamera();
              return;
            }
          } catch {
            // continue scanning next animation frame
          }
        }
        rafRef.current = window.requestAnimationFrame(() => {
          void scanFrame();
        });
      };

      window.setTimeout(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          void videoRef.current.play().catch(() => {});
          rafRef.current = window.requestAnimationFrame(() => {
            void scanFrame();
          });
        }
      }, 50);
    } catch {
      stopCamera();
      setCameraNotice(t.scanCameraDenied);
    }
  };

  const quickOrders = [...shop.orders]
    .filter((o) => o.state !== 'VOID')
    .sort((a, b) => {
      const rank = (s: Order['state']) =>
        s === 'READY' ? 0 : s === 'RUNNING' || s === 'QUEUED' ? 1 : 2;
      return rank(a.state) - rank(b.state) || b.id - a.id;
    })
    .slice(0, 6);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scan-modal-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
              <ScanLine className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="scan-modal-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
              >
                {t.scanModalTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.scanModalSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label={t.closeBtn}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <input
              ref={inputRef}
              type="text"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value);
                setErrorMsg('');
              }}
              placeholder={t.scanInputPlaceholder}
              className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono uppercase text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <button
              type="submit"
              className="rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.scanLookupBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                if (cameraActive) {
                  stopCamera();
                } else {
                  void startCamera();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>{cameraActive ? t.scanCameraStop : t.scanCameraStart}</span>
            </button>
          </div>

          {cameraActive && (
            <div className="overflow-hidden rounded-xl border border-sky-300 bg-slate-950 dark:border-sky-700">
              <video ref={videoRef} className="w-full max-h-56 object-cover" muted playsInline />
            </div>
          )}

          {cameraNotice && (
            <p className="text-xs text-amber-700 dark:text-amber-400">{cameraNotice}</p>
          )}

          {errorMsg && (
            <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {errorMsg}
            </p>
          )}
        </form>

        {matched && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-950/70">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                  {t.scanMatchedTitle}
                </p>
                <p className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                  {orderNumber(matched.order)} · {matched.order.customerName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {matched.order.contact} · {serviceLabel(matched.order.serviceId, t)} ·{' '}
                  {t.bagCountShort(matched.order.bagCount)}
                </p>
              </div>
              <StatusLabel
                state={matched.order.state}
                processingStep={matched.order.processingStep}
                t={t}
              />
            </div>

            {matched.scannedBagIndex !== null && (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-800 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300">
                <Tag className="h-3.5 w-3.5" />
                <span>
                  {t.scanBagMatchedBadge(
                    matched.scannedBagIndex,
                    matched.order.bagCount,
                    matched.rawCode
                  )}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-t border-slate-200 pt-2.5 dark:border-slate-800">
              <div className="space-y-0.5">
                <p className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {t.receiptTotal}: {peso(matched.order.total)}
                </p>
                <p
                  className={`tabular-nums ${
                    matched.order.paid
                      ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                      : matched.order.amountPaid > 0
                      ? 'font-semibold text-amber-700 dark:text-amber-400'
                      : 'font-semibold text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {matched.order.paid && matched.order.payMethod
                    ? t.receiptPaidVia(payMethodLabel(matched.order.payMethod, t))
                    : matched.order.amountPaid > 0
                    ? t.receiptPartialPaid(
                        peso(matched.order.amountPaid),
                        peso(orderBalanceDue(matched.order))
                      )
                    : t.receiptUnpaidPickup}
                </p>
              </div>

              {matched.order.fulfillment === 'PICKUP_DELIVERY' && (
                <div className="text-right text-slate-600 dark:text-slate-300">
                  <p className="font-medium">{matched.order.rider}</p>
                  <p className="tabular-nums">{formatDeliveryTime(matched.order.deliveryTime)}</p>
                </div>
              )}
            </div>

            {matched.order.state === 'READY' && (
              <div className="space-y-3 pt-1">
                <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-3 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pickupVerified}
                    onChange={(e) => {
                      setPickupVerified(e.target.checked);
                      if (e.target.checked) setVerifyError('');
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                  />
                  <span>
                    {t.scanVerifyChecklistLabel(
                      matched.order.customerName,
                      matched.order.bagCount
                    )}
                  </span>
                </label>

                {verifyError && (
                  <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {verifyError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      onViewReceipt(matched.order);
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                  >
                    {t.scanViewReceiptBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!pickupVerified) {
                        setVerifyError(t.scanVerifyErrCheck);
                        return;
                      }
                      stopCamera();
                      onDeliverOrder(matched.order, true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-cyan-950 hover:bg-cyan-300 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      {matched.order.paid ? t.scanCompletePickupBtn : t.scanCollectAndDeliverBtn}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {matched.order.state === 'PICKED_UP' && (
              <div className="flex items-center justify-between gap-2 pt-1">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.scanAlreadyDelivered}</span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    onViewReceipt(matched.order);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                >
                  {t.scanViewReceiptBtn}
                </button>
              </div>
            )}

            {matched.order.state === 'VOID' && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{t.scanOrderVoided}</span>
              </p>
            )}

            {(matched.order.state === 'QUEUED' || matched.order.state === 'RUNNING') && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {t.scanNotReadyWarning(
                      orderDisplayStatus(matched.order.state, t, matched.order.processingStep)
                    )}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    onViewReceipt(matched.order);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                >
                  {t.scanViewReceiptBtn}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
            {t.scanQuickTestLabel}
          </p>
          {quickOrders.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.scanNoActiveOrders}</p>
          ) : (
            <div className="space-y-2">
              {quickOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {orderNumber(o)}
                    </span>
                    <span className="mx-1.5 text-slate-400">·</span>
                    <span className="text-slate-700 dark:text-slate-300">{o.customerName}</span>
                    <span className="ml-2 text-slate-500 dark:text-slate-400">
                      ({orderDisplayStatus(o.state, t, o.processingStep)})
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const ticket = orderNumber(o);
                        setCodeInput(ticket);
                        verifyCode(ticket);
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      {orderNumber(o)}
                    </button>
                    {o.bagTags.map((tagCode, idx) => (
                      <button
                        key={tagCode}
                        type="button"
                        onClick={() => {
                          setCodeInput(tagCode);
                          verifyCode(tagCode);
                        }}
                        className="rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 font-mono text-[11px] font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60 cursor-pointer"
                      >
                        B{idx + 1}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ======================================================================
//  CHANGE PASSWORD MODAL
// ======================================================================
interface ChangePasswordModalProps {
  token: string;
  user: User;
  t: Translations;
  onSuccess: (newToken: string, updatedUser: User) => void;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  token,
  user,
  t,
  onSuccess,
  onClose,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!currentPassword) {
      setError(t.changePwErrWrongCurrent);
      return;
    }
    if (newPassword.length < 6) {
      setError(t.setupErrPasswordMin);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t.setupErrPasswordMismatch);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await apiFetch('api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const data = (await res.json()) as { token?: string; user?: User; error?: string };
      if (!res.ok || !data.token || !data.user) {
        if (data.error === 'INVALID_CURRENT_PASSWORD') setError(t.changePwErrWrongCurrent);
        else if (data.error === 'INVALID_PASSWORD_LENGTH') setError(t.setupErrPasswordMin);
        else if (data.error === 'ENV_ADMIN_PASSWORD_MANAGED') setError(t.usersErrEnvLocked);
        else setError(t.errServerError);
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onSuccess(data.token, data.user);
    } catch {
      setError(t.errServerError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-pw-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                @{user.username}
              </p>
              <h2
                id="change-pw-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
              >
                {t.changePwTitle}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="cpw-current"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              {t.changePwCurrentLabel}
            </label>
            <input
              id="cpw-current"
              type="password"
              autoFocus
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                setError('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="cpw-new"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              {t.changePwNewLabel}
            </label>
            <input
              id="cpw-new"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                setError('');
              }}
              placeholder={t.usersPasswordMinHint}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="cpw-confirm"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              {t.changePwConfirmLabel}
            </label>
            <input
              id="cpw-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setError('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              {t.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t.changePwSaveBtn}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ======================================================================
//  OWNER RECOVERY CODE MODAL (Admin Only)
// ======================================================================
interface OwnerRecoveryModalProps {
  token: string;
  user: User;
  recoveryConfigured: boolean;
  t: Translations;
  onSaved: () => void;
  onClose: () => void;
}

function generateOwnerRecoveryKey(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const p1 = Array.from(bytes.slice(0, 4), (b) => alphabet[b % alphabet.length]).join('');
  const p2 = Array.from(bytes.slice(4, 8), (b) => alphabet[b % alphabet.length]).join('');
  return `AQUA-${p1}-${p2}`;
}

export const OwnerRecoveryModal: React.FC<OwnerRecoveryModalProps> = ({
  token,
  user,
  recoveryConfigured,
  t,
  onSaved,
  onClose,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState(() => generateOwnerRecoveryKey());
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleCopy = async () => {
    if (!recoveryCode.trim()) return;
    try {
      await navigator.clipboard.writeText(recoveryCode.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!currentPassword) {
      setError(t.changePwErrWrongCurrent);
      return;
    }
    if (recoveryCode.trim().length < 6) {
      setError(t.setupErrRecoveryMin);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await apiFetch('api/auth/recovery-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          recoveryCode: recoveryCode.trim(),
        }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        if (data?.error === 'INVALID_CURRENT_PASSWORD') setError(t.changePwErrWrongCurrent);
        else if (data?.error === 'INVALID_RECOVERY_CODE_LENGTH') setError(t.setupErrRecoveryMin);
        else setError(t.errServerError);
        return;
      }
      setCurrentPassword('');
      onSaved();
    } catch {
      setError(t.errServerError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-recovery-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                @{user.username}
              </p>
              <h2
                id="owner-recovery-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
              >
                {t.manageRecoveryTitle}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 mb-3">
          {t.manageRecoveryDesc}
        </p>

        <div
          className={`mb-4 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
            recoveryConfigured
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300'
              : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300'
          }`}
        >
          {recoveryConfigured ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5" />
          )}
          <span>{recoveryConfigured ? t.manageRecoveryConfigured : t.manageRecoveryMissing}</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="rec-current-pw"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              {t.manageRecoveryCurrentPwLabel}
            </label>
            <input
              id="rec-current-pw"
              type="password"
              autoFocus
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                setError('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 space-y-2 dark:border-sky-900/60 dark:bg-sky-950/30">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="rec-new-code"
                className="text-xs font-bold text-sky-900 dark:text-sky-200"
              >
                {t.manageRecoveryNewCodeLabel}
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setRecoveryCode(generateOwnerRecoveryKey());
                    setCopied(false);
                    setError('');
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-white px-2 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-50 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-300 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{t.setupGenerateBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-white px-2 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-50 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-300 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      <span>{t.setupCopiedBtn}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>{t.setupCopyBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <input
              id="rec-new-code"
              type="text"
              value={recoveryCode}
              onChange={(e) => {
                setRecoveryCode(e.target.value);
                setCopied(false);
                setError('');
              }}
              placeholder={t.setupRecoveryPlaceholder}
              className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 font-mono text-sm font-semibold text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-sky-800 dark:bg-slate-950 dark:text-slate-100"
            />
            <p className="text-[11px] leading-relaxed text-sky-800/90 dark:text-sky-300/90">
              {t.setupRecoveryHint}
            </p>
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              {t.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t.manageRecoverySaveBtn}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ======================================================================
//  ADD CUSTOMER MODAL
// ======================================================================
interface AddCustomerModalProps {
  t: Translations;
  onSave: (params: { name: string; contact: string; address: string; notes: string }) => boolean;
  onClose: () => void;
}

export const AddCustomerModal: React.FC<AddCustomerModalProps> = ({ t, onSave, onClose }) => {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanContact = contact.trim();
    if (!cleanName || !cleanContact) {
      setError(t.errMissingNameContact);
      return;
    }
    if (cleanContact.replace(/\D/g, '').length < 7) {
      setError(t.errShortContact);
      return;
    }
    const ok = onSave({
      name: cleanName,
      contact: cleanContact,
      address: address.trim(),
      notes: notes.trim(),
    });
    if (!ok) {
      setError(t.errCustomerExists);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-customer-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
              <UserIcon className="h-4 w-4" />
            </div>
            <h2
              id="add-customer-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              {t.addCustomerTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="add-cust-name"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              {t.customerName}
            </label>
            <input
              id="add-cust-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder={t.customerNamePlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="add-cust-contact"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              {t.contactNumber}
            </label>
            <input
              id="add-cust-contact"
              type="text"
              value={contact}
              onChange={(e) => {
                setContact(e.target.value);
                setError('');
              }}
              placeholder={t.contactPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="add-cust-address"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              {t.customerAddressOptLabel}
            </label>
            <input
              id="add-cust-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t.customerAddressPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="add-cust-notes"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              {t.customerNotesOptLabel}
            </label>
            <textarea
              id="add-cust-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.customerNotesPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              {t.cancelBtn}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.saveCustomerBtn}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ======================================================================
//  CUSTOMER INFO MODAL
// ======================================================================
interface CustomerInfoModalProps {
  profile: CustomerProfile;
  t: Translations;
  onStartNewOrder: (profile: CustomerProfile) => void;
  onViewOrderReceipt: (order: Order) => void;
  onClose: () => void;
}

export const CustomerInfoModal: React.FC<CustomerInfoModalProps> = ({
  profile,
  t,
  onStartNewOrder,
  onViewOrderReceipt,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cust-info-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-600 font-display text-sm font-bold text-white dark:bg-sky-500 dark:text-slate-950">
              {profile.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                {t.customerInfoTitle}
              </p>
              <h2
                id="cust-info-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
              >
                {profile.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs dark:border-slate-800 dark:bg-slate-950/70">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 tabular-nums">
            <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>{profile.contact}</span>
          </div>
          {profile.address && (
            <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
              <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>{profile.address}</span>
            </div>
          )}
          {profile.notes && (
            <p className="text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-800">
              {profile.notes}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3 my-4">
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{t.colOrders}</p>
            <p className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              {profile.ordersCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t.colTotalSpent}
            </p>
            <p className="font-display text-xl font-bold text-sky-600 dark:text-sky-400 tabular-nums mt-1">
              {peso(profile.totalSpent)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t.colLastOrder}
            </p>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums mt-1.5">
              {profile.lastOrder ? formatDateTime(profile.lastOrder) : '-'}
            </p>
          </div>
        </div>

        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
          {t.customerOrdersHeading}
        </h3>

        {profile.orders.length === 0 ? (
          <p className="rounded-xl border border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {t.customerNoOrdersYet}
          </p>
        ) : (
          <div className="rounded-xl border border-slate-200 overflow-hidden dark:border-slate-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                  <th className="py-2 px-3 font-semibold text-slate-500 dark:text-slate-400">
                    {t.colOrder}
                  </th>
                  <th className="py-2 px-3 font-semibold text-slate-500 dark:text-slate-400">
                    {t.colService}
                  </th>
                  <th className="py-2 px-3 font-semibold text-slate-500 dark:text-slate-400 text-right">
                    {t.colTotal}
                  </th>
                  <th className="py-2 px-3 font-semibold text-slate-500 dark:text-slate-400">
                    {t.colStatus}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {profile.orders.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => onViewOrderReceipt(o)}
                    className="hover:bg-sky-50/60 dark:hover:bg-slate-800/50 cursor-pointer"
                  >
                    <td className="py-2 px-3 font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                      {orderNumber(o)}
                    </td>
                    <td className="py-2 px-3 text-slate-700 dark:text-slate-300">
                      {serviceLabel(o.serviceId, t)}
                    </td>
                    <td className="py-2 px-3 text-right font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                      {peso(o.total)}
                    </td>
                    <td className="py-2 px-3">
                      <StatusLabel state={o.state} processingStep={o.processingStep} t={t} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 mt-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            {t.closeBtn}
          </button>
          <button
            type="button"
            onClick={() => onStartNewOrder(profile)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t.customerNewOrderBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
