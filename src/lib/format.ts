import { Course, Currency } from '../types';

export function formatCurrency(amount: number, currency: Currency): string {
  if (amount === 0) return 'Free';
  if (currency === 'ETB') {
    return `${Math.round(amount).toLocaleString('en-US')} ETB`;
  }
  return `$${amount.toFixed(2)}`;
}

export function getCoursePrice(course: Course, currency: Currency) {
  const base = currency === 'ETB' ? course.priceETB : course.priceUSD;
  const discountPercent = course.discountPercent || 0;
  const final = discountPercent > 0 ? base * (1 - discountPercent / 100) : base;
  return {
    base,
    final: currency === 'ETB' ? Math.round(final) : Number(final.toFixed(2)),
    discountPercent,
    isFree: base === 0 || final === 0,
  };
}

export function countLessons(course: Course): number {
  return course.sections.reduce((acc, s) => acc + s.lessons.length, 0);
}

export function parseDurationToMinutes(dur: string): number {
  const parts = dur.split(':').map(Number);
  if (parts.length === 2) return parts[0] + parts[1] / 60;
  if (parts.length === 3) return parts[0] * 60 + parts[1] + parts[2] / 60;
  return 0;
}

export function formatTotalDuration(course: Course): string {
  const totalMins = course.sections.reduce(
    (acc, s) => acc + s.lessons.reduce((lAcc, l) => lAcc + parseDurationToMinutes(l.duration || '15:00'), 0),
    0
  );
  const hours = Math.floor(totalMins / 60);
  const mins = Math.round(totalMins % 60);
  if (hours === 0) return `${mins}m`;
  return `${hours}h ${mins}m`;
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
