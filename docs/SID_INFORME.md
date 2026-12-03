# GUÍA N°09 — PUNTO SID (5 PTS)
## PROYECTO DE INNOVACIÓN BLOCKCHAIN (PIB)

**Proyecto:** Aletheia — DApp de identidad profesional verificable
**Estudiante:** Carlos Alejandro Caycho Casas
**Repositorio:** https://github.com/vallegrande/AS241S6_05_Aletheia
**Rama de trabajo:** `develop`
**Tecnologías:** Svelte 5 (runes) + Vite · Ethers.js v6 · Pali Wallet · EIP-1193/6963/3326

---

## 1. INTRODUCCIÓN

Aletheia es una dApp de identidad profesional descentralizada que permite a un usuario autenticarse con Google (Firebase Auth), conectar su wallet Pali y certificar evidencias de su reputación profesional en blockchain. En el presente sprint se trabajó el punto SID del PIB, cuyos objetivos fueron: (1) implementar un cierre de sesión seguro que exija confirmación y re-autorización al volver a conectarse, (2) mantener un mapeo funcional de más de tres redes testnet con cambio en caliente, (3) permitir transacciones reales en la red conectada y (4) filtrar el historial de transacciones según la red activa.

## 2. OBJETIVOS ESPECÍFICOS

1. Gestionar el código fuente en un repositorio privado de la organización Valle Grande, bajo el estándar `AS241S6_##_nameDApp`, con rama de desarrollo `develop` y permisos para monitores.
2. Implementar el cierre de sesión de la dApp garantizando que la reconexión de la wallet solicite de nuevo permiso/confirmación del usuario.
3. Mantener un catálogo de redes testnet (≥ 3) con alternancia funcional desde la dApp.
4. Emitir transacciones reales en cualquiera de las redes mapeadas, sobre la red activa de la wallet.
5. Filtrar el historial de transacciones según la red conectada.

## 3. ARQUITECTURA DE LA SOLUCIÓN

La capa Web3 sigue una arquitectura en capas desacopladas, con una única fuente de verdad para las redes:

| Capa | Archivo(s) | Responsabilidad |
|---|---|---|
| Catálogo de redes | `src/lib/web3/networks.ts` | Definición declarativa de redes EVM/UTXO (chainId, símbolo, RPC, explorador, testnet/mainnet). |
| Núcleo de wallet | `src/lib/stores/wallet.ts` | Descubrimiento EIP-6963 (Pali primero), conexión `eth_requestAccounts`, revocación `wallet_revokePermissions`, firma y envío de transacciones con Ethers v6. |
| Estado de red | `src/lib/stores/network.ts` | Cambio de red EIP-3326 con verificación estricta del `chainId` real; sincronización con `chainChanged`. |
| UI | `src/lib/components/...` | `NetworkSwitcher`, `SendTx`, `TransactionsSection`, `ConfirmDialog`, `PanelAccount`, `NavExpand`. |
| Historial | `src/lib/web3/transfers.ts` | Indexador Blockscout con fallback a escaneo JSON-RPC y caché local por `red+dirección`. |

Principios aplicados: *single source of truth* para redes (nada de `if (chainId === …)` dispersos), verificación post-condición (la UI nunca marca una red distinta a la real de la wallet), y manejo tolerante de errores de providers (códigos 4001, 4902, -32002 en cualquier formato).

## 4. DESARROLLO DE LA ACTIVIDAD

### 4.1. Repositorio y gestión del código fuente

- Repositorio GitHub privado en la organización **vallegrande**: `AS241S6_05_Aletheia`, conforme al estándar solicitado.
- Trabajo diario sobre la rama `develop`; `main` se mantiene como rama estable. Los commits siguen la convención `tipo(alcance): descripción` (p. ej. `feat(dapp): historial de transacciones…`, `fix(auth): verify ID tokens…`), lo que facilita la revisión del historial por parte de monitores y asesores.

### 4.2. Cierre de sesión con confirmación (requisito 1)

**Problema:** cerrar sesión sin fricción implica que la wallet conservaría el permiso concedido, contradiciendo el requisito de re-autorización al volver a conectar.

**Solución implementada (flujo en dos pasos):**

1. **Confirmación explícita en la UI.** El botón «Cerrar sesión» ya no ejecuta el cierre directamente: abre un diálogo modal accesible (`ConfirmDialog.svelte`) con rol `alertdialog`, foco visible, cierre con `Escape` y clic fuera para cancelar. El texto informa la consecuencia real de la acción («Salir desconecta también tu wallet y revoca los permisos de esta dApp en Pali»).
2. **Revocación real del permiso en la wallet.** Al confirmar, la dApp ejecuta `wallet_revokePermissions` con el scope `eth_accounts` (EIP-1193) y después cierra la sesión de Google (`signOut` de Firebase).

**Resultado verificable:** al iniciar sesión nuevamente y pulsar «Conectar wallet», Pali **no restaura la conexión silenciosamente**; muestra su popup solicitando al usuario aprobar el acceso a la cuenta, cumpliendo el enunciado «debe pedir permiso y/o confirmación al volver a iniciar sesión con la wallet».

El componente de confirmación se integró en ambos puntos de cierre (menú de cuenta del panel `PanelAccount.svelte` y menú del encabezado `NavExpand.svelte`), y el cierre también desconecta la wallet preservando el orden de la sesión: **Google → wallet**.

### 4.3. Mapeo funcional de 3+ redes testnet (requisito 2)

El catálogo `networks.ts` define **9 testnets EVM**, superando el mínimo de 3 exigido:

| Red | ChainId | Símbolo | Explorador |
|---|---|---|---|
| Ethereum Sepolia | 11155111 | ETH | sepolia.etherscan.io |
| Ethereum Hoodi | 560048 | ETH | hoodi.etherscan.io |
| Polygon Amoy | 80002 | POL | amoy.polygonscan.com |
| BNB Smart Chain Testnet | 97 | tBNB | testnet.bscscan.com |
| Base Sepolia | 84532 | ETH | sepolia.basescan.org |
| Arbitrum Sepolia | 421614 | ETH | sepolia.arbiscan.io |
| Optimism Sepolia | 11155420 | ETH | sepolia-optimism.etherscan.io |
| Syscoin Tanenbaum | 5700 | tSYS | tanenbaum.syscoin.org |
| zkSYS Genesis | 57057 | SYS | explorer-zk.tanenbaum.io |

**Alternancia entre redes (`NetworkSwitcher.svelte` + `stores/network.ts`):**

1. Se lee el `chainId` real (`eth_chainId`); si la wallet ya está en la red elegida, **no se solicita nada** (evita popups innecesarios).
2. Si difiere, se envía `wallet_switchEthereumChain` (EIP-3326).
3. Solo si la wallet responde **4902** (cadena desconocida) se invoca `wallet_addEthereumChain` con los parámetros del catálogo y se reintenta el switch.
4. Tras el cambio se **re-verifica** el `chainId` con reintentos: la red activa en la UI solo cambia si el valor real coincide; en caso contrario se muestra el error y la selección queda intacta.

Además, un suscriptor al store de wallet sincroniza la UI con el evento `chainChanged`: si el usuario cambia de red desde la extensión, la dApp lo refleja automáticamente.

### 4.4. Transacciones en la red conectada (requisito 2, inciso b)

El módulo `SendTx.svelte` + `stores/wallet.ts` envía transferencias nativas cuenta→cuenta sobre la red que la wallet tiene activa:

- Validación de dirección destino con `ethers.isAddress` (checksum EIP-55) y del monto con `parseEther`.
- Verificación previa de saldo (balance real on-chain + gas).
- Estimación de gas en la red real (`estimateGas`), con respaldo de 21 000 para transferencias simples (necesario en L2 como Arbitrum o Base).
- Envío con `eth_sendTransaction` a través del signer de Ethers; Pali abre su popup de confirmación.
- Máquina de estados visible al usuario: `idle → validating → wallet → pending → confirmed | rejected | error`, distinguiendo el rechazo del usuario (código 4001) de los fallos de red.
- Confirmación con `waitForTransaction` y actualización del balance tras el receipt.

Como el envío usa el provider de la wallet, la transacción **siempre se emite en la red conectada**: cambiar de red en el switcher y repetir el envío demuestra el funcionamiento en cualquiera de las redes mapeadas.

### 4.5. Historial filtrado por red conectada (requisito 2, inciso c)

`TransactionsSection.svelte` presenta el historial en dos vistas (Transferencias y Certificaciones) con **chips de filtro por red**:

- El filtro se **posiciona automáticamente en la red conectada** al conectar la wallet o ante un `chainChanged`.
- El chip «Todas las redes» permite ver el historial agregado; los chips por red permiten aislar las transacciones de cada cadena.
- La red activa de la wallet se distingue con un indicador (punto verde) dentro del propio filtro.
- Las transferencias se obtienen por `chainId` del indexador Blockscout (compatible Etherscan, con CORS) y, en redes sin indexador, por escaneo incremental de bloques JSON-RPC (RPC públicas o la propia wallet), con caché en `localStorage` por `red+dirección` y resolución de pendientes mediante `eth_getTransactionReceipt`.
- Al cambiar de red, la consulta se reinicia bajo la nueva cadena; cada fila muestra red, estado (confirmada/pendiente/fallida), hash abreviado y enlace directa al explorador correspondiente.

## 5. SEGURIDAD

- **Revocación de permisos:** el cierre de sesión usa `wallet_revokePermissions` en lugar de solo limpiar el estado local, garantizando la re-autorización nativa de Pali.
- **Principio de menor exposición:** la dApp nunca solicita firmar mensajes ni transacciones sin acción explícita del usuario; todas las operaciones sensibles pasan por popups de la wallet.
- **Validación de entradas:** direcciones con checksum y montos parseados antes de llegar a la wallet; saldo verificado para evitar fallos de funds.
- **Manejo de errores de provider:** clasificación tolerante a formatos (rechazo 4001, cadena faltante 4902, solicitud pendiente -32002) con mensajes claros y sin cambiar estado si la operación no se completó.
- **Sesión:** la autenticación Google (Firebase) se mantiene separada de la capa Web3; sin sesión de Google no hay wallet.

## 6. PRUEBAS REALIZADAS

| Caso | Resultado |
|---|---|
| Cerrar sesión → confirmar → reconectar wallet | Pali vuelve a pedir permiso. ✅ |
| Cerrar sesión → cancelar el diálogo | La sesión y la wallet permanecen conectadas. ✅ |
| Cambiar entre Sepolia → Amoy → BNB Testnet → zkSYS | Popup de switch, verificación de chainId y UI sincronizada. ✅ |
| Agregar una red no registrada en la wallet (p. ej. Hoodi) | Flujo 4902 → add → switch → verificación. ✅ |
| Enviar transacción en la red conectada | Hash real, estado pendiente→confirmada, balance actualizado, enlace al explorador. ✅ |
| Rechazar transacción en la wallet | Estado `rejected`, sin alterar el historial. ✅ |
| Filtrar historial por red conectada y alternar a «Todas las redes» | El listado responde al filtro y al cambio de red. ✅ |

*(Anexar capturas de pantalla y el video demostrativo de ≤ 5 minutos en YouTube/Drive.)*

## 7. CONCLUSIONES

1. La revocación de permisos (`wallet_revokePermissions`) es el mecanismo correcto para cumplir el requisito de re-autorización: limpiar solo el estado local no basta, porque el permiso persiste en la wallet.
2. La verificación post-condición del `chainId` tras cada cambio de red elimina la clase completa de bugs de desincronización UI/wallet.
3. Un catálogo declarativo de redes centraliza la configuración y hace trivial agregar nuevas cadenas (una entrada, no código disperso).
4. El filtrado de historial por red es una consecuencia natural de modelar las transferencias con su `chainId`; la misma estructura sirve para agregado y para aislamiento.

## 8. RECOMENDACIONES

1. Incorporar pruebas automatizadas E2E (Playwright) del flujo de conexión/cierre sesión para regresiones.
2. Documentar los RPC públicos utilizados y prever endpoints de respaldo ante rate-limiting.
3. Evaluar certificaciones con contratos en las redes L2 (Base/Arbitrum Sepolia) para reducir costos de gas en pruebas.
4. Extender el historial con paginación por indexador para direcciones con alto volumen.

---
