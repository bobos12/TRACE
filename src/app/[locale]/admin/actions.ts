'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { ADMIN_COOKIE, checkPassword, newToken } from '@/lib/analytics/auth';
import { rateLimit } from '@/lib/leads';

export type LoginState = { error?: 'wrong' | 'limited' };

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const ip = ((await headers()).get('x-forwarded-for') ?? 'local').split(',')[0]?.trim() || 'local';
  if (!rateLimit(`admin-login:${ip}`, 8)) return { error: 'limited' };

  const password = String(form.get('password') ?? '');
  if (!checkPassword(password)) return { error: 'wrong' };

  const { value, maxAge } = newToken();
  (await cookies()).set(ADMIN_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge,
  });
  redirect('/admin');
}

export async function logout(): Promise<void> {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect('/admin');
}
