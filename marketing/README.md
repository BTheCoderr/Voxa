# Voxa — marketing site

Standalone **Next.js** landing page for [Voxa](https://github.com/BTheCoderr/Voxa). This is **not** the Expo mobile app — deploy it separately (Netlify, Vercel, etc.).

**Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS. **`output: 'export'`** produces static HTML in `out/` (no Node server).

## Run locally

```bash
cd marketing
npm install
npm run dev
```

Open [http://localhost:3333](http://localhost:3333).

## Build

```bash
cd marketing
npm install
npm run build
```

Static files are written to **`marketing/out/`**.

## Deploy on Netlify

The repo has a **root** **`netlify.toml`** with `base = "marketing"` so Netlify always builds the Next app (not Expo). **`marketing/netlify.toml`** is only for local `netlify dev` from inside `marketing/`.

### Dashboard (clear old Expo settings)

1. **Site configuration → Build & deploy → Build settings**
2. **Base directory:** leave **empty** (the root `netlify.toml` already sets `base = "marketing"`), **or** set to `marketing` — both work; if you set base in the UI, ensure **Publish directory** is `out` (relative to that base).
3. **Build command:** leave **empty** to use the file, **or** `npm install && npm run build`
4. **Publish directory:** leave **empty** to use the file, **or** `out` (when base is `marketing`)

**Remove any overrides:** delete `expo export -p web`, `dist`, or custom env vars like `NETLIFY_BUILD_COMMAND` that force Expo. The **`window is not defined`** error comes from Expo web export + Supabase in Node — this marketing stack does not run that code path.

### Before publishing

Set `SUPPORT_EMAIL` in `lib/site.ts` to an inbox that is really read. A production build on Netlify stops with an error until then; previews still build and show where the address goes. `/privacy/`, `/terms/` and `/support/` are the URLs App Store Connect uses. Keep them in line with `app/legal/` in the mobile app.

### Monorepo note

The **Expo app** lives at the repo root. Do **not** use `expo export -p web` for this marketing domain if you want to avoid SSR/mobile-only issues — use this **`marketing`** site instead.

## Brand

Colors come from the mobile app's plum surface (`constants/theme.ts`): plum background, apricot actions, ivory and lavender text.
