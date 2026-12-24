/**
 * Every image the site shows comes from the public Cloudflare R2 bucket
 * `zeroera-assets` (see scripts/assets/r2-index.mjs). The data build writes
 * absolute R2 URLs into entity `assets`; anything else is ignored so no
 * repository-local or third-party image can slip back in.
 *
 * One exception: list cards of characters (static/cards/{Base}.webp, served
 * at /cards/…) and Tidemarks (static/cards/tm/), and the heads of story figures
 * (static/cards/cast/). They are crops of the R2 art made by
 * scripts/assets/card-thumbs.py and kept in the repo by the user's choice.
 */
export const R2_PUBLIC_BASE = 'https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev';

export function isR2Url(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith(`${R2_PUBLIC_BASE}/`);
}

/** The R2 URL to show, or null (callers then render their placeholder). */
export function r2Src(value: string | null | undefined): string | null {
  return isR2Url(value) ? value : null;
}

const CARD_PATH = /^\/cards\/(sm\/)?((tm|cast)\/)?[A-Za-z0-9_-]+\.webp$/;

/** srcset for a 600x800 repo card crop: its 300x400 copy in sm/ and itself. */
export function cardSrcset(value: string | null | undefined): string | undefined {
  return typeof value === 'string' && /^\/cards\/(tm\/)?[A-Za-z0-9_-]+\.webp$/.test(value)
    ? `${value.replace('/cards/', '/cards/sm/')} 300w, ${value} 600w`
    : undefined;
}

/** An R2 URL or a repo card crop (/cards/{Base}.webp); anything else is null. */
export function cardSrc(value: string | null | undefined): string | null {
  if (isR2Url(value)) return value;
  return typeof value === 'string' && CARD_PATH.test(value) ? value : null;
}
