const money = new Intl.NumberFormat('en-GH', {
  style: 'currency',
  currency: 'GHS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compact = new Intl.NumberFormat('en-GH', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatMoney(pesewas: number | null | undefined): string {
  if (pesewas === null || pesewas === undefined) return '—';
  return money.format(pesewas / 100);
}

export function formatMoneyCompact(pesewas: number | null | undefined): string {
  if (pesewas === null || pesewas === undefined) return '—';
  return `GHS ${compact.format(pesewas / 100)}`;
}

export function toPesewas(ghs: string | number): number {
  return Math.round(Number(ghs) * 100);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelative(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit);
  }
  return 'just now';
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function titleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function networkLabel(network: string | null | undefined): string {
  if (network === 'MTN') return 'MTN MoMo';
  if (network === 'TELECEL') return 'Telecel Cash';
  if (network === 'AT') return 'AT Money';
  return network ?? '—';
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(days: number): Date {
  return new Date(Date.now() + days * 86400000);
}

export function fileUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (url.startsWith('/api') || url.startsWith('/uploads')) return url;
  try {
    const parsed = new URL(url);
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return url;
  }
}
