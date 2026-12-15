/**
 * Every image the site shows comes from the public Cloudflare R2 bucket
 * `zeroera-assets` (see scripts/assets/r2-index.mjs). The data build writes
 * absolute R2 URLs into entity `assets`; anything else is ignored so no
 * repository-local or third-party image can slip back in.
 */
export const R2_PUBLIC_BASE = 'https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev';

export function isR2Url(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith(`${R2_PUBLIC_BASE}/`);
}

/** The R2 URL to show, or null (callers then render their placeholder). */
export function r2Src(value: string | null | undefined): string | null {
  return isR2Url(value) ? value : null;
}
