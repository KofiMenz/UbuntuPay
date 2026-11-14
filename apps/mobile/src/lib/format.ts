import { COLLECTIONS, MIN_GIFT_PESEWAS, MAX_GIFT_PESEWAS, NETWORKS } from '@/lib/constants';
import type { NetworkCode } from '@/types';

export function formatGHS(pesewas: number, opts: { decimals?: boolean; symbol?: boolean } = {}): string {
  const { decimals = true, symbol = true } = opts;
  const value = (Number.isFinite(pesewas) ? pesewas : 0) / 100;
  const formatted = value.toLocaleString('en-GH', {
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  });
  return symbol ? `GHS ${formatted}` : formatted;
}

export function formatGHSShort(pesewas: number): string {
  const value = pesewas / 100;
  if (value >= 1000) return `GHS ${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
  return formatGHS(pesewas, { decimals: value % 1 !== 0 });
}

export function formatAmountInput(text: string): string {
  const cleaned = text.replace(/[^0-9.]/g, '');
  const [whole, ...rest] = cleaned.split('.');
  if (rest.length === 0) return whole;
  return `${whole}.${rest.join('').slice(0, 2)}`;
}

export function amountToPesewas(text: string): number {
  const n = Number.parseFloat(text);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

export function isValidGift(pesewas: number): boolean {
  return Number.isInteger(pesewas) && pesewas >= MIN_GIFT_PESEWAS && pesewas <= MAX_GIFT_PESEWAS;
}

export function formatDate(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateShort(iso?: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function formatTime(iso?: string): string {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  return `${formatDate(iso)} · ${formatTime(iso)}`;
}

export function timeAgo(iso?: string): string {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return formatDateShort(iso);
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function normalizeGhanaPhone(input: string): string {
  const digits = input.replace(/[^\d+]/g, '').replace(/^00/, '+');
  if (digits.startsWith('+233')) return `0${digits.slice(4)}`.slice(0, 10);
  if (digits.startsWith('233')) return `0${digits.slice(3)}`.slice(0, 10);
  return digits.replace(/^\+/, '').slice(0, 10);
}

export function isValidGhanaPhone(input: string): boolean {
  const phone = normalizeGhanaPhone(input);
  return /^0(2|5)\d{8}$/.test(phone);
}

export function formatPhone(phone: string): string {
  const p = normalizeGhanaPhone(phone);
  if (p.length !== 10) return phone;
  return `${p.slice(0, 3)} ${p.slice(3, 6)} ${p.slice(6)}`;
}

export function networkFromPhone(input: string): NetworkCode {
  const phone = normalizeGhanaPhone(input);
  if (/^0(24|54|55|59)/.test(phone)) return 'MTN';
  if (/^0(20|50)/.test(phone)) return 'TELECEL';
  if (/^0(26|27|56|57)/.test(phone)) return 'AT';
  return 'MTN';
}

export function networkName(code: NetworkCode): string {
  return NETWORKS.find((n) => n.code === code)?.name ?? code;
}

export function eraGradient(slug: string) {
  return COLLECTIONS.find((c) => c.slug === slug);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function makeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 7).toUpperCase();
  const time = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}_${time}${random}`;
}

export function makeReference(prefix: 'UBP-MSG' | 'UBP-PAY' | 'UBP-TIX' = 'UBP-MSG'): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `${prefix}-${out}`;
}

export function makeDeliveryRef(): string {
  return `UBPD-${makeReference('UBP-MSG').split('-')[1]}`;
}

export function applyTemplate(body: string, values: { name?: string; sender?: string; years?: string; relationship?: string } = {}): string {
  return body
    .replaceAll('{name}', values.name?.trim() || 'friend')
    .replaceAll('{sender}', values.sender?.trim() || 'Someone who cares')
    .replaceAll('{years}', values.years?.trim() || 'Many')
    .replaceAll('{relationship}', values.relationship?.trim() || 'friend');
}

export function maskPhone(phone: string): string {
  const p = normalizeGhanaPhone(phone);
  if (p.length < 7) return phone;
  return `${p.slice(0, 3)} *** ${p.slice(-4)}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
