import { cp, copyFile, mkdir } from 'node:fs/promises';

await mkdir('www', { recursive: true });
await mkdir('www/sfx', { recursive: true });
await Promise.all([
  copyFile('logo-juragankos.jpg', 'www/logo-juragankos.jpg'),
  copyFile('manifest.webmanifest', 'www/manifest.webmanifest'),
  copyFile('sw.js', 'www/sw.js'),
  cp('android-icons', 'www/android-icons', { recursive: true }),
  copyFile('sfx/kampung-birds-water.mp3', 'www/sfx/kampung-birds-water.mp3'),
  copyFile('sfx/kampung-night-crickets.mp3', 'www/sfx/kampung-night-crickets.mp3')
]);
