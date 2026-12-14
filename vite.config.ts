import adapterNode from '@sveltejs/adapter-node';
import adapterNetlify from '@sveltejs/adapter-netlify';
import adapterVercel from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// Vercel sets VERCEL=1 during its builds; DEPLOY_TARGET forces a target locally.
const target = process.env.DEPLOY_TARGET ?? (process.env.VERCEL ? 'vercel' : 'node');
const adapter =
  target === 'netlify' ? adapterNetlify() : target === 'vercel' ? adapterVercel({ runtime: 'nodejs22.x' }) : adapterNode();

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      adapter,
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
