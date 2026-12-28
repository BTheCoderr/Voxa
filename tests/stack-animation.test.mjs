import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { stackAnimationForPlatform } from '../lib/navigation/stackAnimationCore.ts';

describe('stackAnimationForPlatform', () => {
  it('keeps native presets on iOS and Android', () => {
    assert.equal(stackAnimationForPlatform('ios', 'slide_from_bottom'), 'slide_from_bottom');
    assert.equal(stackAnimationForPlatform('android', 'fade'), 'fade');
  });

  it('disables stack transitions on web and other platforms', () => {
    assert.equal(stackAnimationForPlatform('web', 'slide_from_right'), 'none');
    assert.equal(stackAnimationForPlatform('windows', 'fade'), 'none');
  });
});