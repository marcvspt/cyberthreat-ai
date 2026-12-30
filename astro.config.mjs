// @ts-check
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { defineConfig, envField } from 'astro/config';
import { getEnv, validateEnvVariable } from 'astro/env/runtime';

import tailwindcss from '@tailwindcss/vite';

import react from '@astrojs/react';

import netlify from '@astrojs/netlify';

import sitemap from '@astrojs/sitemap';

const siteUrlField = envField.string({ context: 'server', access: 'public', optional: false, url: true });

// Astro necesita site antes de que esté disponible astro:env/server.
const localEnv = new URL('./.env', import.meta.url);
if (getEnv('SITE_URL') === undefined && existsSync(localEnv)) {
  loadEnvFile(localEnv);
}
const siteUrl = getEnv('SITE_URL')?.trim();
if (!siteUrl || !validateEnvVariable(siteUrl, siteUrlField).ok) {
  throw new Error('Define SITE_URL en el entorno del proceso con una URL válida.');
}
const site = new URL(siteUrl).origin;
if (!/^https?:\/\//.test(siteUrl) || site !== siteUrl.replace(/\/$/, '')) {
  throw new Error('SITE_URL debe ser un origen HTTP o HTTPS sin rutas, credenciales, parámetros ni fragmentos.');
}

// https://astro.build/config
export default defineConfig({
  output: 'server',

  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en'],
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },

  redirects: {
    '/guia': { status: 301, destination: '/es/guide' },
    '/privacidad': { status: 301, destination: '/es/privacy' },
    '/guide': { status: 301, destination: '/es/guide' },
    '/privacy': { status: 301, destination: '/es/privacy' },
  },

  vite: {
    optimizeDeps: { include: ['streamdown/core'] },
    plugins: [tailwindcss()]
  },

  integrations: [react(), sitemap({
    filter: page => new URL(page).pathname !== '/',
    serialize: item => ({ ...item, url: item.url.replace(/\/$/, '') }),
  })],

  adapter: netlify(),

  site,

  env: {
    schema: {
      SITE_URL: siteUrlField,
      NODE_ENV: envField.enum({
        context: 'server',
        access: 'secret',
        optional: false,
        values: ['development', 'test', 'production']
      }),
      VIRUSTOTAL_API_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: false
      }),
      ABUSEIPDB_API_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: false
      }),
      POLYSWARM_API_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: false
      }),
      OPENROUTER_API_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: false
      }),
      RATE_LIMIT_POINTS: envField.number({
        context: 'server',
        access: 'secret',
        optional: false,
        int: true,
        min: 1
      }),
      RATE_LIMIT_DURATION: envField.number({
        context: 'server',
        access: 'secret',
        optional: false,
        int: true,
        min: 1
      }),

    }
  }
});
