import { readFile } from 'node:fs/promises';
import { GAME_SECTION_FILES } from '../src/game/sections/manifest.mjs';

const readProjectFile = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');

export async function loadGameSource() {
  const [html, styles, entry, runtimeSections, facilities, walkway] = await Promise.all([
    readProjectFile('index.html'),
    readProjectFile('src/styles/game.css'),
    readProjectFile('src/game/main.js'),
    Promise.all(GAME_SECTION_FILES.map(readProjectFile)).then((sections) => sections.join('\n\n')),
    readProjectFile('src/game/world/facilities.js'),
    readProjectFile('src/game/npc/walkway.js')
  ]);
  return {
    html,
    styles,
    entry,
    runtime: runtimeSections,
    facilities,
    walkway,
    combined: `${html}\n${styles}\n${entry}\n${runtimeSections}\n${facilities}\n${walkway}`
  };
}
