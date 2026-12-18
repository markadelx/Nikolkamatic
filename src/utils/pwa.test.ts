import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isIOSOrIPadOS,
  isStandaloneMode,
  shouldSuppressContextMenu,
} from './pwa';

test('isStandaloneMode detects display-mode standalone or iOS navigator.standalone', () => {
  assert.equal(isStandaloneMode(true, false), true);
  assert.equal(isStandaloneMode(false, true), true);
  assert.equal(isStandaloneMode(true, true), true);
  assert.equal(isStandaloneMode(false, false), false);
  assert.equal(isStandaloneMode(false, undefined), false);
});

test('isIOSOrIPadOS detects legacy iOS UAs and modern iPadOS desktop UA', () => {
  assert.equal(isIOSOrIPadOS('Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X)', 'iPad', 5), true);
  assert.equal(isIOSOrIPadOS('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', 'iPhone', 5), true);
  assert.equal(isIOSOrIPadOS('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 5), true);
  assert.equal(isIOSOrIPadOS('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 0), false);
  assert.equal(isIOSOrIPadOS('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Win32', 0), false);
});

test('shouldSuppressContextMenu blocks long-press menu on UI/canvas but allows text inputs', () => {
  assert.equal(shouldSuppressContextMenu('canvas'), true);
  assert.equal(shouldSuppressContextMenu('button'), true);
  assert.equal(shouldSuppressContextMenu('DIV'), true);
  assert.equal(shouldSuppressContextMenu('input'), false);
  assert.equal(shouldSuppressContextMenu('TEXTAREA'), false);
  assert.equal(shouldSuppressContextMenu('div', true), false);
});
