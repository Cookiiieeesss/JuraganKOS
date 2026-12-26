import { cp, copyFile, mkdir } from 'node:fs/promises';

await mkdir('www', { recursive: true });
await mkdir('www/sfx', { recursive: true });
await mkdir('www/assets', { recursive: true });
await Promise.all([
  copyFile('logo-juragankos.jpg', 'www/logo-juragankos.jpg'),
  copyFile('manifest.webmanifest', 'www/manifest.webmanifest'),
  copyFile('sw.js', 'www/sw.js'),
  copyFile('assets/mission-level-logo.svg', 'www/assets/mission-level-logo.svg'),
  copyFile('assets/ruang-studio-icon.png', 'www/assets/ruang-studio-icon.png'),
  copyFile('assets/ruang-studio-wordmark.png', 'www/assets/ruang-studio-wordmark.png'),
  copyFile('assets/ruang-studio-tagline.png', 'www/assets/ruang-studio-tagline.png'),
  cp('android-icons', 'www/android-icons', { recursive: true }),
  copyFile('sfx/kampung-birds-water.mp3', 'www/sfx/kampung-birds-water.mp3'),
  copyFile('sfx/kampung-night-crickets.mp3', 'www/sfx/kampung-night-crickets.mp3')
]);
