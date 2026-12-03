# Aletheia — Brief funcional para rediseño (Landing + Dashboard)

> **Propósito de este documento:** servir como especificación funcional completa para que una IA (o un diseñador) reconstruya el diseño del producto con una **dirección visual nueva**. Describe QUÉ existe y QUÉ debe hacer cada pantalla, no CÓMO debe verse. El diseño actual (tema "Taller de la Verdad" / "Nocturne Glass", negro + blanco + morado, Geist Sans/Mono) es reemplazable: la funcionalidad y el contenido NO.

---

## 1. Qué es Aletheia (contexto obligatorio)

Plataforma de **identidad profesional descentralizada** para la economía del talento (público inicial: Perú / LATAM). El profesional reúne evidencias de su trabajo (proyectos, certificaciones, logros, portafolio), genera una **huella criptográfica SHA-256** de cada evidencia y puede **certificarla on-chain** en Polygon Amoy. Cualquier tercero puede verificar una huella públicamente, sin cuenta.

**Tres pilares (deben verse reflejados en el diseño):**

1. **IA** — analiza evidencias y propone un perfil estructurado (visión del proyecto; siempre con revisión humana).
2. **Blockchain** — registra huellas (solo `bytes32`, nunca archivos personales) para verificación independiente.
3. **Control del usuario** — él revisa, elige qué certificar y decide qué compartir.

**Mensajes que el diseño debe comunicar siempre:**

- "Tu talento. Con evidencia. A tu nombre."
- La huella certifica *integridad del registro*, no veracidad del contenido.
- Los archivos permanecen fuera de la cadena.
- Verificación pública sin crear cuenta.
- IA con revisión humana (nunca certificación automática).

---

## 2. Stack real (por si la IA necesita saber con qué se implementa)

| Capa | Tecnología |
|---|---|
| Frontend | Svelte 5 (runes) + Vite 7, rutas por hash (`#/panel`, `#/configurar`; la verificación es la sección `#verificar` de la landing) |
| Landing | Scroll cinemático con GSAP (escenas apiladas), reemplazable |
| Auth | Firebase Auth (Google), opcionalmente vincular GitHub y LinkedIn (OAuth popup) |
| API | Express (`backend/`) con verificación de ID token Firebase |
| Datos | PostgreSQL 16 (archivos como `bytea`, máx. 10 MB por archivo, 20 archivos / 40 MB por evidencia) |
| Blockchain | Contrato `ProofRegistry.sol` (hash SHA-256 → `bytes32`) en Polygon Amoy (testnet) |
| Wallet | Pali Wallet (EVM) para firmar el registro on-chain |
| Extras | `qrcode` (QR de evidencias), hashes con WebCrypto, iconos SVG propios (`Icon.svelte`) |

**Assets disponibles:** mascotas/bots ilustrados en `frontend/static/bots/` (bot-open, bot-think, bot-thumb, bot-fly, bot-wave, bot-cheer, bot-heart, bot-point-up/side/down, bot-tablet), logo `aletheia-logo.png`, robot hero. Una IA puede reutilizarlos o proponer nuevos.

---

## 3. MAPA DE RUTAS (SPA por hash)

| Ruta | Qué es | Acceso |
|---|---|---|
| `#inicio` … `#empezar` | Landing con secciones ancladas (la verificación pública vive en `#verificar`, dentro de la landing) | Público |
| `#/panel` | Dashboard privado (app) | Requiere sesión Google |
| `#/configurar` | Asistente de primera vez (onboarding a pantalla completa) | Requiere sesión; retoma el paso donde quedó al recargar |

> La verificación **no tiene página propia**: es una sección de la landing (`#verificar`, en el cierre). Los enlaces y QR antiguos que apuntan a `#/verificar?hash=…` se normalizan a `#verificar?hash=…` y verifican al entrar.

**Reglas de sesión (deben respetarse en el rediseño):**

- Sin sesión, `#/panel` y `#/configurar` expulsan a la landing (incluye botón atrás del navegador).
- Al iniciar sesión: si el perfil está incompleto (falta nombre, título o bio) → asistente; si está completo → dashboard.
- Al cerrar sesión en el panel → vuelta a la landing reemplazando el historial (atrás no reabre el panel).
- La primera restauración de sesión de Firebase NO redirige: respeta dónde entró el visitante.

---

## 4. LANDING — secciones y contenido exacto

La landing actual es un recorrido cinematográfico de 8 escenas numeradas (00–07), cada una con un fondo propio, título y contenido. Un rediseño nuevo puede cambiar la metáfora visual, pero debe conservar **las mismas secciones, contenido y funciones**:

### 4.0 Nav (fijo, colapsable)
- Marca: logo Aletheia (a `#inicio`).
- Links: Inicio, Evidencia, Flujo, Objetivos, Beneficios, Características, Desarrollador, Verificar.
- CTA destacado: **"Panel"** → `#/panel` (si hay sesión) o que abre login.
- Menú hamburguesa expandido en móvil; scroll suave a cada sección.

### 4.1 Hero (escena 00 · `#inicio`)
- Kicker: "Identidad profesional descentralizada".
- Titular en 3 líneas: **"Tu talento. / Con evidencia. / A tu nombre."** (la 2ª línea acentuada).
- Subtítulo: "Reúne tus proyectos, certificaciones y logros en un mismo lugar. **Elige qué certificar** y comparte una huella que cualquiera pueda consultar."
- **2 CTAs:** primario "Empezar con mi evidencia" (→ panel/login) y secundario "Verificar una huella" (→ `#verificar`).
- 3 garantías en fila: "Acceso con Google" · "Tus archivos fuera de la cadena" · "Verificación pública".
- Visual: una **credencial flotante "Aletheia ID"** (tarjeta con nº de serie, halo y anillos) + chips flotantes: "Tu evidencia, reunida", "Huellas SHA-256", "Registro en red de prueba", "Tú eliges qué certificar".
- Chips de plataformas dispersas (GitHub, Behance, Steam, Coursera, Workana, LinkedIn) como metáfora de la fragmentación.

### 4.2 Manifiesto / Evidencia (escena 01 · `#descripcion`)
- Mensaje: la reputación hoy está **fragmentada** entre plataformas; Aletheia la vuelve **estructurada** y **verificada** (palabra rotativa: fragmentada → estructurada → verificada).
- Escritorio de trabajo con "papeles" de fuentes (GitHub, Behance, Steam, Coursera, Workana, LinkedIn).
- Copy sobre el problema: reunir evidencia manualmente es costoso y difícil de verificar.

### 4.3 Flujo del producto (escena 02 · `#proyecto`)
Título: "De lo que haces. A lo que puedes **mostrar**." — 4 pasos en línea de producción, cada uno con su bot mascota:

| # | Tag | Título | Descripción |
|---|---|---|---|
| 01 | REUNIR | Empieza por algo que hiciste. | Añade un proyecto, certificación o logro con enlace o archivo y explica qué aportaste. *Nota: una evidencia concreta vale más que una lista de adjetivos.* |
| 02 | REVISAR | Pon el contexto a tu nombre. | Revisa los datos y completa tu perfil. Tú decides cómo presentar tu trabajo; el análisis con IA es parte de la visión. *Nota: la revisión humana es parte del proceso.* |
| 03 | CERTIFICAR | Del archivo a una huella. | Genera SHA-256 y, si está configurado, regístrala con tu billetera en Polygon Amoy (red de prueba). *Nota: la huella va a la cadena; tus archivos permanecen fuera.* |
| 04 | COMPARTIR | Deja que puedan comprobarlo. | Comparte la huella para consultarla en la verificación pública, sin cuenta. *Nota: comprueba integridad; la veracidad requiere contexto.* |

### 4.4 Objetivos (escena 03 · `#objetivos`)
Título: "Hacia dónde **apunta** el sistema." — 5 objetivos con barra de progreso:

1. **Centralizar evidencia** — reunir fuentes dispersas en una identidad digital unificada.
2. **Analizar con IA** — *(visión)* proponer un perfil a partir de evidencias, con revisión del usuario.
3. **Certificar con blockchain** — registrar la huella en Polygon Amoy para comparar integridad.
4. **Controlar la identidad** — el usuario revisa su perfil y elige qué certificar.
5. **Facilitar la contratación** — acercar evidencia a la contratación (objetivo, no garantía de empleo).

### 4.5 Beneficios (escena 04 · `#beneficios`)
Título: "Cuando la evidencia **toma peso**." — 6 garantías:

1. **Una reputación que te acompaña** — referencia portable de tu trayectoria.
2. **Una huella que puedes comparar** — comprueba coincidencia con el registro; no prueba autoría ni veracidad.
3. **Un proceso, paso a paso** — añade evidencia, revisa, genera huella. (IA automática = visión.)
4. **Tú eliges qué certificar** — selección explícita; archivos fuera de la cadena.
5. **Confianza verificable por diseño** — cualquiera consulta el estado de una huella.
6. **Un activo vivo que crece contigo** — añade nuevos logros; cada huella identifica un contenido concreto.

### 4.6 Características (escena 05 · `#caracteristicas`)
Bento grid de 8 características **separadas en dos grupos** (esta distinción es obligatoria):

- **OPERATIVOS** *(lo que ya funciona hoy)*: Conexión de fuentes · Certificación blockchain · Identidad soberana · Verificación pública · Privacidad selectiva (archivos fuera de la cadena) · Billetera de reputación (Pali Wallet, redes EVM).
- **EN EL HORIZONTE** *(visión)*: Análisis mediante IA · Marketplace de talento.

### 4.7 Firma del autor (escena 06 · `#desarrollador`)
- Créditos del autor: **Carlos Alejandro Caycho Casas**, estudiante de Análisis de Sistemas · Valle Grande — Cañete, Lima, Perú.

### 4.8 CTA final + FAQ (escena 07 · `#empezar`)
- Llamado final a empezar.
- FAQ acordeón (3 preguntas, contenido exacto):
  1. **¿Necesito saber de blockchain?** — Puedes empezar por tu perfil y evidencias. Para registrar una huella necesitarás una billetera compatible. Los archivos quedan fuera de la cadena.
  2. **¿Qué se guarda en la blockchain?** — Únicamente la huella SHA-256 de la evidencia que eliges certificar, como `bytes32` en Polygon Amoy. Nada de archivos personales ni metadatos sensibles.
  3. **¿Quién puede verificar mi huella?** — Cualquiera, desde la sección de verificación de la landing (`#verificar`), sin crear cuenta ni depender de tu palabra.
- Footer con firma del autor.

### 4.9 Modales de la landing
- **Login modal:** botón "Continuar con Google" (único método), con marca Google dibujada en SVG. Al éxito → panel u onboarding.
- **Toast stack** global (éxito/error/info) para toda la app.

---

## 5. DASHBOARD (`#/panel`) — módulos y funcionalidad exacta

**Layout:** header fijo + **sidebar rail colapsable (~260 px, colapsado persiste en localStorage)** + área de contenido. Editable en móvil (rail → drawer). Tema actual "Taller de la Verdad" (tarjetas de papel, tinta, violeta) — reemplazable.

**Nav del panel (5 módulos):**

1. **Dashboard** — "Tu reputación en un vistazo: evidencias, huellas y certificados."
2. **Evidencias** — "Proyectos, certificaciones y logros con archivo o enlace."
3. **Certificados** — "Huella SHA-256 y registro on-chain en Polygon Amoy."
4. **Historial** — "Transferencias y certificaciones firmadas, con su red y fecha."
5. **Transferir** — "Envía fondos de tu wallet a otra dirección en la red activa."

### 5.1 Header del panel
- Selector de **red blockchain** (Amoy por defecto, con switcher de redes EVM y estado de conexión).
- Estado de **wallet**: conectar Pali / dirección acortada / balance.
- **Menú de cuenta** (avatar con inicial o foto): editar perfil (modal), cerrar sesión.
- Botones de acción rápida (crear evidencia, abrir wallet).

### 5.2 Módulo Dashboard (resumen)
Una sola pantalla, sin scroll de página (alto exacto al viewport), con paginación de 4 filas por página en las listas. Contiene:

- **Barra de identidad:** saludo con nombre, avatar/inicial, **indicador de perfil completo** (nombre + título + bio + ≥1 enlace).
- **4 KPIs disjuntos** (la suma debe cuadrar): Total de evidencias · Certificadas on-chain · Con huella (por certificar) · Sin huella. Más contador de archivos adjuntos.
- **Cifras del mes:** evidencias y transacciones creadas este mes.
- **Cinta de auditoría:** un segmento por evidencia (verde = on-chain, violeta = con huella, gris = sin huella) con tooltip del título.
- **Actividad de 12 meses:** gráfico de barras mensual de evidencias/transacciones.
- **Últimas evidencias** (lista paginada) con estado y acción.
- **Registro on-chain reciente** (transacciones) con link al explorador de la red.
- **Atajos:** crear evidencia, ir a certificados, editar perfil, conectar wallet.
- Skeletons de carga mientras consulta la API.

### 5.3 Módulo Evidencias
CRUD completo con modal de formulario:

- **Campos:** tipo (proyecto / certificación / logro / portafolio), título, descripción, tags, fecha, enlace externo.
- **Origen de la evidencia:** manual, o **importar desde GitHub** (conectar cuenta → elegir repo → elegir archivos del árbol del repo) o **LinkedIn** (OAuth popup, vincular/desvincular).
- **Archivos adjuntos:** hasta 20 por evidencia (máx. 10 MB c/u, 40 MB total), subida y descarga vía API, vista inline.
- **Lista** con filtros por tipo/estado, búsqueda, orden por fecha, skeleton de carga.
- **Acciones por evidencia:** editar, eliminar (con confirmación), generar huella, certificar, ver QR.
- **QR por evidencia:** modal con código QR que apunta a la sección de verificación de su huella (`#verificar?hash=…`).

### 5.4 Módulo Certificados
El proceso de certificación, evidencia por evidencia, en dos pasos:

1. **Generar huella SHA-256** (WebCrypto, 100% local + API; estado `hashed`). No requiere wallet.
2. **Registrar on-chain** en `ProofRegistry` (Polygon Amoy) con Pali Wallet; guarda `tx_hash` y `chain_id` (estado `onchain`). Opcional.

- Filtros por estado: todas / pendientes / con huella / on-chain, con contadores.
- Tarjeta por evidencia mostrando el avance del proceso y la **próxima acción exacta**.
- Huella visible (mono, copiable), fecha de certificación, link al `tx_hash` en el explorador (explorer por chain).
- Estado de contrato: si no hay dirección de contrato configurada, la certificación on-chain se muestra deshabilitada con mensaje explicativo.
- Manejo de errores de wallet/red (mensajes traducidos y accionables).

### 5.5 Módulo Historial (transacciones)
- Una fila por registro on-chain (incluye re-certificaciones de la misma evidencia).
- Columnas: evidencia (título/tipo), huella, `tx_hash`, red (con nombre legible), fecha.
- Filtro opcional por red conectada (`?chain_id=`).
- Link al explorador por transacción.

### 5.6 Módulo Transferir (SendTx)
- Envío de fondos de la wallet conectada a otra dirección, en la red activa.
- Validación de dirección EVM y monto; confirmación y estado de la transacción.

### 5.7 Modal Perfil
- Edición de: nombre, título, bio y enlaces (GitHub, LinkedIn, portafolio).
- **Foto de perfil** (subida de imagen, máx. 5 MB, solo imágenes) con endpoint propio.
- Guardado vía API (`PUT /api/profile`).

### 5.8 Onboarding (`#/configurar`) — asistente a pantalla completa
Stepper de 4 pasos tras el primer login (progreso persistido en `sessionStorage`; recargar retoma el paso):

1. **Tu perfil** — "Cómo te presentas": nombre (prellenado desde el email), título, bio, enlaces.
2. **Evidencia** — "Tu primer logro": crear la primera evidencia (manual o desde GitHub/LinkedIn), con adjuntos.
3. **Huella** — "SHA-256 único": generar la huella de esa evidencia.
4. **Blockchain** — "Sello en Amoy" (opcional): registrar on-chain si hay wallet y contrato configurado.

Al terminar u omitir → `#/panel`.

---

## 6. Verificación pública (`#verificar`, dentro de la landing)

- Sección **pública sin sesión** en el cierre de la landing: pegar/consultar una huella → estado del registro.
- Resultado: encontrada / no encontrada; si existe: tipo, título, descripción, fecha, estado de certificación (`pending` / `hashed` / `onchain`), `tx_hash`, red, fecha de creación, nombre de archivo.
- Accesible también por URL directa con la huella (`#verificar?hash=…`): baja a la sección y verifica al entrar. Los enlaces antiguos `#/verificar?hash=…` se redirigen ahí.
- Enlace desde la landing y desde los QR de las evidencias.

---

## 7. API que sostiene todo (referencia rápida)

| Endpoint | Función |
|---|---|
| `GET/PUT /api/profile` · `POST /api/profile/photo` | Perfil y foto |
| `GET/POST /api/evidences` · `PATCH/DELETE /api/evidences/:id` | CRUD de evidencias (+ adjuntos: `GET/POST /api/evidences/:id/attachments`, `GET .../attachments/:attId`) |
| `GET /api/evidences/:id/files/:fileId` | Descarga de archivo |
| `GET/POST/DELETE /api/github/*` | Conexión GitHub, repos, árbol de archivos, contenido |
| `GET/POST/DELETE /api/linkedin/*` | Estado y desconexión LinkedIn |
| `GET /api/transactions[?chain_id=]` | Historial on-chain |
| `GET /api/verify/:hash` | Verificación pública (sin auth) |

---

## 8. Restricciones de diseño para la nueva dirección visual

1. **Diferenciar OPERATIVO vs VISIÓN** donde se presenten características: la IA avanzada y el marketplace NO deben mostrarse como funciones activas.
2. **Privacidad como principio visible:** nunca sugerir que los archivos o datos personales van a la blockchain.
3. **Honestidad de la huella:** la UI de certificados/verificación debe dejar claro que demuestra integridad, no veracidad ni autoría.
4. **Blockchain abstraída:** la wallet solo se pide cuando es imprescindible (paso 2 de certificación y transferencias); el paso 1 (hash) es local.
5. **Estados completos:** todo módulo necesita skeleton de carga, estado vacío (con CTA), estado de error y paginación donde las listas crecen.
6. **Responsive obligatorio:** landing y panel en desktop, tablet y móvil (el rail colapsa a drawer; el hero reordena).
7. **Accesibilidad:** skip-link al contenido, `aria-label` en controles icónicos, foco visible, acordeones con `aria-controls`, roles de estado (`role="status"` / `role="alert"`), respetar `prefers-reduced-motion`.
8. **Tipografía y código:** números, hashes y direcciones en fuente mono; lectura en sans. (Elegir tipografías nuevas si la dirección visual lo pide.)
9. **Idioma:** toda la UI en español (es-PE para fechas).
10. **Marca mínima:** logo `aletheia-logo.png`, bots opcionales, paleta libre — la identidad actual (negro/blanco/morado) NO es un requisito.

---

## 9. Resumen de una línea por módulo (checklist de reconstrucción)

- [ ] Nav + 8 escenas de landing (hero, manifiesto, flujo 4 pasos, 5 objetivos, 6 beneficios, bento 8 características en 2 grupos, firma de autor, CTA + FAQ 3 preguntas)
- [ ] Login con Google + modales y toasts
- [ ] Panel con rail colapsable, header con red + wallet + cuenta
- [ ] Dashboard: 4 KPIs disjuntos, cinta de auditoría, actividad 12 meses, últimas evidencias, registro on-chain, atajos, paginación 4 filas
- [ ] Evidencias: CRUD + tipos + tags + adjuntos (20×10 MB) + origen GitHub/LinkedIn + QR
- [ ] Certificados: hash SHA-256 local → registro opcional on-chain Amoy con Pali, filtros por estado, explorador
- [ ] Historial: transacciones con red y explorador
- [ ] Transferir: envío EVM validado
- [ ] Perfil: modal con foto (5 MB) y enlaces
- [ ] Onboarding 4 pasos con progreso persistente
- [ ] Verificación pública por huella sin cuenta
- [ ] Guards de sesión (panel/onboarding requieren login; logout expulsa)
