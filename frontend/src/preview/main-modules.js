/**
 * main-modules.js — entrada del preview de MÓDULOS (solo dev).
 * Uso: npx vite --config vite.dash-preview.config.js → /modules.html
 */
import { mount } from 'svelte'
import ModulesPreview from './ModulesPreview.svelte'

const app = mount(ModulesPreview, { target: document.getElementById('app') })
export default app
