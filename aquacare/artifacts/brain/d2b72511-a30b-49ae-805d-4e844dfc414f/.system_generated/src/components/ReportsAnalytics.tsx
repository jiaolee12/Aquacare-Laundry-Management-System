import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { Translations } from '../i18n/translations';
import {
  DEFAULT_TIME_ZONE,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  Order,
  PAY_METHODS,
  SERVICES,
  ShopEngine,
  expenseCategoryLabel,
  orderBalanceDue,
  orderNumber,
  payMethodLabel,
  peso,
  serviceLabel,
  todayDateInputValue,
} from '../engine/shopEngine';

type ReportPeriodMode = 'DAY' | 'WEEK' | 'MONTH' | 'ALL';
type TrendResolution = 'DAY' | 'WEEK' | 'MONTH';

interface ManilaDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  dayStr: string;
  monthStr: string;
  weekStartStr: string;
  weekdayIndex: number; // 0 = Sun ... 6 = Sat
}

const manilaFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: DEFAULT_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
});

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function addDaysToYmd(ymd: string, deltaDays: number): string {
  const match = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return ymd;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + deltaDays));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

function addMonthsToYm(ym: string, deltaMonths: number): string {
  const match = ym.match(/^(\d{4})-(\d{2})$/);
  if (!match) return ym;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1 + deltaMonths, 1));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}`;
}

function getMondayYmd(ymd: string): string {
  const match = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return ymd;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  const dow = dt.getUTCDay(); // 0=Sun..6=Sat
  const offsetToMonday = dow === 0 ? -6 : 1 - dow;
  dt.setUTCDate(dt.getUTCDate() + offsetToMonday);
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

function getManilaParts(date: Date): ManilaDateParts {
  try {
    const parts = manilaFormatter.formatToParts(date);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
    const year = get('year');
    const month = get('month');
    const day = get('day');
    const hour = get('hour') % 24;
    const dayStr = `${year}-${pad2(month)}-${pad2(day)}`;
    const monthStr = `${year}-${pad2(month)}`;
    const weekStartStr = getMondayYmd(dayStr);
    const weekdayIndex = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    return { year, month, day, hour, dayStr, monthStr, weekStartStr, weekdayIndex };
  } catch {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hour = date.getHours();
    const dayStr = `${year}-${pad2(month)}-${pad2(day)}`;
    const monthStr = `${year}-${pad2(month)}`;
    return {
      year,
      month,
      day,
      hour,
      dayStr,
      monthStr,
      weekStartStr: getMondayYmd(dayStr),
      weekdayIndex: date.getDay(),
    };
  }
}

function formatYmdLabel(ymd: string, withYear = true): string {
  const match = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return ymd;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0));
  return dt.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' } : {}),
  });
}

function formatWeekRangeLabel(weekStartYmd: string, withYear = true): string {
  const weekEndYmd = addDaysToYmd(weekStartYmd, 6);
  return `${formatYmdLabel(weekStartYmd, false)} – ${formatYmdLabel(weekEndYmd, withYear)}`;
}

function formatMonthLabel(ym: string): string {
  const match = ym.match(/^(\d{4})-(\d{2})$/);
  if (!match) return ym;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 15));
  return dt.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    year: 'numeric',
  });
}

function formatHourShort(hour: number): string {
  if (hour === 0) return '12a';
  if (hour < 12) return `${hour}a`;
  if (hour === 12) return '12p';
  return `${hour - 12}p`;
}

function formatHourRange(hour: number, span = 1): string {
  const fmt = (h: number) => {
    const normalized = ((h % 24) + 24) % 24;
    if (normalized === 0) return '12:00 AM';
    if (normalized < 12) return `${normalized}:00 AM`;
    if (normalized === 12) return '12:00 PM';
    return `${normalized - 12}:00 PM`;
  };
  return `${fmt(hour)} – ${fmt(hour + span)}`;
}

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function csvCell(val: string | number): string {
  const s = String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

interface TrendBucket {
  key: string;
  label: string;
  shortLabel: string;
  ordersCount: number;
  grossSales: number;
  collected: number;
  expenses: number;
  netProfit: number;
}

interface ReportsAnalyticsProps {
  shop: ShopEngine;
  tickVersion: number;
  t: Translations;
}

export const ReportsAnalytics: React.FC<ReportsAnalyticsProps> = ({
  shop,
  tickVersion,
  t,
}) => {
  const todayYmd = todayDateInputValue();
  const thisMonthYm = todayYmd.slice(0, 7);
  const thisWeekYmd = getMondayYmd(todayYmd);

  const [periodMode, setPeriodMode] = useState<ReportPeriodMode>('MONTH');
  const [selectedDay, setSelectedDay] = useState<string>(todayYmd);
  const [selectedWeekStart, setSelectedWeekStart] = useState<string>(thisWeekYmd);
  const [selectedMonth, setSelectedMonth] = useState<string>(thisMonthYm);

  const [trendMode, setTrendMode] = useState<TrendResolution>('DAY');
  const [hoveredBucketKey, setHoveredBucketKey] = useState<string | null>(null);
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);

  const handlePeriodModeChange = (mode: ReportPeriodMode) => {
    setPeriodMode(mode);
    if (mode === 'DAY') setTrendMode('DAY');
    else if (mode === 'WEEK') setTrendMode('WEEK');
    else if (mode === 'MONTH') setTrendMode('MONTH');
    setHoveredBucketKey(null);
  };

  const matchesDateKey = (dayStr: string): boolean => {
    if (periodMode === 'ALL') return true;
    if (periodMode === 'DAY') return dayStr === selectedDay;
    if (periodMode === 'WEEK') return getMondayYmd(dayStr) === selectedWeekStart;
    return dayStr.slice(0, 7) === selectedMonth;
  };

  const periodLabel = useMemo(() => {
    if (periodMode === 'ALL') return t.repPeriodAll;
    if (periodMode === 'DAY') return formatYmdLabel(selectedDay, true);
    if (periodMode === 'WEEK') return formatWeekRangeLabel(selectedWeekStart, true);
    return formatMonthLabel(selectedMonth);
  }, [periodMode, selectedDay, selectedWeekStart, selectedMonth, t.repPeriodAll]);

  const analytics = useMemo(() => {
    const activeOrders: Order[] = [];
    let totalOrders = 0;
    let delivered = 0;
    let grossSales = 0;
    let collected = 0;
    let owed = 0;

    const bySvc = new Map<string, { count: number; sales: number }>();
    const byPay = new Map<string, number>();
    const hourly = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      count: 0,
      sales: 0,
    }));
    const weekdayCounts = Array.from({ length: 7 }, (_, day) => ({
      day,
      count: 0,
      sales: 0,
    }));

    for (const o of shop.orders) {
      if (o.state === 'VOID') continue;
      const parts = getManilaParts(o.createdAt);

      if (matchesDateKey(parts.dayStr)) {
        activeOrders.push(o);
        totalOrders++;
        if (o.state === 'PICKED_UP') delivered++;
        grossSales += o.total;
        owed += orderBalanceDue(o);

        const svcEntry = bySvc.get(o.serviceId) || { count: 0, sales: 0 };
        svcEntry.count += 1;
        svcEntry.sales += o.total;
        bySvc.set(o.serviceId, svcEntry);

        hourly[parts.hour].count += 1;
        hourly[parts.hour].sales += o.total;

        weekdayCounts[parts.weekdayIndex].count += 1;
        weekdayCounts[parts.weekdayIndex].sales += o.total;
      }

      if (o.payments.length > 0) {
        for (const p of o.payments) {
          const pParts = getManilaParts(p.paidAt);
          if (matchesDateKey(pParts.dayStr)) {
            collected += p.amount;
            byPay.set(p.method, (byPay.get(p.method) || 0) + p.amount);
          }
        }
      } else if (o.paid && o.payMethod) {
        const refDate = o.paidAt || o.createdAt;
        const pParts = getManilaParts(refDate);
        if (matchesDateKey(pParts.dayStr)) {
          collected += o.total;
          byPay.set(o.payMethod, (byPay.get(o.payMethod) || 0) + o.total);
        }
      }
    }

    let totalExpenses = 0;
    const byCategory: Record<ExpenseCategory, number> = {
      UTILITIES: 0,
      SUPPLIES: 0,
      WAGES: 0,
      OTHER: 0,
    };

    for (const exp of shop.expenses) {
      const expDay = exp.date || getManilaParts(exp.createdAt).dayStr;
      if (matchesDateKey(expDay)) {
        totalExpenses += exp.amount;
        byCategory[exp.category] = (byCategory[exp.category] || 0) + exp.amount;
      }
    }

    const avgOrder = totalOrders > 0 ? Math.round((grossSales / totalOrders) * 100) / 100 : 0;
    const netProfit = Math.round((collected - totalExpenses) * 100) / 100;
    const profitMarginPct =
      collected > 0 ? Math.round((netProfit / collected) * 1000) / 10 : 0;

    // Peak Hour & 2-hour Rush Window
    let peakHourEntry = hourly[0];
    for (const h of hourly) {
      if (h.count > peakHourEntry.count || (h.count === peakHourEntry.count && h.sales > peakHourEntry.sales)) {
        peakHourEntry = h;
      }
    }
    let bestWindowStart = 0;
    let bestWindowCount = -1;
    for (let h = 0; h < 23; h++) {
      const pairCount = hourly[h].count + hourly[h + 1].count;
      if (pairCount > bestWindowCount) {
        bestWindowCount = pairCount;
        bestWindowStart = h;
      }
    }
    let peakWeekday = weekdayCounts[0];
    for (const w of weekdayCounts) {
      if (w.count > peakWeekday.count || (w.count === peakWeekday.count && w.sales > peakWeekday.sales)) {
        peakWeekday = w;
      }
    }

    // Build Trend Buckets (Daily 14, Weekly 8, Monthly 12)
    const buckets: TrendBucket[] = [];
    const bucketMap = new Map<string, TrendBucket>();

    if (trendMode === 'DAY') {
      const anchorDay = periodMode === 'DAY' ? selectedDay : todayYmd;
      for (let i = 13; i >= 0; i--) {
        const ymd = addDaysToYmd(anchorDay, -i);
        const dt = new Date(Date.UTC(Number(ymd.slice(0, 4)), Number(ymd.slice(5, 7)) - 1, Number(ymd.slice(8, 10))));
        const shortLabel = dt.toLocaleDateString('en-US', {
          timeZone: 'UTC',
          month: 'numeric',
          day: 'numeric',
        });
        const bucket: TrendBucket = {
          key: ymd,
          label: formatYmdLabel(ymd, true),
          shortLabel,
          ordersCount: 0,
          grossSales: 0,
          collected: 0,
          expenses: 0,
          netProfit: 0,
        };
        buckets.push(bucket);
        bucketMap.set(ymd, bucket);
      }
    } else if (trendMode === 'WEEK') {
      const anchorWeek = periodMode === 'WEEK' ? selectedWeekStart : thisWeekYmd;
      for (let i = 7; i >= 0; i--) {
        const wkStart = addDaysToYmd(anchorWeek, -i * 7);
        const shortLabel = formatYmdLabel(wkStart, false);
        const bucket: TrendBucket = {
          key: wkStart,
          label: formatWeekRangeLabel(wkStart, true),
          shortLabel,
          ordersCount: 0,
          grossSales: 0,
          collected: 0,
          expenses: 0,
          netProfit: 0,
        };
        buckets.push(bucket);
        bucketMap.set(wkStart, bucket);
      }
    } else {
      const anchorMonth = periodMode === 'MONTH' ? selectedMonth : thisMonthYm;
      for (let i = 11; i >= 0; i--) {
        const ym = addMonthsToYm(anchorMonth, -i);
        const dt = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1, 15));
        const shortLabel = dt.toLocaleDateString('en-US', {
          timeZone: 'UTC',
          month: 'short',
        });
        const bucket: TrendBucket = {
          key: ym,
          label: formatMonthLabel(ym),
          shortLabel,
          ordersCount: 0,
          grossSales: 0,
          collected: 0,
          expenses: 0,
          netProfit: 0,
        };
        buckets.push(bucket);
        bucketMap.set(ym, bucket);
      }
    }

    const toTrendKey = (dayStr: string): string => {
      if (trendMode === 'DAY') return dayStr;
      if (trendMode === 'WEEK') return getMondayYmd(dayStr);
      return dayStr.slice(0, 7);
    };

    for (const o of shop.orders) {
      if (o.state === 'VOID') continue;
      const parts = getManilaParts(o.createdAt);
      const b = bucketMap.get(toTrendKey(parts.dayStr));
      if (b) {
        b.ordersCount += 1;
        b.grossSales += o.total;
      }
      if (o.payments.length > 0) {
        for (const p of o.payments) {
          const pb = bucketMap.get(toTrendKey(getManilaParts(p.paidAt).dayStr));
          if (pb) pb.collected += p.amount;
        }
      } else if (o.paid && o.payMethod) {
        const refDate = o.paidAt || o.createdAt;
        const pb = bucketMap.get(toTrendKey(getManilaParts(refDate).dayStr));
        if (pb) pb.collected += o.total;
      }
    }

    for (const exp of shop.expenses) {
      const expDay = exp.date || getManilaParts(exp.createdAt).dayStr;
      const b = bucketMap.get(toTrendKey(expDay));
      if (b) b.expenses += exp.amount;
    }

    for (const b of buckets) {
      b.grossSales = Math.round(b.grossSales * 100) / 100;
      b.collected = Math.round(b.collected * 100) / 100;
      b.expenses = Math.round(b.expenses * 100) / 100;
      b.netProfit = Math.round((b.collected - b.expenses) * 100) / 100;
    }

    return {
      activeOrders,
      totalOrders,
      delivered,
      grossSales: Math.round(grossSales * 100) / 100,
      avgOrder,
      collected: Math.round(collected * 100) / 100,
      owed: Math.round(owed * 100) / 100,
      totalExpenses: Math.round(totalExpenses * 100) / 100,
      netProfit,
      profitMarginPct,
      bySvc,
      byPay,
      byCategory,
      hourly,
      peakHourEntry,
      bestWindowStart,
      bestWindowCount,
      peakWeekday,
      buckets,
    };
  }, [
    shop.orders,
    shop.expenses,
    tickVersion,
    periodMode,
    selectedDay,
    selectedWeekStart,
    selectedMonth,
    trendMode,
    todayYmd,
    thisWeekYmd,
    thisMonthYm,
  ]);

  const handleShiftPeriod = (delta: number) => {
    if (periodMode === 'DAY') {
      setSelectedDay((prev) => addDaysToYmd(prev, delta));
    } else if (periodMode === 'WEEK') {
      setSelectedWeekStart((prev) => addDaysToYmd(prev, delta * 7));
    } else if (periodMode === 'MONTH') {
      setSelectedMonth((prev) => addMonthsToYm(prev, delta));
    }
  };

  const handleJumpCurrent = () => {
    if (periodMode === 'DAY') setSelectedDay(todayYmd);
    else if (periodMode === 'WEEK') setSelectedWeekStart(thisWeekYmd);
    else if (periodMode === 'MONTH') setSelectedMonth(thisMonthYm);
  };

  const isOnCurrentPeriod =
    (periodMode === 'DAY' && selectedDay === todayYmd) ||
    (periodMode === 'WEEK' && selectedWeekStart === thisWeekYmd) ||
    (periodMode === 'MONTH' && selectedMonth === thisMonthYm);

  const handleBucketClick = (bucketKey: string) => {
    if (trendMode === 'DAY') {
      setPeriodMode('DAY');
      setSelectedDay(bucketKey);
    } else if (trendMode === 'WEEK') {
      setPeriodMode('WEEK');
      setSelectedWeekStart(bucketKey);
    } else {
      setPeriodMode('MONTH');
      setSelectedMonth(bucketKey);
    }
  };

  const handleExportPeriodCsv = () => {
    const header = [
      'Order No',
      'Customer',
      'Service',
      'Weight (kg)',
      'Total',
      'Paid',
      'Balance',
      'Status',
      'Created (Asia/Manila)',
    ].join(',');
    const rows = analytics.activeOrders.map((o) =>
      [
        csvCell(orderNumber(o)),
        csvCell(o.customerName),
        csvCell(serviceLabel(o.serviceId, t)),
        csvCell(o.weightKg),
        csvCell(o.total.toFixed(2)),
        csvCell(o.amountPaid.toFixed(2)),
        csvCell(orderBalanceDue(o).toFixed(2)),
        csvCell(o.state),
        csvCell(o.createdAt.toLocaleString('en-GB', { timeZone: DEFAULT_TIME_ZONE })),
      ].join(',')
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `aquacare_report_${slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Chart Scaling
  const maxTrendValue = Math.max(
    100,
    ...analytics.buckets.flatMap((b) => [b.grossSales, b.collected, b.expenses])
  );
  const maxHourlyCount = Math.max(1, ...analytics.hourly.map((h) => h.count));
  const maxServiceSales = Math.max(
    1,
    ...SERVICES.map((svc) => analytics.bySvc.get(svc.id)?.sales || 0)
  );

  const activeBucket =
    analytics.buckets.find((b) => b.key === hoveredBucketKey) ||
    analytics.buckets.find((b) => {
      if (periodMode === 'DAY' && trendMode === 'DAY') return b.key === selectedDay;
      if (periodMode === 'WEEK' && trendMode === 'WEEK') return b.key === selectedWeekStart;
      if (periodMode === 'MONTH' && trendMode === 'MONTH') return b.key === selectedMonth;
      return false;
    }) ||
    analytics.buckets[analytics.buckets.length - 1];

  const activeHourInfo =
    hoveredHour !== null
      ? analytics.hourly[hoveredHour]
      : analytics.peakHourEntry;

  const nonVoidTotalAcrossAllTime = shop.orders.filter((o) => o.state !== 'VOID').length;

  return (
    <div className="space-y-5">
      {/* Top Period Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Report period mode"
            className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800/80"
          >
            {(
              [
                { id: 'DAY', label: t.repPeriodDay },
                { id: 'WEEK', label: t.repPeriodWeek },
                { id: 'MONTH', label: t.repPeriodMonth },
                { id: 'ALL', label: t.repPeriodAll },
              ] as const
            ).map((item) => {
              const active = periodMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handlePeriodModeChange(item.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-sky-700 shadow-xs dark:bg-slate-900 dark:text-sky-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {periodMode !== 'ALL' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleShiftPeriod(-1)}
                  aria-label={t.repPrevPeriod}
                  title={t.repPrevPeriod}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                {periodMode === 'DAY' && (
                  <input
                    type="date"
                    value={selectedDay}
                    onChange={(e) => e.target.value && setSelectedDay(e.target.value)}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                )}

                {periodMode === 'WEEK' && (
                  <span className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 whitespace-nowrap">
                    {formatWeekRangeLabel(selectedWeekStart, true)}
                  </span>
                )}

                {periodMode === 'MONTH' && (
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                )}

                <button
                  type="button"
                  onClick={() => handleShiftPeriod(1)}
                  aria-label={t.repNextPeriod}
                  title={t.repNextPeriod}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>

                {!isOnCurrentPeriod && (
                  <button
                    type="button"
                    onClick={handleJumpCurrent}
                    className="h-8 rounded-lg border border-sky-200 bg-sky-50 px-2.5 text-xs font-bold text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60 whitespace-nowrap cursor-pointer"
                  >
                    {periodMode === 'DAY'
                      ? t.repJumpToday
                      : periodMode === 'WEEK'
                      ? t.repJumpThisWeek
                      : t.repJumpThisMonth}
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleExportPeriodCsv}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.repExportCsvBtn}</span>
            </button>
          </div>
        </div>

        <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {t.repScopeShowing(periodLabel, analytics.totalOrders)}
        </p>
      </div>

      {/* Period KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.totalOrders}</p>
          <p className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2">
            {analytics.totalOrders}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1">
            {t.deliveredCount}: <strong className="text-sky-600 dark:text-sky-400">{analytics.delivered}</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.repGrossSales}</p>
          <p className="font-display text-3xl font-bold text-sky-700 dark:text-sky-400 tabular-nums mt-2">
            {peso(analytics.grossSales)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1">
            {t.repAvgOrder}: <strong className="text-slate-700 dark:text-slate-200">{peso(analytics.avgOrder)}</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.collectedAmount}</p>
          <p className="font-display text-3xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-2">
            {peso(analytics.collected)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1">
            {t.stillToCollect}: <strong className="text-rose-600 dark:text-rose-400">{peso(analytics.owed)}</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.expNetProfit}</p>
          <p
            className={`font-display text-3xl font-bold tabular-nums mt-2 ${
              analytics.netProfit >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {analytics.netProfit < 0
              ? `-${peso(Math.abs(analytics.netProfit))}`
              : peso(analytics.netProfit)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1">
            {t.expTotalExpenses}:{' '}
            <strong className="text-rose-600 dark:text-rose-400">
              {peso(analytics.totalExpenses)}
            </strong>{' '}
            · {t.expProfitMargin(analytics.profitMarginPct)}
          </p>
        </div>
      </div>

      {/* Charts Grid: Revenue Trend (Day/Week/Month) + Busiest Hours */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Revenue & Expenses Trend Chart */}
        <section className="xl:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  {t.repTrendTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.repClickBarHint}
                </p>
              </div>

              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800/80">
                {(
                  [
                    { id: 'DAY', label: t.repTrendDailyLabel },
                    { id: 'WEEK', label: t.repTrendWeeklyLabel },
                    { id: 'MONTH', label: t.repTrendMonthlyLabel },
                  ] as const
                ).map((tab) => {
                  const active = trendMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setTrendMode(tab.id);
                        setHoveredBucketKey(null);
                      }}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-sky-700 shadow-xs dark:bg-slate-900 dark:text-sky-400'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Bucket Summary Readout */}
            {activeBucket && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-y border-slate-100 py-2.5 text-xs dark:border-slate-800/80">
                <div className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {activeBucket.label} ·{' '}
                  <span className="text-slate-500 dark:text-slate-400">
                    {t.repOrdersCountShort(activeBucket.ordersCount)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                  <span className="text-sky-700 dark:text-sky-400">
                    {t.repLegendSales}: {peso(activeBucket.grossSales)}
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {t.repLegendCollected}: {peso(activeBucket.collected)}
                  </span>
                  <span className="text-rose-600 dark:text-rose-400">
                    {t.repLegendExpenses}: {peso(activeBucket.expenses)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Bar Chart */}
          <div className="mt-5">
            <div className="flex items-end gap-1.5 sm:gap-2 h-52 border-b border-slate-200 dark:border-slate-800 pb-2">
              {analytics.buckets.map((bucket) => {
                const salesH = Math.max(
                  bucket.grossSales > 0 ? 4 : 0,
                  Math.round((bucket.grossSales / maxTrendValue) * 100)
                );
                const collectedH = Math.max(
                  bucket.collected > 0 ? 4 : 0,
                  Math.round((bucket.collected / maxTrendValue) * 100)
                );
                const expH = Math.max(
                  bucket.expenses > 0 ? 4 : 0,
                  Math.round((bucket.expenses / maxTrendValue) * 100)
                );
                const isSelected =
                  (periodMode === 'DAY' && trendMode === 'DAY' && bucket.key === selectedDay) ||
                  (periodMode === 'WEEK' && trendMode === 'WEEK' && bucket.key === selectedWeekStart) ||
                  (periodMode === 'MONTH' && trendMode === 'MONTH' && bucket.key === selectedMonth);

                return (
                  <button
                    key={bucket.key}
                    type="button"
                    onClick={() => handleBucketClick(bucket.key)}
                    onMouseEnter={() => setHoveredBucketKey(bucket.key)}
                    onFocus={() => setHoveredBucketKey(bucket.key)}
                    onMouseLeave={() => setHoveredBucketKey(null)}
                    title={`${bucket.label} — ${t.repLegendSales}: ${peso(bucket.grossSales)}, ${t.repLegendCollected}: ${peso(bucket.collected)}, ${t.repLegendExpenses}: ${peso(bucket.expenses)}`}
                    className={`group flex-1 h-full flex flex-col justify-end items-center rounded-t-lg px-0.5 pt-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50/80 dark:bg-sky-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="w-full h-full flex items-end justify-center gap-0.5">
                      <div
                        style={{ height: `${salesH}%` }}
                        className="flex-1 max-w-2.5 rounded-t bg-sky-600 dark:bg-sky-400 transition-all"
                      />
                      <div
                        style={{ height: `${collectedH}%` }}
                        className="flex-1 max-w-2.5 rounded-t bg-emerald-600 dark:bg-emerald-400 transition-all"
                      />
                      <div
                        style={{ height: `${expH}%` }}
                        className="flex-1 max-w-2.5 rounded-t bg-rose-500 dark:bg-rose-400 transition-all"
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-1.5 flex items-center gap-1.5 sm:gap-2">
              {analytics.buckets.map((bucket) => {
                const isSelected =
                  (periodMode === 'DAY' && trendMode === 'DAY' && bucket.key === selectedDay) ||
                  (periodMode === 'WEEK' && trendMode === 'WEEK' && bucket.key === selectedWeekStart) ||
                  (periodMode === 'MONTH' && trendMode === 'MONTH' && bucket.key === selectedMonth);
                return (
                  <div
                    key={bucket.key}
                    className={`flex-1 text-center text-[10px] font-mono tabular-nums truncate ${
                      isSelected
                        ? 'font-bold text-sky-700 dark:text-sky-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {bucket.shortLabel}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-sky-600 dark:bg-sky-400" />
                  <span>{t.repLegendSales}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600 dark:bg-emerald-400" />
                  <span>{t.repLegendCollected}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-rose-500 dark:bg-rose-400" />
                  <span>{t.repLegendExpenses}</span>
                </span>
              </div>
              <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                Max: {peso(maxTrendValue)}
              </span>
            </div>
          </div>
        </section>

        {/* Busiest Hours Chart */}
        <section className="xl:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              {t.repBusiestHoursTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.repBusiestHoursSubtitle}
            </p>

            {analytics.totalOrders > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-2 border-y border-slate-100 py-2.5 dark:border-slate-800/80">
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.repPeakHourLabel}
                  </p>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-0.5">
                    {formatHourRange(analytics.peakHourEntry.hour, 1)}
                  </p>
                  <p className="text-[11px] text-sky-700 dark:text-sky-400 tabular-nums">
                    {t.repOrdersCountShort(analytics.peakHourEntry.count)}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.repRushWindowLabel}
                  </p>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-0.5">
                    {formatHourRange(analytics.bestWindowStart, 2)}
                  </p>
                  <p className="text-[11px] text-amber-700 dark:text-amber-400 tabular-nums">
                    {t.repOrdersCountShort(analytics.bestWindowCount)}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.repPeakDayLabel}
                  </p>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    {WEEKDAY_NAMES[analytics.peakWeekday.day]}
                  </p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {t.repOrdersCountShort(analytics.peakWeekday.count)}
                  </p>
                </div>
              </div>
            )}
          </div>

          {analytics.totalOrders === 0 ? (
            <div className="my-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center dark:border-slate-800 dark:bg-slate-950/40">
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.repNoPeriodOrders}</p>
              {periodMode !== 'ALL' && nonVoidTotalAcrossAllTime > 0 && (
                <button
                  type="button"
                  onClick={() => handlePeriodModeChange('ALL')}
                  className="mt-3 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300 cursor-pointer"
                >
                  {t.repPeriodAll} ({nonVoidTotalAcrossAllTime})
                </button>
              )}
            </div>
          ) : (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-2 font-mono tabular-nums">
                <span>{formatHourRange(activeHourInfo.hour, 1)}</span>
                <span>
                  {t.repOrdersCountShort(activeHourInfo.count)} · {peso(activeHourInfo.sales)}
                </span>
              </div>

              <div className="flex items-end gap-0.5 sm:gap-1 h-44 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                {analytics.hourly.map((h) => {
                  const pct = h.count > 0 ? Math.max(8, Math.round((h.count / maxHourlyCount) * 100)) : 2;
                  const isPeak = h.count > 0 && h.count === maxHourlyCount;
                  const isBusy = !isPeak && h.count >= maxHourlyCount * 0.6 && h.count > 0;
                  const isHovered = hoveredHour === h.hour;

                  return (
                    <button
                      key={h.hour}
                      type="button"
                      onMouseEnter={() => setHoveredHour(h.hour)}
                      onFocus={() => setHoveredHour(h.hour)}
                      onMouseLeave={() => setHoveredHour(null)}
                      title={`${formatHourRange(h.hour, 1)}: ${t.repOrdersCountShort(h.count)} (${peso(h.sales)})`}
                      className="flex-1 h-full flex flex-col justify-end items-center cursor-pointer group"
                    >
                      {h.count > 0 && (isPeak || isHovered) && (
                        <span className="text-[9px] font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums mb-0.5">
                          {h.count}
                        </span>
                      )}
                      <div
                        style={{ height: `${pct}%` }}
                        className={`w-full rounded-t transition-all ${
                          h.count === 0
                            ? 'bg-slate-200 dark:bg-slate-800'
                            : isPeak
                            ? 'bg-amber-500 dark:bg-amber-400'
                            : isBusy
                            ? 'bg-sky-600 dark:bg-sky-400'
                            : 'bg-sky-400/80 dark:bg-sky-600/80'
                        } ${isHovered ? 'ring-2 ring-sky-600/40 dark:ring-sky-300/40' : ''}`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                {[0, 4, 8, 12, 16, 20, 23].map((hr) => (
                  <span key={hr}>{formatHourShort(hr)}</span>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Breakdown Grid: Sales by Service (with proportional bars) + Payment Methods + Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-3">
            {t.salesByService}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.colService}
                  </th>
                  <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                    {t.colOrders}
                  </th>
                  <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                    {t.colSales}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {SERVICES.map((svc) => {
                  const data = analytics.bySvc.get(svc.id);
                  const sales = data ? data.sales : 0;
                  const sharePct = analytics.grossSales > 0 ? Math.round((sales / analytics.grossSales) * 100) : 0;
                  const barPct = sales > 0 ? Math.max(4, Math.round((sales / maxServiceSales) * 100)) : 0;

                  return (
                    <tr key={svc.id}>
                      <td className="py-2.5 px-3 text-sm text-slate-800 dark:text-slate-200">
                        <div className="flex items-center justify-between gap-2">
                          <span>{serviceLabel(svc.id, t)}</span>
                          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                            {sharePct}%
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            style={{ width: `${barPct}%` }}
                            className="h-full rounded-full bg-sky-600 dark:bg-sky-400"
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-sm text-slate-700 dark:text-slate-300 text-right tabular-nums align-top">
                        {data ? data.count : 0}
                      </td>
                      <td className="py-2.5 px-3 text-sm font-medium text-slate-900 dark:text-slate-100 text-right tabular-nums align-top">
                        {peso(sales)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-3">
              {t.collectedByMethod}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {t.colPayMethod}
                    </th>
                    <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                      {t.colAmountCollected}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {PAY_METHODS.map((pm) => (
                    <tr key={pm}>
                      <td className="py-2.5 px-3 text-sm text-slate-800 dark:text-slate-200">
                        {payMethodLabel(pm, t)}
                      </td>
                      <td className="py-2.5 px-3 text-sm font-medium text-slate-900 dark:text-slate-100 text-right tabular-nums">
                        {peso(analytics.byPay.get(pm) || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 mb-2">
              {t.expReportsSummaryTitle}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <tr key={cat}>
                      <td className="py-2 px-3 text-xs text-slate-700 dark:text-slate-300">
                        {expenseCategoryLabel(cat, t)}
                      </td>
                      <td className="py-2 px-3 text-xs font-mono font-semibold text-rose-600 dark:text-rose-400 text-right tabular-nums">
                        {peso(analytics.byCategory[cat])}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
