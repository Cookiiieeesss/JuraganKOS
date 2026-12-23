import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const html = await readFile('index.html', 'utf8');
const match = html.match(/<script type="module">([\s\S]*?)<\/script>/);
if (!match) throw new Error('Inline game module was not found.');
const result = spawnSync(process.execPath, ['--check', '--input-type=module'], {
  input: match[1],
  encoding: 'utf8'
});
if (result.status !== 0) {
  process.stderr.write(result.stderr || result.stdout);
  process.exit(result.status || 1);
}
console.log('Inline game module syntax is valid.');
