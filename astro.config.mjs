import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

/**
 * Runtime origin policy: the portal never bakes a host into its output.
 *
 * - Every link, form action and fetch in the app is same-origin and relative,
 *   so pages work on localhost, on a LAN address, behind a proxy or in a split
 *   deploy without reconfiguration.
 * - If a deployment wants absolute URLs in generated metadata it sets
 *   PUBLIC_SITE_URL (e.g. https://docs.example.com); with the variable unset
 *   nothing is configured, which is exactly the "derive from the request"
 *   behaviour we want by default.
 * - Binding still honours HOST/PORT, with the Astro default 4321 as fallback.
 */
const port = Number(process.env.PORT) || 4321;
const site = process.env.PUBLIC_SITE_URL?.trim();

export default defineConfig({
  ...(site ? { site } : {}),
  // Server-rendered: sign-in, sessions and the per-user bookmark / progress /
  // note endpoints all need a request/response runtime.
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  server: { host: true, port },
  devToolbar: { enabled: false },
  vite: {
    server: {
      // The preview browser may reach the dev server by container host name.
      allowedHosts: true,
      host: true,
      port,
    },
  },
});
