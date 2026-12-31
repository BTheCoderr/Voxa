import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { enabledCoachingLanguages, enabledDialects, isTrackEnabled, LANGUAGE_TRACKS } from '../constants/languages.ts';
import { isLanguageTester, setTesterForThisOpening, withTesterSwitches } from '../lib/languages/testers.ts';

const read = (name) => withTesterSwitches(name, undefined);
const open = () => LANGUAGE_TRACKS.filter((track) => isTrackEnabled(track, read)).map(({ appId }) => appId);

test('without tester access the public app has no French or Arabic', () => {
  setTesterForThisOpening(false);
  assert.deepEqual(open(), ['english_business', 'spanish', 'mandarin']);
  assert.deepEqual(enabledCoachingLanguages(read).map(({ code }) => code), ['en']);
});

test('a tester gets both, and unreviewed dialects stay off', () => {
  setTesterForThisOpening(true);
  assert.ok(open().includes('french') && open().includes('arabic'));
  assert.ok(enabledCoachingLanguages(read).some(({ code }) => code === 'ar'));
  for (const track of LANGUAGE_TRACKS.filter(({ appId }) => appId === 'french' || appId === 'arabic')) {
    assert.ok(enabledDialects(track, read).length <= 1, track.appId);
  }
  setTesterForThisOpening(false);
});

test('only the server can make someone a tester', () => {
  assert.equal(isLanguageTester({ app_metadata: { voxa_language_tester: true } }), true);
  for (const user of [
    null,
    undefined,
    {},
    { app_metadata: {} },
    { app_metadata: { voxa_language_tester: 'true' } },
    { app_metadata: {}, user_metadata: { voxa_language_tester: true } },
  ]) {
    assert.equal(isLanguageTester(user), false);
  }
});

test('the App Store build profile turns no unreleased language on for everyone', () => {
  const { env = {} } = JSON.parse(fs.readFileSync(new URL('../eas.json', import.meta.url), 'utf8')).build.production;
  assert.deepEqual(Object.keys(env).filter((name) => /FRENCH|ARABIC|LANGUAGES|DIALECTS/.test(name)), []);
});
