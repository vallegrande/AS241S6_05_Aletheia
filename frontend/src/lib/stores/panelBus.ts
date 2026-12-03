/**
 * panelBus.ts — bus de eventos DOM entre módulos del panel.
 *
 * Un módulo (p. ej. Certificados) puede pedirle al Panel que abra el modal
 * de wallet sin acoplarse a su estado interno: se emite un evento en
 * window y Panel lo atiende.
 *
 * También permite pedir navegación entre módulos ("ir a Certificados") y
 * abrir el formulario de evidencia desde el dashboard. La petición queda
 * pendiente hasta que Evidencias monta, para no perder el evento.
 */

export const OPEN_WALLET_MODAL = 'aletheia:open-wallet'
export const OPEN_PROFILE_MODAL = 'aletheia:open-profile'
export const OPEN_EVIDENCE_FORM = 'aletheia:open-evidence-form'
export const OPEN_ONBOARDING = 'aletheia:open-onboarding'
export const OPEN_MODULE = 'aletheia:open-module'

let pendingEvidenceForm = false

export function requestOpenWalletModal() {
  window.dispatchEvent(new CustomEvent(OPEN_WALLET_MODAL))
}

export function requestOpenProfileModal() {
  window.dispatchEvent(new CustomEvent(OPEN_PROFILE_MODAL))
}

export function requestOpenEvidenceForm() {
  pendingEvidenceForm = true
  window.dispatchEvent(new CustomEvent(OPEN_EVIDENCE_FORM))
}

/** Evidencias lo llama al montar: true si alguien pidió el formulario antes. */
export function consumeEvidenceFormRequest() {
  const pending = pendingEvidenceForm
  pendingEvidenceForm = false
  return pending
}

export function requestOpenOnboarding() {
  window.dispatchEvent(new CustomEvent(OPEN_ONBOARDING))
}

/** Navega a un módulo del panel por su id (dashboard, evidencias, …). */
export function requestOpenModule(id: string) {
  window.dispatchEvent(new CustomEvent(OPEN_MODULE, { detail: id }))
}
