import type { Config } from 'tailwindcss';

/** The app's plum surface and brand colors, from `constants/theme.ts`. */
export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        plum: '#301938',
        plumDeep: '#24112B',
        grape: '#702C86',
        apricot: '#FFAB72',
        text: '#FFFAF1',
        textSecondary: '#EFD9EC',
        textMuted: '#D3BCD3',
      },
      fontFamily: {
        sans: ['var(--font-figtree)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
      },
    },
  },
  plugins: [],
} satisfies Config;
