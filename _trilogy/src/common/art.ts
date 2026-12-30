import { type Point, TAU } from './math'
export type Pen = CanvasRenderingContext2D
export type Atlas = { image: HTMLImageElement; frames: number[][] }
const sources = new Map<string, Promise<HTMLImageElement>>()
export function bitmap(url: string) {
  if (!sources.has(url)) {
    const image = new Image()
    image.src = url
    const result = image.decode().then(
      () => image,
      (err) => {
        sources.delete(url)
        throw err
      },
    )
    sources.set(url, result)
  }
  return sources.get(url)!
}
// CSS can request a decoded image again when a service worker takes control mid-load.
// Keep one local URL for each panel background for the lifetime of the document.
const backgrounds = new Map<string, Promise<void>>()
export function panelArt(name: string) {
  const file = name + '.webp'
  if (location.protocol === 'file:') return bitmap(file)
  if (!backgrounds.has(name)) {
    backgrounds.set(
      name,
      loadPanel(name, file).catch((error) => {
        backgrounds.delete(name)
        throw error
      }),
    )
  }
  return backgrounds.get(name)!
}
async function loadPanel(name: string, file: string) {
  let blob: Blob
  try {
    const response = await fetch(file)
    if (!response.ok) throw new DOMException(file + ' HTTP ' + response.status, 'EncodingError')
    blob = await response.blob()
  } catch (error) {
    if (!(error instanceof TypeError)) throw error
    throw new DOMException(file + ': ' + error.message, 'EncodingError')
  }
  const url = URL.createObjectURL(blob)
  try {
    await bitmap(url)
    document.documentElement.style.setProperty('--art-' + name, `url("${url}")`)
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
}
export async function sheet(name: string, frames: number[][]): Promise<Atlas> {
  return { image: await bitmap(name + '.webp'), frames }
}
export function draw(c: Pen, a: Atlas, id: number, x: number, y: number, w: number, h = w, anchor = 0.5) {
  const [u, v, sw, sh] = a.frames[id],
    k = Math.min(w / sw, h / sh)
  c.drawImage(a.image, u, v, sw, sh, x - (sw * k) / 2, y - sh * k * anchor, sw * k, sh * k)
}
export function crop(c: Pen, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height),
    dw = img.width * s,
    dh = img.height * s
  c.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
}
export function ellipse(c: Pen, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, TAU)
  c.fill()
}
export function glow(c: Pen, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
export function path(c: Pen, points: Point[]) {
  c.beginPath()
  for (const p of points) c.lineTo(p.x, p.y)
}
export function resolution(canvas: HTMLCanvasElement, w: number, h: number, max = 2.5) {
  const s = Math.min(max, window.devicePixelRatio || 1)
  canvas.width = Math.round(w * s)
  canvas.height = Math.round(h * s)
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  ctx.imageSmoothingQuality = 'high'
  return ctx
}
export function iconFrame(name: string, frames: number[][], idx: number) {
  const [x, y, w, h] = frames[idx],
    width = frames[0][4],
    height = frames[0][5],
    max = Math.max(w, h)
  return `<span class="sprite" aria-hidden="true"><img src="${name}.webp" draggable="false" style="clip-path:inset(${(100 * y) / height}% ${(100 * (width - x - w)) / width}% ${(100 * (height - y - h)) / height}% ${(100 * x) / width}%);width:${(100 * width) / max}%;height:${(100 * height) / max}%;left:${(((max - w) * 0.5 - x) * 100) / max}%;top:${(((max - h) * 0.5 - y) * 100) / max}%"></span>`
}
