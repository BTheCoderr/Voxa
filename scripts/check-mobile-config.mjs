import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import { missingTexts, usesInLibraries } from './ios-permissions.mjs';

const app = JSON.parse(fs.readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
const expo = app.expo ?? {};
const errors = [];

function requireValue(condition, message) {
  if (!condition) errors.push(message);
}

const iosBundle = expo.ios?.bundleIdentifier;
const androidPackage = expo.android?.package;
const permissions = expo.android?.permissions ?? [];
const plugins = expo.plugins ?? [];

requireValue(expo.scheme === 'voxa', 'expo.scheme must remain "voxa" for auth deep links.');
requireValue(Boolean(expo.version), 'expo.version is required.');
requireValue(Boolean(expo.ios?.buildNumber), 'expo.ios.buildNumber is required.');
requireValue(Number.isInteger(expo.android?.versionCode), 'expo.android.versionCode must be an integer.');
requireValue(Boolean(iosBundle), 'iOS bundleIdentifier is required.');
requireValue(Boolean(androidPackage), 'Android package is required.');
requireValue(
  iosBundle === androidPackage,
  'iOS bundleIdentifier and Android package should match for this project.',
);
requireValue(
  Boolean(expo.ios?.infoPlist?.NSMicrophoneUsageDescription),
  'NSMicrophoneUsageDescription is required for voice practice.',
);
const speechPlugin = plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-speech-recognition');
requireValue(
  Boolean(speechPlugin?.[1]?.speechRecognitionPermission),
  'expo-speech-recognition needs its permission text. iOS closes an app that asks without one.',
);
requireValue(
  expo.version === JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version,
  'expo.version and the package.json version must match.',
);
requireValue(
  permissions.includes('android.permission.RECORD_AUDIO'),
  'Android RECORD_AUDIO permission is required.',
);
requireValue(
  permissions.includes('android.permission.MODIFY_AUDIO_SETTINGS'),
  'Android MODIFY_AUDIO_SETTINGS permission is required.',
);
requireValue(
  new Set(permissions).size === permissions.length,
  'Android permissions contain duplicates.',
);

for (const requiredPlugin of [
  'expo-router',
  'expo-secure-store',
  'expo-audio',
  'expo-asset',
]) {
  requireValue(
    plugins.some((plugin) =>
      Array.isArray(plugin) ? plugin[0] === requiredPlugin : plugin === requiredPlugin,
    ),
    `Missing required Expo plugin: ${requiredPlugin}`,
  );
}

// Voxa only plays and records audio while it is open. Declaring background audio without using it
// is an App Review rejection reason, and this plugin adds the mode. The native module still autolinks.
const hasPlugin = (name) =>
  plugins.some((plugin) => (Array.isArray(plugin) ? plugin[0] : plugin).startsWith(name));
requireValue(
  !hasPlugin('@edkimmel/expo-audio-stream'),
  'Do not list the @edkimmel/expo-audio-stream plugin: it declares iOS background audio.',
);
// Plugins can add settings app.json never mentions (expo-audio turns background playback on by
// default), so check what a build would generate.
// French and Arabic are for development and language review until a fluent speaker approves them.
const languageSwitch = /^EXPO_PUBLIC_(FRENCH|ARABIC|COACHING_LANGUAGES|INTERFACE_LANGUAGES)/;
const productionEnv = JSON.parse(fs.readFileSync(new URL('../eas.json', import.meta.url), 'utf8')).build.production.env ?? {};
requireValue(
  !Object.keys(productionEnv).some((name) => languageSwitch.test(name)),
  'eas.json turns on an unreleased language in the production build.',
);

const generated = JSON.parse(
  execFileSync('npx', ['--no-install', 'expo', 'config', '--type', 'introspect', '--json'], {
    cwd: new URL('..', import.meta.url),
    encoding: 'utf8',
    env: { ...process.env, EXPO_NO_TELEMETRY: '1' },
  }),
);
if (!process.env.EXPO_PUBLIC_INTERFACE_LANGUAGES) {
  requireValue(!generated.locales && !hasPlugin('expo-localization'), 'The App Store build must not list French or Arabic yet.');
}
const generatedIos = generated._internal?.modResults?.ios?.infoPlist;
requireValue(Boolean(generatedIos), 'Could not read the generated iOS settings.');
// Build 1.1.0 (10) was flagged by Apple because a storage library can also read photos.
const libraries = usesInLibraries(fileURLToPath(new URL('..', import.meta.url)));
requireValue(
  libraries.uses.some(({ name }) => name === 'SFSpeechRecognizer'),
  'The permission check found no speech recognition, so it is not reading the libraries.',
);
errors.push(...missingTexts(libraries.uses, (text) => Boolean(generatedIos?.[text]?.trim())));
requireValue(
  !(generatedIos?.UIBackgroundModes ?? []).includes('audio'),
  'iOS background audio must stay off. Check the expo-audio plugin options and ios.infoPlist.',
);
requireValue(
  !(generated.android?.permissions ?? []).some((p) => p.startsWith('android.permission.FOREGROUND_SERVICE')),
  'Android background audio must stay off. Check the expo-audio plugin options.',
);

requireValue(
  expo.runtimeVersion?.policy === 'appVersion',
  'runtimeVersion policy should remain appVersion for release consistency.',
);
requireValue(
  typeof expo.updates?.url === 'string' && expo.updates.url.startsWith('https://u.expo.dev/'),
  'Expo Updates URL is missing or invalid.',
);

if (errors.length > 0) {
  console.error('Mobile config sanity check failed:');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(
  `Mobile config OK: ${expo.name} ${expo.version} · iOS ${expo.ios.buildNumber} · Android ${expo.android.versionCode}`,
);
