import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { GAME_SECTION_FILES } from '../src/game/sections/manifest.mjs';

const moduleFiles = [
  'src/game/main.js',
  'src/game/world/facilities.js',
  'src/game/npc/walkway.js',
  'src/features/finance/loan-system.mjs',
  'src/features/progression/progression-system.mjs',
  'src/features/monthly/monthly-transition.mjs',
  'src/features/save/save-support.mjs',
  'src/features/navigation/doorway-clearance.mjs',
  'src/features/traffic/gate-navigation.mjs',
  'src/features/traffic/vehicle-collision.mjs',
  'src/features/rendering/dispose-owned-resources.mjs',
  'src/features/ads/admob-bridge.js',
  'src/features/ads/admob-native.js',
  'src/game/sections/manifest.mjs'
];

const syntaxTargets = [
  {
    label: 'assembled game runtime',
    source: (await Promise.all(GAME_SECTION_FILES.map((file) => readFile(file, 'utf8')))).join('\n\n')
  },
  ...await Promise.all(moduleFiles.map(async (file) => ({ label: file, source: await readFile(file, 'utf8') })))
];

for (const { label, source } of syntaxTargets) {
  const result = spawnSync(process.execPath, ['--check', '--input-type=module'], {
    input: source,
    encoding: 'utf8'
  });
  if (result.status !== 0) {
    process.stderr.write(`${label}\n${result.stderr || result.stdout}`);
    process.exit(result.status || 1);
  }
}
console.log(`Syntax is valid for ${syntaxTargets.length} game modules and sections.`);
