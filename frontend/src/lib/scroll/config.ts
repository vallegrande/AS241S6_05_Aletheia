/**
 * config.ts — Controles del recorrido "Taller en profundidad".
 *
 * TODO lo ajustable del scroll vive aquí: si algo se siente rápido, lento
 * o exagerado, se cambia en esta tabla y no en el código de las escenas.
 * Distancias en px · tiempos en segundos · el resto son factores sin unidad.
 */
export const ATLAS = {
  /**
   * Puerta del modo completo (parallax con scrub suave + Lenis + WebGL rico).
   * En pantallas menores los efectos se degradan, no desaparecen:
   * ver `mobileFactor` más abajo.
   */
  desktopQuery: '(min-width: 901px) and (min-height: 620px) and (hover: hover) and (pointer: fine)',

  /* ── Desplazamiento suave (Lenis) ── */
  smoothDuration: 0.9, // duración del muelle de la rueda
  wheelMultiplier: 0.9, // intensidad de la rueda

  /* ── Parallax multicapa ──
     Recorrido TOTAL (px) de cada plano mientras su escena cruza el viewport.
     Regla de profundidad: back < mid < front. El plano "front" viaja MÁS
     rápido que el papel (queda más cerca del lector). */
  scrub: 0.55, // seguimiento del parallax en escritorio (seg); menor = más pegado
  scrubMobile: true, // en móvil, scrub sin retardo (scroll nativo, cero lag)
  backgroundTravel: 60,
  middleTravel: 110,
  foregroundTravel: 170,
  /** Factor aplicado a los tres recorridos fuera del modo escritorio. */
  mobileFactor: 0.45,
  /** Inclinación máxima (grados) de la deriva lateral de los papeles (escena 01). */
  paperDrift: 70,

  /* ── Flotación continua (data-float) ──
     Las ilustraciones "respiran" aunque no haya scroll: rotación y subida
     lentas, en loop, baratas (transform). Se pausan con motion=off. */
  floatDuration: 5.2, // segundos por ciclo de flotación
  floatRotate: 1.6, // grados de vaivén
  floatRise: 9, // px de subida
  floatStagger: 0.35, // desfase entre ilustraciones (multiplica su índice)

  /* ── Reveals de texto ── */
  revealDuration: 0.8,
  wordStagger: 0.06,
  blockDuration: 0.7, // bloques [data-reveal] (fade + subida corta)
  blockRise: 26, // px que sube un bloque al revelarse
  ease: 'power2.out',

  /* ── Hilo continuo entre capítulos ── */
  threadInset: 'clamp(40px, 7vw, 150px)', // distancia de la orilla al borde
  threadOpacity: 0.4,
  threadWidth: 1.6, // px del trazo

  /* ── Atmósfera WebGL (polvo del taller) ── */
  pixelRatio: 1.5, // tope de resolución en escritorio
  particleCount: 320, // escritorio
  particleCountMobile: 130, // móvil (versión simplificada elegida)
  dustSize: 2.2, // px base de una mota
  dustSpeed: 0.12, // deriva vertical base (unidades de escena/seg)
  /** Cuánto "empuja" la velocidad de scroll a las motas (efecto profundidad). */
  scrollPush: 2.4,
  /** Segundos que la capa sigue renderizando después de parar el scroll. */
  idleWindow: 2.5,
}
