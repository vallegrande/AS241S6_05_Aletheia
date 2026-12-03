// Smoke test del rediseño de scroll "Taller en profundidad" (Aletheia).
// Node + playwright-core contra el dev server ya levantado en :5176.
// Verifica: consola limpia, atmósfera WebGL, hilo SVG, parallax, SplitText,
// float GSAP, y móvil con canvas simplificado + sin overflow horizontal.
const { chromium } = require('playwright-core')

const URL = 'http://127.0.0.1:5176/'
const exe = process.env.LOCALAPPDATA + '\\ms-playwright\\chromium-1243\\chrome-win64\\chrome.exe'

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: exe,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  })
  const errors = []

  // ---------- DESKTOP ----------
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
  page.on('pageerror', (e) => errors.push('uncaught: ' + e.message))

  await page.goto(URL, { waitUntil: 'networkidle' })

  // 1 · Sin errores de consola (favicon aparte)
  const realErrors = () => errors.filter((e) => !e.toLowerCase().includes('favicon'))
  if (realErrors().length) throw new Error('errores de consola: ' + realErrors().slice(0, 5).join(' | '))

  // 2 · Atmósfera WebGL montada (lazy import → esperar a que aparezca)
  await page.waitForSelector('canvas.atmosphere-canvas', { state: 'attached', timeout: 10000 })

  // 3 · Hilo SVG presente en las escenas
  const threads = await page.locator('.thread-svg').count()
  if (threads < 8) throw new Error('hilos SVG: ' + threads + ' (esperado >= 8)')

  // 4 · Parallax: data-depth con transform tras scrollear
  await page.mouse.wheel(0, 1200)
  await page.waitForTimeout(900)
  const transform = await page.evaluate(() => getComputedStyle(document.querySelector('[data-depth]')).transform)
  if (transform === 'none' || !transform) throw new Error('parallax inactivo (transform: none)')

  // 5 · SplitText envolviendo palabras
  const words = await page.evaluate(() => {
    const el = document.querySelector('[data-split]')
    return el ? el.querySelectorAll('.word, span').length : 0
  })
  if (words < 3) throw new Error('SplitText no envolvió palabras: ' + words)

  // 6 · Flotación continua en marcha
  const floatT = await page.evaluate(() => getComputedStyle(document.querySelector('[data-float]')).transform)
  if (floatT === 'none') throw new Error('data-float sin transform (GSAP float inactivo)')

  // 7 · Scroll total sin errores nuevos
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(1200)
  if (realErrors().length) throw new Error('errores tras scroll total: ' + realErrors().slice(0, 5).join(' | '))

  // 8 · Sin scroll horizontal real en desktop (los adornos recortados no cuentan)
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement
    return doc.scrollWidth > doc.clientWidth + 1
      ? ['scrollWidth=' + doc.scrollWidth + ' clientWidth=' + doc.clientWidth]
      : []
  })
  if (overflow.length) throw new Error('overflow horizontal desktop: ' + overflow.join(', '))

  await page.screenshot({ path: 'docs/scroll-preview/desktop-redesign.png' })
  await ctx.close()

  // ---------- MOBILE (versión simplificada WebGL) ----------
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const mpage = await mctx.newPage()
  const merrors = []
  mpage.on('console', (m) => { if (m.type() === 'error') merrors.push('console: ' + m.text()) })
  mpage.on('pageerror', (e) => merrors.push('uncaught: ' + e.message))

  await mpage.goto(URL, { waitUntil: 'networkidle' })
  await mpage.waitForSelector('canvas.atmosphere-canvas', { state: 'attached', timeout: 10000 })

  await mpage.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2))
  await mpage.waitForTimeout(800)
  const moverflow = await mpage.evaluate(() => {
    const doc = document.documentElement
    return doc.scrollWidth > doc.clientWidth + 1
      ? ['scrollWidth=' + doc.scrollWidth + ' clientWidth=' + doc.clientWidth]
      : []
  })
  if (moverflow.length) throw new Error('overflow horizontal móvil: ' + moverflow.join(', '))
  if (merrors.length) throw new Error('errores móvil: ' + merrors.slice(0, 5).join(' | '))

  await mpage.screenshot({ path: 'docs/scroll-preview/mobile-redesign.png' })
  await mctx.close()
  await browser.close()

  console.log('OK · smoke test: consola limpia, atmósfera activa (desktop+mobile), hilo dibujándose, parallax/float/SplitText en marcha, sin overflow.')
}

main().catch((err) => { console.error('FALLO:', err.message); process.exit(1) })
