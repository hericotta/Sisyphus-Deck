/**
 * Pure helpers for the 612346.xyz fan-archive crawler and R2 importer.
 *
 * No network and no filesystem access here, so every function is unit-testable
 * (see tests/archive-612346.test.mjs). The archive is a third-party fan site:
 * its text and assets keep their source URL as provenance, and assets are
 * imported into the project R2 bucket only with the site owner's permission.
 */

import type { TableChange } from '../lib/tables.ts';

/** A row of a game table, whatever its other fields are. */
interface Row { ID: number; [field: string]: unknown }

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  middot: '·',
  times: '×',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  laquo: '«',
  raquo: '»',
  copy: '©',
  reg: '®',
  trade: '™',
  deg: '°'
};

/** Decode the HTML entities the archive actually emits (named + numeric). */
export function decodeEntities(text: unknown) {
  return String(text ?? '').replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, body: string) => {
    if (body.startsWith('#')) {
      const code = body[1] === 'x' || body[1] === 'X'
        ? Number.parseInt(body.slice(2), 16)
        : Number.parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[body.toLowerCase()] ?? match;
  });
}

/** Remove HTML tags, keeping the text they wrap. */
export function stripTags(text: unknown) {
  return String(text ?? '').replace(/<[^>]*>/g, '');
}

/** Tag-free, entity-decoded, single-line text. */
export function cleanText(text: unknown) {
  return decodeEntities(stripTags(text)).replace(/\s+/g, ' ').trim();
}

/**
 * Parse one story chapter page into script lines.
 * Archive markup: <p class="ln"><span class="who">…</span><span class="say">…</span></p>
 * The `say` text preserves intentional newlines (white-space: pre-wrap).
 */
export function parseStoryLines(html: unknown) {
  const lines: { speaker: string; text: string }[] = [];
  for (const block of String(html ?? '').matchAll(/<p class="ln"[^>]*>([\s\S]*?)<\/p>/g)) {
    const body = block[1]!;
    const who = body.match(/<span class="who"[^>]*>([\s\S]*?)<\/span>/);
    const say = body.match(/<span class="say"[^>]*>([\s\S]*?)<\/span>/);
    const speaker = who ? cleanText(who[1]) : '';
    const text = say
      ? decodeEntities(stripTags(say[1])).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
      : '';
    if (speaker || text) lines.push({ speaker, text });
  }
  return lines;
}

/** Title, chapter number, total and section from a story chapter page. */
export function parseStoryMeta(html: unknown) {
  const source = String(html ?? '');
  const heading = source.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  const counter = source.match(/STORY\s+(\d+)\s*\/\s*(\d+)\s*·\s*([^<]+)</);
  const declared = source.match(/共\s*(\d+)\s*条台词/);
  return {
    title: heading ? cleanText(heading[1]) : null,
    number: counter ? Number(counter[1]) : null,
    totalChapters: counter ? Number(counter[2]) : null,
    section: counter ? cleanText(counter[3]) : null,
    declaredLines: declared ? Number(declared[1]) : null
  };
}

/** Every /zeroera/… URL referenced by href, src or data-src, deduplicated. */
export function extractAssetUrls(html: unknown) {
  const urls = new Set<string>();
  for (const match of String(html ?? '').matchAll(/(?:href|src|data-src)="(\/zeroera\/[^"]+)"/g)) {
    urls.add(decodeEntities(match[1]));
  }
  return urls;
}

const FILE_EXTENSIONS = 'webp|png|jpg|jpeg|svg|mp3|m4a|ogg|wav|json|atlas|skel';

/** True when the archive path points at a file (known extension), not a page. */
export function isFileUrl(url: unknown) {
  return new RegExp(`\\.(?:${FILE_EXTENSIONS})(?:\\?.*)?$`, 'i').test(String(url));
}

/**
 * Every /zeroera/… file path appearing anywhere in the HTML (not only in
 * href/src attributes). The spine and live2d viewers list their files as plain
 * text, so attribute extraction alone misses them.
 */
export function extractFilePaths(html: unknown) {
  const pattern = new RegExp(`/zeroera/[A-Za-z0-9_./' -]+\\.(?:${FILE_EXTENSIONS})`, 'g');
  const paths = new Set<string>();
  for (const match of String(html ?? '').matchAll(pattern)) {
    const value = decodeEntities(match[0]).trim();
    if (!value.includes(' ')) paths.add(value);
  }
  return paths;
}

/** First path segment after /zeroera/, e.g. "/zeroera/audio/bgm/x.mp3" → "audio". */
export function familyOf(assetPath: unknown) {
  const parts = String(assetPath).replace(/^\/zeroera\//, '').split('/');
  return parts.length > 1 ? parts[0]! : '(root)';
}

const PREFIX_MAP: [string, string][] = [
  ['audio/voice/', 'voice/'],
  ['audio/bgm/', 'bgm/'],
  ['audio/ambient/', 'ambient/'],
  ['skin/', 'skins/']
];

/**
 * Map an archive path to its R2 object key.
 * Existing project families keep their bucket layout; everything else keeps
 * the archive's own structure (so unused material stays clearly separated).
 */
export function targetKey(assetPath: unknown) {
  const path = String(assetPath).replace(/^\/zeroera\//, '');
  for (const [from, to] of PREFIX_MAP) {
    if (path.startsWith(from)) return to + path.slice(from.length);
  }
  const sfx = path.match(/^audio\/(Sfx_[^/]+)$/);
  if (sfx) return `sfx/${sfx[1]}`;
  return path;
}

/** Texture page names from a Spine atlas (first line of each page block). */
export function atlasTexturePages(atlas: unknown) {
  const pages = new Set<string>();
  for (const line of String(atlas ?? '').split(/\r?\n/)) {
    const value = line.trim();
    if (/^[A-Za-z0-9_ .-]+\.(?:png|webp|jpg|jpeg)$/i.test(value) && !value.includes(':')) pages.add(value);
  }
  return [...pages];
}

/** Every file referenced by a Live2D model3.json, relative to the model folder. */
export function live2dFileRefs(model: unknown) {
  const refs = new Set<string>();
  const wanted = /\.(?:moc3|png|jpg|webp|json|wav|mp3|motion3\.json|physics3\.json|cdi3\.json|exp3\.json|pose3\.json|userdata3\.json)$/i;
  const walk = (value: unknown) => {
    if (typeof value === 'string') {
      const file = value.split('?')[0]!;
      if (wanted.test(file)) refs.add(file);
    } else if (Array.isArray(value)) {
      value.forEach(walk);
    } else if (value && typeof value === 'object') {
      Object.values(value).forEach(walk);
    }
  };
  walk(model);
  return [...refs];
}

/**
 * What changed between two versions of a game table, matched by ID:
 * `set` (changed fields by row ID, null for a field that is gone), `add` and `remove`.
 * Returns null when nothing did. `skipFields` are ignored and left out of new rows;
 * `keepRows` leaves removed rows alone.
 */
export function diffTable(before: Row[], after: Row[], { skipFields = new Set(), keepRows = false }: { skipFields?: Set<string>; keepRows?: boolean } = {}): TableChange | null {
  const without = (row: Row) => Object.fromEntries(Object.entries(row).filter(([field]) => !skipFields.has(field))) as Row;
  const old = new Map(before.map((row) => [row.ID, row]));
  const ids = new Set(after.map((row) => row.ID));
  const set: Required<TableChange>['set'] = {};
  const add: Required<TableChange>['add'] = [];
  for (const row of after) {
    const previous = old.get(row.ID);
    if (!previous) {
      add.push(without(row));
      continue;
    }
    const changes: Record<string, unknown> = {};
    for (const field of Object.keys({ ...previous, ...row })) {
      if (!skipFields.has(field) && JSON.stringify(previous[field]) !== JSON.stringify(row[field])) changes[field] = row[field] ?? null;
    }
    if (Object.keys(changes).length) set[row.ID] = changes;
  }
  const remove = keepRows ? [] : before.map((row) => row.ID).filter((id) => !ids.has(id));
  const change: TableChange = {};
  if (Object.keys(set).length) change.set = set;
  if (add.length) change.add = add;
  if (remove.length) change.remove = remove;
  return Object.keys(change).length ? change : null;
}
