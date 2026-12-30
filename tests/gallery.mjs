// Captura la galería de personajes: node tests/gallery.mjs (con vite preview corriendo en 4173)
import puppeteer from 'puppeteer-core';
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 720 });
for (const n of [0, 1, 2, 3, 4]) {
  await p.goto(`http://localhost:4173/?galeria=${n}`, { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 500));
  await p.screenshot({ path: `screenshots/galeria-${n}.png` });
}
await b.close();
