import { readFileSync } from 'node:fs';

// Netlify sets CONTEXT. Previews still build, so the pages can be reviewed before the address is known.
const site = readFileSync(new URL('./lib/site.ts', import.meta.url), 'utf8');
if (process.env.CONTEXT === 'production' && /SUPPORT_EMAIL: string \| null = null/.test(site)) {
  throw new Error('Set SUPPORT_EMAIL in marketing/lib/site.ts before publishing the site.');
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  images: { unoptimized: true },
  trailingSlash: true,
  // The event pages read constants/events.ts, the same list the app uses.
  experimental: { externalDir: true },
};

export default nextConfig;
