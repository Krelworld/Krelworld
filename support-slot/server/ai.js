// Optional Claude-powered helpers (only active when ANTHROPIC_API_KEY or an `ant auth login`
// profile is available and AI is enabled in Settings). Everything works without them.
//  - extractLineup: read a pasted Instagram caption / gig poster image and return the billed acts.
//  - researchRepresentation: web-research an artist's management, agents and official Instagram,
//    returning only items with a citing URL.
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { getSetting } from './db.js';

const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-5-5';
let client = null;
export function aiEnabled() {
  if (getSetting('ai_enabled', true) === false) return false;
  return !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE || process.env.AI_USE_PROFILE);
}
function c() { return (client ||= new Anthropic()); }

const Lineup = z.object({
  event_date: z.string().nullable().describe('YYYY-MM-DD if stated, else null'),
  venue: z.string().nullable(),
  performers: z.array(z.object({
    name: z.string(),
    role: z.enum(['headliner', 'co_headliner', 'support', 'special_guest', 'unknown']),
    instagram_handle: z.string().nullable().describe('Only if explicitly @-tagged in the text/poster'),
    locality_hint: z.enum(['local', 'touring', 'unknown']).describe('Only from explicit wording, e.g. "Boston\'s own" or a tour name'),
    evidence: z.string().describe('The exact words or poster text this came from'),
  })),
  support_tba: z.boolean(),
  notes: z.string().nullable(),
});

function guard(resp) {
  if (resp.stop_reason === 'refusal') throw new Error('Claude declined this request');
  if (resp.stop_reason === 'max_tokens') throw new Error('Response was cut off');
}

/** Extract the billed lineup from caption text and/or a poster image. */
export async function extractLineup({ text = '', image = null, context = '' }) {
  if (!aiEnabled()) throw new Error('AI features are not configured');
  const content = [];
  if (image) content.push({ type: 'image', source: { type: 'base64', media_type: image.mediaType, data: image.data } });
  content.push({ type: 'text', text: `Extract the concert lineup from this ${image ? 'gig poster' : 'post'}.
Rules: list only acts that are actually billed to perform; never guess names that are not present; keep the billing order; mark "support TBA"/"special guests TBA" as support_tba=true; locality_hint only from explicit wording.
${context ? `Context: ${context}\n` : ''}${text ? `Text:\n"""${text.slice(0, 6000)}"""` : ''}` });
  const resp = await c().messages.parse({
    model: MODEL, max_tokens: 4000, output_config: { effort: 'low', format: zodOutputFormat(Lineup) },
    messages: [{ role: 'user', content }],
  });
  guard(resp);
  return resp.parsed_output;
}

const Representation = z.object({
  official_instagram: z.object({ handle: z.string(), source_url: z.string() }).nullable(),
  base_city: z.object({ value: z.string(), source_url: z.string() }).nullable(),
  country: z.string().nullable().describe('ISO-2 country of the act'),
  label: z.object({ value: z.string(), source_url: z.string() }).nullable(),
  management: z.array(z.object({ name: z.string().nullable(), company: z.string().nullable(), email: z.string().nullable(), url: z.string().nullable(), status: z.enum(['current', 'historic', 'unconfirmed']), source_url: z.string() })),
  agents: z.array(z.object({ name: z.string().nullable(), agency: z.string().nullable(), territory: z.string().nullable(), email: z.string().nullable(), url: z.string().nullable(), status: z.enum(['current', 'historic', 'unconfirmed']), source_url: z.string() })),
  scale_tier: z.enum(['small', 'club', 'club_large', 'theatre', 'arena', 'unknown']),
  notes: z.string().nullable(),
});

/** Research representation with web search; returns only items with a citing source URL. */
export async function researchRepresentation(artist) {
  if (!aiEnabled()) throw new Error('AI features are not configured');
  const ask = `Research the musical act "${artist.name}"${artist.country ? ` (country: ${artist.country})` : ''}${artist.base ? `, based in ${artist.base}` : ''}${artist.links?.website ? `, website ${artist.links.website}` : ''}.
Find, from public professional sources only (official site/contact page, Instagram bio, Bandcamp, agency roster pages, management company pages, press):
- the official Instagram account (confirm it is linked from the official site or another official profile),
- current base city, country, record label,
- artist management (company, manager name, public professional email),
- booking agents, especially the NORTH AMERICAN agent (do not assume the UK agent books US dates),
- their typical US headline room size.
Rules: never invent or pattern-guess email addresses; no private/personal contacts; no paywalled databases; mark anything older or unconfirmed accordingly; every item needs the URL where you saw it. Be careful with acts that share this name.`;
  const messages = [{ role: 'user', content: ask }];
  let resp;
  for (let i = 0; i < 4; i++) {
    resp = await c().messages.create({
      model: MODEL, max_tokens: 16000, output_config: { effort: 'medium' },
      tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 8 }, { type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 6 }],
      messages,
    });
    if (resp.stop_reason !== 'pause_turn') break;
    messages.push({ role: 'assistant', content: resp.content });
  }
  guard(resp);
  const notes = resp.content.filter(b => b.type === 'text').map(b => b.text).join('\n');
  const parsed = await c().messages.parse({
    model: MODEL, max_tokens: 6000, output_config: { effort: 'low', format: zodOutputFormat(Representation) },
    messages: [{ role: 'user', content: `Convert these research notes about "${artist.name}" into the schema. Drop any item that has no source URL in the notes. Do not add facts.\n\n${notes}` }],
  });
  guard(parsed);
  return { ...parsed.parsed_output, research_notes: notes.slice(0, 8000) };
}
