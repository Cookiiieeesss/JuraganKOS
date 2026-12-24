import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGameSource } from './load-game-source.mjs';

test('UI source contains no common UTF-8 mojibake sequences', async () => {
  const { combined: source } = await loadGameSource();
  assert.doesNotMatch(source, /(?:\u00c3.|\u00c2.|\u00e2\u20ac|\u00f0\u0178|\u00ef\u00b8)/u);
});
