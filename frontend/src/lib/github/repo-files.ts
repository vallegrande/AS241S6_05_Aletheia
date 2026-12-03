/**
 * repo-files.ts — convertir el contenido de un archivo de GitHub en un `File`
 * que se pueda adjuntar a una evidencia como si se hubiera elegido del disco.
 *
 * El backend devuelve base64 (la API de GitHub entrega así el contenido);
 * aquí se reconstruye el binario y se le pone un MIME razonable según la
 * extensión, para que la descarga posterior del adjunto abra bien.
 */

const MIME_BY_EXT: Record<string, string> = {
  md: 'text/markdown',
  txt: 'text/plain',
  json: 'application/json',
  js: 'text/javascript',
  mjs: 'text/javascript',
  ts: 'text/plain',
  jsx: 'text/plain',
  tsx: 'text/plain',
  svelte: 'text/plain',
  html: 'text/html',
  css: 'text/css',
  py: 'text/x-python',
  java: 'text/x-java-source',
  kt: 'text/plain',
  go: 'text/plain',
  rs: 'text/plain',
  rb: 'text/plain',
  php: 'text/plain',
  c: 'text/plain',
  cpp: 'text/plain',
  cs: 'text/plain',
  sql: 'application/sql',
  yml: 'text/yaml',
  yaml: 'text/yaml',
  toml: 'text/plain',
  xml: 'text/xml',
  csv: 'text/csv',
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  zip: 'application/zip',
  ipynb: 'application/json',
}

export function fileMime(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  return MIME_BY_EXT[ext] ?? 'application/octet-stream'
}

/** base64 → File, con el nombre y el MIME del archivo original. */
export function base64ToFile(b64: string, name: string): File {
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new File([bytes], name, { type: fileMime(name) })
}

export const humanSize = (n: number): string =>
  n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`

/** Carpeta de una ruta (`src/util/x.ts` → `src/util/`). */
export const dirOf = (p: string): string => {
  const i = p.lastIndexOf('/')
  return i === -1 ? '' : p.slice(0, i + 1)
}

/** Límites que aplica el backend a los adjuntos de una evidencia. */
export const MAX_FILES = 20
export const MAX_TOTAL = 40 * 1024 * 1024
