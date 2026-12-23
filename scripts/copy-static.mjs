import { cp, copyFile, mkdir } from 'node:fs/promises';

await mkdir('www', { recursive: true });
await Promise.all([
  copyFile('logo-juragankos.jpg', 'www/logo-juragankos.jpg'),
  copyFile('manifest.webmanifest', 'www/manifest.webmanifest'),
  copyFile('sw.js', 'www/sw.js'),
  cp('android-icons', 'www/android-icons', { recursive: true })
]);
