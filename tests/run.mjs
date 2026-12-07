// Pruebas en Chrome sin ventana: capturas y mecánicas. Uso: npm test
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 4173;
const URL = `http://localhost:${PORT}/`;
const SHOTS = 'screenshots';
mkdirSync(SHOTS, { recursive: true });

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ` — ${detail}` : ''}`);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe' });
await new Promise((resolve, reject) => {
  server.stdout.on('data', (d) => String(d).includes('localhost') && resolve());
  server.on('exit', (c) => reject(new Error(`vite preview salió con código ${c}`)));
  setTimeout(resolve, 5000);
});

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader'],
});

async function openPage(viewport, query = '') {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.setViewport(viewport);
  await page.goto(URL + query, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => window.__game?.scene?.isActive('Title'), { timeout: 10000 });
  return { page, errors };
}

// Convierte coordenadas del juego (1280x720) a coordenadas de la página.
async function toPage(page, gx, gy) {
  return page.evaluate((gx, gy) => {
    const r = window.__game.canvas.getBoundingClientRect();
    return { x: r.left + (gx * r.width) / 1280, y: r.top + (gy * r.height) / 720 };
  }, gx, gy);
}

const hero = (page) =>
  page.evaluate(() => {
    const h = window.__game.scene.getScene('Level').hero;
    return { x: h.x, y: h.y, z: h.z, flying: h.flying, fuel: h.fuel, attackT: h.attackT, facing: h.facing };
  });

async function hold(page, key, ms) {
  await page.keyboard.down(key);
  await wait(ms);
  await page.keyboard.up(key);
}

try {
  // ---------- PC ----------
  const { page, errors } = await openPage({ width: 1280, height: 720 });
  await wait(500);
  await page.screenshot({ path: `${SHOTS}/01-titulo.png` });
  check('Pantalla de título cargada', true);

  const btn = await toPage(page, 640 + 220, 640);
  await page.mouse.click(btn.x, btn.y);
  await page.waitForFunction(() => window.__game.scene.isActive('Level') && window.__game.scene.isActive('UI'), { timeout: 5000 });
  const diff = await page.evaluate(() => window.__game.registry.get('difficulty'));
  check('Botón "Grandes" arranca el nivel', diff === 'grandes', `dificultad=${diff}`);
  await wait(600);
  await page.screenshot({ path: `${SHOTS}/02-nivel.png` });

  let a = await hero(page);
  await hold(page, 'ArrowRight', 500);
  let b = await hero(page);
  check('Camina a la derecha', b.x > a.x + 80, `x ${a.x.toFixed(0)} → ${b.x.toFixed(0)}`);

  a = b;
  await hold(page, 'ArrowUp', 400);
  b = await hero(page);
  check('Se mueve en profundidad (vista 3/4)', b.y < a.y - 40, `y ${a.y.toFixed(0)} → ${b.y.toFixed(0)}`);

  await hold(page, 'ArrowLeft', 120);
  b = await hero(page);
  check('Gira al caminar a la izquierda', b.facing === -1);
  await hold(page, 'ArrowRight', 60);

  await page.keyboard.press('Space');
  await wait(180);
  b = await hero(page);
  const camAirZ = b.z;
  await page.screenshot({ path: `${SHOTS}/03-salto.png` });
  await wait(1000);
  const landed = await hero(page);
  check('Salta y vuelve al piso', camAirZ > 60 && landed.z === 0, `altura en el aire=${camAirZ.toFixed(0)}`);

  await page.keyboard.press('KeyX');
  await wait(700);
  b = await hero(page);
  check('Vuela (botón X)', b.flying && b.z > 100, `z=${b.z.toFixed(0)}`);
  await hold(page, 'ArrowRight', 400);
  await page.screenshot({ path: `${SHOTS}/04-vuelo.png` });
  const fuelAfter = (await hero(page)).fuel;
  check('Volar gasta el medidor', fuelAfter < 1, `medidor=${fuelAfter.toFixed(2)}`);
  await page.keyboard.press('KeyX');
  await wait(900);
  b = await hero(page);
  check('Aterriza al apretar X de nuevo', !b.flying && b.z === 0);

  a = await hero(page);
  await page.keyboard.press('KeyC');
  await wait(250);
  b = await hero(page);
  check('Embestida rápida (C)', Math.abs(b.x - a.x) > 120, `avanzó ${Math.abs(b.x - a.x).toFixed(0)}px`);

  // Golpes contra un muñeco: pongo al héroe al lado del primero que siga entero
  const target = await page.evaluate(() => {
    const s = window.__game.scene.getScene('Level');
    const d = s.dummies.find((d) => d.alive);
    s.hero.x = d.x - 70;
    s.hero.y = d.y;
    s.hero.facing = 1;
    return { hp: d.hp, idx: s.dummies.indexOf(d) };
  });
  await page.keyboard.press('KeyZ');
  await wait(120);
  await page.screenshot({ path: `${SHOTS}/05-golpe.png` });
  await wait(250);
  const hpAfter = await page.evaluate((i) => window.__game.scene.getScene('Level').dummies[i].hp, target.idx);
  check('El golpe (Z) le pega al muñeco', hpAfter === target.hp - 1, `vida ${target.hp} → ${hpAfter}`);
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('KeyZ');
    await wait(330);
  }
  await page.screenshot({ path: `${SHOTS}/06-muneco-roto.png` });
  await wait(1200);
  const st = await page.evaluate((i) => ({
    alive: window.__game.scene.getScene('Level').dummies[i].alive,
    stars: window.__game.registry.get('stars'),
  }), target.idx);
  check('El muñeco se rompe y da 3 estrellas', !st.alive && st.stars === 3, `estrellas=${st.stars}`);

  // Golpe en el aire: vuela y le pega a un muñeco desde arriba
  await page.evaluate(() => {
    const s = window.__game.scene.getScene('Level');
    const d = s.dummies.find((d) => d.alive);
    s.hero.x = d.x - 70;
    s.hero.y = d.y;
    s.hero.facing = 1;
    s.hero.fuel = 1;
  });
  await page.keyboard.press('KeyX');
  await wait(600);
  const before = await page.evaluate(() => window.__game.scene.getScene('Level').dummies.find((d) => d.alive).hp);
  await page.keyboard.press('KeyZ');
  await wait(300);
  const after = await page.evaluate(() => window.__game.scene.getScene('Level').dummies.find((d) => d.alive).hp);
  check('Golpe volando también pega', after === before - 1);
  await page.keyboard.press('KeyX');

  // Dificultad Peques: medidor de vuelo dura más, muñecos más blandos
  const peq = await page.evaluate(() => {
    const g = window.__game;
    g.registry.set('difficulty', 'peques');
    g.scene.stop('UI');
    g.scene.getScene('Level').scene.restart();
    return true;
  });
  await wait(600);
  const peqHp = await page.evaluate(() => window.__game.scene.getScene('Level').dummies[0].hp);
  check('Dificultad Peques: muñecos de 2 golpes', peq && peqHp === 2, `vida=${peqHp}`);

  check('Sin errores en la consola (PC)', errors.length === 0, errors.join(' | '));
  await page.close();

  // ---------- Teléfono horizontal ----------
  const phone = await openPage({ width: 844, height: 390, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const pBtn = await toPage(phone.page, 640 - 220, 640);
  await phone.page.touchscreen.tap(pBtn.x, pBtn.y);
  await phone.page.waitForFunction(() => window.__game.scene.isActive('UI'), { timeout: 5000 });
  await wait(500);
  const touchOn = await phone.page.evaluate(() => window.__game.scene.getScene('UI').touchEnabled);
  check('Teléfono: aparecen los botones táctiles', touchOn);
  const pd = await phone.page.evaluate(() => window.__game.registry.get('difficulty'));
  check('Teléfono: tocar "Peques" arranca el nivel', pd === 'peques');

  // Joystick: apoyo el dedo a la izquierda y lo arrastro a la derecha
  const cdp = await phone.page.createCDPSession();
  const s0 = await toPage(phone.page, 250, 560);
  const s1 = await toPage(phone.page, 360, 560);
  a = await hero(phone.page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: s0.x, y: s0.y, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: s1.x, y: s1.y, id: 1 }] });
  await wait(600);
  await phone.page.screenshot({ path: `${SHOTS}/07-telefono-joystick.png` });
  // Con el joystick apretado, toco el botón de golpe con otro dedo (multitáctil)
  const atk = await toPage(phone.page, 1130, 590);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: s1.x, y: s1.y, id: 1 }, { x: atk.x, y: atk.y, id: 2 }] });
  await wait(60);
  const attacking = (await hero(phone.page)).attackT > 0;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  b = await hero(phone.page);
  check('Teléfono: el joystick mueve al héroe', b.x > a.x + 60, `x ${a.x.toFixed(0)} → ${b.x.toFixed(0)}`);
  check('Teléfono: botón de golpe con un segundo dedo', attacking);

  const fly = await toPage(phone.page, 1170, 420);
  await phone.page.touchscreen.tap(fly.x, fly.y);
  await wait(700);
  b = await hero(phone.page);
  check('Teléfono: botón de volar', b.flying && b.z > 100);
  await phone.page.screenshot({ path: `${SHOTS}/08-telefono-vuelo.png` });
  check('Sin errores en la consola (teléfono)', phone.errors.length === 0, phone.errors.join(' | '));

  // ---------- Teléfono vertical ----------
  await phone.page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await wait(500);
  const rot = await phone.page.evaluate(() => ({
    shown: getComputedStyle(document.getElementById('rotate')).display !== 'none',
    paused: window.__game.isPaused,
  }));
  await phone.page.screenshot({ path: `${SHOTS}/09-girar-telefono.png` });
  check('Vertical: aviso de girar el teléfono y juego en pausa', rot.shown && rot.paused);
  await phone.page.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await wait(500);
  const back = await phone.page.evaluate(() => ({
    shown: getComputedStyle(document.getElementById('rotate')).display !== 'none',
    paused: window.__game.isPaused,
  }));
  check('Horizontal de nuevo: el aviso se va y el juego sigue', !back.shown && !back.paused);
} catch (e) {
  check('La prueba terminó sin excepciones', false, e.message);
} finally {
  await browser.close();
  server.kill();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} pruebas OK. Capturas en ${SHOTS}/`);
process.exit(failed.length ? 1 : 0);
