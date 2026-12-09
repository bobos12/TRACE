/** US Eastern, like the rest of the site (matches TZ in lib/analytics/queries). */
const TZ = 'America/New_York';

export const n = (v: number) => Math.round(v).toLocaleString('en-US');

export const pct = (v: number, digits = 0) => `${(v * 100).toFixed(digits)}%`;

export function ratio(a: number, b: number): number {
  return b > 0 ? a / b : 0;
}

export function dur(seconds: number): string {
  const s = Math.round(seconds);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, '0')}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
}

export function when(t: string | Date, withDate = true): string {
  return new Date(t).toLocaleString('en-US', {
    timeZone: TZ,
    ...(withDate ? { month: 'short', day: 'numeric' } : {}),
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function ago(t: string | Date): string {
  const s = Math.max(0, (Date.now() - new Date(t).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

/** A bucket label from 'YYYY-MM-DDTHH:MI' (already Eastern), no timezone math. */
export function bucketLabel(b: string, unit: 'hour' | 'day' | 'week'): string {
  const [date, time] = b.split('T');
  const [, m, d] = (date ?? '').split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = `${months[(m ?? 1) - 1]} ${d}`;
  if (unit !== 'hour') return unit === 'week' ? `Week of ${day}` : day;
  const h = Number((time ?? '0').slice(0, 2));
  return `${day}, ${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
}

export const flag = (country: string | null) => country ?? '—';

export function place(s: { city: string | null; region: string | null; country: string | null }): string {
  return [s.city, s.region, s.country].filter(Boolean).join(', ') || 'Unknown location';
}
