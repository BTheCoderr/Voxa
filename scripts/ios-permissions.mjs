/**
 * Apple refuses an upload (ITMS-90683) when code inside the app can reach protected data, such as
 * photos or contacts, and Info.plist has no text explaining why. That counts for libraries too, even
 * when Voxa never calls that part of them.
 *
 *   npm run check:config                               the libraries that go into the next build
 *   npm run check:app -- Voxa.ipa (or a Voxa.app)      a finished build, before it is uploaded
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

/** Info.plist text → the Apple classes and functions that need it. */
export const NEEDS_TEXT = {
  NSPhotoLibraryUsageDescription: ['PHPhotoLibrary', 'PHAsset', 'PHAssetCollection', 'UIImagePickerController'],
  NSPhotoLibraryAddUsageDescription: ['PHAssetChangeRequest', 'PHAssetCreationRequest', 'UIImageWriteToSavedPhotosAlbum', 'UISaveVideoAtPathToSavedPhotosAlbum'],
  // AVCaptureDevice alone is not on the list: the voice library uses it for the microphone modes menu.
  NSCameraUsageDescription: ['AVCaptureDeviceInput', 'AVCaptureSession', 'VNDocumentCameraViewController', 'DataScannerViewController'],
  NSMicrophoneUsageDescription: ['AVAudioRecorder', 'requestRecordPermission', 'AVAudioInputNode'],
  NSSpeechRecognitionUsageDescription: ['SFSpeechRecognizer', 'SFSpeechURLRecognitionRequest'],
  NSFaceIDUsageDescription: ['LAContext'],
  NSContactsUsageDescription: ['CNContactStore'],
  NSCalendarsFullAccessUsageDescription: ['EKEventStore'],
  NSLocationWhenInUseUsageDescription: ['CLLocationManager'],
  NSBluetoothAlwaysUsageDescription: ['CBCentralManager', 'CBPeripheralManager'],
  // CMMotionManager (raw tilt, inside Reanimated) needs no permission. These do.
  NSMotionUsageDescription: ['CMMotionActivityManager', 'CMPedometer', 'CMAltimeter'],
  NSHealthShareUsageDescription: ['HKHealthStore'],
  NSHomeKitUsageDescription: ['HMHomeManager'],
  NSAppleMusicUsageDescription: ['MPMediaLibrary', 'MPMediaQuery', 'SKCloudServiceController'],
  NSUserTrackingUsageDescription: ['ATTrackingManager'],
  NSSiriUsageDescription: ['INPreferences'],
  NFCReaderUsageDescription: ['NFCNDEFReaderSession', 'NFCTagReaderSession'],
  NSNearbyInteractionUsageDescription: ['NISession'],
};

// Headers are left out: they only name types, and Expo's names camera types that no code here uses.
const SOURCE = /\.(swift|mm?|cpp)$/;

/** Comments are not code: React Native only mentions photos in one. */
const withoutComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/** @returns {{ text: string, name: string }[]} what this source file uses */
export function usesInSource(source) {
  const code = withoutComments(source);
  return matches((name) => new RegExp(`\\b${name}\\b`).test(code));
}

/** Compiled code lists the Apple classes and functions it needs by their exact linker names. */
export function usesInBinary(bytes) {
  const has = (symbol) => bytes.includes(`${symbol}\0`);
  return matches((name) => has(`_OBJC_CLASS_$_${name}`) || has(`_${name}`));
}

function matches(found) {
  return Object.entries(NEEDS_TEXT).flatMap(([text, names]) => names.filter(found).map((name) => ({ text, name })));
}

function filesIn(dir) {
  return fs.readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));
}

/** The folders of every library that a build links in, as Expo itself decides it. */
function linkedPackages(root) {
  const ask = (...args) => JSON.parse(execFileSync('npx', ['--no-install', 'expo-modules-autolinking', ...args, '--json'], {
    cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 50_000_000,
  }));
  const expo = ask('resolve', '-p', 'apple').modules.flatMap((module) => module.pods.map((pod) => pod.podspecDir));
  const native = Object.values(ask('react-native-config', '-p', 'ios').dependencies).map((library) => library.root);
  // A podspec sits in the package or in its ios folder; the prebuilt copy is next to that folder.
  const packageOf = (dir) => {
    let folder = dir;
    while (!fs.existsSync(path.join(folder, 'package.json'))) folder = path.dirname(folder);
    return folder;
  };
  return [...new Set([...expo, ...native, path.join(root, 'node_modules/react-native')].map(packageOf))];
}

/** Every protected API in the libraries of the next build, with the library that has it. */
export function usesInLibraries(root) {
  const packages = linkedPackages(root);
  const uses = packages.flatMap((dir) => filesIn(dir)
    .filter((file) => !/\/(android|node_modules|__tests__|Tests|build|dist|lib|src)\//.test(file.slice(dir.length)))
    .flatMap((file) => {
      const found = SOURCE.test(file) ? usesInSource(fs.readFileSync(file, 'utf8'))
        : file.endsWith('.tar.gz') && file.includes('/release/') ? usesInBinary(gunzipSync(fs.readFileSync(file)))
          : [];
      return found.map((use) => ({ ...use, where: path.relative(path.join(root, 'node_modules'), dir) }));
    }));
  return { packages, uses };
}

/** One line for each text that is missing, naming what needs it. */
export function missingTexts(uses, hasText) {
  const missing = new Map();
  for (const { text, name, where } of uses) {
    if (hasText(text)) continue;
    missing.set(text, new Set([...(missing.get(text) ?? []), `${name} in ${where}`]));
  }
  return [...missing].map(([text, reasons]) => `Info.plist needs ${text}, or Apple refuses the build (${[...reasons].join(', ')}).`);
}

function checkApp(file) {
  const temporary = file.endsWith('.ipa') ? fs.mkdtempSync(path.join(os.tmpdir(), 'voxa-ipa-')) : null;
  try {
    if (temporary) execFileSync('unzip', ['-q', path.resolve(file), '-d', temporary]);
    const payload = temporary && path.join(temporary, 'Payload');
    const app = payload ? path.join(payload, fs.readdirSync(payload).find((name) => name.endsWith('.app'))) : path.resolve(file);
    // Works for text and binary plists: both store the names as plain letters.
    const plist = fs.readFileSync(path.join(app, 'Info.plist'));
    const isCompiled = (bytes) => ['cffaedfe', 'cafebabe'].includes(bytes.subarray(0, 4).toString('hex'));
    const uses = filesIn(app).flatMap((name) => {
      const bytes = fs.readFileSync(name);
      return isCompiled(bytes) ? usesInBinary(bytes).map((use) => ({ ...use, where: path.relative(app, name) })) : [];
    });
    for (const { text, name, where } of uses) console.log(`${plist.includes(text) ? '✓' : '✖'} ${name} (${where}): ${text}`);
    return { uses, missing: missingTexts(uses, (text) => plist.includes(text)) };
  } finally {
    if (temporary) fs.rmSync(temporary, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) throw new Error('Give the .ipa or .app to check: npm run check:app -- path/to/Voxa.ipa');
  const { uses, missing } = checkApp(file);
  // Voxa always has speech recognition, so finding nothing means the check could not read the app.
  if (!uses.some(({ name }) => name === 'SFSpeechRecognizer')) missing.push('Could not read the compiled code, so nothing was checked.');
  if (missing.length) {
    console.error(`\nDo not upload this build:\n${missing.map((line) => `- ${line}`).join('\n')}`);
    process.exit(1);
  }
  console.log('\nEvery protected API in this build has its text.');
}
