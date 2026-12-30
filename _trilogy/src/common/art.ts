import { pictureBytes } from './pictures'
import { type Point, TAU } from './math'
export type Pen = CanvasRenderingContext2D
export type Atlas = { image: HTMLImageElement; frames: number[][] }
const sources = new Map<string, Promise<HTMLImageElement>>()
const localUrls = new Map<string, string>()
// Leave connections available for the page, music and user input.
const waiting: (() => void)[] = []
let active = 0
async function fetchTexture(file: string) {
  if (active >= 3) await new Promise<void>((resolve) => waiting.push(resolve))
  else active++
  try {
    return await pictureBytes(file, !!navigator.serviceWorker?.controller)
  } finally {
    const next = waiting.shift()
    if (next) next()
    else active--
  }
}
async function loadImage(file: string) {
  const image = new Image()
  const local = location.protocol === 'file:'
  const url = local ? file : URL.createObjectURL(await fetchTexture(file))
  image.src = url
  try {
    await image.decode()
  } catch (error) {
    if (!local) URL.revokeObjectURL(url)
    throw error
  }
  const name = file.replace(/^first-/, '')
  if (file === name || !localUrls.has(name)) localUrls.set(name, url)
  return image
}
export function bitmap(file: string) {
  if (!sources.has(file)) {
    sources.set(
      file,
      loadImage(file).catch((error) => {
        sources.delete(file)
        throw error
      }),
    )
  }
  const result = sources.get(file)!
  const progress = document.querySelector<HTMLProgressElement>('.loading progress')
  if (!progress) return result
  progress.max = Number(progress.dataset.total || 0) + 1
  progress.dataset.total = String(progress.max)
  return result.then((image) => {
    progress.value++
    return image
  })
}
// Reuse the decoded picture even when a worker takes control mid-load.
export async function panelArt(name: string) {
  const image = await bitmap(name + '.webp')
  const key = name.replace(/^first-/, '')
  document.documentElement.style.setProperty(
    '--art-' + key,
    `url("${localUrls.get(key + '.webp') ?? image.src}")`,
  )
}
export async function sheet(name: string, frames: number[][]): Promise<Atlas> {
  return { image: await bitmap(name + '.webp'), frames }
}
export function draw(c: Pen, a: Atlas, id: number, x: number, y: number, w: number, h = w, anchor = 0.5) {
  const [u, v, sw, sh] = a.frames[id],
    k = Math.min(w / sw, h / sh),
    sx = a.image.naturalWidth / a.frames[0][4],
    sy = a.image.naturalHeight / a.frames[0][5]
  c.drawImage(
    a.image,
    u * sx,
    v * sy,
    sw * sx,
    sh * sy,
    x - (sw * k) / 2,
    y - sh * k * anchor,
    sw * k,
    sh * k,
  )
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
  return `<span class="sprite" aria-hidden="true"><img src="${localUrls.get(name + '.webp') ?? name + '.webp'}" draggable="false" style="clip-path:inset(${(100 * y) / height}% ${(100 * (width - x - w)) / width}% ${(100 * (height - y - h)) / height}% ${(100 * x) / width}%);width:${(100 * width) / max}%;height:${(100 * height) / max}%;left:${(((max - w) * 0.5 - x) * 100) / max}%;top:${(((max - h) * 0.5 - y) * 100) / max}%"></span>`
}
