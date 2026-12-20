import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, PackagePlus, ShoppingBag, Sparkles, Droplets } from 'lucide-react';
import { Translations } from '../i18n/translations';
import {
  InventoryItem,
  ShopEngine,
  SupplyId,
  formatDateTime,
  supplyLabel,
  supplyUnitLabel,
} from '../engine/shopEngine';

interface InventoryPageProps {
  shop: ShopEngine;
  tickVersion: number;
  t: Translations;
  onRestock: (id: SupplyId, amount: number) => void;
  onUpdateThreshold: (id: SupplyId, threshold: number) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const InventoryPage: React.FC<InventoryPageProps> = ({
  shop,
  t,
  onRestock,
  onUpdateThreshold,
  onNotify,
}) => {
  const [customQty, setCustomQty] = useState<Record<SupplyId, string>>({
    DETERGENT: '',
    SOFTENER: '',
    BAGS: '',
  });

  const [thresholdDraft, setThresholdDraft] = useState<Record<SupplyId, string>>(() => ({
    DETERGENT: String(shop.inventory.find((i) => i.id === 'DETERGENT')?.lowThreshold ?? 500),
    SOFTENER: String(shop.inventory.find((i) => i.id === 'SOFTENER')?.lowThreshold ?? 400),
    BAGS: String(shop.inventory.find((i) => i.id === 'BAGS')?.lowThreshold ?? 12),
  }));

  const lowItems = shop.lowStockItems();

  const handleQuickRestock = (item: InventoryItem, amount: number) => {
    onRestock(item.id, amount);
    onNotify(t.invRestockedMsg(supplyLabel(item.id, t), amount, supplyUnitLabel(item.unitType, t)));
  };

  const handleCustomRestock = (e: React.FormEvent, item: InventoryItem) => {
    e.preventDefault();
    const qty = Math.round(Number(customQty[item.id]));
    if (!qty || qty <= 0) return;
    onRestock(item.id, qty);
    setCustomQty((prev) => ({ ...prev, [item.id]: '' }));
    onNotify(t.invRestockedMsg(supplyLabel(item.id, t), qty, supplyUnitLabel(item.unitType, t)));
  };

  const handleSaveThreshold = (item: InventoryItem) => {
    const val = Math.max(0, Math.round(Number(thresholdDraft[item.id]) || 0));
    onUpdateThreshold(item.id, val);
    onNotify(t.invThresholdUpdated(supplyLabel(item.id, t), val, supplyUnitLabel(item.unitType, t)));
  };

  const getIcon = (id: SupplyId) => {
    if (id === 'DETERGENT') return <Droplets className="h-5 w-5 text-sky-600 dark:text-sky-400" />;
    if (id === 'SOFTENER') return <Sparkles className="h-5 w-5 text-sky-600 dark:text-sky-400" />;
    return <ShoppingBag className="h-5 w-5 text-sky-600 dark:text-sky-400" />;
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
          {t.invHeading}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t.invSubtitle}</p>
      </div>

      {lowItems.length > 0 && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-sm font-semibold text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            {t.invLowStockBanner(lowItems.map((item) => supplyLabel(item.id, t)).join(', '))}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {shop.inventory.map((item) => {
          const unit = supplyUnitLabel(item.unitType, t);
          const isEmpty = item.stock <= 0;
          const isLow = item.stock <= item.lowThreshold;
          const pct =
            item.maxCapacity > 0
              ? Math.max(0, Math.min(100, Math.round((item.stock / item.maxCapacity) * 100)))
              : 0;

          const presets = item.id === 'BAGS' ? [10, 25, 50] : [500, 1000, 2000];

          const barColor = isEmpty
            ? 'bg-rose-600 dark:bg-rose-500'
            : isLow
            ? 'bg-amber-500 dark:bg-amber-400'
            : 'bg-sky-600 dark:bg-sky-400';

          const statusBadge = isEmpty ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              {t.invStatusEmpty}
            </span>
          ) : isLow ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              {t.invStatusLow}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {t.invStatusOk}
            </span>
          );

          return (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {getIcon(item.id)}
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                      {supplyLabel(item.id, t)}
                    </h3>
                  </div>
                  {statusBadge}
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t.invCurrentStock}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {t.invTotalUsed}: {item.totalUsed.toLocaleString()} {unit}
                    </span>
                  </div>
                  <p className="font-display text-3xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                    {item.stock.toLocaleString()}{' '}
                    <span className="text-base font-semibold text-slate-500 dark:text-slate-400">
                      {unit}
                    </span>
                  </p>
                </div>

                <div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>
                      {t.invLastRestocked}:{' '}
                      {item.lastRestocked ? formatDateTime(item.lastRestocked) : t.invNeverRestocked}
                    </span>
                    <span>{pct}%</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap gap-1.5">
                  {presets.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleQuickRestock(item, amt)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-sky-950/60 dark:hover:border-sky-700 dark:hover:text-sky-300 cursor-pointer tabular-nums"
                    >
                      <PackagePlus className="h-3 w-3" />
                      <span>
                        +{amt} {unit}
                      </span>
                    </button>
                  ))}
                </div>

                <form onSubmit={(e) => handleCustomRestock(e, item)} className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={customQty[item.id]}
                    onChange={(e) =>
                      setCustomQty((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder={`${t.invRestockPlaceholder} (${unit})`}
                    className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {t.invRestockBtn}
                  </button>
                </form>

                <div className="flex items-center gap-2 pt-1">
                  <label
                    htmlFor={`thresh-${item.id}`}
                    className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
                  >
                    {t.invMinThreshold}
                  </label>
                  <input
                    id={`thresh-${item.id}`}
                    type="number"
                    min="0"
                    step="1"
                    value={thresholdDraft[item.id]}
                    onChange={(e) =>
                      setThresholdDraft((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-mono tabular-nums text-right text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveThreshold(item)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                  >
                    {t.invSetThresholdBtn}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
          {t.invUsageRulesTitle}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t.invUsageRulesDesc}
        </p>
      </div>
    </div>
  );
};
