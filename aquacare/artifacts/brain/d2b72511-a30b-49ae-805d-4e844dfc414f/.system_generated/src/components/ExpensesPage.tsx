import React, { useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import { Translations } from '../i18n/translations';
import {
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  ShopEngine,
  User,
  expenseCategoryLabel,
  formatExpenseDate,
  peso,
  todayDateInputValue,
} from '../engine/shopEngine';

interface ExpensesPageProps {
  shop: ShopEngine;
  user: User;
  tickVersion: number;
  t: Translations;
  onAddExpense: (params: {
    category: ExpenseCategory;
    description: string;
    amount: number;
    date: string;
    notes: string;
    recordedBy: string;
  }) => void;
  onDeleteExpense: (id: number, description: string) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const ExpensesPage: React.FC<ExpensesPageProps> = ({
  shop,
  user,
  t,
  onAddExpense,
  onDeleteExpense,
  onNotify,
}) => {
  const [category, setCategory] = useState<ExpenseCategory>('UTILITIES');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState<string>(() => todayDateInputValue());
  const [notes, setNotes] = useState('');

  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ExpenseCategory>('ALL');
  const [query, setQuery] = useState('');

  const summary = shop.getFinancialSummary();
  const expenses = shop.expensesNewestFirst();

  const filtered = expenses.filter((exp) => {
    if (categoryFilter !== 'ALL' && exp.category !== categoryFilter) return false;
    const q = query.trim().toLowerCase();
    if (q) {
      const hay = `${exp.description} ${exp.notes} ${exp.recordedBy} ${expenseCategoryLabel(exp.category, t)}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  const presets: { category: ExpenseCategory; label: string }[] = [
    { category: 'UTILITIES', label: t.expPresetElectricity },
    { category: 'UTILITIES', label: t.expPresetWater },
    { category: 'SUPPLIES', label: t.expPresetSupplies },
    { category: 'WAGES', label: t.expPresetWages },
    { category: 'WAGES', label: t.expPresetRider },
  ];

  const categoryBarColor: Record<ExpenseCategory, string> = {
    UTILITIES: 'bg-sky-600 dark:bg-sky-400',
    SUPPLIES: 'bg-amber-500 dark:bg-amber-400',
    WAGES: 'bg-teal-600 dark:bg-teal-400',
    OTHER: 'bg-slate-500 dark:bg-slate-400',
  };

  const categoryTextColor: Record<ExpenseCategory, string> = {
    UTILITIES: 'text-sky-700 dark:text-sky-400',
    SUPPLIES: 'text-amber-700 dark:text-amber-400',
    WAGES: 'text-teal-700 dark:text-teal-400',
    OTHER: 'text-slate-600 dark:text-slate-400',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const desc = description.trim();
    if (!desc) {
      onNotify(t.expErrMissingDesc, true);
      return;
    }
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      onNotify(t.expErrInvalidAmount, true);
      return;
    }
    onAddExpense({
      category,
      description: desc,
      amount: parsedAmount,
      date: date || todayDateInputValue(),
      notes: notes.trim(),
      recordedBy: user.displayName,
    });
    onNotify(t.expAddedMsg(desc, peso(parsedAmount)));
    setDescription('');
    setAmount('');
    setNotes('');
  };

  const handleExportCsv = () => {
    const csvCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = [
      'id,date,category,description,amount,recorded_by,notes',
      ...filtered.map((exp) =>
        [
          String(exp.id),
          csvCell(exp.date),
          csvCell(expenseCategoryLabel(exp.category, t)),
          csvCell(exp.description),
          String(exp.amount),
          csvCell(exp.recordedBy),
          csvCell(exp.notes),
        ].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aquacare_expenses.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            {t.expHeading}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t.expSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0 no-print"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{t.exportCsv}</span>
        </button>
      </div>

      {/* 4-column Financial Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.expCollectedSales}
          </p>
          <p className="font-display text-3xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-2">
            {peso(summary.collectedSales)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.expTotalExpenses}
          </p>
          <p className="font-display text-3xl font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-2">
            {peso(summary.totalExpenses)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.expNetProfit}
            </p>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {t.expProfitMargin(summary.profitMarginPct)}
            </span>
          </div>
          <p
            className={`font-display text-3xl font-bold tabular-nums mt-2 ${
              summary.netProfit >= 0
                ? 'text-sky-600 dark:text-sky-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {summary.netProfit < 0 ? `-${peso(Math.abs(summary.netProfit))}` : peso(summary.netProfit)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.expGrossSales}
          </p>
          <p className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2">
            {peso(summary.grossSales)}
          </p>
        </div>
      </div>

      {/* Main 2-column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Left: Record Expense Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-3">
            {t.expFormTitle}
          </h3>

          <div className="mb-4">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              {t.expQuickPresetsLabel}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setCategory(p.category);
                    setDescription(p.label);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-sky-700 dark:hover:bg-sky-950/60 dark:hover:text-sky-300 cursor-pointer whitespace-nowrap"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                {t.expCategoryLabel}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {EXPENSE_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-300'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {expenseCategoryLabel(cat, t)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="exp-desc"
                className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
              >
                {t.expDescriptionLabel}
              </label>
              <input
                id="exp-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t.expDescriptionPlaceholder}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="exp-amount"
                  className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.expAmountLabel}
                </label>
                <input
                  id="exp-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-mono tabular-nums text-right text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="exp-date"
                  className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.expDateLabel}
                </label>
                <input
                  id="exp-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="exp-notes"
                className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
              >
                {t.notesOptional}
              </label>
              <input
                id="exp-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.expNotesPlaceholder}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>{t.expAddBtn}</span>
            </button>
          </form>
        </div>

        {/* Right: Category Breakdown & Ledger */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
              {t.expBreakdownTitle}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {EXPENSE_CATEGORIES.map((cat) => {
                const val = summary.byCategory[cat];
                const share =
                  summary.totalExpenses > 0
                    ? Math.round((val / summary.totalExpenses) * 100)
                    : 0;
                return (
                  <div key={cat}>
                    <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
                      <span className={`font-bold ${categoryTextColor[cat]}`}>
                        {expenseCategoryLabel(cat, t)}
                      </span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        {peso(val)} <span className="text-slate-400">({share}%)</span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${categoryBarColor[cat]}`}
                        style={{ width: `${share}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setCategoryFilter('ALL')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  categoryFilter === 'ALL'
                    ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {t.filterAll}
              </button>
              {EXPENSE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {expenseCategoryLabel(cat, t)}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.expSearchPlaceholder}
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {t.colDate}
                    </th>
                    <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {t.expColCategory}
                    </th>
                    <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {t.expColDescription}
                    </th>
                    <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {t.expColRecordedBy}
                    </th>
                    <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                      {t.expColAmount}
                    </th>
                    <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                      {t.expDeleteBtn}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-14 px-4 text-center text-sm text-slate-500 dark:text-slate-400"
                      >
                        {t.expNoExpenses}
                      </td>
                    </tr>
                  ) : (
                    filtered.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {formatExpenseDate(exp.date)}
                        </td>
                        <td className={`py-3 px-4 text-xs font-bold whitespace-nowrap ${categoryTextColor[exp.category]}`}>
                          {expenseCategoryLabel(exp.category, t)}
                        </td>
                        <td className="py-3 px-4 text-sm text-slate-800 dark:text-slate-200">
                          <div className="font-medium">{exp.description}</div>
                          {exp.notes && (
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {exp.notes}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {exp.recordedBy}
                        </td>
                        <td className="py-3 px-4 text-sm font-mono font-semibold text-rose-600 dark:text-rose-400 text-right tabular-nums whitespace-nowrap">
                          -{peso(exp.amount)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onDeleteExpense(exp.id, exp.description)}
                            aria-label={`${t.expDeleteBtn} ${exp.description}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>{t.expDeleteBtn}</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 text-right tabular-nums">
            {t.expCountText(filtered.length)}
          </p>
        </div>
      </div>
    </div>
  );
};
