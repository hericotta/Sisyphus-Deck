/**
 * A text that carries what this browser keeps for its visitor to another one: the profile, the
 * stories marked as read, the upgrade plan with the materials in stock, and the achievements and
 * tasks ticked off. Written and read in the browser; the server never sees it. "ZE1." + base64url of the deflated JSON.
 */
import { parseChecklist } from './checklist.svelte';
import { parseOwned, parsePlans, type StoredPlan } from './planner-store';
import { cleanName, type Player } from './player';
import { parseReading } from './reading.svelte';

export type Transfer = {
  player: Player | null;
  reading: { read: string[]; last: string | null };
  /** The planner page checks each entry against the tables when it opens. */
  plan: StoredPlan[];
  owned: Map<string, number>;
  /** Ids of #lib/checklist. */
  done: string[];
};

const PREFIX = 'ZE1.';
const STORY = '/story/';
/** Far above any real code; a pasted text that unpacks to more is not one of ours. */
const MAX_CODE = 40_000;
const MAX_BYTES = 400_000;

async function through(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream): Promise<Uint8Array<ArrayBuffer>> {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new Error('too long');
    }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}

export async function writeTransfer({ player, reading, plan, owned, done }: Transfer): Promise<string> {
  const short = (path: string) => (path.startsWith(STORY) ? path.slice(STORY.length) : path);
  const text = JSON.stringify({
    n: player?.name || undefined,
    a: player?.avatar ?? undefined,
    r: reading.read.map(short),
    l: reading.last ? short(reading.last) : undefined,
    p: plan.length ? plan : undefined,
    o: owned.size ? Object.fromEntries(owned) : undefined,
    c: done.length ? done : undefined
  });
  const bytes = await through(new TextEncoder().encode(text), new CompressionStream('deflate-raw'));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return PREFIX + btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

/** What a pasted code holds, or null when it is not a complete code of ours. */
export async function readTransfer(code: string): Promise<Transfer | null> {
  const text = code.replace(/\s+/g, '');
  if (!text.startsWith(PREFIX) || text.length > MAX_CODE) return null;
  try {
    const binary = atob(text.slice(PREFIX.length).replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = await through(Uint8Array.from(binary, (char) => char.charCodeAt(0)), new DecompressionStream('deflate-raw'));
    const value = JSON.parse(new TextDecoder().decode(bytes));
    if (!value || typeof value !== 'object') return null;
    const slug = (part: unknown) => (typeof part === 'string' && /^[\w-]{1,80}$/.test(part) ? STORY + part : null);
    const name = cleanName(value.n);
    const avatar = Number.isSafeInteger(value.a) && value.a > 0 ? value.a : null;
    // The place in the open script stays behind: it only matters where the reading goes on.
    const { read, last } = parseReading(JSON.stringify({ read: Array.isArray(value.r) ? value.r.map(slug).filter(Boolean) : [], last: slug(value.l) }));
    return {
      player: name || avatar ? { name, avatar } : null,
      reading: { read, last },
      plan: parsePlans(value.p),
      owned: parseOwned(value.o),
      done: parseChecklist(value.c)
    };
  } catch {
    return null;
  }
}
