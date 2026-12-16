'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@/components/ui/Icon';
import type { BailBonds } from '@/lib/content';
import { cn } from '@/lib/cn';
import { Phone, StatusBar } from './Frames';

type Assistant = BailBonds['assistant'];
type Message = { role: 'user' | 'assistant'; text: string };
type Lead = { title: string; body: string };

const chip =
  'rounded-full border border-line-strong bg-surface px-3.5 py-2 text-[13px] font-medium text-ink transition-colors duration-[160ms] ease-mark hover:border-ink';

/**
 * The assistant, working: ask it anything and the AI answers as Ironwood, a
 * fictional agency (src/lib/demo-assistants/ironwood.ts). Once the visitor has
 * said something an agent could act on, the lead lands on the on-call agent's
 * phone beside it, in the assistant's own summary.
 *
 * The log is a polite live region.
 */
export function AssistantDemo({
  copy,
  initial,
  compact = false,
}: {
  copy: Assistant;
  initial: string;
  /** Leave the agent's phone off small screens, where it doubles the height. */
  compact?: boolean;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [chips, setChips] = useState(copy.questions);
  const [typing, setTyping] = useState(false);
  const [failed, setFailed] = useState(false);
  const [lead, setLead] = useState<Lead | null>(null);
  const [draft, setDraft] = useState('');
  const logRef = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  // Keep the newest message in view — scroll the log, never the page.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' });
  }, [messages, typing, failed]);

  const answer = async (history: Message[]) => {
    const controller = new AbortController();
    request.current = controller;
    setTyping(true);
    setFailed(false);
    setChips([]);
    try {
      const res = await fetch('/api/demo-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ site: 'ironwood', messages: history.slice(-24) }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { reply: string; chips: string[]; lead?: Lead };
      setMessages([...history, { role: 'assistant', text: data.reply }]);
      setChips(data.chips);
      if (data.lead?.title) setLead(data.lead);
    } catch {
      if (controller.signal.aborted) return;
      setFailed(true);
    }
    setTyping(false);
  };

  const ask = (value: string) => {
    const text = value.trim();
    if (!text || typing) return;
    // A question that never got its answer is replaced, not stacked.
    const history: Message[] = [...(failed ? messages.slice(0, -1) : messages), { role: 'user', text }];
    setMessages(history);
    setDraft('');
    void answer(history);
  };

  const reset = () => {
    request.current?.abort();
    setMessages([]);
    setChips(copy.questions);
    setTyping(false);
    setFailed(false);
    setLead(null);
  };

  const log: Message[] = [{ role: 'assistant', text: copy.greeting }, ...messages];
  if (failed) log.push({ role: 'assistant', text: copy.offline });

  return (
    <div className="grid grid-cols-1 items-end gap-8 sm:grid-cols-[1fr_minmax(0,220px)] md:gap-10">
      {/* The chat widget, as it sits on the agency's site. */}
      <div className="flex h-[580px] flex-col sm:h-[500px] overflow-hidden rounded-md border border-line-strong bg-surface-raised shadow-float">
        <div className="band-carbon flex items-center gap-3 px-4 py-3.5">
          <span className="at-cut grid size-10 place-items-center bg-ink text-[17px] font-semibold text-surface" style={{ '--cut': '8px' } as CSSProperties}>
            {initial}
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-[14px] font-semibold">{copy.name}</span>
            <span className="flex items-center gap-1.5 text-[12px] text-ink-muted">
              <span className="size-1.5 rounded-full bg-success" /> {copy.status}
            </span>
          </span>
          <span className="ms-auto hidden font-mono text-[10px] sm:inline tracking-[0.12em] text-ink-faint uppercase">{copy.demoNote}</span>
        </div>

        <div
          ref={logRef}
          role="log"
          aria-live="polite"
          aria-label={copy.name}
          className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-5"
        >
          {log.map((m, i) => (
            <div
              key={i}
              className={cn('bb-arrive flex max-w-[85%] flex-col gap-2', m.role === 'user' ? 'items-end self-end' : 'items-start')}
            >
              <span className="sr-only">{m.role === 'user' ? copy.you : copy.name}: </span>
              <p
                className={cn(
                  'px-3.5 py-2.5 text-[14px] leading-[1.5]',
                  m.role === 'user'
                    ? 'rounded-md rounded-ee-none bg-ink text-surface'
                    : 'rounded-md rounded-es-none bg-surface-sunken text-ink',
                )}
              >
                {m.text}
              </p>
            </div>
          ))}
          {typing ? (
            <span className="bb-typing flex w-fit gap-1 rounded-md rounded-es-none bg-surface-sunken px-3.5 py-3.5" aria-hidden="true">
              <span className="size-1.5 rounded-full bg-ink-muted" />
              <span className="size-1.5 rounded-full bg-ink-muted" />
              <span className="size-1.5 rounded-full bg-ink-muted" />
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-3 border-t border-line px-4 py-4">
          <div className="flex flex-wrap gap-2">
            {failed ? (
              <button type="button" onClick={() => void answer(messages)} className={chip}>
                {copy.retry}
              </button>
            ) : (
              chips.map((q) => (
                <button key={q} type="button" onClick={() => ask(q)} className={chip}>
                  {q}
                </button>
              ))
            )}
            {messages.length > 1 ? (
              <button type="button" onClick={reset} className={cn(chip, 'inline-flex items-center gap-1.5 text-ink-muted')}>
                <Icon name="arrow-right" size={14} className="rotate-180" /> {copy.reset}
              </button>
            ) : null}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(draft);
            }}
            className="flex h-11 items-center rounded-md border border-line-strong bg-surface ps-3.5 focus-within:border-ink"
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={1500}
              autoComplete="off"
              aria-label={copy.inputLabel}
              placeholder={copy.inputPlaceholder}
              className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none focus-visible:shadow-none! focus-visible:outline-none! placeholder:text-ink-muted sm:text-[14px]"
            />
            <button type="submit" aria-label={copy.send} className="grid size-11 flex-none place-items-center text-ink">
              <Icon name="arrow-right" size={18} />
            </button>
          </form>
        </div>
      </div>

      {/* The agent on call, asleep until the lead lands. */}
      <figure className={cn('mx-auto w-full max-w-[180px] flex-col gap-3 sm:max-w-[220px]', compact ? 'hidden sm:flex' : 'flex')}>
        <Phone>
          <div className="flex h-full w-full flex-col bg-surface-sunken text-ink">
            <StatusBar time={copy.lockTime} />
            <div className="flex flex-col items-center pt-10 pb-8">
              <span className="text-[13px] text-ink-muted">{copy.lockDate}</span>
              <span className="text-[76px] font-semibold leading-none tracking-[-0.04em] tabular-nums">{copy.lockTime}</span>
            </div>
            <div className="px-3">
              {lead ? (
                <div className="bb-arrive flex flex-col gap-2 rounded-[14px] bg-surface-raised p-3.5 shadow-float">
                  <span className="flex items-center gap-2 text-[11px] text-ink-muted">
                    <span className="at-cut grid size-5 place-items-center bg-ink text-[10px] font-semibold text-surface" style={{ '--cut': '4px' } as CSSProperties}>
                      {initial}
                    </span>
                    {copy.notification.app}
                    <span className="ms-auto">{copy.notification.when}</span>
                  </span>
                  <span className="text-[14px] font-semibold leading-snug">{lead.title}</span>
                  <span className="text-[12.5px] leading-[1.45] text-ink-muted">{lead.body}</span>
                  <span className="mt-1 grid grid-cols-2 gap-2">
                    {copy.notification.actions.map((a, i) => (
                      <span
                        key={a}
                        className={cn(
                          'flex h-8 items-center justify-center rounded-md text-[12px] font-semibold',
                          i === 0 ? 'bg-nuqta text-on-nuqta' : 'bg-surface-sunken text-ink',
                        )}
                      >
                        {a}
                      </span>
                    ))}
                  </span>
                </div>
              ) : (
                <div className="flex h-[150px] items-center justify-center rounded-[14px] border border-dashed border-line text-[12px] text-ink-faint">
                  {copy.waiting}
                </div>
              )}
            </div>
          </div>
        </Phone>
        <figcaption className="text-center font-mono text-[11px] tracking-[0.1em] text-ink-faint uppercase">
          {copy.phoneTitle}
        </figcaption>
      </figure>
    </div>
  );
}

export default AssistantDemo;
