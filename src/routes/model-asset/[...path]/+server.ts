import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { R2_PUBLIC_BASE } from '#lib/assets';

/**
 * The bucket does not send CORS headers, and the spine / Live2D runtimes have
 * to read the model bytes (a plain <img> cannot). This route fetches those
 * files on the server and returns them from this origin, unchanged.
 * Only the model trees are reachable — not the rest of the bucket.
 *
 * The bucket has every other file of the sixteen Live2D models, but not the
 * .moc3 binaries. Those original bytes live next to this route and are
 * returned as stored, with no recompression.
 */
const PATH = /^(spine|live2d)\/[A-Za-z0-9._+/-]+$/;
const EXT = /\.(json|atlas|webp|png|skel|moc3)$/i;

const localMocs = import.meta.glob('../../../lib/server/live2d/**/*.moc3', {
  query: '?inline',
  import: 'default',
  eager: true
}) as Record<string, string>;

export const prerender = false;

function localMoc(path: string): Uint8Array | null {
  if (!path.endsWith('.moc3')) return null;
  const suffix = path.startsWith('live2d/') ? path.slice('live2d/'.length) : path;
  const key = Object.keys(localMocs).find((item) => item.endsWith(suffix));
  const dataUrl = key ? localMocs[key] : '';
  const encoded = dataUrl.split(',')[1];
  if (!encoded) return null;
  return Buffer.from(encoded, 'base64');
}

export const GET: RequestHandler = async ({ params }) => {
  const path = params.path ?? '';
  if (!PATH.test(path) || path.includes('..') || !EXT.test(path)) error(404, 'Not found');

  const upstream = await fetch(`${R2_PUBLIC_BASE}/${path}`);
  if (upstream.ok && upstream.body) {
    return new Response(upstream.body, {
      headers: {
        'content-type': upstream.headers.get('content-type') ?? 'application/octet-stream',
        'cache-control': 'public, max-age=86400, s-maxage=604800'
      }
    });
  }

  const bytes = localMoc(path);
  if (!bytes) error(404, 'Not found');
  return new Response(Buffer.from(bytes), {
    headers: {
      'content-type': 'application/octet-stream',
      'cache-control': 'public, max-age=86400, s-maxage=604800'
    }
  });
};
