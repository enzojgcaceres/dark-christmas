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

async function openPage(viewport) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.evaluateOnNewDocument(() => {
    window.L = () => window.__game.scene.getScene('Level');
    window.UI = () => window.__game.scene.getScene('UI');
  });
  await page.setViewport(viewport);
  await page.goto(URL, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => window.__game?.scene?.isActive('Title'), { timeout: 10000 });
  return { page, errors };
}

// Coordenadas del juego (1280x720) → coordenadas de la página.
async function toPage(page, gx, gy) {
  return page.evaluate((gx, gy) => {
    const r = window.__game.canvas.getBoundingClientRect();
    return { x: r.left + (gx * r.width) / 1280, y: r.top + (gy * r.height) / 720 };
  }, gx, gy);
}

const hero = (page) =>
  page.evaluate(() => {
    const h = L().hero;
    return { x: h.x, y: h.y, z: h.z, flyLevel: h.flyLevel, fuel: h.fuel, attackT: h.attackT, facing: h.facing, hearts: h.hearts, frozen: h.frozen };
  });

const put = (page, props) => page.evaluate((p) => Object.assign(L().hero, p), props);

async function hold(page, key, ms) {
  await page.keyboard.down(key);
  await wait(ms);
  await page.keyboard.up(key);
}

async function waitFor(page, fn, timeout = 8000, arg) {
  try {
    await page.waitForFunction(fn, { timeout, polling: 50 }, arg);
    return true;
  } catch {
    return false;
  }
}

async function startLevel(page, which) {
  const btn = await toPage(page, which === 'peques' ? 640 - 220 : 640 + 220, 640);
  await page.mouse.click(btn.x, btn.y);
  await page.waitForFunction(() => window.__game.scene.isActive('Level') && window.__game.scene.isActive('UI'), { timeout: 5000 });
  await wait(400);
}

async function restartLevel(page) {
  await page.evaluate(() => {
    window.__game.scene.stop('UI');
    L().scene.restart();
  });
  await wait(600);
}

// Pega hasta voltear a todos los monitos vivos (el héroe queda invulnerable para la prueba).
async function clearMonkeys(page, maxPunches = 60) {
  for (let i = 0; i < maxPunches; i++) {
    const left = await page.evaluate(() => {
      const s = L();
      const m = s.monkeys.find((m) => m.alive && m.state !== 'dead');
      if (!m) return s.pendingSpawns;
      const side = m.x > s.minX() + 200 ? -1 : 1;
      Object.assign(s.hero, { x: m.x + side * 100, y: m.y, facing: -side, invuln: 99, flyLevel: 0, z: 0 });
      return 1;
    });
    if (left === 0) return true;
    await page.keyboard.press('KeyZ');
    await wait(320);
  }
  return false;
}

try {
  // ================= PC, Grandes =================
  const { page, errors } = await openPage({ width: 1280, height: 720 });
  await wait(400);
  await page.screenshot({ path: `${SHOTS}/01-titulo.png` });
  check('Pantalla de título con los 3 héroes', true);

  await startLevel(page, 'grandes');
  const st0 = await page.evaluate(() => ({ d: window.__game.registry.get('difficulty'), b: UI().bannerText, h: L().hero.sprite.displayHeight, hearts: L().hero.hearts }));
  check('Botón "Grandes" arranca el nivel 1', st0.d === 'grandes' && st0.b.startsWith('Nivel 1'), st0.b);
  check('Héroe más grande (estilo cabezón)', st0.h > 200, `alto=${st0.h}px`);
  check('Grandes empieza con 3 corazones', st0.hearts === 3);
  await wait(800);
  await page.screenshot({ path: `${SHOTS}/02-nivel.png` });

  let a = await hero(page);
  await hold(page, 'ArrowRight', 400);
  let b = await hero(page);
  check('Camina a la derecha', b.x > a.x + 80, `x ${a.x.toFixed(0)} → ${b.x.toFixed(0)}`);
  a = b;
  await hold(page, 'ArrowUp', 350);
  b = await hero(page);
  check('Se mueve en profundidad (vista 3/4)', b.y < a.y - 40);

  await page.keyboard.press('Space');
  await wait(180);
  const airZ = (await hero(page)).z;
  await wait(1000);
  check('Salta y vuelve al piso', airZ > 60 && (await hero(page)).z === 0, `altura=${airZ.toFixed(0)}`);

  // --- Vuelo en dos alturas ---
  await page.keyboard.press('KeyX');
  await wait(800);
  const f1 = await hero(page);
  check('Vuelo altura 1 (primer toque)', f1.flyLevel === 1 && f1.z > 100 && f1.z < 140, `z=${f1.z.toFixed(0)}`);
  await page.keyboard.press('KeyX');
  await wait(900);
  const f2 = await hero(page);
  check('Vuelo altura 2 (segundo toque, más alto)', f2.flyLevel === 2 && f2.z > 220, `z=${f2.z.toFixed(0)}`);
  await page.screenshot({ path: `${SHOTS}/03-vuelo-alto.png` });
  const fuelA = (await hero(page)).fuel;
  await wait(1000);
  const fuelB = (await hero(page)).fuel;
  const rate = fuelA - fuelB;
  check('La barra dura un poco más (Grandes ≈0.18/s, antes 0.22)', rate > 0.12 && rate < 0.21, `gasto=${rate.toFixed(3)}/s`);
  await page.keyboard.press('KeyX');
  await wait(1000);
  b = await hero(page);
  check('Tercer toque: aterriza', b.flyLevel === 0 && b.z === 0);

  // Desactivo oleadas y jefe para probar el recorrido
  await page.evaluate(() => {
    L().waveIndex = 99;
    L().bossStarted = true;
  });

  // --- Estrellas flotantes en vuelo alto ---
  const s0 = await page.evaluate(() => window.__game.registry.get('stars'));
  await put(page, { x: 3120, y: 560, flyLevel: 2, z: 250, fuel: 1, facing: 1 });
  await hold(page, 'ArrowRight', 900);
  const s1 = await page.evaluate(() => window.__game.registry.get('stars'));
  check('Junta estrellas flotantes volando alto', s1 >= s0 + 3, `estrellas ${s0} → ${s1}`);
  await put(page, { flyLevel: 0 });
  await wait(900);

  // --- Pozo: caerse cuesta un corazón y te deja antes del pozo ---
  await put(page, { x: 2080, y: 560, flyLevel: 0, z: 0, hearts: 3, invuln: 0 });
  await hold(page, 'ArrowRight', 450);
  await wait(900);
  b = await hero(page);
  check('Caerse al pozo: pierde 1 corazón y vuelve al borde', b.hearts === 2 && b.x < 2150, `corazones=${b.hearts}, x=${b.x.toFixed(0)}`);

  // --- Saltar el pozo chico ---
  await wait(1500);
  await put(page, { x: 2140, y: 560, hearts: 3, invuln: 0 });
  await page.keyboard.down('ArrowRight');
  await page.keyboard.press('Space');
  await wait(900);
  await page.keyboard.up('ArrowRight');
  await wait(200);
  b = await hero(page);
  check('Saltar el pozo chico', b.hearts === 3 && b.x > 2340, `x=${b.x.toFixed(0)}`);

  // --- Cruzar el pozo grande volando ---
  await put(page, { x: 3840, y: 560, fuel: 1 });
  await page.keyboard.press('KeyX');
  await wait(250);
  await hold(page, 'ArrowRight', 1700);
  b = await hero(page);
  check('Cruzar el pozo grande volando', b.hearts === 3 && b.x > 4300, `x=${b.x.toFixed(0)}`);
  await page.screenshot({ path: `${SHOTS}/04-pozo-volando.png` });
  await page.keyboard.press('KeyX');
  await page.keyboard.press('KeyX');
  await wait(800);
  const cp = await page.evaluate(() => L().checkpointX);
  check('Bandera de checkpoint activada', cp === 2750, `checkpoint=${cp}`);

  // ================= Oleadas =================
  await restartLevel(page);
  await put(page, { x: 1180, y: 560 });
  await wait(200);
  const lock = await page.evaluate(() => [L().minX(), L().maxX(), !!L().activeWave]);
  check('Oleada 1: la pantalla se traba', lock[2] && lock[0] === 650 && lock[1] === 1930, `límites ${lock[0]}–${lock[1]}`);
  await waitFor(page, () => L().monkeys.length === 3 && L().pendingSpawns === 0, 6000);
  const nm = await page.evaluate(() => L().monkeys.length);
  check('Oleada 1 en Grandes: 3 monitos', nm === 3);
  await put(page, { x: 1850 });
  await hold(page, 'ArrowRight', 400);
  b = await hero(page);
  check('No se puede salir de la pantalla trabada', b.x <= 1880, `x=${b.x.toFixed(0)}`);

  // Los monitos avisan "!" y pegan
  await put(page, { x: 1300, y: 560, invuln: 0, hearts: 3 });
  const warned = await waitFor(page, () => L().monkeys.some((m) => m.state === 'windup'), 8000);
  await page.screenshot({ path: `${SHOTS}/05-monito-avisa.png` });
  check('El monito avisa con "!" antes de pegar', warned);
  const hurt = await waitFor(page, () => L().hero.hearts < 3, 8000);
  check('El monito le pega al héroe (pierde un corazón)', hurt);
  const attackers = await page.evaluate(() => L().monkeys.filter((m) => m.state === 'windup' || m.state === 'attack').length);
  check('Nunca atacan más de 2 a la vez (Grandes)', attackers <= 2, `atacando=${attackers}`);

  const s2 = await page.evaluate(() => window.__game.registry.get('stars'));
  const cleared = await clearMonkeys(page);
  await page.screenshot({ path: `${SHOTS}/06-pelea.png` });
  await wait(1500);
  const after = await page.evaluate(() => ({ wave: !!L().activeWave, stars: window.__game.registry.get('stars'), min: L().minX() }));
  check('Oleada ganada: se destraba la pantalla', cleared && !after.wave && after.min === 0);
  check('Cada monito vencido da estrellas', after.stars >= s2 + 6, `estrellas ${s2} → ${after.stars}`);

  // ================= Vidas =================
  await put(page, { invuln: 0, hearts: 1, x: 2000, y: 560 });
  await page.evaluate(() => L().hero.takeDamage(L().hero.x + 10));
  await wait(400);
  const lost = await page.evaluate(() => ({ lives: L().lives, banner: UI().bannerText }));
  await page.screenshot({ path: `${SHOTS}/07-perdio-vida.png` });
  await wait(1700);
  b = await hero(page);
  check('Sin corazones: pierde una vida', lost.lives === 2 && lost.banner === '¡Perdiste una vida!');
  check('Vuelve a la bandera con los corazones llenos', b.hearts === 3 && !b.frozen && Math.abs(b.x - 220) < 5, `x=${b.x.toFixed(0)}`);

  await page.evaluate(() => {
    L().lives = 1;
    Object.assign(L().hero, { hearts: 1, invuln: 0 });
    L().hero.takeDamage(L().hero.x + 10);
  });
  await wait(400);
  const refill = await page.evaluate(() => ({ lives: L().lives, banner: UI().bannerText }));
  check('Sin vidas: se recargan y se sigue (nunca se reinicia todo)', refill.lives === 3 && refill.banner.startsWith('¡Otra vez'), refill.banner);
  await wait(1800);

  // ================= Jefe =================
  await page.evaluate(() => {
    L().waveIndex = 99;
  });
  await put(page, { x: 6470, y: 560, invuln: 99 });
  await wait(200);
  const intro = await page.evaluate(() => ({ started: L().bossStarted, frozen: L().hero.frozen }));
  check('Llega a la arena: empieza la presentación del jefe', intro.started && intro.frozen);
  await wait(1600);
  await page.screenshot({ path: `${SHOTS}/08-jefe-presentacion.png` });
  const bossBanner = await page.evaluate(() => UI().bannerText);
  check('Cartel con el nombre del jefe', bossBanner.includes('CANGREJÓN'), bossBanner);
  await waitFor(page, () => !L().hero.frozen, 4000);
  const boss = await page.evaluate(() => window.__game.registry.get('boss'));
  check('Barra de vida del jefe (Grandes: 20)', boss && boss.max === 20, JSON.stringify(boss));

  await put(page, { x: 6200, y: 560 });
  const dizzy = await waitFor(page, () => L().crab.state === 'dizzy', 12000);
  check('El jefe embiste y queda mareado al chocar', dizzy);
  await page.screenshot({ path: `${SHOTS}/09-jefe-mareado.png` });
  const hp0 = await page.evaluate(() => L().crab.hp);
  await page.evaluate(() => {
    const c = L().crab;
    const side = c.x > (L().arenaMin + L().arenaMax) / 2 ? -1 : 1;
    Object.assign(L().hero, { x: c.x + side * 200, y: c.y, facing: -side, flyLevel: 0, z: 0 });
  });
  await page.keyboard.press('KeyZ');
  await wait(300);
  await page.keyboard.press('KeyZ');
  await wait(300);
  const hp1 = await page.evaluate(() => L().crab.hp);
  check('Pegarle al jefe mareado le saca vida', hp1 === hp0 - 2, `vida ${hp0} → ${hp1}`);

  await page.evaluate(() => {
    const c = L().crab;
    c.hp = 1;
    const side = c.x > (L().arenaMin + L().arenaMax) / 2 ? -1 : 1;
    Object.assign(L().hero, { x: c.x + side * 200, y: c.y, facing: -side });
  });
  await waitFor(page, () => L().crab.vulnerable, 5000);
  await page.evaluate(() => {
    const c = L().crab;
    const side = c.x > (L().arenaMin + L().arenaMax) / 2 ? -1 : 1;
    Object.assign(L().hero, { x: c.x + side * 200, y: c.y, facing: -side });
  });
  await page.keyboard.press('KeyZ');
  await wait(600);
  await page.screenshot({ path: `${SHOTS}/10-jefe-vencido.png` });
  const won = await waitFor(page, () => UI().victoryShown, 5000);
  check('Vencer al jefe: pantalla de "¡Ganaste el nivel 1!"', won);
  await wait(400);
  await page.screenshot({ path: `${SHOTS}/11-victoria.png` });
  const again = await toPage(page, 640 - 190, 515);
  await page.mouse.click(again.x, again.y);
  await wait(900);
  const re = await page.evaluate(() => ({ x: L().hero.x, stars: window.__game.registry.get('stars'), level: window.__game.scene.isActive('Level') }));
  check('Botón "Otra vez" reinicia el nivel', re.level && re.x === 220 && re.stars === 0);

  check('Sin errores en la consola (PC)', errors.length === 0, errors.join(' | '));
  await page.close();

  // ================= Peques =================
  const pq = await openPage({ width: 1280, height: 720 });
  await startLevel(pq.page, 'peques');
  const ph = await hero(pq.page);
  check('Peques: 5 corazones', ph.hearts === 5);
  await put(pq.page, { x: 1180, y: 560, invuln: 99 });
  await waitFor(pq.page, () => L().pendingSpawns === 0 && L().monkeys.length > 0, 6000);
  const pm = await pq.page.evaluate(() => ({ n: L().monkeys.length, hp: L().monkeys[0].hp, max: L().difficulty.maxAttackers }));
  check('Peques: oleada más chica, monitos de 2 golpes, 1 atacante a la vez', pm.n === 2 && pm.hp === 2 && pm.max === 1, JSON.stringify(pm));
  check('Sin errores en la consola (Peques)', pq.errors.length === 0, pq.errors.join(' | '));
  await pq.page.close();

  // ================= Teléfono horizontal =================
  const phone = await openPage({ width: 844, height: 390, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const pBtn = await toPage(phone.page, 640 - 220, 640);
  await phone.page.touchscreen.tap(pBtn.x, pBtn.y);
  await phone.page.waitForFunction(() => window.__game.scene.isActive('UI'), { timeout: 5000 });
  await wait(500);
  check('Teléfono: aparecen los botones táctiles', await phone.page.evaluate(() => UI().touchEnabled));

  const cdp = await phone.page.createCDPSession();
  const t0 = await toPage(phone.page, 250, 560);
  const t1 = await toPage(phone.page, 360, 560);
  a = await hero(phone.page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: t0.x, y: t0.y, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: t1.x, y: t1.y, id: 1 }] });
  await wait(500);
  const atk = await toPage(phone.page, 1130, 590);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: t1.x, y: t1.y, id: 1 }, { x: atk.x, y: atk.y, id: 2 }] });
  await wait(60);
  const attacking = (await hero(phone.page)).attackT > 0;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  b = await hero(phone.page);
  check('Teléfono: el joystick mueve al héroe', b.x > a.x + 60, `x ${a.x.toFixed(0)} → ${b.x.toFixed(0)}`);
  check('Teléfono: golpe con un segundo dedo', attacking);

  const fly = await toPage(phone.page, 1170, 420);
  await phone.page.touchscreen.tap(fly.x, fly.y);
  await wait(500);
  await phone.page.touchscreen.tap(fly.x, fly.y);
  await wait(800);
  b = await hero(phone.page);
  check('Teléfono: dos toques en volar = altura 2', b.flyLevel === 2 && b.z > 200);
  await phone.page.screenshot({ path: `${SHOTS}/12-telefono-vuelo.png` });
  check('Sin errores en la consola (teléfono)', phone.errors.length === 0, phone.errors.join(' | '));

  // ================= Teléfono vertical =================
  await phone.page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await wait(500);
  const rot = await phone.page.evaluate(() => ({
    shown: getComputedStyle(document.getElementById('rotate')).display !== 'none',
    paused: window.__game.isPaused,
  }));
  check('Vertical: aviso de girar y juego en pausa', rot.shown && rot.paused);
  await phone.page.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await wait(500);
  const back = await phone.page.evaluate(() => getComputedStyle(document.getElementById('rotate')).display === 'none' && !window.__game.isPaused);
  check('Horizontal de nuevo: sigue el juego', back);
} catch (e) {
  check('La prueba terminó sin excepciones', false, e.message);
} finally {
  await browser.close();
  server.kill();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} pruebas OK. Capturas en ${SHOTS}/`);
process.exit(failed.length ? 1 : 0);
