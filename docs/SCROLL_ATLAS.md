# Atlas de evidencias — entrega del rediseño

Implementado en el repositorio existente: Svelte 5 + Vite. Se conserva el tema de papel cálido, tinta violeta y robots del código de partida, aunque el README anterior describa un tema oscuro. Público: profesionales digitales, especialmente Perú y Latinoamérica. Tono: cercano, preciso y editorial.

## Diagnóstico del código recibido

1. **Distancia sin narrativa:** los wrappers añadían hasta 5,5 viewports; los componentes medían el rectángulo del contenido sticky, cuyo inicio no avanzaba mientras estaba fijado. La longitud del recorrido y la progresión interna no coincidían.
2. **Motores superpuestos:** rueda con muelle, cubiertas con su propia física, bucles locales y animaciones CSS producían tiempos de respuesta diferentes.
3. **Recorte:** escenario fijo de 100vh con overflow hidden, incluso con contenido más alto. Ventanas bajas y textos ampliados podían perder información.
4. **Coste y acceso:** rAF perpetuo del hero, animaciones fuera de pantalla, barra nativa oculta y selección móvil de beneficios limitada a la tarjeta activa.
5. **Orientación y contenido:** IDs repetidos, cálculo de anclas compensado con solapes, CTA de perfil sin acceso para visitantes y afirmaciones que mezclaban capacidades actuales con visión futura.

## Tres direcciones

| Dirección | Idea central | Sensación al desplazarse | Herramientas |
| --- | --- | --- | --- |
| **Atlas de evidencias — elegida** | Ordenar pruebas en capítulos, con los robots como guías | Lectura continua, tres planos de profundidad y pausas editoriales | GSAP, ScrollTrigger, SplitText, Lenis; Three.js decorativo bajo demanda |
| Laboratorio orbital | Una huella central enlaza las secciones | Recorrido tecnológico alrededor de órbitas | GSAP, Lenis y Three.js con mayor presencia |
| Cuaderno de campo | Anotaciones y fichas que explican el producto | Recorrido sobrio, próximo a una publicación | GSAP y CSS; sin WebGL |

Atlas aprovecha el arte existente y permite entender el producto sin depender de la animación. No usa pin de página completa ni desplaza horizontalmente el documento. La introducción del flujo queda sticky solo cuando cabe en escritorio; las cuatro fases siguen en el flujo normal.

## Narrativa implementada

| Sección / ancla | Propósito | Ritmo y transición |
| --- | --- | --- |
| Inicio / `#inicio` | Explicar valor y ofrecer dos acciones reales | Titular por palabras, credencial en plano medio, textura de fondo y etiquetas delante; órbita WebGL secundaria |
| Evidencia / `#descripcion` | Reconocer el problema de información dispersa | Papeles, robot y sellos a velocidades distintas; puente hacia el proceso |
| Flujo / `#proyecto` | Explicar reunir, revisar, certificar y compartir | Cuatro filas completas, cuatro robots originales; encabezado lateral sticky en escritorio |
| Objetivos / `#objetivos` | Explicar las decisiones del usuario y el alcance del proyecto | Textos siempre visibles; controles de selección operables con teclado |
| Beneficios / `#beneficios` | Explicar qué permite comprobar una huella | Selector explícito de seis beneficios, lectura estable y baraja original |
| Características / `#caracteristicas` | Distinguir disponible hoy de visión futura | Retícula original con robot conservado; sin tilt por evento de puntero |
| Desarrollador / `#desarrollador` | Dar autoría y contexto humano | Cambio a tinta oscura, retrato y robot originales, pestañas manuales |
| Empezar / `#empezar` | Proponer una primera evidencia y resolver dudas | CTA que abre el acceso existente, verificación pública y FAQ accesible |

Los puentes entre capítulos son enlaces reales. No se necesita completar animaciones para activar un CTA, cambiar de capítulo o leer el contenido.

## Estructura y código completo

```text
index.html                         # SEO existente y alternativa sin JavaScript
package.json / package-lock.json   # Lenis y Three.js; GSAP ya estaba instalado
src/
  App.svelte                      # integración, anclas, limpieza y rutas lazy
  main.js                         # estilos de Lenis y Atlas
  styles/
    base.css                      # base existente
    landing.css                   # tokens y estilos existentes
    atlas.css                     # composición y accesibilidad del recorrido
  lib/
    scroll/
      config.ts                   # parámetros editables
      atlas.ts                    # GSAP / ScrollTrigger / SplitText
      smooth.ts                   # Lenis y navegación a anclas
      evidence-field.ts           # Three.js: render a demanda y dispose
      scene.ts                    # registro GSAP existente
      chapters.ts                 # índice de capítulos
    components/
      ScrollScene.svelte          # contenedor de altura natural y puente
      SceneHud.svelte             # progreso y pausa de movimiento
      EvidenceField.svelte        # import dinámico, visibilidad y preferencias
      Hero.svelte
      ManifestSection.svelte
      ProjectSection.svelte
      ObjectiveProtocol.svelte
      EvidenceBenefits.svelte
      SystemOrbit.svelte
      AuthorSignature.svelte
      FinalCta.svelte
      NavExpand.svelte            # acceso reutilizado desde los CTAs
      GlobalBackground.svelte
static/                           # 16 archivos originales sin alteraciones
docs/
  SCROLL_ATLAS.md                  # esta guía y checklist
  CAMBIOS_CONTENIDO.md             # cada texto nuevo/modificado con [CAMBIO]
  CODIGO_SCROLL.md                 # contenido íntegro de los archivos de entrega
  scroll-assets-verification.json  # comprobación de integridad de los recursos
```

Los módulos anteriores `cover.ts` y `stack.ts` permanecen en el repositorio para no borrar trabajo previo, pero la landing ya no los importa. Tampoco monta `Scrollbar.svelte`.

## Ejecutar

Desde la raíz del repositorio:

```bash
npm ci
npm run dev
```

Abre la URL Local que imprima Vite. Si necesitas fijar el puerto en PowerShell:

```bash
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5176 --strictPort
```

Validación y producción:

```bash
npm run check
npm run build
npm run preview
```

La landing se puede revisar sin iniciar sesión. Las funciones del producto conservan los requisitos de Firebase, API, billetera y contrato del proyecto original. No se ha desplegado ni modificado el backend. No se necesita una cuenta de pago para las librerías de animación.

## Parámetros ajustables

Todos están en `src/lib/scroll/config.ts`.

| Parámetro | Valor | Efecto |
| --- | --- | --- |
| `smoothDuration` | 0.9 s | Duración del desplazamiento suavizado |
| `wheelMultiplier` | 0.9 | Intensidad de la rueda |
| `scrub` | 0.55 s | Tiempo de seguimiento del parallax |
| `backgroundTravel` | 44 px | Recorrido total del fondo |
| `middleTravel` | 78 px | Recorrido total de ilustraciones / plano medio |
| `foregroundTravel` | 115 px | Recorrido total de etiquetas y primer plano |
| `revealDuration` | 0.8 s | Entrada del texto |
| `wordStagger` | 0.065 s | Separación entre palabras |
| `ease` | `power2.out` | Curva de entrada del texto; parallax usa `none` |
| `pixelRatio` | 1.5 máximo | Resolución del canvas |
| `particleCount` | 96 | Número de partículas |
| `desktopQuery` | >900 px, >619 px de alto, puntero fino y hover | Puerta de entrada de Lenis, parallax y WebGL |

En las plantillas: `data-depth="back"`, `"mid"` o `"front"` asigna un plano. El contenido principal conserva posición natural. Para un recorrido más tranquilo, baja primero `foregroundTravel` y `middleTravel`, no alargues las secciones.

## Movimiento, rendimiento y accesibilidad

- Lenis comparte ticker con GSAP; no hay segundo rAF para suavizar la rueda. Touch mantiene desplazamiento nativo.
- Los efectos DOM solo animan transform y opacity. No se animan altura, padding, filtros o clip-path. Los keyframes anteriores de la landing quedan desactivados.
- Reduced motion y el botón de pausa revierten GSAP y SplitText, destruyen Lenis y eliminan el canvas. Las preferencias se observan también después del montaje.
- Three.js se importa solo si el área entra en pantalla, en escritorio compatible, sin movimiento reducido y sin ahorro de datos declarado. Si WebGL falla, queda el halo CSS.
- El renderer funciona a demanda: scroll o resize. No renderiza fuera de pantalla ni con la pestaña oculta. Geometrías, materiales, renderer, observers, triggers y listeners se limpian al desmontar.
- No se modifica ninguna ilustración. Se reservan dimensiones; el hero carga de inmediato y las imágenes posteriores usan lazy loading.
- Barra nativa restaurada; enlace para saltar al contenido, foco visible, IDs únicos, etiquetas de botones, controles explícitos y FAQ con `aria-expanded`, `aria-controls` y `hidden`.
- Los encabezados siguen siendo texto. SplitText añade el nombre accesible y se revierte al pausar. Se conserva el título y la descripción SEO y se añade lectura básica en `noscript`.
- Panel, verificación y onboarding se cargan bajo demanda. El bundle inicial todavía incluye dependencias de autenticación y wallet existentes: quedan advertencias de tamaño en el build.

Implementación contrastada con la [documentación de Lenis](https://github.com/darkroomengineering/lenis) y [SplitText](https://gsap.com/docs/v3/Plugins/SplitText/).

## Checklist de pruebas

Comprobado en esta entrega:

- [x] `npm run check`: sin errores ni warnings de Svelte.
- [x] `npm run build`: producción generada; aviso de tamaño de chunks documentado.
- [x] Navegador Chromium: composición a 1440 × 900 y anchuras 390 y 320 px.
- [x] Sin desbordamiento horizontal del documento a 320 y 390 px.
- [x] Sin IDs duplicados ni imágenes cargadas con error en la landing inspeccionada.
- [x] Cuatro fases del proceso presentes en el DOM y legibles sin seleccionar pestañas.
- [x] CTA inicial abre el modal de acceso existente, sin iniciar sesión automáticamente.
- [x] Selector móvil de beneficios cambia la explicación; FAQ abre la respuesta correspondiente.
- [x] Pausa manual: canvas eliminado y transformaciones de parallax revertidas.
- [x] Móvil: no se monta canvas.
- [x] Navegación a Verificación: desaparecen canvas y clase Lenis; regreso a landing funcional.
- [x] 16/16 archivos de `static/` idénticos según SHA-256.

Pendiente de validar en dispositivos y navegadores reales:

- [ ] Android de gama media, ahorro de batería y conexión 4G: perfil de frames durante scroll y prueba táctil. **No se afirma haber medido 60 fps.**
- [ ] Preferencia del sistema `prefers-reduced-motion`: activar antes de cargar y cambiarla en caliente. Debe quedar todo visible, sin Lenis ni WebGL.
- [ ] Safari iOS/macOS, Firefox y Edge: anclas, atrás/adelante, resize, foco y lectura completa.
- [ ] Teclado de principio a fin; zoom 200 %; VoiceOver/NVDA: títulos una sola vez, botones anunciados y FAQ entendible.
- [ ] WebGL deshabilitado / pérdida de contexto: lectura y CTAs intactos.
- [ ] Lighthouse sobre `npm run preview`, tres ejecuciones en móvil, registrar mediana. Objetivos orientativos: accesibilidad ≥95, CLS <0.1, LCP <2.5 s; no son resultados medidos.
- [ ] Performance y Memory: repetir diez entradas/salidas de la landing y comprobar que no crecen listeners, canvases o triggers; grabar con CPU ×4.
- [ ] Autenticación, subida de evidencia y transacciones con las credenciales y entorno de pruebas habituales del producto; no se ejecutaron operaciones reales.

Las capturas son evidencia visual de escritorio y móvil, no una medición de rendimiento ni una certificación completa de accesibilidad.
