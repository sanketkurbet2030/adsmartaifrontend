import type { CurrencyCode, DateRangePreset } from '../types';

const CURRENCY_LOCALE: Record<CurrencyCode, { locale: string; symbol: string }> = {
  INR: { locale: 'en-IN', symbol: '₹' },
  USD: { locale: 'en-US', symbol: '$' },
  EUR: { locale: 'de-DE', symbol: '€' },
  GBP: { locale: 'en-GB', symbol: '£' },
};

export function formatCurrency(value: number, currency: CurrencyCode = 'INR'): string {
  const safe = Number.isFinite(value) ? value : 0;
  const cfg = CURRENCY_LOCALE[currency] ?? CURRENCY_LOCALE.INR;
  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: Math.abs(safe) >= 1000 ? 0 : 2,
    }).format(safe);
  } catch {
    return `${cfg.symbol}${safe.toFixed(0)}`;
  }
}

export function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(safe);
}

export function formatPercent(value: number, decimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals)}%`;
}

export function formatRatio(value: number, suffix = 'x'): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(2)}${suffix}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function filterByDateRange<T extends { date: string }>(
  items: T[],
  preset: DateRangePreset,
  referenceDate?: Date,
): T[] {
  if (preset === 'all' || items.length === 0) return items;

  const daysMap: Record<Exclude<DateRangePreset, 'all'>, number> = {
    '7d': 7,
    '30d': 30,
    '90d': 90,
  };
  const windowDays = daysMap[preset];

  // Anchor to the latest dataset date if referenceDate isn't specified, or today
  const parsedDates = items
    .map((item) => Date.parse(item.date))
    .filter((t) => !Number.isNaN(t));

  if (parsedDates.length === 0) return items;
  const anchorMs = referenceDate ? referenceDate.getTime() : Math.max(...parsedDates);
  const cutoffMs = anchorMs - windowDays * 24 * 60 * 60 * 1000;

  return items.filter((item) => {
    const ts = Date.parse(item.date);
    if (Number.isNaN(ts)) return true;
    return ts >= cutoffMs && ts <= anchorMs + 86400000;
  });
}

export function sanitizeId(input: string): string {
  return input.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}
