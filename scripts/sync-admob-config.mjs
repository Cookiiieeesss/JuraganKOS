import { mkdir, writeFile } from 'node:fs/promises';
import config from '../admob.config.json' with { type: 'json' };

const targets = [
  ['android/app/src/debug/res/values', config.test.applicationId],
  ['android/app/src/release/res/values', config.production.applicationId]
];
for (const [directory, applicationId] of targets) {
  await mkdir(directory, { recursive: true });
  const xmlValue = applicationId.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  await writeFile(`${directory}/admob.xml`, `<resources>\n  <string name="admob_app_id">${xmlValue}</string>\n</resources>\n`);
}
console.log('AdMob Android application IDs synchronized from admob.config.json.');
