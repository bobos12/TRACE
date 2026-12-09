import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

/**
 * The dashboard's lock. ADMIN_PASSWORD (server-only) is the password; a
 * successful login sets an httpOnly cookie signed with a key derived from it,
 * so changing the password signs everyone out. Without ADMIN_PASSWORD the
 * dashboard stays locked.
 */

export const ADMIN_COOKIE = 'trace_admin';
const TTL_SECONDS = 30 * 24 * 3600;

function key(): string | null {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return null;
  return createHash('sha256').update(`trace-admin:${process.env.ADMIN_SESSION_SECRET ?? ''}:${pw}`).digest('hex');
}

function sign(exp: number, k: string): string {
  return createHmac('sha256', k).update(String(exp)).digest('hex');
}

const same = (a: string, b: string) => {
  const x = createHash('sha256').update(a).digest();
  const y = createHash('sha256').update(b).digest();
  return timingSafeEqual(x, y);
};

export function hasAdminPassword(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function checkPassword(input: string): boolean {
  const pw = process.env.ADMIN_PASSWORD;
  return Boolean(pw) && same(input, pw!);
}

export function newToken(): { value: string; maxAge: number } {
  const exp = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  return { value: `${exp}.${sign(exp, key()!)}`, maxAge: TTL_SECONDS };
}

export async function isAdmin(): Promise<boolean> {
  const k = key();
  if (!k) return false;
  const raw = (await cookies()).get(ADMIN_COOKIE)?.value ?? '';
  const [expStr, sig] = raw.split('.');
  const exp = Number(expStr);
  if (!sig || !Number.isFinite(exp) || exp < Date.now() / 1000) return false;
  return same(sig, sign(exp, k));
}
