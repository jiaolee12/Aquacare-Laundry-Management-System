import React, { useEffect, useState } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import { Translations } from '../i18n/translations';
import {
  AddOnId,
  DRYERS,
  FulfillmentMode,
  IRONING_STATIONS,
  Order,
  RIDERS,
  ServiceId,
  ShopEngine,
  StageId,
  TEMPERATURES,
  TemperatureId,
  WASHERS,
  addOnLabel,
  calculateAddOnsTotal,
  calculateBaseOrderTotal,
  calculateOrderTotal,
  defaultDeliveryDateTime,
  estimateSupplyUsage,
  getAddOnCatalog,
  getServiceCatalog,
  getServiceConfig,
  orderBalanceDue,
  orderNumber,
  peso,
  serviceLabel,
  serviceStageSummary,
  supplyLabel,
  tempLabel,
  toManilaYmd,
} from '../engine/shopEngine';
import { StatusLabel } from './Controls';

export type NavTab =
  | 'Dashboard'
  | 'New Order'
  | 'Orders'
  | 'Tracking'
  | 'Machines'
  | 'Customers'
  | 'Inventory'
  | 'Deliveries'
  | 'Notifications'
  | 'Expenses'
  | 'Price List'
  | 'Users'
  | 'Reports';

interface DashboardPageProps {
  shop: ShopEngine;
  tickVersion: number;
  t: Translations;
  onNavigate: (tab: NavTab) => void;
  onInspectOrder: (order: Order) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  shop,
  t,
  onNavigate,
  onInspectOrder,
}) => {
  const todayYmd = toManilaYmd(new Date());

  let todayCount = 0;
  let inProcess = 0;
  let readyCount = 0;
  let collectedToday = 0;

  for (const o of shop.orders) {
    if (o.state === 'VOID') continue;
    if (toManilaYmd(o.createdAt) === todayYmd) todayCount++;
    if (o.state === 'QUEUED' || o.state === 'RUNNING') inProcess++;
    if (o.state === 'READY') readyCount++;
    if (o.payments.length > 0) {
      for (const p of o.payments) {
        if (toManilaYmd(p.paidAt) === todayYmd) {
          collectedToday += p.amount;
        }
      }
    } else if (o.paid && o.paidAt && toManilaYmd(o.paidAt) === todayYmd) {
      collectedToday += o.total;
    }
  }

  const recent = shop.newestFirst().slice(0, 8);

  const machineRows: { stage: StageId; label: string; colorClass: string }[] = [
    { stage: 'WASH', label: t.washersPlural, colorClass: 'bg-sky-600 dark:bg-sky-400' },
    { stage: 'DRY', label: t.dryersPlural, colorClass: 'bg-orange-500 dark:bg-orange-400' },
    { stage: 'IRON', label: t.ironingPlural, colorClass: 'bg-teal-600 dark:bg-teal-400' },
  ];

  const lowSupplies = shop.lowStockItems();
  const financial = shop.getFinancialSummary();

  return (
    <div className="space-y-5">
      {lowSupplies.length > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              {t.invLowStockBanner(lowSupplies.map((i) => supplyLabel(i.id, t)).join(', '))}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('Inventory')}
            className="rounded-lg border border-amber-400/70 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            {t.invManageInventory}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.ordersToday}</p>
          <p className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2">
            {todayCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.inProcess}</p>
          <p className="font-display text-3xl font-bold text-sky-600 dark:text-sky-400 tabular-nums mt-2">
            {inProcess}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.readyForPickup}</p>
          <p className="font-display text-3xl font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-2">
            {readyCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.collectedToday}</p>
          <p className="font-display text-3xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-2">
            {peso(collectedToday)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 flex flex-wrap items-center justify-between gap-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-6 sm:gap-10">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.expCollectedSales}
            </p>
            <p className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
              {peso(financial.collectedSales)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.dashExpensesLabel}
            </p>
            <p className="font-display text-lg font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">
              {peso(financial.totalExpenses)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.dashNetProfit}
            </p>
            <p
              className={`font-display text-lg font-bold tabular-nums mt-0.5 ${
                financial.netProfit >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {financial.netProfit < 0
                ? `-${peso(Math.abs(financial.netProfit))}`
                : peso(financial.netProfit)}{' '}
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                ({t.expProfitMargin(financial.profitMarginPct)})
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('Expenses')}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap shrink-0"
        >
          {t.dashOpenExpenses}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 flex flex-col dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-3">
            {t.recentOrders}
          </h2>

          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.colOrder}
                  </th>
                  <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.colCustomer}
                  </th>
                  <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                    {t.colTotal}
                  </th>
                  <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.colStatus}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {recent.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 px-4 text-center">
                      <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">{t.noOrdersYet}</p>
                      <button
                        type="button"
                        onClick={() => onNavigate('New Order')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{t.createFirstOrder}</span>
                      </button>
                    </td>
                  </tr>
                ) : (
                  recent.map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => onInspectOrder(o)}
                      className="hover:bg-sky-50/60 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-3 text-sm font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        {orderNumber(o)}
                      </td>
                      <td className="py-2.5 px-3 text-sm text-slate-700 dark:text-slate-200">
                        {o.customerName}
                      </td>
                      <td className="py-2.5 px-3 text-sm font-medium text-slate-900 dark:text-slate-100 text-right tabular-nums whitespace-nowrap">
                        <div>{peso(o.total)}</div>
                        {o.state !== 'VOID' && !o.paid && o.amountPaid > 0 && (
                          <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                            {t.balanceDueInline(peso(orderBalanceDue(o)))}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <StatusLabel state={o.state} processingStep={o.processingStep} t={t} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-5">
            {t.machinesRightNow}
          </h2>

          <div className="space-y-5 flex-1">
            {machineRows.map((row) => {
              const busy = shop.busyCount(row.stage);
              const total = shop.machineCount(row.stage);
              const pct = total === 0 ? 0 : Math.round((busy / total) * 100);
              return (
                <div key={row.stage}>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{row.label}</span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                      {t.ofBusy(busy, total)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${row.colorClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {t.machinesNote(WASHERS, DRYERS, IRONING_STATIONS)}
          </p>
        </div>
      </div>
    </div>
  );
};

interface NewOrderPageProps {
  shop: ShopEngine;
  t: Translations;
  prefillCustomer?: { name: string; contact: string; address: string } | null;
  onConsumePrefill?: () => void;
  onCreateOrder: (params: {
    customerName: string;
    contact: string;
    serviceId: ServiceId;
    temperature: TemperatureId;
    weightKg: number;
    itemCount: number;
    addOns?: AddOnId[];
    notes: string;
    fulfillment: FulfillmentMode;
    address: string;
    rider: string;
    deliveryTime: string;
  }) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const NewOrderPage: React.FC<NewOrderPageProps> = ({
  shop,
  t,
  prefillCustomer = null,
  onConsumePrefill,
  onCreateOrder,
  onNotify,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [contact, setContact] = useState('');
  const [serviceId, setServiceId] = useState<ServiceId>('WASH_ONLY');
  const [temperature, setTemperature] = useState<TemperatureId>('COLD');
  const [weightKg, setWeightKg] = useState<number>(0);
  const [itemCount, setItemCount] = useState<number>(0);
  const [addOns, setAddOns] = useState<AddOnId[]>([]);
  const [notes, setNotes] = useState('');
  const [fulfillment, setFulfillment] = useState<FulfillmentMode>('WALK_IN');
  const [address, setAddress] = useState('');
  const [riderChoice, setRiderChoice] = useState<string>(RIDERS[0]);
  const [customRider, setCustomRider] = useState('');
  const [deliveryTime, setDeliveryTime] = useState<string>(() => defaultDeliveryDateTime());

  useEffect(() => {
    if (!prefillCustomer) return;
    setCustomerName(prefillCustomer.name);
    setContact(prefillCustomer.contact);
    if (prefillCustomer.address) {
      setAddress(prefillCustomer.address);
    }
    onConsumePrefill?.();
  }, [prefillCustomer, onConsumePrefill]);

  const savedCustomers = shop.getCustomerProfiles();
  const baseTotal = calculateBaseOrderTotal(serviceId, weightKg, itemCount);
  const addOnsSubtotal = calculateAddOnsTotal(addOns);
  const estimated = calculateOrderTotal(serviceId, weightKg, itemCount, addOns);
  const selectedService = getServiceConfig(serviceId);
  const supplyEst = estimateSupplyUsage(serviceId, weightKg, itemCount, addOns);
  const lowNeeded = shop.lowStockItems().filter((item) => supplyEst[item.id] > 0);

  const toggleAddOn = (id: AddOnId) => {
    setAddOns((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetForm = () => {
    setCustomerName('');
    setContact('');
    setServiceId('WASH_ONLY');
    setTemperature('COLD');
    setWeightKg(0);
    setItemCount(0);
    setAddOns([]);
    setNotes('');
    setFulfillment('WALK_IN');
    setAddress('');
    setRiderChoice(RIDERS[0]);
    setCustomRider('');
    setDeliveryTime(defaultDeliveryDateTime());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customerName.trim();
    const trimmedContact = contact.trim();
    if (!trimmedName || !trimmedContact) {
      onNotify(t.errMissingNameContact, true);
      return;
    }
    if (trimmedContact.replace(/\D/g, '').length < 7) {
      onNotify(t.errShortContact, true);
      return;
    }
    if (weightKg <= 0 && itemCount <= 0) {
      onNotify(t.errZeroLoad, true);
      return;
    }

    const finalRider = riderChoice === '__CUSTOM__' ? customRider.trim() : riderChoice;
    if (fulfillment === 'PICKUP_DELIVERY' && (!address.trim() || !finalRider || !deliveryTime)) {
      onNotify(t.errMissingDeliveryDetails, true);
      return;
    }

    onCreateOrder({
      customerName: trimmedName,
      contact: trimmedContact,
      serviceId,
      temperature,
      weightKg,
      itemCount,
      addOns,
      notes: notes.trim(),
      fulfillment,
      address: address.trim(),
      rider: finalRider,
      deliveryTime,
    });
    resetForm();
  };

  return (
    <div className="flex items-start justify-center py-2">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            {t.newOrderHeading}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t.newOrderSubtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {savedCustomers.length > 0 && (
            <div>
              <label
                htmlFor="saved-customer-pick"
                className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
              >
                {t.selectSavedCustomerLabel}
              </label>
              <select
                id="saved-customer-pick"
                value=""
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  if (Number.isNaN(idx)) return;
                  const picked = savedCustomers[idx];
                  if (!picked) return;
                  setCustomerName(picked.name);
                  setContact(picked.contact);
                  if (picked.address) setAddress(picked.address);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="">{t.selectSavedCustomerPlaceholder}</option>
                {savedCustomers.map((c, idx) => (
                  <option key={`${c.name}-${c.contact}`} value={idx}>
                    {c.name} ({c.contact})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="order-customer-name"
                className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
              >
                {t.customerName}
              </label>
              <input
                id="order-customer-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={t.customerNamePlaceholder}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="order-contact"
                className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
              >
                {t.contactNumber}
              </label>
              <input
                id="order-contact"
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder={t.contactPlaceholder}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="order-service"
                className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
              >
                {t.serviceLabel}
              </label>
              <select
                id="order-service"
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value as ServiceId)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {getServiceCatalog().map((svc) => (
                  <option key={svc.id} value={svc.id}>
                    {serviceLabel(svc.id, t)} (₱{svc.ratePerKg}/kg)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="order-temp"
                className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
              >
                {t.washTempLabel}
              </label>
              <select
                id="order-temp"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value as TemperatureId)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {TEMPERATURES.map((temp) => (
                  <option key={temp} value={temp}>
                    {tempLabel(temp, t)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="order-weight"
                className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
              >
                {t.weightKgLabel}
              </label>
              <input
                id="order-weight"
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={weightKg}
                onChange={(e) => setWeightKg(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-right text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="order-items"
                className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
              >
                {t.itemCountLabel}
              </label>
              <input
                id="order-items"
                type="number"
                min="0"
                max="200"
                step="1"
                value={itemCount}
                onChange={(e) => setItemCount(Math.max(0, Math.round(Number(e.target.value) || 0)))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-right text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {t.addOnsLabel}
              </p>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.addOnsHint}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {getAddOnCatalog().map((addon) => {
                const selected = addOns.includes(addon.id);
                return (
                  <button
                    key={addon.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleAddOn(addon.id)}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-200'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-xs font-bold">{addOnLabel(addon.id, t)}</span>
                    <span
                      className={`text-xs font-mono font-bold tabular-nums whitespace-nowrap ${
                        selected
                          ? 'text-sky-700 dark:text-sky-300'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      +{peso(addon.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              {t.fulfillmentLabel}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFulfillment('WALK_IN')}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  fulfillment === 'WALK_IN'
                    ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {t.fulfillmentWalkIn}
              </button>
              <button
                type="button"
                onClick={() => setFulfillment('PICKUP_DELIVERY')}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  fulfillment === 'PICKUP_DELIVERY'
                    ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {t.fulfillmentPickupDelivery}
              </button>
            </div>
          </div>

          {fulfillment === 'PICKUP_DELIVERY' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div>
                <label
                  htmlFor="order-address"
                  className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.customerAddressLabel}
                </label>
                <input
                  id="order-address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t.customerAddressPlaceholder}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="order-rider"
                    className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
                  >
                    {t.assignedRiderLabel}
                  </label>
                  <select
                    id="order-rider"
                    value={riderChoice}
                    onChange={(e) => setRiderChoice(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {RIDERS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                    <option value="__CUSTOM__">{t.customRiderOption}</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="order-delivery-time"
                    className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
                  >
                    {t.deliveryTimeLabel}
                  </label>
                  <input
                    id="order-delivery-time"
                    type="datetime-local"
                    value={deliveryTime}
                    onChange={(e) => setDeliveryTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {riderChoice === '__CUSTOM__' && (
                <div>
                  <input
                    type="text"
                    value={customRider}
                    onChange={(e) => setCustomRider(e.target.value)}
                    placeholder={t.customRiderPlaceholder}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="order-notes"
              className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              {t.notesOptional}
            </label>
            <textarea
              id="order-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.notesPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 pb-1 border-t border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                {serviceStageSummary(serviceId, t)}
              </p>
              {selectedService.hasPerks && (
                <p className="text-xs text-sky-700 dark:text-sky-400 mt-0.5">{t.svcFullPerks}</p>
              )}
              {(weightKg > 0 || itemCount > 0) && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {t.invEstimatedUsage(supplyEst.DETERGENT, supplyEst.SOFTENER, supplyEst.BAGS)}
                </p>
              )}
              {lowNeeded.length > 0 && (
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {t.invLowStockWarningNewOrder(
                      lowNeeded.map((item) => supplyLabel(item.id, t)).join(', ')
                    )}
                  </span>
                </p>
              )}
              {addOns.length > 0 && (
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
                  {t.baseLaundryLabel}: {peso(baseTotal)} · {t.addOnsSubtotalLabel}:{' '}
                  {peso(addOnsSubtotal)}
                </p>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.estimatedTotal}</p>
            </div>
            <p className="font-display text-3xl font-extrabold text-sky-600 dark:text-sky-400 tabular-nums">
              {peso(estimated)}
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
            >
              {t.clearBtn}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap"
            >
              {t.createAndPayBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
