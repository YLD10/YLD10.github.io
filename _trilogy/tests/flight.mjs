import { engine } from './engine.mjs'
import { pathToFileURL } from 'node:url'
export const e = await engine('nova')
const { FlightSim, create, select, isBoss } = e
export function pilot(sim, style = 1) {
  const b = sim.b,
    p = b.player
  const boss = b.enemies.find(isBoss)
  const rescues = b.loot.filter((v) => v.kind === 2)
  const useful = b.loot.filter((v) => v.kind === 1 && v.y > 150 && v.y < p.y + 88)
  const targets = b.enemies.filter((v) => v.y > 0 && v.y < p.y - 55)
  const closest = targets.sort(
    (a, c) => Math.abs(a.x - p.x) - a.y * 0.52 - Math.abs(c.x - p.x) + c.y * 0.52,
  )[0]
  const track = boss || closest
  let x = track ? track.x + (boss ? 0 : 15 * Math.sign(310 - track.x)) : 310
  let y = 734
  if (useful.length && Math.abs(useful[0].x - p.x) < 182) x = useful[0].x
  const rescue = rescues.find((v) => v.y > 484 && v.y < p.y + 44)
  if (rescue && (!boss || Math.abs(rescue.x - p.x) < 85)) x = rescue.x
  if (p.energy === 100 && (boss || targets.length > 4 || p.hp <= 2)) sim.power()
  const near = b.bullets.filter((v) => v.vy > 0 && v.y > p.y - 165 && v.y < p.y)
  const beam = b.rays.filter((r) => r.age > r.duration - 0.56)
  if (style) {
    const dangers = near.filter((v) => Math.abs(v.x + (v.vx * (p.y - v.y)) / v.vy - p.x) < 45)
    if ((dangers.length >= 2 || beam.some((v) => Math.abs(p.x - v.x) < v.width * 0.65)) && p.inv < 0.25)
      sim.jump()
    if (p.phase <= 0 && p.inv <= 0) {
      for (const v of dangers) {
        const approach = v.x + (v.vx * (p.y - v.y)) / v.vy
        if (v.y > p.y - 115) x = approach + ((p.x > approach && p.x < 535) || p.x < 87 ? 55 : -55)
      }
      for (const v of beam)
        if (Math.abs(v.x - x) < v.width * 0.8 + 26) x = v.x + (v.x > 310 ? -1 : 1) * (v.width * 0.75 + 63)
      for (const v of b.enemies)
        if (v.y > p.y - 100 && v.y < p.y + 12 && Math.abs(v.x - p.x) < 64) x = v.x + (v.x > 310 ? -1 : 1) * 89
    }
  }
  return { x: 0, y: 0, precise: false, target: { x, y } }
}
export function play(stage, mode, hull, seed = 462, startLab, style = 1) {
  const n = Math.min(4, Math.floor((stage + 1) / 3))
  const b = create(stage, mode, hull, startLab || [n, n, n, 1, 1, n], seed)
  const sim = new FlightSim(b)
  let input = e.idle(),
    peak = 0
  for (let tick = 0; tick < 60 * 180; tick++) {
    if (b.phase === 'pick') {
      const mod = [5, 4, 1, 2, 0, 9, 8, 6, 3, 7, 13, 12, 10, 11].find((v) => b.cards.includes(v))
      select(b, mod)
    }
    if (b.phase === 'victory' || b.phase === 'crash') break
    if (tick % 8 === 0 && style !== -1) input = pilot(sim, style)
    sim.tick(1 / 60, input)
    peak = Math.max(peak, b.bullets.length)
  }
  return { b, peak }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (let j = 0; j < 12; j++) {
    const styles = [-1, 0, 1].map((style) => play(j, 0, 0, 462, undefined, style))
    const max = [0, 1, 2].map((h) => play(j, 1, h, 1845, [4, 4, 4, 4, 4, 4]))
    const desc = ({ b, peak }) =>
      [e.stars(b), b.player.hp, Math.round(b.clock), peak, b.kills, b.grazes, b.rescued, b.taken].join('/')
    console.log(j, styles.map(desc).join(' '), 'hard', max.map(desc).join(' '))
  }
}
