import 'server-only';
import { ABB_ACTIONS, ABB_SYSTEM_PROMPT } from './abb-bonding';
import { BAIL_CRAFT } from './craft';
import { ER_ACTIONS, ER_JAILS, ER_PROMPT } from './ellison-reyes';
import { IW_ACTIONS, IW_PROMPT } from './ironwood';
import { SC_ACTIONS, SC_PROMPT } from './steel-city';
import { TB_ACTIONS, TB_CLIENT_PROMPT, TB_COPILOT_PROMPT, TB_DRAFT_PROMPT } from './trace-bail';

export interface DemoAssistant {
  prompt: string;
  /** The next-step buttons this demo's page can render. */
  actions: readonly string[];
  /** Returns a bail amount for the page's price card. */
  quote?: boolean;
  /** Jail ids the page has a card for. */
  jails?: readonly string[];
  /** Returns the lead as the agent on call would see it. */
  lead?: boolean;
  /** Accepts sample data from the page (a roster, a CRM snapshot). */
  context?: boolean;
  temperature?: number;
}

const withCraft = (prompt: string) => `${prompt}\n\n${BAIL_CRAFT}`;

/** Every demo's assistant. One Gemini key serves them all. */
export const ASSISTANTS: Record<string, DemoAssistant> = {
  'abb-bonding': { prompt: withCraft(ABB_SYSTEM_PROMPT), actions: ABB_ACTIONS },
  'ellison-reyes': { prompt: withCraft(ER_PROMPT), actions: ER_ACTIONS, quote: true, jails: ER_JAILS },
  'steel-city': { prompt: withCraft(SC_PROMPT), actions: SC_ACTIONS, context: true },
  ironwood: { prompt: withCraft(IW_PROMPT), actions: IW_ACTIONS, lead: true },
  'trace-bail': { prompt: TB_COPILOT_PROMPT, actions: TB_ACTIONS, context: true, temperature: 0.2 },
  'trace-bail-client': { prompt: TB_CLIENT_PROMPT, actions: [], context: true, temperature: 0.9 },
  'trace-bail-draft': { prompt: TB_DRAFT_PROMPT, actions: [], context: true },
};
