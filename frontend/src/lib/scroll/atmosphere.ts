/**
 * atmosphere.ts — Capa WebGL global: el "polvo del taller".
 *
 * Un canvas FIJO detrás de todo el contenido (position: fixed, z-index
 * bajo, pointer-events none) con motas que flotan lentamente y reaccionan
 * a la velocidad del scroll: al desplazarte, el polvo se estira hacia
 * atrás como si pasaras caminando por el taller.
 *
 * Presupuesto de rendimiento:
 *  · Se monta SOLO en la landing y bajo demanda (import dinámico de three).
 *  · Un solo draw call (THREE.Points con un BufferGeometry estático);
 *    el movimiento se resuelve en el vertex shader — sin tocar buffers.
 *  · Render bajo demanda: solo cuando el scroll/resize mueve la cámara
 *    o durante `idleWindow` segundos tras la última actividad. Con la
 *    pestaña oculta, no renderiza nunca.
 *  · En móvil usa la mitad de motas y pixelRatio 1 (elegido por el
 *    usuario: "WebGL simplificado en móvil"), sin resize caro.
 *  · Si WebGL no está disponible o el contexto se pierde, desaparece
 *    en silencio: la página sigue siendo 100 % legible sin él.
 */
import * as THREE from 'three'
import { ATLAS } from './config'

/** Crea la capa. Devuelve null si WebGL no está disponible. */
export function createAtmosphere(mobile: boolean) {
  try {
    // Sin WebGL el resto de la página sigue funcionando igual.
    const probe = document.createElement('canvas')
    if (!(probe.getContext('webgl') || probe.getContext('experimental-webgl'))) return null
  } catch {
    return null
  }

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: false,
    powerPreference: 'low-power',
    depth: false,
  })
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.setAttribute('aria-hidden', 'true')
  renderer.domElement.className = 'atmosphere-canvas'

  const scene = new THREE.Scene()
  // Cámara ortográfica: el polvo vive en "coordenadas de pantalla",
  // así el efecto es idéntico en cualquier aspect ratio.
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10)
  camera.position.z = 1

  /* ── Geometría: una mota = un vértice con atributos fijos ── */
  const isMobile = Boolean(mobile)
  const count = isMobile ? ATLAS.particleCountMobile : ATLAS.particleCount
  const rand = mulberry32(20261031) // semilla fija: el polvo es siempre el mismo
  const seeds = new Float32Array(count * 4)
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    // x, y en el cuadrado [-1..1]; z = capa de profundidad 0..1
    positions[i * 3] = rand() * 2 - 1
    positions[i * 3 + 1] = rand() * 2 - 1
    positions[i * 3 + 2] = 0
    // semillas: tamaño, fase de flotación, velocidad de deriva, capa de scroll
    seeds[i * 4] = 0.55 + rand() * 0.9 // tamaño relativo
    seeds[i * 4 + 1] = rand() * Math.PI * 2 // fase
    seeds[i * 4 + 2] = 0.5 + rand() * 0.9 // velocidad propia
    seeds[i * 4 + 3] = rand() // capa de reacción al scroll
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uScrollVel: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobile ? 1 : ATLAS.pixelRatio) },
      uSize: { value: ATLAS.dustSize * (isMobile ? 0.85 : 1) },
      uTint: { value: new THREE.Color('#8b5cf6') },
      uTint2: { value: new THREE.Color('#f59e0b') },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform float uTime;
      uniform float uScrollVel;
      uniform float uPixelRatio;
      uniform float uSize;
      varying float vLayer;
      varying float vMix;

      void main() {
        // Deriva individual: cada mota flota con su propia fase y velocidad.
        float drift = sin(uTime * 0.28 * aSeed.z + aSeed.y) * 0.035;
        float rise  = fract(uTime * 0.014 * aSeed.z + aSeed.y * 0.159);
        // La velocidad de scroll estira el polvo VERTICALMENTE (profundidad):
        // cada capa reacciona distinto → parallax dentro del propio polvo.
        vec3 p = position;
        p.y = fract(p.y * 0.5 + 0.5 + rise * 0.5 + drift) * 2.0 - 1.0;
        p.y += uScrollVel * (0.12 + aSeed.w * 0.3);
        p.x += cos(uTime * 0.2 * aSeed.z + aSeed.y) * 0.02;
        vLayer = aSeed.w;
        vMix = aSeed.z - 0.5;

        vec4 mv = vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * aSeed.x * uPixelRatio * (1.0 + uScrollVel * 0.6 * aSeed.w);
      }
    `,
    fragmentShader: /* glsl */ `
      precision mediump float;
      uniform vec3 uTint;
      uniform vec3 uTint2;
      varying float vLayer;
      varying float vMix;

      void main() {
        // Motas suaves: disco con borde difuminado, nada cuadrado.
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        float alpha = smoothstep(0.5, 0.08, d);
        // Violeta para las motas cercanas, ámbar tenue para las lejanas.
        vec3 col = mix(uTint, uTint2, clamp(vMix, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha * 0.34);
      }
    `,
  })

  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)

  /* ── Bucle a demanda ──
     No hay rAF perpetuo: se renderiza mientras haya "energía" (scroll
     reciente o tiempo de flotación pendiente) y se apaga en reposo. */
  let frame = 0
  let last = 0
  let lastRender = 0
  let idleUntil = 0
  let running = false
  let disposed = false
  let vel = 0 // velocidad de scroll suavizada (unidades de escena)

  function paint(now: number) {
    frame = 0
    if (disposed) return
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016
    last = now
    // Muelle: la velocidad decae hacia 0 cuando dejas de scrollear.
    vel *= Math.pow(0.0018, dt) // decaimiento exponencial ~1.8s
    material.uniforms.uScrollVel.value = vel
    material.uniforms.uTime.value += dt

    const active = performance.now() < idleUntil || Math.abs(vel) > 0.002
    if (active) {
      frame = requestAnimationFrame(paint)
    } else {
      running = false
      last = 0
    }

    /* En un teléfono el polvo se dibuja como mucho a ~30 fps: a tamaño de
       mota de 2px el ojo no distingue 60, y el fragment shader deja de
       competir con el compositor del scroll en cada frame. */
    if (isMobile && now - lastRender < 30) return
    lastRender = now
    renderer.render(scene, camera)
  }

  function wake(extraMs = 0) {
    if (disposed) return
    idleUntil = Math.max(idleUntil, performance.now() + ATLAS.idleWindow * 1000 + extraMs)
    if (!running && !document.hidden) {
      running = true
      last = 0
      frame = requestAnimationFrame(paint)
    }
  }

  /* ── Eventos ── */
  const onScroll = () => {
    // Lenis reporta delta por frame; aprox 1px ≈ 0.006 unidades de escena.
    // Se acumula y lo consume el muelle en paint().
    vel = THREE.MathUtils.clamp(vel + (window.scrollY - lastY) * 0.006 * ATLAS.scrollPush, -3, 3)
    lastY = window.scrollY
    wake()
  }
  let lastY = window.scrollY
  const onResize = () => {
    size()
    wake(400)
  }
  const onVisibility = () => {
    if (document.hidden) {
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      running = false
      last = 0
    } else {
      wake()
    }
  }

  function size() {
    const w = window.innerWidth
    const h = window.innerHeight
    renderer.setPixelRatio(material.uniforms.uPixelRatio.value)
    renderer.setSize(w, h)
    // El cuadrado [-1..1] se estira a pantalla: aspecto correcto vía viewport.
    camera.left = -1
    camera.right = 1
    camera.top = 1
    camera.bottom = -1
    camera.updateProjectionMatrix()
  }
  size()
  // Montar el canvas detrás de todo el contenido (los estilos viven en atlas.css).
  document.body.appendChild(renderer.domElement)
  window.addEventListener('resize', onResize, { passive: true })
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('visibilitychange', onVisibility)

  /* Primera aparición: una wake larga para que el polvo "entre en escena". */
  wake(1600)

  return {
    /** Pausa total (motion=off / reduced): congela y detiene el bucle. */
    pause() {
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      running = false
      last = 0
    },
    wake,
    destroy() {
      disposed = true
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVisibility)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}

/** PRNG determinista (mulberry32): el polvo no "cambia" entre recargas. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
