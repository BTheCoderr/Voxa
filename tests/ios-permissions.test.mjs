import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { missingTexts, usesInBinary, usesInSource } from '../scripts/ios-permissions.mjs';

const app = JSON.parse(fs.readFileSync(new URL('../app.json', import.meta.url), 'utf8')).expo;
const names = (uses) => uses.map(({ name }) => name);

test('photo code in a library is found, in source and compiled', () => {
  assert.deepEqual(names(usesInSource('let a = PHAsset.fetchAssets()')), ['PHAsset']);
  assert.deepEqual(names(usesInBinary(Buffer.from('\0_OBJC_CLASS_$_PHPhotoLibrary\0'))), ['PHPhotoLibrary']);
  assert.deepEqual(names(usesInBinary(Buffer.from('\0_UIImageWriteToSavedPhotosAlbum\0'))), ['UIImageWriteToSavedPhotosAlbum']);
});

test('comments and longer names do not count', () => {
  assert.deepEqual(usesInSource('// uses PHAsset\n/* CNContactStore */ let PHAssetLibrary = 1'), []);
  assert.deepEqual(usesInBinary(Buffer.from('_OBJC_CLASS_$_PHAssetResource\0')), []);
});

test('a missing text is reported with the library that needs it', () => {
  const uses = [{ text: 'NSPhotoLibraryUsageDescription', name: 'PHAsset', where: 'expo-file-system' }];
  assert.match(missingTexts(uses, () => false)[0], /NSPhotoLibraryUsageDescription.*PHAsset in expo-file-system/);
  assert.deepEqual(missingTexts(uses, () => true), []);
});

test('the photo text says plainly that Voxa does not open photos', () => {
  assert.match(app.ios.infoPlist.NSPhotoLibraryUsageDescription, /doesn’t open your photos/);
});
