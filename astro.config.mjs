// @ts-check
import { defineConfig, envField } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import react from '@astrojs/react';

import netlify from '@astrojs/netlify';

import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  output: 'server',

  redirects: {
    '/guia': { status: 301, destination: '/guide/' },
    '/privacidad': { status: 301, destination: '/privacy/' },
  },

  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [react(), sitemap()],

  adapter: netlify(),

  site: 'https://ctai.marcvspt.tech',

  env: {
    schema: {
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
