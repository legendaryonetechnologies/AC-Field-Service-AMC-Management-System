import { format, parseISO, isValid } from 'date-fns';

export function formatCurrency(amount: number, currency = '₹'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency}${safe.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCurrencyCompact(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safe) >= 100000) {
    return `₹${(safe / 100000).toFixed(2)}L`;
  }
  if (Math.abs(safe) >= 1000) {
    return `₹${(safe / 1000).toFixed(1)}K`;
  }
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function formatDate(value?: string | Date | null, fmt = 'dd MMM yyyy'): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? parseISO(value) : value;
  if (!isValid(date)) return String(value);
  return format(date, fmt);
}

export function formatDateTime(value?: string | Date | null): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? parseISO(value) : value;
  if (!isValid(date)) return String(value);
  return format(date, 'dd MMM yyyy, hh:mm a');
}

export function formatHours(hours: number): string {
  if (!Number.isFinite(hours)) return '0h';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36);
}

export function sanitizeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  const formulaPrefix = /^[=+\-@\t\r]/;
  const escaped = formulaPrefix.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(escaped)) {
    return `"${escaped.replace(/"/g, '""')}"`;
  }
  return escaped;
}

export function getStatusColor(status: string): { bg: string; text: string; dot: string; border: string } {
  const s = status.toLowerCase();
  if (s.includes('completed') || s.includes('resolved') || s.includes('paid') || s.includes('fully covered') || s.includes('closed') && !s.includes('cancelled')) {
    return { bg: 'bg-[#20814F]/10', text: 'text-[#20814F] dark:text-[#6EE7B7]', dot: 'bg-[#20814F]', border: 'border-[#20814F]/25' };
  }
  if (s.includes('active') || s.includes('approved') || s.includes('accepted') || s.includes('renewed')) {
    return { bg: 'bg-[#218B72]/10', text: 'text-[#218B72] dark:text-[#79D9B6]', dot: 'bg-[#218B72]', border: 'border-[#218B72]/25' };
  }
  if (s.includes('progress') || s.includes('en route') || s.includes('arrived')) {
    return { bg: 'bg-[#0A879A]/10', text: 'text-[#0A879A] dark:text-[#70DDF2]', dot: 'bg-[#0A879A]', border: 'border-[#0A879A]/25' };
  }
  if (s.includes('assigned')) {
    return { bg: 'bg-[#8069B6]/10', text: 'text-[#8069B6] dark:text-[#C4B5FD]', dot: 'bg-[#8069B6]', border: 'border-[#8069B6]/25' };
  }
  if (s.includes('scheduled') || s.includes('upcoming')) {
    return { bg: 'bg-[#5576B8]/10', text: 'text-[#5576B8] dark:text-[#93C5FD]', dot: 'bg-[#5576B8]', border: 'border-[#5576B8]/25' };
  }
  if (s.includes('new') || s.includes('draft')) {
    return { bg: 'bg-[#3979BF]/10', text: 'text-[#3979BF] dark:text-[#93C5FD]', dot: 'bg-[#3979BF]', border: 'border-[#3979BF]/25' };
  }
  if (s.includes('parts') || s.includes('awaiting') || s.includes('pending') || s.includes('inspection') || s.includes('partial') || s.includes('expiring') || s.includes('renewal') || s.includes('review')) {
    return { bg: 'bg-[#B97C24]/10', text: 'text-[#B97C24] dark:text-[#FCD34D]', dot: 'bg-[#B97C24]', border: 'border-[#B97C24]/25' };
  }
  if (s.includes('expired') || s.includes('overdue') || s.includes('safety') || s.includes('urgent') || s.includes('rejected') || s.includes('missed') || s.includes('damaged') || s.includes('unpaid')) {
    return { bg: 'bg-[#C54A4A]/10', text: 'text-[#C54A4A] dark:text-[#FCA5A5]', dot: 'bg-[#C54A4A]', border: 'border-[#C54A4A]/25' };
  }
  return { bg: 'bg-[#929CA4]/15', text: 'text-[#536B7D] dark:text-[#B2C8D5]', dot: 'bg-[#929CA4]', border: 'border-[#929CA4]/25' };
}
