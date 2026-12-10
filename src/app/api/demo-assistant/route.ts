import { z } from 'zod';
import { rateLimit } from '@/lib/leads';
import { ABB_ACTIONS, ABB_SYSTEM_PROMPT } from '@/lib/demo-assistants/abb-bonding';

/**
 * The client demos' AI assistant (public/demos/<site>/). Same Gemini key as
 * the site chat; each demo has its own knowledge (src/lib/demo-assistants/).
 * Answers as JSON — reply, language, urgency, next-step actions and follow-up
 * chips — so the demo can render buttons instead of parsing prose. Without a
 * key it answers 503 and the demo says so and offers a phone call instead.
 */

/** Each demo: its knowledge, and the next-step buttons its page can render. */
const SITES: Record<string, { prompt: string; actions: readonly string[] }> = {
  'abb-bonding': { prompt: ABB_SYSTEM_PROMPT, actions: ABB_ACTIONS },
};

const MODELS = [
  ...new Set([process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.1-flash-lite']),
];
const MINIMAL_THINKING = new Set(['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
const PER_MODEL_MS = 7_000;

const bodySchema = z.object({
  site: z.enum(Object.keys(SITES) as [string, ...string[]]),
  page: z.string().max(40).regex(/^[\w-]*$/).optional(),
  /** The language the visitor picked in the assistant. */
  lang: z.enum(['en', 'es']).optional(),
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(24),
});

function replySchema(actions: readonly string[]) {
  return z.object({
    reply: z.string().min(1).max(1500),
    lang: z.enum(['en', 'es']).catch('en'),
    urgent: z.boolean().catch(false),
    actions: z.array(z.string()).catch([]).transform((a) => a.filter((x) => actions.includes(x)).slice(0, 3)),
    chips: z.array(z.string().max(60)).catch([]).transform((c) => c.slice(0, 3)),
  });
}

function responseSchema(actions: readonly string[]) {
  return {
    type: 'OBJECT',
    properties: {
      reply: { type: 'STRING' },
      lang: { type: 'STRING', enum: ['en', 'es'] },
      urgent: { type: 'BOOLEAN' },
      actions: { type: 'ARRAY', items: { type: 'STRING', enum: [...actions] } },
      chips: { type: 'ARRAY', items: { type: 'STRING' } },
    },
    required: ['reply', 'lang', 'urgent', 'actions', 'chips'],
  };
}

export async function POST(request: Request) {
  const h = request.headers;
  const origin = h.get('origin');
  const host = h.get('x-forwarded-host') ?? h.get('host');
  if (!origin || !host || new URL(origin).host !== host) return Response.json({ error: 'forbidden' }, { status: 403 });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return Response.json({ error: 'offline' }, { status: 503 });

  const ip = (h.get('x-forwarded-for') ?? 'local').split(',')[0]?.trim() || 'local';
  if (!rateLimit(`assistant:${ip}`, 40)) return Response.json({ error: 'rate' }, { status: 429 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'invalid' }, { status: 400 });

  const { site, page, lang, messages } = parsed.data;
  const turns = messages.slice(Math.max(0, messages.findIndex((m) => m.role === 'user')));
  if (turns.at(-1)?.role !== 'user') return Response.json({ error: 'invalid' }, { status: 400 });

  const { prompt, actions } = SITES[site]!;
  const system = `${prompt}\n\n# Context\nThe visitor is on the "${page || 'home'}" page. ${lang === 'es' ? 'The visitor chose Spanish: reply in Spanish unless they write in English. ' : ''}Today is ${new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York', weekday: 'long', hour: 'numeric' })} Eastern.`;

  // A busy moment at Google usually passes in seconds: the fast model gets one more try at the end.
  for (const model of [...MODELS, MODELS[0]!]) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(PER_MODEL_MS)]),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: turns.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] })),
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 1024,
            responseMimeType: 'application/json',
            responseSchema: responseSchema(actions),
            thinkingConfig: { thinkingLevel: MINIMAL_THINKING.has(model) ? 'minimal' : 'low' },
          },
        }),
      });
      if (!res.ok) {
        console.error('[demo-assistant]', model, res.status, (await res.text().catch(() => '')).slice(0, 200));
        continue;
      }
      const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
      const text = data.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? '').join('') ?? '';
      const out = replySchema(actions).safeParse(JSON.parse(text));
      if (out.success) return Response.json({ ...out.data, model });
      console.error('[demo-assistant] bad shape', model, text.slice(0, 200));
    } catch (error) {
      if (request.signal.aborted) return Response.json({ error: 'aborted' }, { status: 499 });
      console.error('[demo-assistant]', model, (error as Error).message);
    }
  }
  return Response.json({ error: 'upstream' }, { status: 502 });
}
