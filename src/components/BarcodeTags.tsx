import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Tag } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { Order, orderNumber, serviceLabel } from '../engine/shopEngine';

const CODE39_MAP: Record<string, string> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  '.': 'wwnnnnwnn',
  ' ': 'nwwnnnwnn',
  $: 'nwnwnwnnn',
  '/': 'nwnwnnnwn',
  '+': 'nwnnnwnwn',
  '%': 'nnnwnwnwn',
  '*': 'nwnnwnwnn',
};

interface Barcode39SVGProps {
  value: string;
  height?: number;
  className?: string;
}

const Barcode39SVG: React.FC<Barcode39SVGProps> = ({
  value,
  height = 38,
  className = '',
}) => {
  const sanitized = value.toUpperCase().replace(/[^0-9A-Z\-. $/+%]/g, '');
  const full = `*${sanitized}*`;
  const narrow = 1.6;
  const wide = 4;
  const gap = narrow;
  const quietZone = 8;

  const bars: { x: number; w: number }[] = [];
  let cursor = quietZone;

  for (let cIdx = 0; cIdx < full.length; cIdx++) {
    const ch = full[cIdx];
    const pattern = CODE39_MAP[ch] || CODE39_MAP['-'];
    for (let i = 0; i < pattern.length; i++) {
      const w = pattern[i] === 'w' ? wide : narrow;
      if (i % 2 === 0) {
        bars.push({ x: cursor, w });
      }
      cursor += w;
    }
    if (cIdx < full.length - 1) {
      cursor += gap;
    }
  }

  const totalWidth = cursor + quietZone;

  return (
    <div className={`inline-flex flex-col items-center rounded-lg bg-white px-2.5 py-2 border border-slate-200 ${className}`}>
      <svg
        viewBox={`0 0 ${totalWidth} ${height}`}
        className="w-full max-w-[220px] h-auto"
        style={{ height }}
        role="img"
        aria-label={value}
      >
        <rect x={0} y={0} width={totalWidth} height={height} fill="#ffffff" />
        {bars.map((bar, idx) => (
          <rect key={idx} x={bar.x} y={0} width={bar.w} height={height} fill="#0f172a" />
        ))}
      </svg>
      <span className="mt-1 font-mono text-[11px] font-bold tracking-wider text-slate-900 tabular-nums">
        {value}
      </span>
    </div>
  );
};

interface ClaimTicketCodeStripProps {
  order: Order;
  t: Translations;
}

export const ClaimTicketCodeStrip: React.FC<ClaimTicketCodeStripProps> = ({ order, t }) => {
  const code = orderNumber(order);
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
          {t.claimTicketBarcode}
        </span>
        <span className="text-xs font-semibold text-sky-700 dark:text-sky-400 tabular-nums">
          {t.bagCountShort(order.bagCount)}
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <div className="rounded-lg bg-white p-2 border border-slate-200 shrink-0">
          <QRCodeSVG value={code} size={74} level="M" bgColor="#ffffff" fgColor="#0f172a" />
        </div>
        <Barcode39SVG value={code} height={42} />
      </div>
    </div>
  );
};

interface BagTagCardProps {
  order: Order;
  bagNumber: number;
  tagCode: string;
  t: Translations;
}

export const BagTagCard: React.FC<BagTagCardProps> = ({ order, bagNumber, tagCode, t }) => {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-950 break-inside-avoid">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 mb-3 dark:border-slate-800">
        <div className="flex items-center gap-1.5 min-w-0">
          <Tag className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
          <span className="font-display text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
            {order.customerName}
          </span>
        </div>
        <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700 tabular-nums whitespace-nowrap dark:bg-sky-950/70 dark:text-sky-300">
          {t.bagOfTotal(bagNumber, order.bagCount)}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="rounded-lg bg-white p-1.5 border border-slate-200 shrink-0">
          <QRCodeSVG value={tagCode} size={68} level="M" bgColor="#ffffff" fgColor="#0f172a" />
        </div>
        <div className="flex-1 min-w-0 flex flex-col items-center sm:items-end gap-1.5 w-full">
          <Barcode39SVG value={tagCode} height={32} className="w-full" />
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-full">
            {serviceLabel(order.serviceId, t)} · {order.contact}
          </p>
        </div>
      </div>
    </div>
  );
};
