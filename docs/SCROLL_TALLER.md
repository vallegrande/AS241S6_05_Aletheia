# Taller en profundidad — entrega del rediseño de scroll

Segunda iteración del recorrido, construida **sobre** el trabajo Atlas previo. Diagnóstico, decisiones y verificación de esta entrega.

## Diagnóstico (5 puntos, verificados en código)

1. **Kill-switch global**: `.lp.atlas * { animation: none !important }` (atlas.css) congelaba credencial, halos, marquesina, sellos, bots y blobs → página plana.
2. **Motores superpuestos**: `scene.ts` (modo cine sin consumidores), `cover.ts`/`stack.ts` (sin importar) y **tres** sistemas de reveal (`reveal.ts`, `inview.ts`, SplitText) pisándose.
3. **Parallax plano**: un eje Y con recorridos mínimos (44/78/115 px) y todo apagado en móvil.
4. **Transiciones cortadas**: barras-puente con bordes entre capítulos, sin continuidad.
5. **WebGL subutilizado + medición paralela**: Three.js casi invisible y el HUD corría su propio loop de scroll.

## Dirección elegida

**B · Taller en profundidad** (elegida por el usuario sobre "Expediente" y "Órbita"): flujo natural + parallax real de 3 planos, flotación continua de ilustraciones, hilo SVG que cose capítulos, atmósfera WebGL global reactiva a la velocidad de scroll (lazy) y WebGL simplificado en móvil (elección del usuario). El modo cine y las cubiertas no se tocan: quedan muertos en el repo, como ya estaba documentado.

## Cambios por archivo

| Archivo | Cambio |
| --- | --- |
| `src/lib/scroll/config.ts` | Tabla de control ampliada: recorridos por plano, `mobileFactor`, flotación, hilo, atmósfera. |
| `src/lib/scroll/atlas.ts` | Motor reescrito: parallax multicapa, papeles que se ordenan (escena 01), `data-float`, SplitText solo en `[data-split]`, bloques `[data-reveal]`, atmósfera con **import dinámico** (Three.js fuera del bundle inicial). |
| `src/lib/scroll/atmosphere.ts` | **NUEVO**: polvo del taller. Canvas fijo, 1 draw call, movimiento en vertex shader, render a demanda con muelle de velocidad, pausa con pestaña oculta, dispose completo. |
| `src/lib/scroll/thread.ts` | **NUEVO**: hilo SVG por capítulo, `strokeDashoffset` con scrub, estática completa en reduced-motion. |
| `src/lib/components/ScrollScene.svelte` | Hilo integrado + puente-cosecha (sin barra con bordes), enlace real ≥44px. |
| `src/styles/atlas.css` | **Eliminado el kill-switch**. La hoja ahora orquesta: scrollbar, skip-link, canvas, fallbacks reduced-motion/pausa, composición hero. |
| `SceneHud.svelte` | Loop propio → ticker de GSAP (una sola fuente de verdad). |
| `AuthorSignature.svelte` | `skill-fill` con `width: min(var(--w), 100%)` (independiente de la animación). |
| Secciones (7 componentes) | `data-float` en ilustraciones, `data-split` en titulares estáticos, `data-reveal` en ledes. **Ninguna ilustración modificada** (mismos archivos, mismo estilo). |
| `src/App.svelte` | Microcopy de puentes marcado con `[CAMBIO]` + cue del hero "Baja al taller". |

## Parámetros ajustables (`src/lib/scroll/config.ts`)

| Parámetro | Valor | Efecto |
| --- | --- | --- |
| `smoothDuration` / `wheelMultiplier` | 0.9 / 0.9 | Muelle e intensidad de Lenis |
| `scrub` / `scrubMobile` | 0.55 s / true | Seguimiento del parallax |
| `backgroundTravel` / `middleTravel` / `foregroundTravel` | 60 / 110 / 170 px | Recorrido por plano |
| `mobileFactor` | 0.45 | Reduce recorridos fuera de escritorio |
| `floatDuration` / `floatRotate` / `floatRise` / `floatStagger` | 5.2 s / 1.6° / 9 px / 0.35 | Flotación continua |
| `revealDuration` / `wordStagger` / `blockDuration` / `blockRise` | 0.8 / 0.06 / 0.7 / 26 | Reveals |
| `threadInset` / `threadOpacity` / `threadWidth` | — / 0.4 / 1.6 | Hilo |
| `pixelRatio` / `particleCount` / `particleCountMobile` | 1.5 / 320 / 130 | Atmósfera |
| `dustSize` / `dustSpeed` / `scrollPush` / `idleWindow` | 2.2 / 0.12 / 2.4 / 2.5 s | Comportamiento del polvo |

Ajustes rápidos: recorrido más tranquilo → baja `foregroundTravel` y `middleTravel`. Menos GPU → baja `particleCount` y `pixelRatio`. Flotación más notoria → sube `floatRotate`/`floatRise`.

## Contenido ([CAMBIO])

Solo 9 textos, voz de marca intacta: 7 puentes de capítulo en `App.svelte`, cue del hero ("Desliza" → "Baja al taller") y nada más. Titulares y cuerpo del producto no se tocaron.

## Verificación ejecutada (Chromium headless 1440×900 y 390×844)

- `npm run check`: 0 errores, 0 warnings.
- `npm run build`: ✓ (4.85 s); Three.js ahora en chunk lazy (`atmosphere`), bundle inicial reducido.
- Smoke test (`tools_smoke_redesign.cjs`): consola limpia, 8 escenas + 8 hilos, canvas de atmósfera en desktop **y** móvil, parallax activo (`transform ≠ none`), SplitText envolviendo, float en marcha, scroll total sin errores, sin scroll horizontal real en desktop ni móvil.
- Capturas: `docs/scroll-preview/{hero,escena01,desktop,mobile}-redesign.png`.
- **Reduced-motion** (emulado): 0 canvas, `data-motion="off"`, sin Lenis, todo el contenido visible y estático, HUD en "Movimiento reducido".
- Pausa manual (botón HUD): mismo camino de código que reduced-motion (setup() se re-ejecuta con `motion=off`).

## Pendiente (mismos items que la entrega Atlas)

Dispositivos reales (Android gama media, iOS Safari), Lighthouse ×3 sobre `npm run preview`, teclado completo con zoom 200 %, lectores de pantalla, pérdida de contexto WebGL, perfil de memoria con entradas/salidas repetidas.
