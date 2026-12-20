import React, { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, Save } from 'lucide-react';
import { Translations } from '../i18n/translations';
import {
  ADD_ONS,
  AddOnId,
  SERVICES,
  ServiceId,
  ShopEngine,
  ShopPricingConfig,
  User,
  addOnLabel,
  defaultPricingConfig,
  peso,
  serviceLabel,
  serviceStageSummary,
} from '../engine/shopEngine';

interface PriceListPageProps {
  shop: ShopEngine;
  user: User;
  tickVersion: number;
  t: Translations;
  onSavePricing: (next: ShopPricingConfig) => void;
  onResetPricing: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

function toRateDrafts(cfg: ShopPricingConfig): {
  serviceDrafts: Record<ServiceId, string>;
  addOnDrafts: Record<AddOnId, string>;
} {
  const serviceDrafts = {} as Record<ServiceId, string>;
  for (const svc of SERVICES) {
    serviceDrafts[svc.id] = String(cfg.serviceRates[svc.id] ?? svc.ratePerKg);
  }
  const addOnDrafts = {} as Record<AddOnId, string>;
  for (const addon of ADD_ONS) {
    addOnDrafts[addon.id] = String(cfg.addOnPrices[addon.id] ?? addon.price);
  }
  return { serviceDrafts, addOnDrafts };
}

export const PriceListPage: React.FC<PriceListPageProps> = ({
  shop,
  user,
  t,
  onSavePricing,
  onResetPricing,
  onNotify,
}) => {
  const isAdmin = user.role === 'Admin';
  const activePricing = shop.getPricing();

  const [serviceDrafts, setServiceDrafts] = useState<Record<ServiceId, string>>(
    () => toRateDrafts(activePricing).serviceDrafts
  );
  const [addOnDrafts, setAddOnDrafts] = useState<Record<AddOnId, string>>(
    () => toRateDrafts(activePricing).addOnDrafts
  );

  const [previewService, setPreviewService] = useState<ServiceId>('WASH_DRY');
  const [previewWeight, setPreviewWeight] = useState<string>('5');
  const [previewAddOns, setPreviewAddOns] = useState<AddOnId[]>([]);

  const activeSerialized = JSON.stringify(activePricing);
  const prevActiveRef = useRef(activeSerialized);

  const parsedServiceRates = (() => {
    const out = {} as Record<ServiceId, number>;
    let valid = true;
    for (const svc of SERVICES) {
      const raw = serviceDrafts[svc.id]?.trim() ?? '';
      const val = Number(raw);
      if (raw === '' || !Number.isFinite(val) || val < 0 || val > 100000) {
        valid = false;
        out[svc.id] = activePricing.serviceRates[svc.id] ?? svc.ratePerKg;
      } else {
        out[svc.id] = Math.round(val * 100) / 100;
      }
    }
    return { out, valid };
  })();

  const parsedAddOnPrices = (() => {
    const out = {} as Record<AddOnId, number>;
    let valid = true;
    for (const addon of ADD_ONS) {
      const raw = addOnDrafts[addon.id]?.trim() ?? '';
      const val = Number(raw);
      if (raw === '' || !Number.isFinite(val) || val < 0 || val > 100000) {
        valid = false;
        out[addon.id] = activePricing.addOnPrices[addon.id] ?? addon.price;
      } else {
        out[addon.id] = Math.round(val * 100) / 100;
      }
    }
    return { out, valid };
  })();

  const hasUnsavedChanges =
    SERVICES.some(
      (svc) =>
        Math.round((Number(serviceDrafts[svc.id]) || 0) * 100) / 100 !==
          activePricing.serviceRates[svc.id] || serviceDrafts[svc.id]?.trim() === ''
    ) ||
    ADD_ONS.some(
      (addon) =>
        Math.round((Number(addOnDrafts[addon.id]) || 0) * 100) / 100 !==
          activePricing.addOnPrices[addon.id] || addOnDrafts[addon.id]?.trim() === ''
    );

  useEffect(() => {
    if (prevActiveRef.current !== activeSerialized) {
      prevActiveRef.current = activeSerialized;
      if (!hasUnsavedChanges) {
        const synced = toRateDrafts(JSON.parse(activeSerialized) as ShopPricingConfig);
        setServiceDrafts(synced.serviceDrafts);
        setAddOnDrafts(synced.addOnDrafts);
      }
    }
  }, [activeSerialized, hasUnsavedChanges]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (!parsedServiceRates.valid || !parsedAddOnPrices.valid) {
      onNotify(t.priceInvalidErr, true);
      return;
    }
    onSavePricing({
      serviceRates: parsedServiceRates.out,
      addOnPrices: parsedAddOnPrices.out,
    });
    onNotify(t.priceSavedMsg);
  };

  const handleResetDefaults = () => {
    if (!isAdmin) return;
    const defaults = defaultPricingConfig();
    const synced = toRateDrafts(defaults);
    setServiceDrafts(synced.serviceDrafts);
    setAddOnDrafts(synced.addOnDrafts);
    onResetPricing();
    onNotify(t.priceResetMsg);
  };

  const togglePreviewAddOn = (id: AddOnId) => {
    setPreviewAddOns((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const weightNum = Math.max(0, Number(previewWeight) || 0);
  const previewRate = parsedServiceRates.out[previewService] ?? 0;
  const previewBase = Math.round(weightNum * previewRate * 100) / 100;
  const previewExtras = Math.round(
    previewAddOns.reduce((sum, id) => sum + (parsedAddOnPrices.out[id] ?? 0), 0) * 100
  ) / 100;
  const previewTotal = Math.round((previewBase + previewExtras) * 100) / 100;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            {t.priceListHeading}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t.priceListSubtitle}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            {isAdmin ? t.priceNoteExistingOrders : t.priceAdminOnlyNote}
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {hasUnsavedChanges && (
              <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                {t.priceUnsavedBadge}
              </span>
            )}
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.priceResetBtn}</span>
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{t.priceSaveBtn}</span>
            </button>
          </div>
        )}
      </div>

      {/* Services Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            {t.priceServicesTitle}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t.priceServicesSubtitle}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.priceColService}
                </th>
                <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.priceColStages}
                </th>
                <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                  {t.priceColCurrentRate}
                </th>
                <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                  {t.priceColRatePerKg}
                </th>
                <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                  {t.priceColSampleLoad}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {SERVICES.map((svc) => {
                const activeRate = activePricing.serviceRates[svc.id] ?? svc.ratePerKg;
                const draftRate = parsedServiceRates.out[svc.id] ?? activeRate;
                const sample5Kg = Math.round(draftRate * 5 * 100) / 100;
                return (
                  <tr
                    key={svc.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3 px-3">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {serviceLabel(svc.id, t)}
                      </div>
                      {svc.hasPerks && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {t.svcFullPerks}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {serviceStageSummary(svc.id, t)}
                    </td>
                    <td className="py-3 px-3 text-sm font-mono font-medium text-slate-600 dark:text-slate-300 text-right tabular-nums whitespace-nowrap">
                      {peso(activeRate)}/kg
                    </td>
                    <td className="py-3 px-3 text-right">
                      {isAdmin ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            ₱
                          </span>
                          <input
                            type="number"
                            min="0"
                            max="100000"
                            step="0.5"
                            aria-label={`${serviceLabel(svc.id, t)} ${t.priceColRatePerKg}`}
                            value={serviceDrafts[svc.id]}
                            onChange={(e) =>
                              setServiceDrafts((prev) => ({
                                ...prev,
                                [svc.id]: e.target.value,
                              }))
                            }
                            className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono font-semibold tabular-nums text-right text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                          />
                        </div>
                      ) : (
                        <span className="text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {peso(activeRate)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-sm font-mono font-bold text-sky-700 dark:text-sky-400 text-right tabular-nums whitespace-nowrap">
                      {peso(sample5Kg)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add-Ons & Price Preview Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 flex flex-col">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              {t.priceAddOnsTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.priceAddOnsSubtitle}
            </p>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.priceColAddOn}
                  </th>
                  <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                    {t.priceColCurrentFee}
                  </th>
                  <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                    {t.priceColFlatFee}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {ADD_ONS.map((addon) => {
                  const activeFee = activePricing.addOnPrices[addon.id] ?? addon.price;
                  return (
                    <tr
                      key={addon.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3 px-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {addOnLabel(addon.id, t)}
                      </td>
                      <td className="py-3 px-3 text-sm font-mono font-medium text-slate-600 dark:text-slate-300 text-right tabular-nums whitespace-nowrap">
                        +{peso(activeFee)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {isAdmin ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                              ₱
                            </span>
                            <input
                              type="number"
                              min="0"
                              max="100000"
                              step="0.5"
                              aria-label={`${addOnLabel(addon.id, t)} ${t.priceColFlatFee}`}
                              value={addOnDrafts[addon.id]}
                              onChange={(e) =>
                                setAddOnDrafts((prev) => ({
                                  ...prev,
                                  [addon.id]: e.target.value,
                                }))
                              }
                              className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono font-semibold tabular-nums text-right text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                            />
                          </div>
                        ) : (
                          <span className="text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                            {peso(activeFee)}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Interactive Price Preview Calculator */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                {t.priceEstimatorTitle}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="price-preview-service"
                  className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.priceColService}
                </label>
                <select
                  id="price-preview-service"
                  value={previewService}
                  onChange={(e) => setPreviewService(e.target.value as ServiceId)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {SERVICES.map((svc) => (
                    <option key={svc.id} value={svc.id}>
                      {serviceLabel(svc.id, t)} (₱{parsedServiceRates.out[svc.id]}/kg)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="price-preview-weight"
                  className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.priceEstimatorWeightLabel}
                </label>
                <input
                  id="price-preview-weight"
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={previewWeight}
                  onChange={(e) => setPreviewWeight(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-right text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <p className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                {t.addOnsLabel}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ADD_ONS.map((addon) => {
                  const selected = previewAddOns.includes(addon.id);
                  const fee = parsedAddOnPrices.out[addon.id] ?? addon.price;
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => togglePreviewAddOn(addon.id)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-200'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                        <span className="truncate">{addOnLabel(addon.id, t)}</span>
                      </span>
                      <span className="font-mono font-bold tabular-nums shrink-0">
                        +{peso(fee)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 text-sm">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>{t.priceEstimatorBase}</span>
              <span className="font-mono font-semibold tabular-nums">{peso(previewBase)}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>{t.priceEstimatorExtras}</span>
              <span className="font-mono font-semibold tabular-nums">{peso(previewExtras)}</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <span className="font-bold text-slate-900 dark:text-slate-100">
                {t.priceEstimatorTotal}
              </span>
              <span className="font-display text-xl font-bold text-sky-700 dark:text-sky-400 tabular-nums">
                {peso(previewTotal)}
              </span>
            </div>
          </div>
        </section>
      </div>
    </form>
  );
};
