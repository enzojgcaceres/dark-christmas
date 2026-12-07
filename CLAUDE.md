# Juego de superhéroe — reglas de trabajo

## El juego (decisiones confirmadas)
- **Historia:** una persona toma una gota de **"El suero de los Titanes"**, una poción
  milenaria que la vuelve semidiós: fuerza, velocidad, astucia y vuelo.
- **Héroes (los 3 elegibles):** **Akira**, el supertigre volador blanco (protagonista);
  **Luka**, la súper águila dorada; **Suri**, la superpantera azul metalizado.
- **Villano final:** **Decimogorgon Beta 3**, un simio rojo humanoide de 4 metros, súper
  musculoso, con superfuerza y furia. Su **presentación es fundamental**: tiene que verse
  lo poderoso que es (por ejemplo, venciendo a varios héroes a la vez).
- **Estructura:** 4 niveles con un jefe al final de cada uno, más el nivel final.
- **Jugadores:** de 1 a 3 en PC (teclado y gamepad). En teléfono y tablet, solo 1 jugador.
  Con 2 o 3 jugadores, los aliados son los otros héroes.
- **Pelea final:** siempre pelean los 3 héroes. Los que no maneja una persona los maneja
  la máquina (1 jugador: 2 héroes de la máquina; 2 jugadores: 1 de la máquina).
- **Vista:** 3/4 en diagonal, como un dron a poca altura. Se mueve en X (avance),
  Y (profundidad) y Z (altura: salto y vuelo), con sombra en el piso. Se usa la misma
  vista en las peleas.
- **Mecánica:** pelea y plataformas. Poderes: golpe (fuerza), embestida (velocidad),
  volar (con medidor) y truco astuto (astucia).
- **Vuelo en dos alturas:** el 1.er toque sube a altura 1 (se puede pegar), el 2.º a altura 2
  (más alto: estrellas flotantes, cruzar pozos), el 3.º aterriza. Misma barra para las dos.
- **Secuaces:** Monitos de Decimogorgon (Pegador y Bananero). Siempre avisan con "!" antes de
  atacar; hay un tope de atacantes a la vez (Peques 1, Grandes 2).
- **Jefe 1:** Cangrejón Chatarra (embiste de costado, queda mareado al chocar con el borde).
- **Castigo:** perder una vida vuelve al último checkpoint; el jefe no recupera vida.
- **Dificultad:** "Peques" (4-5 años) y "Grandes" (6-9 años).

## Stack
- Phaser 3 + TypeScript + Vite. Juego web para PC, tablet y teléfono.
- Pantalla adaptable, controles táctiles y de teclado, aviso para girar el teléfono.
- Rutas relativas (`base: './'` en Vite) para que el mismo build sirva en itch.io y Vercel.

## Arte y sonido
- Gráficos y sonidos generados con código: sin archivos externos ni licencias.
- Estilo tierno y colorido: **muñequitos cabezones** (cabeza casi la mitad del cuerpo),
  máscara grande y bien visible, cuerpos musculosos en V con contorno en brazos y torso.
- Galería para revisar los dibujos: abrir el juego con `?galeria` (héroes) o `?galeria=1`
  (monitos y jefes).
- Preparados para reemplazarlos por dibujos propios (cada sprite/sonido detrás de una
  clave única, generado en un solo lugar).

## Público y diseño
- Dos niveles de dificultad: 4-5 y 6-9 años.
- Castigo suave: perder una vida, nunca reiniciar todo.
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
1. Base: proyecto, pantalla adaptable, aviso de giro, controles (teclado, táctil, gamepad),
   Akira en un nivel de prueba (moverse, saltar, volar, golpe, embestida) y muñecos de práctica.
2. Nivel 1 completo: enemigos, vidas, checkpoints, HUD y primer jefe.
3. Elección de héroe (Akira, Luka, Suri) y multijugador local de 2 a 3 jugadores.
4. Niveles 2 a 4 con sus jefes.
5. Presentación de Decimogorgon Beta 3 y pelea final con héroes de la máquina.
6. Pulido, PWA instalable, ZIP para itch.io, README y despliegue en Vercel.

## Comandos
- `npm run dev`: servidor local (`npm run dev -- --host` para probar desde el teléfono en la misma red).
- `npm run build`: compila (`tsc` + `vite build`) en `dist/`.
- `npm test`: compila, levanta `vite preview` y corre las pruebas de puppeteer-core en
  Chrome headless. Las capturas quedan en `screenshots/`.
