# Juego de superhéroe — reglas de trabajo

## El juego
Aventura de un superhéroe para 1 o 2 jugadores. Una persona toma una gota de una poción
milenaria que la convierte en semidiós: fuerza, velocidad, astucia y vuelo. Pasa niveles
(aventuras al estilo de los cómics de superhéroes), cada uno termina con un jefe, hasta el
villano mayor: un homínido de 4 metros, peludo como un mono, con superfuerza y furia, capaz
de vencer a varios superhéroes juntos. Personajes secundarios: casi todos malos, algunos
aliados que ayudan de vez en cuando.

**Pendiente de confirmar:** la idea dice 6 a 10 años; las reglas generales dicen 4 a 8.
Actualizar esta sección cuando se decida.

## Stack
- Phaser 3 + TypeScript + Vite. Juego web para PC, tablet y teléfono.
- Pantalla adaptable, controles táctiles y de teclado, aviso para girar el teléfono.
- Rutas relativas (`base: './'` en Vite) para que el mismo build sirva en itch.io y Vercel.

## Arte y sonido
- Gráficos y sonidos generados con código: sin archivos externos ni licencias.
- Estilo tierno y colorido.
- Preparados para reemplazarlos por dibujos propios (cada sprite/sonido detrás de una
  clave única, generado en un solo lugar).

## Público y diseño
- Dos niveles de dificultad (por defecto 4-5 y 6-8 años; ver pendiente arriba).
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
