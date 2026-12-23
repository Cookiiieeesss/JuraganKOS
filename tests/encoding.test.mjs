import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('UI source contains no common UTF-8 mojibake sequences', async () => {
  const source = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /(?:Ã.|Â.|â€|ðŸ|ï¸)/u);
});
