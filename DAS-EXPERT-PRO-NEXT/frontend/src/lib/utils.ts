// Utility functions for the trading journal

export function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(' ');
}

export function formatCurrency(value: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    signDisplay: 'always',
  }).format(value);
}

export function formatNumber(value: number, decimals = 2): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatDate(date: string | Date, format: 'short' | 'long' = 'short'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const options: Intl.DateTimeFormatOptions = format === 'long'
    ? { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
    : { year: 'numeric', month: 'short', day: 'numeric' };
  return d.toLocaleDateString(undefined, options);
}

export function formatDateTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getRiskColor(rMultiple: number | null): string {
  if (rMultiple === null) return 'text-gray-400';
  if (rMultiple >= 2) return 'text-green-600 dark:text-green-400';
  if (rMultiple >= 1) return 'text-blue-600 dark:text-blue-400';
  if (rMultiple >= 0) return 'text-yellow-600 dark:text-yellow-400';
  if (rMultiple >= -1) return 'text-orange-600 dark:text-orange-400';
  return 'text-red-600 dark:text-red-400';
}

export function getTradeStatusColor(status: string): string {
  switch (status) {
    case 'closed':
      return 'text-green-600 dark:text-green-400';
    case 'open':
      return 'text-blue-600 dark:text-blue-400';
    default:
      return 'text-gray-600 dark:text-gray-400';
  }
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}

export function calculatePercentChange(oldValue: number, newValue: number): number {
  if (oldValue === 0) return newValue > 0 ? 100 : 0;
  return ((newValue - oldValue) / oldValue) * 100;
}

export function formatPips(value: number | null | undefined, currency?: string): string {
  if (value === null || value === undefined) return '—';

  // For forex/jForex, 1 pip = 0.0001 for most pairs, 0.01 for JPY pairs
  // We'll display the value multiplied by 10000 (points to pips conversion)
  const pips = Math.abs(value) * 10000;

  if (pips < 1) {
    return formatCurrency(value, currency);
  }

  const sign = value >= 0 ? '+' : '';

  return `${sign}${pips.toFixed(0)} pips`;
}