// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // `supabase` runs on Deno and `marketing` has its own Next.js setup.
    ignores: ['dist/*', 'marketing/*', 'supabase/*', 'ios/*', 'android/*', '.expo/*'],
  },
  {
    rules: {
      // Advice for React Compiler, which this app doesn't use.
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/refs': 'off',
      // TypeScript already checks this, and the rule can't follow expo-notifications' re-exported enums.
      'import/namespace': 'off',
    },
  },
  {
    files: ['scripts/**', 'tests/**'],
    languageOptions: { globals: { Buffer: 'readonly', process: 'readonly' } },
  },
]);
