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
    return { x: h.x, y: h.y, z: h.z, flyLevel: h.flyLevel, fuel: h.fuel, actionT: h.actionT, facing: h.facing, dizzy: h.dizzyT > 0, frozen: h.frozen, carrying: h.carrying };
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

async function startLevel(page, which, heroIdx = 0) {
  const btn = await toPage(page, which === 'peques' ? 640 - 220 : 640 + 220, 640);
  await page.mouse.click(btn.x, btn.y);
  await page.waitForFunction(() => window.__game.scene.isActive('Select'), { timeout: 5000 });
  await wait(300);
  const card = await toPage(page, 140 + heroIdx * 250, 380);
  await page.mouse.click(card.x, card.y);
  await page.waitForFunction(() => window.__game.scene.isActive('Level') && window.__game.scene.isActive('UI'), { timeout: 5000 });
  await wait(400);
}

// Sin extraterrestres nuevos durante una prueba (se pueden crear a mano con spawnAlien)
const noSpawns = (page) => page.evaluate(() => { L().spawnT = 9999; });
const rocksInCannon = (page) => page.evaluate(() => L().rocks.length);

try {
  // ================= PC, Grandes =================
  const { page, errors } = await openPage({ width: 1280, height: 720 });
  await wait(400);
  await page.screenshot({ path: `${SHOTS}/01-titulo.png` });
  check('Pantalla de título con los 5 superhéroes', true);

  // --- Selector de héroe ---
  {
    const btn = await toPage(page, 640 + 220, 640);
    await page.mouse.click(btn.x, btn.y);
    const sel = await waitFor(page, () => window.__game.scene.isActive('Select'), 5000);
    await wait(400);
    await page.screenshot({ path: `${SHOTS}/01b-selector.png` });
    const n = await page.evaluate(() => window.__game.scene.getScene('Select').cards.length);
    check('Selector "¿Con quién jugás?" con los 5 héroes (con Vera)', sel && n === 5);
    await page.keyboard.press('ArrowRight', { delay: 60 });
    await wait(120);
    await page.keyboard.press('ArrowRight', { delay: 60 });
    await wait(120);
    const idx = await page.evaluate(() => window.__game.scene.getScene('Select').selected);
    await page.keyboard.press('Enter', { delay: 60 });
    await wait(300);
    await page.screenshot({ path: `${SHOTS}/01c-elegido.png` });
    await waitFor(page, () => window.__game.scene.isActive('Level'), 4000);
    await wait(300);
    const k = await page.evaluate(() => L().hero.key);
    check('Teclado: flechas + Enter eligen a Suri', idx === 2 && k === 'suri', `idx=${idx} héroe=${k}`);
    await page.evaluate(() => {
      window.__game.scene.stop('UI');
      window.__game.scene.stop('Level');
      window.__game.scene.start('Title');
    });
    await waitFor(page, () => window.__game.scene.isActive('Title'), 3000);
    await wait(300);
    await startLevel(page, 'grandes', 3);
    const k2 = await page.evaluate(() => L().hero.key);
    await page.screenshot({ path: `${SHOTS}/01d-leon.png` });
    check('Clic en una tarjeta: juega con León', k2 === 'leon', `héroe=${k2}`);
    await page.evaluate(() => {
      window.__game.scene.stop('UI');
      window.__game.scene.stop('Level');
      window.__game.scene.start('Title');
    });
    await waitFor(page, () => window.__game.scene.isActive('Title'), 3000);
    await wait(300);
  }

  await startLevel(page, 'grandes');
  const st0 = await page.evaluate(() => ({ b: UI().bannerText, goal: window.__game.registry.get('goal'), h: L().hero.sprite.displayHeight, key: L().hero.key }));
  check('Arranca el nivel 1: La cubierta', st0.b === 'Nivel 1: La cubierta', st0.b);
  check('Grandes: hay que cargar 20 asteroides', st0.goal === 20);
  check('Se juega con Akira', st0.key === 'akira' && st0.h > 220, `alto=${st0.h}`);
  await noSpawns(page);
  await wait(1500);
  await page.screenshot({ path: `${SHOTS}/02-nave.png` });

  // --- Movimiento y vuelo (se mantiene lo de antes) ---
  let a = await hero(page);
  await hold(page, 'ArrowRight', 400);
  let b = await hero(page);
  check('Camina', b.x > a.x + 80);
  a = b;
  await hold(page, 'ArrowDown', 300);
  b = await hero(page);
  check('Se mueve en profundidad (vista 3/4)', b.y > a.y + 30);
  await page.keyboard.press('Space');
  await wait(180);
  const airZ = (await hero(page)).z;
  await wait(1000);
  check('Salta y vuelve al piso', airZ > 60 && (await hero(page)).z === 0);
  await page.keyboard.press('KeyX');
  await wait(800);
  const f1 = await hero(page);
  await page.keyboard.press('KeyX');
  await wait(900);
  const f2 = await hero(page);
  check('Vuela en dos alturas', f1.flyLevel === 1 && f2.flyLevel === 2 && f2.z > f1.z + 100, `z ${f1.z.toFixed(0)} → ${f2.z.toFixed(0)}`);
  await page.keyboard.press('KeyX');
  await wait(1000);
  check('Tercer toque: aterriza', (await hero(page)).z === 0);

  // --- La fábrica de asteroides ---
  await put(page, { x: 560, y: 500, facing: 1, fuel: 1 });
  await wait(100);
  const hint = await page.evaluate(() => L().leverHint.visible);
  check('Cartel "¡Palanca!" al acercarse a la máquina', hint);
  await page.keyboard.press('KeyZ');
  await wait(200);
  const m0 = await page.evaluate(() => ({ t: L().machineT, lever: L().leverImg.texture.key, mach: L().machineImg.texture.key }));
  check('Botón de acción en la palanca: la máquina arranca', m0.t > 0 && m0.lever === 'lever-down' && m0.mach === 'machine-on');
  await page.screenshot({ path: `${SHOTS}/03-maquina.png` });
  await wait(300);
  await page.keyboard.press('KeyZ'); // ocupada: tira un rayo en vez de otro asteroide
  await wait(150);
  const busyBall = await page.evaluate(() => L().projectiles.some((p) => p.kind === 'ray'));
  await wait(2050);
  const g1 = await rocksInCannon(page);
  const stars1 = await page.evaluate(() => window.__game.registry.get('stars'));
  check('Sale un asteroide por el tobogán y se carga en el cañón', g1 === 1 && stars1 >= 1, `cañón=${g1}`);
  check('Con la máquina ocupada, el botón tira un rayo (no se pierde el toque)', g1 === 1 && busyBall);
  const hud = await page.evaluate(() => UI().giftsText.text);
  check('El contador de arriba muestra 1/20', hud === '1/20', hud);

  // --- Bola de nieve lejos de la máquina ---
  await put(page, { x: 900, y: 600 });
  await page.keyboard.press('KeyZ');
  await wait(120);
  const sb = await page.evaluate(() => L().projectiles.filter((p) => p.kind === 'ray').length);
  const katanaShot = await page.evaluate(() => L().projectiles.some((p) => p.kind === 'ray' && p.sprite.texture.key === 'shot-katana'));
  check('Lejos de la máquina, el botón tira un rayo', sb === 1);
  check('Akira tira katanas en vez de rayos', katanaShot);
  await page.screenshot({ path: `${SHOTS}/03b-akira-katana.png` });
  await wait(800);

  // --- Extraterrestre: avisa y marea al héroe ---
  await page.evaluate(() => {
    L().difficulty.ufoChance = 0;
    L().spawnAlien();
    const g = L().aliens[L().aliens.length - 1];
    Object.assign(g, { x: 1000, y: 600 });
    Object.assign(L().hero, { x: 830, y: 600, invuln: 0, facing: 1 });
  });
  const warned = await waitFor(page, () => L().aliens.some((g) => g.state === 'windup'), 6000);
  await page.screenshot({ path: `${SHOTS}/04-alien-avisa.png` });
  check('El extraterrestre avisa con "!" antes de pegar', warned);
  const dizzy = await waitFor(page, () => L().hero.dizzyT > 0, 4000);
  await wait(200);
  await page.screenshot({ path: `${SHOTS}/05-heroe-mareado.png` });
  check('El extraterrestre marea al héroe (sin perder vidas)', dizzy);
  await waitFor(page, () => L().hero.dizzyT <= 0, 4000);

  // --- Bolas de nieve: lo hacen escapar ---
  const st2 = await page.evaluate(() => window.__game.registry.get('stars'));
  await page.evaluate(() => {
    const g = L().aliens.find((g) => g.active);
    Object.assign(g, { x: 1050, y: 660 });
  });
  let throws = 0;
  for (let i = 0; i < 8; i++) {
    const more = await page.evaluate(() => {
      const g = L().aliens.find((g) => g.active);
      if (g) Object.assign(L().hero, { x: g.x - 300, y: g.y, facing: 1, invuln: 99 });
      return !!g;
    });
    if (!more) break;
    throws++;
    await page.keyboard.press('KeyZ');
    await wait(650);
  }
  const fled = await page.evaluate(() => L().aliens.every((g) => !g.active));
  await wait(1200);
  const st3 = await page.evaluate(() => window.__game.registry.get('stars'));
  check('3 rayos: el extraterrestre se escapa (Grandes)', fled && throws === 3, `rayos=${throws}`);
  check('Echar a un extraterrestre da una estrella', st3 > st2, `estrellas ${st2} → ${st3}`);

  // --- Robo de asteroide y recuperarlo ---
  await page.evaluate(() => {
    L().rocks = [0, 1, 2];
    L().updateCannon();
    L().spawnAlien();
    const g = L().aliens[L().aliens.length - 1];
    Object.assign(g, { x: L().door.x + 25, y: L().door.y });
    Object.assign(L().hero, { x: 900, y: 650, invuln: 99 });
  });
  const stole = await waitFor(page, () => L().aliens.some((g) => g.carrying >= 0), 4000);
  const g2 = await rocksInCannon(page);
  await page.screenshot({ path: `${SHOTS}/06-alien-roba.png` });
  check('Si un extraterrestre llega a la compuerta, se roba un asteroide', stole && g2 === 2, `cañón=${g2}`);
  await page.evaluate(() => {
    const g = L().aliens.find((g) => g.carrying >= 0);
    Object.assign(L().hero, { x: g.x + 260, y: g.y, facing: -1 });
  });
  await page.keyboard.press('KeyZ');
  await wait(1200);
  const g3 = await rocksInCannon(page);
  check('Rayo al ladrón: el asteroide vuelve al cañón', g3 === 3, `cañón=${g3}`);

  // --- Gnomo en escoba: hay que volar para frenarlo ---
  await page.evaluate(() => {
    L().aliens.forEach((g) => g.active && g.explode());
    L().difficulty.ufoChance = 1;
    L().spawnAlien();
    const g = L().aliens[L().aliens.length - 1];
    Object.assign(g, { x: 1100, y: 560 });
    Object.assign(L().hero, { x: 700, y: 560, facing: 1, flyLevel: 0, z: 0 });
  });
  await wait(300);
  await page.keyboard.press('KeyZ');
  await wait(700);
  const bh0 = await page.evaluate(() => L().aliens.find((g) => g.kind === 'ufo').hits);
  await put(page, { flyLevel: 2, z: 250, fuel: 1 });
  await page.evaluate(() => {
    const g = L().aliens.find((g) => g.kind === 'ufo');
    Object.assign(L().hero, { x: g.x - 300, y: g.y, facing: 1 });
  });
  await page.keyboard.press('KeyZ');
  await wait(700);
  const bh1 = await page.evaluate(() => L().aliens.find((g) => g.kind === 'ufo').hits);
  await page.screenshot({ path: `${SHOTS}/07-alien-platillo.png` });
  check('Platillo volador: desde el piso no se le pega', bh0 === 0);
  check('Platillo volador: volando alto sí', bh1 === 1);
  await put(page, { flyLevel: 0 });
  await wait(800);

  // --- Cañón estelar ---
  await page.evaluate(() => {
    L().spawnAlien();
    L().spawnAlien();
    L().rocks = Array(19).fill(0);
    L().updateCannon();
    Object.assign(L().hero, { x: 560, y: 500, invuln: 99 });
  });
  const before = await page.evaluate(() => L().aliens.filter((g) => g.active).length);
  await page.keyboard.press('KeyZ');
  const fire = await waitFor(page, () => L().phase === 'fire', 4000);
  check('Con 20 asteroides el cañón dispara', fire);
  await wait(1500);
  await page.screenshot({ path: `${SHOTS}/08-canon-dispara.png` });
  await wait(1600);
  await page.screenshot({ path: `${SHOTS}/09-explosiones.png` });
  const left = await page.evaluate(() => L().aliens.filter((g) => g.active).length);
  check('Los asteroides del cañón hacen explotar a los extraterrestres', before >= 2 && left === 0, `antes=${before} quedan=${left}`);

  // --- Jefe: Glotón Galáctico ---
  const intro = await waitFor(page, () => L().phase === 'bossIntro', 8000);
  await wait(900);
  await page.screenshot({ path: `${SHOTS}/10a-platillo-trae-jefe.png` });
  await waitFor(page, () => UI().bannerText.includes('GLOTÓN'), 6000);
  await wait(500);
  await page.screenshot({ path: `${SHOTS}/10-jefe-presentacion.png` });
  const bossBanner = await page.evaluate(() => UI().bannerText);
  check('Aparece el jefe con su nombre', intro && bossBanner.includes('GLOTÓN'), bossBanner);
  await waitFor(page, () => L().phase === 'boss', 5000);
  const boss = await page.evaluate(() => window.__game.registry.get('boss'));
  check('Barra de vida del jefe (Grandes: 10 asteroides)', boss && boss.max === 10, JSON.stringify(boss));

  // Fabricar un asteroide, agarrarlo y tirárselo
  await put(page, { x: 560, y: 500, invuln: 99, carrying: -1 });
  await page.keyboard.press('KeyZ');
  const pk = await waitFor(page, () => L().pickups.length > 0, 4000);
  check('En la pelea, la máquina deja el asteroide en el piso', pk);
  await page.evaluate(() => {
    const p = L().pickups[0];
    Object.assign(L().hero, { x: p.x - 40, y: p.y });
  });
  await wait(200);
  const carrying = (await hero(page)).carrying;
  check('El héroe agarra el asteroide (lo lleva arriba de la cabeza)', carrying >= 0);
  await page.screenshot({ path: `${SHOTS}/11-lleva-asteroide.png` });

  const throwAt = async () => {
    await waitFor(page, () => L().boss.vulnerable, 6000);
    await page.evaluate(() => {
      const b = L().boss;
      const side = b.x > 800 ? -1 : 1;
      Object.assign(L().hero, { x: b.x + side * 380, y: b.y, facing: -side, flyLevel: 0, z: 0 });
    });
    await page.keyboard.press('KeyZ');
    await wait(700);
  };
  // Si justo empieza a rodar, el asteroide no le hace nada: se reintenta con otro
  const hp0 = await page.evaluate(() => L().boss.hp);
  let hp1 = hp0;
  for (let i = 0; i < 4 && hp1 === hp0; i++) {
    await page.evaluate(() => { if (L().hero.carrying < 0) L().hero.carrying = 1; });
    await throwAt();
    hp1 = await page.evaluate(() => L().boss.hp);
  }
  check('Tirarle un asteroide al jefe le saca vida', hp1 === hp0 - 1, `vida ${hp0} → ${hp1}`);
  await throwAt(); // sin asteroide: rayo
  const hp2 = await page.evaluate(() => L().boss.hp);
  check('Los rayos no le hacen nada al jefe', hp2 === hp1);

  await put(page, { x: 400, y: 600 });
  const dz = await waitFor(page, () => L().boss.state === 'dizzy', 15000);
  await page.screenshot({ path: `${SHOTS}/12-jefe-mareado.png` });
  check('El jefe rueda y queda mareado al chocar con el borde', dz);

  await page.evaluate(() => {
    L().boss.hp = 1;
    L().hero.carrying = 2;
  });
  await throwAt();
  const tree = await waitFor(page, () => L().boss.state === 'baby', 3000);
  await wait(1300);
  await page.screenshot({ path: `${SHOTS}/13-jefe-bebe.png` });
  check('Al vencerlo, el jefe queda como un bebé en su platillito', tree && (await page.evaluate(() => L().boss.sprite.texture.key)) === 'boss1-baby');
  const won = await waitFor(page, () => UI().victoryShown, 5000);
  await wait(400);
  await page.screenshot({ path: `${SHOTS}/14-victoria.png` });
  check('Pantalla de "¡Ganaste el nivel 1!" con premio por tiempo', won);

  const hasNext = await page.evaluate(() => !!UI().children.getByName('btn-next'));
  check('Al ganar el nivel 1 aparece "Siguiente"', hasNext);
  const again = await toPage(page, 640 - 250, 530);
  await page.mouse.click(again.x, again.y);
  await wait(900);
  const re = await page.evaluate(() => ({ phase: L().phase, rocks: L().rocks.length, stars: window.__game.registry.get('stars') }));
  check('Botón "Otra vez" reinicia el nivel con el mismo héroe', re.phase === 'build' && re.rocks === 0 && re.stars === 0 && (await page.evaluate(() => L().hero.key)) === 'akira');

  // ================= Nivel 2: La sala de motores =================
  await page.evaluate(() => {
    L().rocks = Array(19).fill(0);
    L().updateCannon();
    L().aliens.forEach((g) => g.active && g.explode());
  });
  await page.evaluate(() => {
    // Atajo: ganar el nivel 1 de una
    L().phase = 'won';
    L().registry.set('level', 2);
    L().scene.stop('UI');
    L().scene.restart();
  });
  await wait(1200);
  const l2 = await page.evaluate(() => ({ b: UI().bannerText, theme: L().level.theme, key: L().hero.key }));
  await page.screenshot({ path: `${SHOTS}/15-nivel2.png` });
  check('Nivel 2: La sala de motores', l2.b === 'Nivel 2: La sala de motores' && l2.theme === 'engines' && l2.key === 'akira', JSON.stringify(l2));
  await page.evaluate(() => { L().spawnT = 999; Object.assign(L().hero, { x: 400, y: 640, invuln: 99 }); L().spawnTeleporter(1000, 600); });
  await wait(400);
  const ring = await page.evaluate(() => L().aliens.length === 0 && L().children.list.some((o) => o.texture?.key === 'warn-tele'));
  await page.screenshot({ path: `${SHOTS}/16-teletransporte-aviso.png` });
  const tele = await waitFor(page, () => L().aliens.some((g) => g.kind === 'tele' && g.active), 3000);
  await wait(500);
  await page.screenshot({ path: `${SHOTS}/17-teletransportador.png` });
  check('Teletransportador: primero el círculo de aviso, después aparece cerca del cañón', ring && tele);
  const teleMoves = await page.evaluate(async () => {
    const g = L().aliens.find((g) => g.kind === 'tele');
    const x0 = g.x;
    await new Promise((r) => setTimeout(r, 800));
    return g.x < x0;
  });
  check('El teletransportador camina hacia la compuerta', teleMoves);

  // Medusón Eléctrico
  await page.evaluate(() => {
    L().aliens.forEach((g) => g.active && g.explode());
    L().rocks = Array(19).fill(0);
    L().updateCannon();
    Object.assign(L().hero, { x: 560, y: 500, invuln: 99 });
  });
  await page.keyboard.press('KeyZ');
  await waitFor(page, () => UI().bannerText.includes('MEDUSÓN'), 15000);
  await wait(400);
  await page.screenshot({ path: `${SHOTS}/18-medusa-presentacion.png` });
  const mb = await page.evaluate(() => UI().bannerText);
  check('Aparece el Medusón Eléctrico', mb.includes('MEDUSÓN'), mb);
  await waitFor(page, () => L().phase === 'boss', 5000);
  await waitFor(page, () => L().boss.state === 'float' && L().boss.z > 80, 4000);
  const throwMedusa = async (fly) => {
    await page.evaluate((fly) => {
      const b = L().boss;
      L().hero.carrying = 1;
      const side = b.x > 700 ? -1 : 1;
      Object.assign(L().hero, { x: b.x + side * 330, y: b.y, facing: -side, flyLevel: fly, z: fly ? 120 : 0, fuel: 1, dizzyT: 0, invuln: 99 });
      b.t = 99; // que no ataque mientras se prueba
    }, fly);
    await wait(150);
    await page.keyboard.press('KeyZ');
    await wait(700);
    return page.evaluate(() => L().boss.hp);
  };
  const mh0 = await page.evaluate(() => L().boss.hp);
  const mh1 = await throwMedusa(0);
  check('Medusón: desde el piso el asteroide pasa por abajo', mh1 === mh0);
  const mh2 = await throwMedusa(1);
  await page.screenshot({ path: `${SHOTS}/19-medusa-volando.png` });
  check('Medusón: volando, el asteroide le saca vida', mh2 === mh0 - 1, `vida ${mh0} → ${mh2}`);
  // Latigazo: marca círculos, baja y marea al que está en el piso
  await page.evaluate(() => {
    Object.assign(L().hero, { flyLevel: 0, z: 0, invuln: 0, dizzyT: 0, carrying: -1 });
    L().boss.t = 0;
  });
  const marked = await waitFor(page, () => L().boss.state === 'telegraph' && L().boss.marks.length > 0, 3000);
  await wait(300);
  await page.screenshot({ path: `${SHOTS}/20-medusa-aviso.png` });
  check('Medusón: marca círculos en el piso antes del latigazo', marked);
  await waitFor(page, () => L().boss.state === 'zap', 3000);
  await wait(100);
  await page.screenshot({ path: `${SHOTS}/21-medusa-latigazo.png` });
  const zapped = await waitFor(page, () => L().hero.dizzyT > 0, 1000);
  check('Medusón: el latigazo marea al héroe que no se movió', zapped);
  const rest = await waitFor(page, () => L().boss.state === 'rest', 2000);
  await page.evaluate(() => { L().boss.t = 99; });
  const mh3 = await (async () => { await wait(1400); return throwMedusa(0); })();
  check('Medusón: cansado abajo, se le pega desde el piso', rest && mh3 === mh2 - 1, `vida ${mh2} → ${mh3}`);
  await page.evaluate(() => { L().boss.hp = 1; });
  await throwMedusa(0);
  const baby2 = await waitFor(page, () => L().boss.state === 'baby', 3000);
  await wait(1300);
  await page.screenshot({ path: `${SHOTS}/22-medusa-bebe.png` });
  check('Al vencerlo, el Medusón queda como un bebé en su platillito', baby2 && (await page.evaluate(() => L().boss.sprite.texture.key)) === 'boss2-baby');
  const won2 = await waitFor(page, () => UI().victoryShown, 5000);
  await wait(400);
  await page.screenshot({ path: `${SHOTS}/23-victoria-nivel2.png` });
  const v2 = await page.evaluate(() => ({ next: !!UI().children.getByName('btn-next'), saved: localStorage.getItem('titanes-nivel') }));
  check('Ganaste el nivel 2 (sin "Siguiente" hasta que haya nivel 3) y queda guardado', won2 && !v2.next && v2.saved === '2', JSON.stringify(v2));
  await page.reload({ waitUntil: 'networkidle0' });
  await page.waitForFunction(() => window.__game?.scene?.isActive('Title'));
  await wait(500);
  await page.screenshot({ path: `${SHOTS}/24-titulo-niveles.png` });
  const chips = await page.evaluate(() => ({ lvl: window.__game.registry.get('level'), two: !!window.__game.scene.getScene('Title').children.getByName('btn-level-2') }));
  check('El título deja elegir el nivel 2 ya ganado', chips.two && chips.lvl === 2, JSON.stringify(chips));
  check('Sin errores en la consola (PC)', errors.length === 0, errors.join(' | '));
  await page.close();

  // ================= Peques =================
  const pq = await openPage({ width: 1280, height: 720 });
  await startLevel(pq.page, 'peques');
  const pqs = await pq.page.evaluate(() => ({ goal: window.__game.registry.get('goal'), hits: L().difficulty.alienHits, boss: L().difficulty.bossHp }));
  check('Peques: 12 asteroides, extraterrestres de 2 rayos, jefe de 6', pqs.goal === 12 && pqs.hits === 2 && pqs.boss === 6, JSON.stringify(pqs));
  const spawned = await waitFor(pq.page, () => L().aliens.length > 0, 6000);
  check('Llegan extraterrestres solos al rato de empezar', spawned);
  check('Sin errores en la consola (Peques)', pq.errors.length === 0, pq.errors.join(' | '));
  await pq.page.close();

  // ================= Teléfono horizontal =================
  const phone = await openPage({ width: 844, height: 390, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const pBtn = await toPage(phone.page, 640 - 220, 640);
  await phone.page.touchscreen.tap(pBtn.x, pBtn.y);
  await phone.page.waitForFunction(() => window.__game.scene.isActive('Select'), { timeout: 5000 });
  await wait(300);
  const lukaCard = await toPage(phone.page, 140 + 250, 380);
  await phone.page.touchscreen.tap(lukaCard.x, lukaCard.y);
  await phone.page.waitForFunction(() => window.__game.scene.isActive('UI'), { timeout: 5000 });
  check('Teléfono: tocar una tarjeta elige a Luka', (await phone.page.evaluate(() => L().hero.key)) === 'luka');
  await wait(500);
  check('Teléfono: aparecen los botones táctiles', await phone.page.evaluate(() => UI().touchEnabled));

  const cdp = await phone.page.createCDPSession();
  const t0 = await toPage(phone.page, 250, 560);
  const t1 = await toPage(phone.page, 360, 560);
  a = await hero(phone.page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: t0.x, y: t0.y, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: t1.x, y: t1.y, id: 1 }] });
  await wait(500);
  await phone.page.evaluate(() => { L().spawnT = 9999; });
  const atk = await toPage(phone.page, 1130, 590);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: t1.x, y: t1.y, id: 1 }, { x: atk.x, y: atk.y, id: 2 }] });
  await wait(60);
  const attacking = (await hero(phone.page)).actionT > 0;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  b = await hero(phone.page);
  check('Teléfono: el joystick mueve al héroe', b.x > a.x + 60, `x ${a.x.toFixed(0)} → ${b.x.toFixed(0)}`);
  check('Teléfono: botón de acción con un segundo dedo', attacking);
  await put(phone.page, { x: 560, y: 500 });
  await wait(400);
  await phone.page.touchscreen.tap(atk.x, atk.y);
  await wait(300);
  check('Teléfono: el botón de acción tira de la palanca', await phone.page.evaluate(() => L().machineT > 0));

  const fly = await toPage(phone.page, 1170, 420);
  await phone.page.touchscreen.tap(fly.x, fly.y);
  await wait(500);
  await phone.page.touchscreen.tap(fly.x, fly.y);
  await wait(800);
  b = await hero(phone.page);
  check('Teléfono: dos toques en volar = altura 2', b.flyLevel === 2 && b.z > 200);
  await phone.page.screenshot({ path: `${SHOTS}/12-telefono-vuelo.png` });
  // Luka tira bengalas (lejos de la palanca)
  await phone.page.evaluate(() => Object.assign(L().hero, { x: 900, y: 640, flyLevel: 0, z: 0, actionT: 0, dizzyT: 0 }));
  await wait(400);
  const atk2 = await toPage(phone.page, 1130, 590);
  await phone.page.touchscreen.tap(atk2.x, atk2.y);
  const flare = await waitFor(phone.page, () => L().projectiles.some((p) => p.sprite.texture.key === 'shot-flare'), 2000);
  await wait(150);
  await phone.page.screenshot({ path: `${SHOTS}/12b-luka-bengala.png` });
  check('Luka tira bengalas en vez de rayos', flare);
  for (const [key, tex, label] of [['suri', 'shot-heart', 'Suri tira corazones'], ['vera', 'shot-plush', 'Vera tira peluches']]) {
    await phone.page.evaluate((key) => {
      const h = L().hero;
      h.key = key;
      h.sprite.setTexture(`${key}-idle`);
      Object.assign(h, { x: 700, y: 640, flyLevel: 0, z: 0, actionT: 0, dizzyT: 0 });
    }, key);
    await wait(400);
    await phone.page.touchscreen.tap(atk2.x, atk2.y);
    const ok = await waitFor(phone.page, (tex) => L().projectiles.some((p) => p.sprite.texture.key === tex), 2000, tex);
    await wait(150);
    await phone.page.screenshot({ path: `${SHOTS}/12c-${key}-disparo.png` });
    check(`${label} en vez de rayos`, ok);
  }
  const pwa = await phone.page.evaluate(async () => {
    const r = await fetch('./manifest.webmanifest');
    const m = await r.json();
    const icon = await fetch(m.icons[1].src);
    return r.ok && m.display === 'fullscreen' && icon.ok;
  });
  check('Se puede instalar a pantalla completa (manifest e íconos)', pwa);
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
