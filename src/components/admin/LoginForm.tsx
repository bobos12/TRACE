'use client';

import { useActionState } from 'react';
import { login, type LoginState } from '@/app/[locale]/admin/actions';
import { buttonClasses } from '@/components/ui/buttonStyles';

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="admin-password" className="label text-ink">
          Password
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? 'admin-password-msg' : undefined}
          className="h-11 w-full rounded-sm border border-line-strong bg-surface-raised px-3 text-ink hover:border-ink-muted focus:border-ink focus:shadow-[var(--focus-ring)] focus:outline-none aria-invalid:border-danger"
        />
        {state.error ? (
          <p id="admin-password-msg" role="alert" className="body-sm m-0 text-danger">
            {state.error === 'limited' ? 'Too many tries. Wait a few minutes and try again.' : 'That password is not right.'}
          </p>
        ) : null}
      </div>
      <button type="submit" disabled={pending} className={buttonClasses({ variant: 'primary', size: 'lg', block: true })}>
        {pending ? 'Checking…' : 'Open dashboard'}
      </button>
    </form>
  );
}
