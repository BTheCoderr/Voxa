import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

// Expo Router bundles its own React Navigation. Hooks imported from `@react-navigation/*`
// read a different context and throw at render, which takes down the whole app.
test('app code takes navigation APIs from expo-router, not @react-navigation', () => {
  const offenders = ['app', 'components', 'lib'].flatMap((dir) =>
    readdirSync(dir, { recursive: true })
      .map((file) => join(dir, file))
      .filter((file) => /\.tsx?$/.test(file))
      .filter((file) => /from ['"]@react-navigation\//.test(readFileSync(file, 'utf8'))),
  );
  assert.deepEqual(offenders, []);
});
