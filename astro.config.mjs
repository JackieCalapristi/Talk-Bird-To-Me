// @ts-check
import { defineConfig, envField } from 'astro/config';
import netlify from '@astrojs/netlify';

// The Netlify adapter is only needed to build for Netlify. In `astro dev` its local
// emulator tries to boot a Deno edge runtime that often fails, and we don't need it:
// Astro reads the keys from .env on its own.
const isDev = process.argv.includes('dev');

export default defineConfig({
  output: 'server',
  adapter: isDev ? undefined : netlify(),
  env: {
    schema: {
      XENO_CANTO_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      EBIRD_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
});
