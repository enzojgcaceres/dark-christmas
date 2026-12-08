# Juego de superhéroe — reglas de trabajo

## El juego (decisiones confirmadas — versión navideña, 8/12/2026)
- **Historia:** 4 **superduendes** (tomaron "El suero de los Titanes": fuerza, velocidad,
  astucia y vuelo) fabrican regalos de Navidad contra reloj para que los **gnomos malos de
  Halloween** no tomen la casa de Papá Noel. Juego navideño, con nieve.
- **Duendes (elegibles):** **Akira** (verde, pelo blanco), **Luka** (rojo, pelo dorado),
  **Suri** (azul metalizado), **León** (dorado, melena naranja). Con antifaz y capa.
- **Botón de acción (contextual):** al lado de la palanca y con la máquina libre → fabrica un
  regalo (sale por el tobogán a la bolsa). Si no → bola de nieve. Si lleva un regalo → lo tira.
  Ningún toque queda en el vacío.
- **Gnomos:** caminan hacia la puerta; si llegan, roban un regalo (bola de nieve al ladrón
  = el regalo vuelve). Avisan con "!" antes de pegar. Los de escoba vuelan alto: hay que volar.
  Con N bolas de nieve se escapan (Peques 2, Grandes 3).
- **Sin vidas:** si un gnomo o el jefe le pega, el duende queda mareado un ratito.
- **Meta:** Peques 12 regalos, Grandes 20 → llega **Papá Noel** con el trineo y los renos, se
  lleva la bolsa y su magia convierte a los gnomos en **muñecos de nieve**.
- **Reloj:** nunca se pierde; más rápido = más estrellas de premio.
- **Jefe de cada nivel:** aparece después de Papá Noel. La máquina deja regalos en el piso:
  se agarran y se le tiran. Las bolas de nieve no le hacen nada. Al vencerlo se convierte en
  **árbol de Navidad**. Jefe 1: **Calabazón Gruñón** (rueda; queda mareado si choca).
- **Villano final:** **Decimogorgon Beta 3**, simio rojo humanoide de 4 metros, ahora rey de
  los monstruos de Halloween. Su **presentación es fundamental**.
- **Estructura:** 4 niveles (taller, fábrica de juguetes, establo de renos, bosque nevado)
  más el final en la casa de Papá Noel.
- **Jugadores:** de 1 a 3 en PC (teclado y gamepad). En teléfono y tablet, solo 1 jugador.
  En la pelea final siempre pelean 3 duendes (los que faltan los maneja la máquina).
- **Vista:** 3/4 en diagonal, una pantalla por nivel. X (ancho), Y (profundidad), Z (altura:
  salto y vuelo), con sombra en el piso.
- **Vuelo en dos alturas:** el 1.er toque sube a altura 1, el 2.º a altura 2, el 3.º aterriza.
- **Dificultad:** "Peques" (4-5 años) y "Grandes" (6-9 años). Números en `src/config.ts`.

## Stack
- Phaser 3 + TypeScript + Vite. Juego web para PC, tablet y teléfono.
- Pantalla adaptable, controles táctiles y de teclado, aviso para girar el teléfono.
- Rutas relativas (`base: './'` en Vite) para que el mismo build sirva en itch.io y Vercel.

## Arte y sonido
- Gráficos y sonidos generados con código: sin archivos externos ni licencias.
- Estilo tierno y colorido: **muñequitos cabezones** (cabeza casi la mitad del cuerpo),
  máscara grande y bien visible, cuerpos musculosos en V con contorno en brazos y torso.
- Galería para revisar los dibujos: abrir el juego con `?galeria` (duendes), `?galeria=1`
  (gnomos y jefe) o `?galeria=2` (taller, Papá Noel, árbol).
- Preparados para reemplazarlos por dibujos propios (cada sprite/sonido detrás de una
  clave única, generado en un solo lugar).

## Público y diseño
- Dos niveles de dificultad: 4-5 y 6-9 años.
- Castigo suave: nunca se pierde ni se reinicia; un golpe solo marea un ratito.
- Muchas recompensas visuales y sonoras.
- Textos cortos en español rioplatense (con "vos").
- Personajes y mundo originales. Si algo se inspira en un juego, cómic o película conocida,
  se toma solo el género o la mecánica, nunca personajes, gráficos, nombres ni niveles.

## Forma de trabajo
- Antes de programar, proponer el diseño en pocas líneas con una recomendación.
  Si falta algo importante, preguntar.
- Construir por etapas. Al terminar cada una:
  1. Compilar (`npm run build`) sin errores.
  2. Probar en Chrome headless con un script de puppeteer-core: capturas de pantalla y
     pruebas de cada mecánica.
  3. Informar qué se verificó y qué no. El tacto en dispositivos reales y el sonido los
     prueba el usuario.
- Git desde el principio, un commit por etapa.

## Entrega final
- ZIP listo para itch.io: rutas relativas, `index.html` en la raíz.
- README corto: cómo jugar, controles y cómo publicarlo (itch.io y Vercel).

## Etapas
1. ✅ Base: proyecto, pantalla, aviso de giro, controles (teclado, táctil, gamepad), vuelo.
2. ✅ (reemplazada) Nivel 1 de ciudad con monitos y Cangrejón: se cambió por la versión navideña.
2b. ✅ Nivel 1 navideño "El taller": duendes, nieve, máquina, gnomos, Papá Noel, Calabazón.
3. ✅ Elección de duende (selector "¿Con quién jugás?"). Falta: multijugador local de 2 a 3.
4. Niveles 2 a 4 con sus jefes.
5. Presentación de Decimogorgon Beta 3 y pelea final con duendes de la máquina.
6. Pulido, PWA instalable, ZIP para itch.io, README y despliegue en Vercel.

## Publicación
- Vercel: `vercel.json` (Vite, `npm run build` → `dist`). `npx vercel --prod` desde la raíz.

## Comandos
- `npm run dev`: servidor local (`npm run dev -- --host` para probar desde el teléfono en la misma red).
- `npm run build`: compila (`tsc` + `vite build`) en `dist/`.
- `npm test`: compila, levanta `vite preview` y corre las pruebas de puppeteer-core en
  Chrome headless. Las capturas quedan en `screenshots/`.
