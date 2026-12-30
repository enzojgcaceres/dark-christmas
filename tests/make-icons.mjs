// Genera los íconos de la app (public/icon-192.png e icon-512.png) con los dibujos del juego.
// Uso: con `npm run dev` corriendo en 5173 → node tests/make-icons.mjs
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.goto(process.env.URL || 'http://localhost:5173/', { waitUntil: 'networkidle0' });
await p.waitForFunction(() => window.__game?.textures.exists('luka-head'));
for (const size of [192, 512]) {
  const data = await p.evaluate(async (size) => {
    const tx = window.__game.textures;
    const load = (key) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = tx.getBase64(key); });
    const [bg, a, l] = await Promise.all([load('space-bg-full'), load('akira-head'), load('luka-head')]);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    x.drawImage(bg, 700, 0, 580, 580, 0, 0, size, size);
    const k = size / 512;
    x.drawImage(a, -30 * k, 110 * k, 340 * k, 362 * k);
    x.drawImage(l, 200 * k, 110 * k, 340 * k, 362 * k);
    return c.toDataURL('image/png');
  }, size);
  writeFileSync(`public/icon-${size}.png`, Buffer.from(data.split(',')[1], 'base64'));
}
await b.close();
console.log('Íconos listos en public/');
