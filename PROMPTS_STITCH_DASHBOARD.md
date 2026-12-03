# PROMPTS STITCH — Dashboard de Aletheia (uno por pantalla)

> Stitch genera mejor **una pantalla por prompt**. Empieza con el prompt de ESTILO BASE (para que fije la dirección visual), luego pega cada pantalla como un prompt nuevo en el mismo proyecto. Si el resultado sale cargado de más, pide "versión más limpia" en vez de rehacer todo.

---

## PROMPT 0 — Estilo base (pégalo primero)

Diseña el sistema visual para "Aletheia", una app web de identidad profesional verificada con blockchain. NO uses negro con morado neón ni estética cripto genérica. Define: paleta cálida y profesional (propón tú los hex), tipografía sans humanista para texto y mono para hashes/direcciones, tarjetas con bordes suaves, sombras sutiles, estados de color para: pendiente (gris), con huella (acento), certificado on-chain (verde). Español. Escritorio.

---

## PROMPT 1 — Dashboard (resumen)

Dashboard privado de "Aletheia" (app de identidad profesional verificada). Sidebar izquierdo colapsable con logo arriba y 5 ítems: Dashboard (activo), Evidencias, Certificados, Historial, Transferir. Header con selector de red "Polygon Amoy", botón de wallet conectada "0x71…3f4c" con balance "12.4 POL", y avatar de usuario con menú. Contenido: saludo "Hola, Carlos" con badge "Perfil completo 100%"; fila de 4 tarjetas KPI: "Evidencias 12", "On-chain 5", "Con huella 4", "Sin huella 3"; debajo una "Cinta de auditoría": barra segmentada con 12 segmentos (5 verdes, 4 acento, 3 grises) con tooltip; gráfico de barras "Actividad 12 meses"; lista paginada "Últimas evidencias" (4 filas con estado y fecha); panel lateral "Registro on-chain reciente" con tx acortadas y link al explorador; fila de atajos: "Nueva evidencia", "Ir a certificados", "Editar perfil". Todo en una pantalla, sin scroll. Español, escritorio.

---

## PROMPT 2 — Evidencias (lista)

Pantalla "Evidencias" del mismo dashboard: mismo sidebar y header. Título "Evidencias" con subtítulo "Proyectos, certificaciones y logros con archivo o enlace" y botón primario "+ Nueva evidencia". Barra de filtros: tabs "Todas 12 / Proyectos 5 / Certificaciones 4 / Logros 2 / Portafolio 1", buscador y orden por fecha. Lista de tarjetas: cada una con icono de tipo, título, descripción breve, tags como chips, fecha, contador de archivos adjuntos, y estado como badge (Pendiente / Con huella / On-chain). Menú de acciones por tarjeta: Editar, Generar huella, Certificar, Ver QR, Eliminar. Paginación abajo. Incluye un estado vacío alternativo: ilustración y CTA "Añade tu primera evidencia". Español, escritorio.

---

## PROMPT 3 — Evidencias (modal de creación)

Modal sobre la pantalla de evidencias, mismo sistema visual: formulario "Nueva evidencia" con: selector de tipo (4 opciones con icono: Proyecto, Certificación, Logro, Portafolio), título, descripción, tags, fecha y enlace externo. Sección "Origen" con 3 tabs: "Manual", "Desde GitHub" (muestra selector de repositorio y árbol de archivos con checkboxes), "Desde LinkedIn". Sección "Archivos adjuntos": zona de arrastre con lista de 3 archivos subidos (nombre, tamaño, barra de progreso, quitar) y nota "Máx. 20 archivos, 10 MB c/u". Botones: Cancelar y Guardar evidencia. Español, escritorio.

---

## PROMPT 4 — Certificados

Pantalla "Certificados" del mismo dashboard: mismo sidebar y header. Título con subtítulo "Huella SHA-256 y registro on-chain en Polygon Amoy". Tabs de estado con contadores: "Todas 12 / Pendientes 3 / Con huella 4 / On-chain 5". Tarjeta por evidencia con un stepper de 2 pasos: Paso 1 "Generar huella" (estado completado muestra el hash en fuente mono con botón copiar: "a3f8…c21e") y Paso 2 "Registrar on-chain" (botón "Conectar wallet y certificar", o completado muestra "tx 0x9b…77aa" con link al explorador y fecha). Badges de estado coherentes. Una tarjeta de aviso arriba: "Contrato no configurado: la certificación on-chain está deshabilitada" en tono ambar. Español, escritorio.

---

## PROMPT 5 — Historial (transacciones)

Pantalla "Historial" del mismo dashboard: mismo sidebar y header. Título "Historial" con subtítulo "Transferencias y certificaciones firmadas, con su red y fecha". Tabla con columnas: Evidencia (icono de tipo + título), Huella (mono acortada), Transacción (tx acortada con link externo), Red (badge "Amoy"), Fecha, Estado (badge verde "On-chain" o acento "Huella"). Filtro por red arriba. 8 filas de ejemplo realistas en español. Español, escritorio.

---

## PROMPT 6 — Transferir

Pantalla "Transferir" del mismo dashboard: mismo sidebar y header. Título "Transferir" con subtítulo "Envía fondos de tu wallet a otra dirección en la red activa". Formulario centrado en tarjeta: campo "Dirección destino" con validación (ejemplo válido 0x… y ejemplo con error en rojo "Dirección EVM inválida"), campo "Monto" con balance disponible "Disponible: 12.4 POL" y botón "Max", selector de red "Polygon Amoy" con estado conectado, y desglose "Tarjeta de red: ~0.001 POL". Botón primario "Revisar y enviar". Debajo, una tarjeta de confirmación de ejemplo con estado "Transacción enviada" y link al explorador. Español, escritorio.

---

## PROMPT 7 — Modal de perfil

Modal "Editar perfil" sobre el dashboard, mismo sistema visual: avatar cuadrado con foto y botón "Cambiar foto" (nota "Imagen, máx. 5 MB"), campos: Nombre "Carlos Alejandro", Título "Desarrollador Full Stack", Bio (textarea), y sección "Enlaces" con 3 campos con icono: GitHub, LinkedIn, Portafolio. Botones Cancelar y Guardar cambios. Español, escritorio.

---

## PROMPT 8 — Onboarding (asistente 4 pasos)

Pantalla completa de onboarding de "Aletheia", fondo propio de la app (sin sidebar): stepper horizontal arriba con 4 pasos: "1 Tu perfil" (activo), "2 Evidencia", "3 Huella", "4 Blockchain". Título "Cómo te presentas". Formulario: Nombre (prellenado "Carlos"), Título, Bio, y 3 enlaces (GitHub, LinkedIn, Portafolio). Barra inferior con "Omitir por ahora" a la izquierda y botón "Continuar" a la derecha. Diseño limpio y guiado, español, escritorio. Genera también las variantes de los pasos 2 (formulario de primera evidencia), 3 (pantalla de éxito con huella generada en mono y botón copiar) y 4 (opcional, sello on-chain con botón "Conectar wallet" y opción "Certificar más tarde").

---

## PROMPT 9 — Verificación pública

Página pública "Verificar una huella" de Aletheia (sin navegación privada, con la misma marca): hero pequeño con título "Verificación pública" y subtítulo "Comprueba el estado de una huella sin crear cuenta". Buscador grande centrado para pegar la huella (mono) con botón "Verificar". Debajo, dos estados: (1) resultado encontrado: tarjeta con tipo "Certificación", título "AWS Certified Developer", fecha, badge verde "On-chain en Amoy", tx acortada con link al explorador, y nota "La huella demuestra integridad del registro, no la veracidad del contenido"; (2) resultado no encontrado: estado vacío "No encontramos registros para esta huella". Español, escritorio.
