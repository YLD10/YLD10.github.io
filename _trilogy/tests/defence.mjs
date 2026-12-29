import { engine } from './engine.mjs'
import { pathToFileURL } from 'node:url'
export const e = await engine('ember')
export function play(stage, mode = 0, seed = 41425, strategy = 0, useMagic = true, full = false) {
  const talents = full ? [5, 5, 5, 5, 5, 5] : [0, 0, 0, 0, 0, 0]
  let stars = stage * (mode === 1 ? 4 : 2) + (mode === 1 ? 26 : 0)
  for (const n of [
    0, 1, 5, 0, 1, 4, 5, 2, 0, 1, 3, 5, 0, 1, 4, 5, 2, 0, 3, 1, 5, 2, 4, 3, 2, 4, 3, 2, 3, 4,
  ]) {
    if (talents[n] < 5 && stars > talents[n]) {
      stars -= talents[n] + 1
      talents[n]++
    }
  }
  const b = e.create(stage, mode, talents, seed)
  const sim = new e.BattleSim(b)
  const strategyList = [
    [0, 1, 2, 4, 0, 3, 5, 4, 1, 2, 0],
    [1, 0, 0, 0, 4, 3, 1, 5, 2, 0, 0],
    [4, 2, 4, 0, 1, 0, 4, 3, 4, 2, 5],
    Array(11).fill(0),
    Array(11).fill(1),
    [0, 1, 4, 2, 0, 4, 0, 1, 2, 5, 3],
  ][strategy]
  let report = []
  while (b.phase !== 'win' && b.phase !== 'loss' && b.wave <= 45) {
    if (b.phase === 'choose')
      e.choose(
        b,
        [6, 0, 2, 8, 1, 11, 5, 9, 4, 10, 3, 7].find((n) => b.draft.includes(n)),
      )
    const max = Math.min(sim.field.slots.length, 4 + Math.floor(b.wave * 0.84))
    if (b.phase !== 'plan') throw Error('Unexpected phase ' + b.phase)
    let guard = 0
    while (b.gold >= 62 && guard++ < 24) {
      const s = b.towers.length,
        under = b.towers.find((t) => t.rank < 2)
      const next = under || b.towers.find((t) => t.rank === 2)
      if (s < max && e.build(b, s, strategyList[s])) continue
      if (next && e.upgrade(b, next, next.rank === 2 ? [2, 1, 1, 2, 1, 1][next.kind] : 0)) continue
      if (s < sim.field.slots.length && e.build(b, s, strategyList[s])) continue
      break
    }
    const gold = b.gold,
      k = b.kills
    if (!e.start(b)) throw Error('Unable to start')
    let n = 0
    while (b.phase === 'fight' && n++ < 5400) {
      if (useMagic && n % 12 === 0) {
        const units = b.units.filter((m) => m.x > 60)
        if (units.length >= 3 || units.some((m) => m.kind >= 8)) {
          const target = units.find((m) => m.kind >= 8) || units[Math.floor(units.length * 0.42)]
          if (!b.spells[0]) sim.cast(0, target)
          else if (!b.spells[1] && units.length >= 5) sim.cast(1, target)
        }
      }
      sim.tick(1 / 30)
    }
    if (n >= 5400) throw Error('Stalled')
    report.push(`${b.life}hp/${b.kills - k}/${gold}g/${Math.round(n / 30)}s`)
  }
  return { b, report, stars: e.score(b) }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (let stage = 0; stage < 16; stage++) {
    let results = [0, 1, 2, 3, 4, 5].map((s) => play(stage, 0, 5228, s, s !== 3))
    console.log(
      stage,
      '|',
      results.map((r) => r.stars || 'L' + r.b.wave).join(' '),
      '| hard',
      play(stage, 1, 5228, 2).stars,
      '|',
      results[0].report.join(' '),
    )
  }
}
