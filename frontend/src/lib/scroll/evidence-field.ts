import * as THREE from 'three'
import { ATLAS } from './config'

/** Partículas de evidencia: render a demanda, sin bucle cuando el scroll se detiene. */
export function createEvidenceField(host: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, ATLAS.pixelRatio))
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.setAttribute('aria-hidden', 'true')
  host.append(renderer.domElement)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 30)
  camera.position.z = 7
  const group = new THREE.Group()
  scene.add(group)
  const points = new Float32Array(ATLAS.particleCount * 3)
  for (let i = 0; i < ATLAS.particleCount; i++) {
    const angle = i * 2.39996
    const radius = 1.25 + (i % 13) / 13
    points[i * 3] = Math.cos(angle) * radius
    points[i * 3 + 1] = Math.sin(angle) * radius
    points[i * 3 + 2] = Math.sin(i * .6) * .8
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(points, 3))
  const material = new THREE.PointsMaterial({ color: 0x7c3aed, size: .037, transparent: true, opacity: .55 })
  group.add(new THREE.Points(geometry, material))
  const ringGeometry = new THREE.TorusGeometry(1.8, .006, 3, 96)
  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: .2 })
  const ring = new THREE.Mesh(ringGeometry, ringMaterial)
  ring.rotation.x = .65
  group.add(ring)
  let visible = false
  let disposed = false
  let frame = 0
  const render = () => {
    if (disposed || !visible || document.hidden || frame) return
    frame = requestAnimationFrame(() => { frame = 0; if (!disposed && visible && !document.hidden) renderer.render(scene, camera) })
  }
  const resize = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect
    if (!width || !height) return
    renderer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    render()
  })
  resize.observe(host)
  const visibility = () => render()
  document.addEventListener('visibilitychange', visibility)
  // Una pérdida de contexto vuelve al adorno CSS sin romper la página.
  const lost = (event: Event) => { event.preventDefault(); visible = false; renderer.domElement.style.opacity = '0' }
  renderer.domElement.addEventListener('webglcontextlost', lost)
  return {
    visible(value: boolean) { visible = value; if (!value) { cancelAnimationFrame(frame); frame = 0 } else render() },
    progress(value: number) { group.rotation.y = value * .8; group.rotation.z = value * .3; render() },
    destroy() {
      disposed = true
      cancelAnimationFrame(frame)
      resize.disconnect()
      document.removeEventListener('visibilitychange', visibility)
      renderer.domElement.removeEventListener('webglcontextlost', lost)
      geometry.dispose(); material.dispose(); ringGeometry.dispose(); ringMaterial.dispose()
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    },
  }
}
