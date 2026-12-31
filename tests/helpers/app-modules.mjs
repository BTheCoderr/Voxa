/** Lets a test load the app's own files in Node. `standIns` replaces what needs a phone. */
import fs from 'node:fs';
import { registerHooks } from 'node:module';

export const code = (source) => `data:text/javascript,${encodeURIComponent(source)}`;

export function loadAppModules(standIns) {
  registerHooks({
    resolve(specifier, context, next) {
      if (standIns[specifier]) return { url: standIns[specifier], shortCircuit: true };
      if (!specifier.startsWith('@/')) return next(specifier, context);
      const base = new URL(`../../${specifier.slice(2)}`, import.meta.url);
      const file = ['.ts', '/index.ts'].map((end) => new URL(base.href + end)).find((url) => fs.existsSync(url));
      return next((file ?? base).href, context);
    },
  });
}
