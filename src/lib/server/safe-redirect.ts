/**
 * Sanitise the `redirect` parameter of /api/locale/<locale>.
 *
 * Only same-origin paths are allowed. The result is re-parsed and rejected if
 * it would become a protocol-relative URL ("//host" or "/\\host") after path
 * normalisation - e.g. "/..//evil.com" resolves to the pathname "//evil.com",
 * which a browser would follow to another host.
 */
export function safeRedirectTarget(
  target: string | null,
  origin: string,
  searchParams: URLSearchParams
): string {
  const candidate = target && target.startsWith('/') && !target.startsWith('//') && !target.startsWith('/\\')
    ? target
    : '/';
  // Never bounce back into the locale switcher itself.
  let safe = candidate;
  if (safe === '/api/locale' || safe.startsWith('/api/locale/')) safe = '/';
  try {
    const resolved = new URL(safe, origin);
    if (resolved.origin !== origin) return '/';
    // Keep query parameters that were not part of the redirect target.
    for (const [key, value] of searchParams) {
      if (key !== 'redirect' && !resolved.searchParams.has(key)) resolved.searchParams.append(key, value);
    }
    const finalPath = `${resolved.pathname}${resolved.search}${resolved.hash}`;
    // Path normalisation can turn "/..//host" into "//host"; a backslash is
    // treated as a separator by browsers. Both would leave the origin.
    if (finalPath.startsWith('//') || finalPath.includes('\\')) return '/';
    return finalPath;
  } catch {
    return '/';
  }
}
