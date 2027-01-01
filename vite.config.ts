import { createHash } from 'node:crypto';
import fs from 'node:fs';
import adapterNode from '@sveltejs/adapter-node';
import adapterNetlify from '@sveltejs/adapter-netlify';
import adapterVercel from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { R2_PUBLIC_BASE } from './src/lib/assets.ts';

// Vercel sets VERCEL=1 during its builds; DEPLOY_TARGET forces a target locally.
const target = process.env.DEPLOY_TARGET ?? (process.env.VERCEL ? 'vercel' : 'node');
const adapter =
  target === 'netlify' ? adapterNetlify() : target === 'vercel' ? adapterVercel({ runtime: 'nodejs22.x' }) : adapterNode();

const sha256 = (code: string) => `sha256-${createHash('sha256').update(code).digest('base64')}` as const;
// The theme script of the page template; SvelteKit adds the hash of its own inline script.
const templateScripts = [...fs.readFileSync('src/app.html', 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) =>
  sha256(match[1])
);

export default defineConfig({
  assetsInclude: ['**/*.moc3'],
  plugins: [
    tailwindcss(),
    sveltekit({
      adapter,
      // Scripts run only from this site, art and sound load only from here and the asset bucket.
      // Vercel's comment toolbar on preview deployments loads from other hosts, so those keep the
      // basic policy of hooks.server.ts.
      csp:
        process.env.VERCEL_ENV === 'preview'
          ? undefined
          : {
              // Not nonces: they change every page on every request, which defeats its ETag.
              mode: 'hash',
              directives: {
                'default-src': ['self'],
                'script-src': ['self', ...templateScripts],
                // Svelte puts this handler on images, so that an error before hydration is not lost.
                'script-src-attr': ['unsafe-hashes', sha256('this.__e=event')],
                'style-src': ['self', 'unsafe-inline'],
                'img-src': ['self', R2_PUBLIC_BASE],
                'media-src': ['self', R2_PUBLIC_BASE],
                // Spine and Live2D players fetch the original model, atlas and textures.
                'connect-src': ['self', R2_PUBLIC_BASE],
                'object-src': ['none'],
                'base-uri': ['self'],
                'form-action': ['self'],
                'frame-ancestors': ['none'],
                // Text becomes markup only through Svelte's own policy or the one of JsonLd.svelte.
                // model-runtime may only mint the same-origin Cubism core URL (MotionStage.svelte).
                'require-trusted-types-for': ['script'],
                'trusted-types': ['svelte-trusted-html', 'json-ld', 'model-runtime']
              }
            },
      // Detect a new deploy so the next navigation does a full page load
      // instead of requesting chunks from the replaced build.
      version: { pollInterval: 120_000 }
    })
  ],
  server: {
    host: '127.0.0.1',
    port: 5173
  }
});
