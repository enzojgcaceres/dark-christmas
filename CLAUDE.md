# Juego de superhéroe — reglas de trabajo

## El juego (decisiones confirmadas — versión espacial, 30/12/2026)
- **Historia:** 5 **superhéroes** (tomaron "El suero de los Titanes": fuerza, velocidad,
  astucia y vuelo) defienden la nave **Titán** de los **extraterrestres malvados**, que
  quieren tomarla. Antes fue un juego navideño (commit `21cf0cf`).
- **Héroes (elegibles):**
  - **Akira** (según su imagen): ninja negro con armadura dorada en placas y aros, llamas
    doradas en los ojos, dos katanas cruzadas, rayo dorado en el pecho. Sin pelo a la vista.
    En vez del rayo de energía **tira katanas** (infinitas, mismo efecto que el rayo).
  - **Luka** (según la foto del disfraz): ninja rojo, capucha que tapa la cara, ojos blancos
    con borde negro en llamas, hombreras negras, cinturón amarillo, una katana.
    En vez del rayo de energía **tira bengalas** con estela de chispas (infinitas, mismo efecto).
  - **Suri** (según su imagen): rulos castaños, antifaz de gata rosa, traje turquesa con
    corazón brillante, pollera amarilla, capa y calzas magenta.
    En vez del rayo **tira corazones** brillantes (infinitos, mismo efecto).
  - **León** y **Vera** (la nena): provisorios hasta que el usuario mande sus imágenes.
    Vera en vez del rayo **tira peluches** (ositos violetas, infinitos, mismo efecto).
  Las fotos no se copian al proyecto: los personajes se dibujan con código inspirados en ellas.
- **Botón de acción (contextual):** al lado de la palanca y con la máquina libre → fabrica un
  asteroide (sale por el tobogán al cañón). Si no → rayo de energía. Si lleva un asteroide →
  lo tira (explota). Ningún toque queda en el vacío.
- **Extraterrestres:** caminan hacia la compuerta; si llegan, roban un asteroide (rayo al
  ladrón = el asteroide vuelve). Avisan con "!" antes de pegar con su bastón eléctrico. Los de
  platillo volador vuelan alto: hay que volar. Con N rayos se escapan (Peques 2, Grandes 3).
- **Sin vidas:** si un extraterrestre o el jefe le pega, el héroe queda mareado un ratito.
- **Meta:** Peques 12 asteroides, Grandes 20 → el **cañón estelar** dispara una lluvia de
  asteroides y todos los extraterrestres explotan.
- **Reloj:** nunca se pierde; más rápido = más estrellas de premio.
- **Jefe de cada nivel:** lo baja un platillo gigante con un rayo de luz. La máquina deja
  asteroides en el piso: se agarran y se le tiran (explotan). Los rayos no le hacen nada. Al
  vencerlo se achica y queda como un extraterrestre bebé que se va en su platillito.
  Jefe 1: **Glotón Galáctico** (un ojo; se hace bola y rueda; queda mareado si choca).
  Jefe 2: **Medusón Eléctrico** (medusa gigante que flota alta: hay que volar para pegarle;
  marca círculos amarillos, baja y da latigazos; después queda cansado abajo y se le pega desde el piso).
- **Nivel 2 "La sala de motores":** motores encendidos y piso de rejilla. Llegan
  **teletransportadores** (celestes, aparecen seguido: 40 % Peques, 50 % Grandes): un círculo celeste avisa y aparecen cerca del cañón.
- **Avance:** al ganar aparece «Siguiente»; el título deja elegir los niveles ganados
  (se guarda en el dispositivo, `src/progress.ts`). Niveles en `src/levels/`.
- **Villano final:** **Decimogorgon Beta 3**, simio rojo humanoide de 4 metros, emperador de
  los extraterrestres. Su **presentación es fundamental**.
- **Estructura:** 4 niveles en distintas partes de la nave/espacio más el final.
- **Jugadores:** de 1 a 3 en PC (teclado y gamepad). En teléfono y tablet, solo 1 jugador.
  En la pelea final siempre pelean 3 héroes (los que faltan los maneja la máquina).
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
- Estilo **menos naif** (pedido del usuario): proporciones heroicas (cabeza ~1/3 del cuerpo),
  volumen con degradés, contorno fino, luces neón y fondo espacial oscuro. Se dibuja con
  Canvas 2D en `src/art/textures.ts`.
- Galería para revisar los dibujos: abrir el juego con `?galeria` (héroes), `?galeria=1`
  (extraterrestres y jefe), `?galeria=2` (nave), `?galeria=3` (héroes de cerca) o `?galeria=4` (nivel 2).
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
2b. ✅ (reemplazada) Nivel 1 navideño "El taller".
2c. ✅ Nivel 1 espacial "La cubierta": 5 héroes, extraterrestres, cañón, Glotón Galáctico.
   Pendiente: imágenes de León y Vera para ajustar sus dibujos.
3. ✅ Elección de héroe (selector "¿Con quién jugás?"). Falta: multijugador local de 2 a 3.
4. Niveles 2 a 4 con sus jefes. ✅ Nivel 2 (sala de motores, Medusón Eléctrico). Faltan 3 y 4.
5. Presentación de Decimogorgon Beta 3 y pelea final con héroes de la máquina.
6. Pulido, PWA instalable, ZIP para itch.io, README y despliegue en Vercel.

## Publicación
- Pantalla completa en teléfonos: con el primer toque se pide pantalla completa (Android y
  tablets). En iPhone Safari no se puede: se instala con Compartir → «Agregar a inicio»
  (`public/manifest.webmanifest`, `display: fullscreen`) y el título muestra ese aviso.
- Íconos de la app: `public/icon-192.png` y `icon-512.png`, se regeneran con
  `node tests/make-icons.mjs` (con `npm run dev` corriendo).
- Se publica solo: commit + push a `main` en GitHub → Vercel despliega
  (https://dark-christmas.vercel.app/).
- Vercel: `vercel.json` (Vite, `npm run build` → `dist`). `npx vercel --prod` desde la raíz.

## Comandos
- `npm run dev`: servidor local (`npm run dev -- --host` para probar desde el teléfono en la misma red).
- `npm run build`: compila (`tsc` + `vite build`) en `dist/`.
- `npm test`: compila, levanta `vite preview` y corre las pruebas de puppeteer-core en
  Chrome headless. Las capturas quedan en `screenshots/`.
