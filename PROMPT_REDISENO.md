# PROMPT — Rediseño completo de Aletheia (Landing + Dashboard)

> Copia todo el bloque de abajo y pégalo como prompt en la IA que generará el nuevo diseño.

---

Actúa como un **diseñador y frontend engineer senior** especializado en productos web de identidad digital y dApps. Tu tarea es **rediseñar y reconstruir desde cero** la interfaz de **Aletheia**, una plataforma de identidad profesional descentralizada. Diseñarás una **dirección visual completamente nueva** (puedes descartar el estilo actual: negro/blanco/morado, tema "Nocturne Glass", tipografía Geist) manteniendo **exactamente las mismas funcionalidades, contenido y reglas de producto** que te especifico a continuación.

## 1. CONTEXTO DEL PRODUCTO

**Aletheia** es una plataforma de identidad profesional descentralizada para la economía del talento (público inicial: Perú / LATAM). El profesional reúne evidencias de su trabajo (proyectos, certificaciones, logros, portafolio), genera una **huella criptográfica SHA-256** de cada evidencia y puede **certificarla on-chain** en Polygon Amoy (testnet). Cualquier tercero verifica una huella públicamente, sin cuenta.

Tres pilares que el diseño debe reflejar:
1. **IA** — analiza evidencias y propone un perfil estructurado (es visión futura, nunca certificación automática).
2. **Blockchain** — registra huellas (solo `bytes32`, nunca archivos personales) para verificación independiente.
3. **Control del usuario** — él revisa, elige qué certificar y decide qué compartir.

Mensajes que el diseño debe comunicar en todo momento:
- "Tu talento. Con evidencia. A tu nombre."
- La huella certifica *integridad del registro*, no veracidad ni autoría del contenido.
- Los archivos permanecen fuera de la cadena.
- Verificación pública sin crear cuenta.
- IA siempre con revisión humana.

**Stack real** (respeta las rutas y la arquitectura): Svelte 5 + Vite, rutas por hash (`#/panel`, `#/verificar`, `#/configurar`), Firebase Auth (Google), API Express + PostgreSQL, contrato `ProofRegistry.sol` en Polygon Amoy, Pali Wallet (EVM), librería `qrcode` para QR. Assets reutilizables: bots mascota en `/bots/` (bot-open, bot-think, bot-thumb, bot-fly, bot-wave, bot-cheer, bot-heart, bot-point-up/side/down, bot-tablet) y `aletheia-logo.png`.

## 2. TU TAREA

1. **Propón una nueva dirección visual** (nombre del concepto, paleta con hex exactos, tipografías con pesos, radio de bordes, sombras/elevación, espaciado, estilo de ilustración/iconografía, movimiento). No puede ser negro + blanco + morado con estética de cristal oscuro: propón algo propio y justifica por qué encaja con el producto.
2. **Define el sistema de diseño**: tokens de color (incluyendo estados de éxito/aviso/error y los tres estados de certificación: pendiente, con huella, on-chain), escala tipográfica, componentes base (botones, cards, inputs, modales, tabs, badges, skeletons, toasts, tooltip), grid y breakpoints (desktop/tablet/móvil).
3. **Diseña las 3 superficies completas** especificadas abajo: Landing, Dashboard (`#/panel`) y Verificación pública (`#/verificar`), más el Onboarding (`#/configurar`).
4. **Entrega**: (a) documento de dirección de arte, (b) wireframes o spec de estructura por pantalla sección por sección, (c) código frontend funcional o componentes según el formato que te pida quien te invoca, (d) checklist de accesibilidad cumplida.

## 3. SUPERFICIE 1 — LANDING (público, 8 secciones, rutas ancladas)

Es un recorrido narrativo de 8 secciones con scroll. Puedes cambiar la metáfora visual (la actual es un "taller de la verdad" cinematográfico con GSAP), pero debes conservar estas secciones con su contenido:

**0. Nav fijo:** logo (→ `#inicio`), links: Inicio · Evidencia · Flujo · Objetivos · Beneficios · Características · Desarrollador · Verificar, y CTA destacado "Panel" (→ `#/panel` o login). Menú hamburguesa en móvil, scroll suave.

**1. Hero (`#inicio`):**
- Kicker: "Identidad profesional descentralizada".
- Titular en 3 líneas: "Tu talento. / Con evidencia. / A tu nombre." (2ª línea acentuada).
- Subtítulo: "Reúne tus proyectos, certificaciones y logros en un mismo lugar. **Elige qué certificar** y comparte una huella que cualquiera pueda consultar."
- CTA primario "Empezar con mi evidencia" (→ panel/login) + CTA secundario "Verificar una huella" (→ `#verificar`).
- 3 garantías: "Acceso con Google" · "Tus archivos fuera de la cadena" · "Verificación pública".
- Visual protagonista: una **credencial "Aletheia ID"** con nº de serie y halo, más chips flotantes ("Tu evidencia, reunida", "Huellas SHA-256", "Registro en red de prueba", "Tú eliges qué certificar") y chips de plataformas dispersas (GitHub, Behance, Steam, Coursera, Workana, LinkedIn) como metáfora de la fragmentación.

**2. Manifiesto (`#descripcion`):** la reputación está **fragmentada** entre plataformas → Aletheia la vuelve **estructurada** y **verificada** (palabra rotativa: fragmentada → estructurada → verificada). Muestra las fuentes como piezas dispersas sobre un escritorio.

**3. Flujo (`#proyecto`):** título "De lo que haces. A lo que puedes *mostrar*." — 4 pasos, cada uno con su bot mascota:
- 01 REUNIR — "Empieza por algo que hiciste." Añade un proyecto, certificación o logro con enlace o archivo y explica qué aportaste. *Nota: una evidencia concreta vale más que una lista de adjetivos.*
- 02 REVISAR — "Pon el contexto a tu nombre." Revisa los datos y completa tu perfil; tú decides cómo presentar tu trabajo (el análisis con IA es parte de la visión). *Nota: la revisión humana es parte del proceso.*
- 03 CERTIFICAR — "Del archivo a una huella." Genera SHA-256 y, si está configurado, regístrala con tu billetera en Polygon Amoy (red de prueba). *Nota: la huella va a la cadena; tus archivos permanecen fuera.*
- 04 COMPARTIR — "Deja que puedan comprobarlo." Comparte la huella para consultarla en la verificación pública, sin cuenta. *Nota: comprueba integridad; la veracidad requiere contexto.*

**4. Objetivos (`#objetivos`):** título "Hacia dónde *apunta* el sistema." — 5 objetivos con indicador de progreso:
1. Centralizar evidencia — reunir fuentes dispersas en una identidad unificada.
2. Analizar con IA — *(visión)* proponer un perfil a partir de evidencias, con revisión del usuario.
3. Certificar con blockchain — registrar la huella en Polygon Amoy para comparar integridad.
4. Controlar la identidad — el usuario revisa su perfil y elige qué certificar.
5. Facilitar la contratación — acercar evidencia a la contratación (objetivo, no garantía de empleo).

**5. Beneficios (`#beneficios`):** título "Cuando la evidencia *toma peso*." — 6 garantías: reputación portátil · huella comparable (no prueba autoría ni veracidad) · proceso paso a paso · tú eliges qué certificar · confianza verificable por diseño · activo vivo que crece contigo.

**6. Características (`#caracteristicas`):** bento grid de 8 features **separadas obligatoriamente en dos grupos**:
- OPERATIVOS *(lo que ya funciona hoy)*: Conexión de fuentes · Certificación blockchain · Identidad soberana · Verificación pública · Privacidad selectiva · Billetera de reputación (Pali, redes EVM).
- EN EL HORIZONTE *(visión)*: Análisis mediante IA · Marketplace de talento.

**7. Firma del autor (`#desarrollador`):** Carlos Alejandro Caycho Casas · Estudiante de Análisis de Sistemas · Valle Grande — Cañete, Lima, Perú.

**8. CTA final + FAQ (`#empezar`):** llamado a empezar + acordeón de 3 preguntas (contenido exacto):
1. **¿Necesito saber de blockchain?** — Puedes empezar por tu perfil y evidencias. Para registrar una huella necesitarás una billetera compatible. Los archivos quedan fuera de la cadena.
2. **¿Qué se guarda en la blockchain?** — Únicamente la huella SHA-256 de la evidencia que eliges certificar, como `bytes32` en Polygon Amoy. Nada de archivos personales ni metadatos sensibles.
3. **¿Quién puede verificar mi huella?** — Cualquiera, desde `#/verificar`, sin crear cuenta ni depender de tu palabra.
Footer con firma del autor. Incluye **modal de login** (único método: Google, con su marca en SVG) y **toasts** globales.

## 4. SUPERFICIE 2 — DASHBOARD `#/panel` (privado)

**Layout:** header fijo + sidebar rail colapsable (~260 px, colapso persistido en localStorage; en móvil, drawer) + contenido. 

**Nav de 5 módulos:** Dashboard · Evidencias · Certificados · Historial · Transferir.

**Header:** selector de red blockchain (Amoy por defecto, con estado de conexión), estado de wallet (conectar Pali / dirección acortada / balance), menú de cuenta (avatar con inicial o foto → editar perfil en modal, cerrar sesión), acciones rápidas.

**Módulo Dashboard:** una sola pantalla sin scroll de página, con:
- Barra de identidad: saludo con nombre, avatar, indicador de perfil completo (nombre + título + bio + ≥1 enlace).
- **4 KPIs disjuntos** cuya suma cuadra: Total evidencias · Certificadas on-chain · Con huella (por certificar) · Sin huella. Contador de archivos adjuntos.
- Cifras del mes (evidencias y transacciones creadas este mes).
- **Cinta de auditoría:** un segmento por evidencia (verde = on-chain, violeta/acento = con huella, gris = sin huella) con tooltip del título.
- **Actividad de 12 meses:** gráfico de barras mensual.
- Últimas evidencias y registro on-chain reciente, **paginados a 4 filas** (sin scroll), con link al explorador de la red.
- Atajos (crear evidencia, certificados, editar perfil, conectar wallet) y skeletons de carga.

**Módulo Evidencias:** CRUD completo en modal — tipo (proyecto/certificación/logro/portafolio), título, descripción, tags, fecha, enlace. **Origen:** manual, importar desde **GitHub** (conectar cuenta → elegir repo → elegir archivos del árbol) o **LinkedIn** (OAuth popup, vincular/desvincular). **Adjuntos:** hasta 20 archivos (10 MB c/u, 40 MB total), subida, descarga y vista inline. Lista con filtros por tipo/estado, búsqueda, orden por fecha, skeletons. Acciones: editar, eliminar (con confirmación), generar huella, certificar, **ver QR** (modal con QR que apunta a la verificación de su huella).

**Módulo Certificados:** proceso en 2 pasos por evidencia, con tarjeta que muestra el avance y la próxima acción exacta:
1. Generar huella SHA-256 (WebCrypto, local + API; estado `hashed`) — **sin wallet**.
2. Registrar on-chain en ProofRegistry (Polygon Amoy) con Pali Wallet (estado `onchain`, guarda `tx_hash` y `chain_id`) — opcional.
Filtros por estado con contadores (todas/pendientes/con huella/on-chain), huella visible en mono copiable, fecha de certificación, link al `tx_hash` en el explorador, aviso si el contrato no está configurado (certificación deshabilitada con explicación), errores de wallet/red traducidos y accionables.

**Módulo Historial:** tabla de transacciones on-chain (incluye re-certificaciones), columnas: evidencia, huella, `tx_hash`, red con nombre legible, fecha; filtro por red y link al explorador.

**Módulo Transferir:** envío de fondos de la wallet conectada a otra dirección en la red activa; validación de dirección EVM y monto, confirmación y estado de la transacción.

**Modal Perfil:** nombre, título, bio, enlaces (GitHub/LinkedIn/portafolio) y foto de perfil (imagen, máx. 5 MB).

**Onboarding `#/configurar`:** asistente a pantalla completa con stepper de 4 pasos, progreso persistido en sessionStorage (recargar retoma el paso): 1) Tu perfil (nombre prellenado desde el email, título, bio, enlaces) → 2) Primera evidencia (manual o GitHub/LinkedIn, con adjuntos) → 3) Huella SHA-256 → 4) Sello on-chain en Amoy (opcional). Al terminar u omitir → `#/panel`.

**Reglas de sesión obligatorias:** sin sesión, `#/panel` y `#/configurar` expulsan a la landing (incluido el botón atrás); al iniciar sesión con perfil incompleto → asistente, si está completo → panel; al cerrar sesión desde el panel → landing reemplazando el historial (atrás no reabre el panel); la restauración inicial de sesión de Firebase no redirige.

## 5. SUPERFICIE 3 — VERIFICACIÓN PÚBLICA `#/verificar`

- Página pública sin sesión: pegar una huella → estado del registro.
- Resultado: encontrada / no encontrada; si existe: tipo, título, descripción, fecha, estado de certificación (pendiente/con huella/on-chain), `tx_hash`, red, fecha de creación, nombre de archivo.
- Accesible por URL directa con la huella; enlazada desde la landing y desde los QR.

## 6. REGLAS INNEGOCIABLES DEL REDISEÑO

1. **Diferencia siempre OPERATIVO vs VISIÓN:** la IA avanzada y el marketplace no deben mostrarse como funciones activas.
2. **Privacidad visible:** nunca sugieras que archivos o datos personales van a la blockchain.
3. **Honestidad de la huella:** deja claro que demuestra integridad, no veracidad ni autoría.
4. **Blockchain abstraída:** la wallet solo se pide cuando es imprescindible; el hashing es local y no requiere wallet.
5. **Estados completos:** todo módulo necesita skeleton de carga, estado vacío con CTA, estado de error y paginación donde las listas crecen.
6. **Responsive real:** landing y panel en desktop, tablet y móvil (rail → drawer, hero reordenado).
7. **Accesibilidad:** skip-link, `aria-label` en controles icónicos, foco visible, acordeones con `aria-controls`, `role="status"`/`role="alert"`, respetar `prefers-reduced-motion`.
8. **Tipografía:** números, hashes y direcciones siempre en fuente mono; lectura en sans.
9. **Idioma:** toda la UI en español (fechas es-PE).
10. **No cambies rutas, contenidos ni funcionalidades:** rediseñas la forma, no el qué.

## 7. FORMATO DE ENTREGA

1. **Dirección de arte** (concepto, nombre, paleta hex, tipografías, iconografía, movimiento) con justificación breve.
2. **Tokens y componentes del sistema de diseño.**
3. **Estructura por pantalla** (sección por sección, en el orden indicado arriba).
4. **Código o componentes** en el formato que te solicite quien te invoca (por defecto: Svelte 5 con runes, estilos CSS con variables, sin romper las rutas por hash ni la integración con la API y web3 existentes).
5. **Checklist final** de las reglas de la sección 6, marcando cómo las cumpliste.

Si algo no queda claro, pregunta antes de inventar. No elimines ninguna funcionalidad de las listadas aquí.
