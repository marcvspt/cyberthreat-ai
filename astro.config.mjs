// @ts-check
import { defineConfig, envField } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import react from '@astrojs/react';

import netlify from '@astrojs/netlify';

import sitemap from '@astrojs/sitemap';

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

  site: 'https://ctai.marcvspt.tech',

  env: {
    schema: {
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
