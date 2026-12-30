import { en } from './locale'
export type Point = { x: number; y: number }
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const TAU = Math.PI * 2
export const pad = (n: number) => String(n).padStart(2, '0')
export function rng(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function sample<T>(list: readonly T[], n: number, random: () => number) {
  const pool = [...list],
    out: T[] = []
  while (pool.length && out.length < n) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0])
  return out
}
export const cn = en
  ? Array.from({ length: 21 }, (_, j) => String(j))
  : [
      '零',
      '一',
      '二',
      '三',
      '四',
      '五',
      '六',
      '七',
      '八',
      '九',
      '十',
      '十一',
      '十二',
      '十三',
      '十四',
      '十五',
      '十六',
      '十七',
      '十八',
      '十九',
      '二十',
    ]
export function briefNumber(n: number) {
  if (en && n >= 10000) {
    const size = n >= 1e9 ? 1e9 : n >= 1e6 ? 1e6 : 1e3
    return Math.floor((n / size) * 10) / 10 + (size === 1e9 ? 'B' : size === 1e6 ? 'M' : 'K')
  }
  if (n < 10000) return String(n)
  const unit = n >= 1e8 ? 1e8 : 1e4
  return Math.floor((n * 10) / unit) / 10 + (unit === 1e8 ? '亿' : '万')
}
