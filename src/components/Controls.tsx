import React, { useEffect, useState } from 'react';
import { CalendarClock, ChevronDown, Moon, Sun } from 'lucide-react';
import { LANGUAGE_LABELS, Language, Translations } from '../i18n/translations';
import {
  DEFAULT_TIME_ZONE,
  OrderStateId,
  ProcessingStep,
  formatLiveDateTime,
  orderDisplayStatus,
} from '../engine/shopEngine';

export type ThemeMode = 'light' | 'dark';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
  t: Translations;
  compact?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ theme, onToggle, t, compact = false }) => {
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? t.lightMode : t.nightMode}
      title={isDark ? t.lightMode : t.nightMode}
      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
    >
      {isDark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-sky-600" />}
      {!compact && <span className="hidden sm:inline">{isDark ? t.lightMode : t.nightMode}</span>}
    </button>
  );
};

interface LanguageSelectorProps {
  lang: Language;
  onChange: (lang: Language) => void;
  t: Translations;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ lang, onChange, t }) => {
  const langs: Language[] = ['en', 'tl', 'ceb'];
  return (
    <div className="relative inline-flex items-center shrink-0">
      <select
        aria-label={t.languageLabel}
        title={t.languageLabel}
        value={lang}
        onChange={(e) => onChange(e.target.value as Language)}
        className="appearance-none rounded-xl border border-slate-300 bg-white py-1.5 pl-3 pr-8 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus:border-slate-900 focus:outline-none focus:ring-3 focus:ring-sky-500/25 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 dark:focus:border-sky-400 cursor-pointer"
      >
        {langs.map((code) => (
          <option
            key={code}
            value={code}
            className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
          >
            {LANGUAGE_LABELS[code]}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-600 dark:text-slate-300"
      />
    </div>
  );
};

interface LiveDateTimeBadgeProps {
  timeZone?: string;
  className?: string;
}

export const LiveDateTimeBadge: React.FC<LiveDateTimeBadgeProps> = ({
  timeZone = DEFAULT_TIME_ZONE,
  className = '',
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const { dateText, timeText } = formatLiveDateTime(now, timeZone);

  return (
    <div
      title={`${dateText} · ${timeText} · Asia/Manila (PHT, UTC+8)`}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 whitespace-nowrap shrink-0 ${className}`}
    >
      <CalendarClock className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
      <span className="font-medium">{dateText}</span>
      <span className="text-slate-300 dark:text-slate-600">·</span>
      <span className="font-mono font-semibold tabular-nums">{timeText}</span>
      <span className="rounded bg-sky-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-800 dark:bg-sky-950/70 dark:text-sky-300">
        PHT
      </span>
    </div>
  );
};

interface StatusLabelProps {
  state: OrderStateId;
  processingStep?: ProcessingStep;
  t: Translations;
}

export const StatusLabel: React.FC<StatusLabelProps> = ({ state, processingStep, t }) => {
  const text = orderDisplayStatus(state, t, processingStep);
  let cls =
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';

  if (processingStep === 'RECEIVED') {
    cls =
      'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';
  } else if (processingStep === 'DRYING') {
    cls =
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800/70';
  } else if (processingStep === 'IRONING') {
    cls =
      'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/70';
  } else if (state === 'QUEUED' || state === 'RUNNING') {
    cls =
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70';
  } else if (state === 'READY') {
    cls =
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70';
  } else if (state === 'PICKED_UP') {
    cls =
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70';
  } else if (state === 'VOID') {
    cls =
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70';
  }

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls}`}
    >
      {text}
    </span>
  );
};
