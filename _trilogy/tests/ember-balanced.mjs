import { play } from './defence.mjs'
import { writeFileSync } from 'node:fs'
const results = []
for (let stage = 0; stage < 16; stage++) {
  for (let mode = 0; mode <= 1; mode++) {
    const row = []
    for (const seed of [420794, 108123, 277185, 6784]) {
      const a = []
      for (const strategy of [0, 1, 2, 3, 4, 5]) {
        const { stars } = play(stage, mode, seed, strategy)
        a.push(stars)
      }
      row.push(a)
    }
    console.log(
      stage,
      mode,
      row.map((a) => a.join('')).join(' '),
      'wins',
      row.flat().filter(Boolean).length,
      'best',
      row.map((a) => Math.max(...a)).join(''),
    )
    results.push({ stage, mode, row })
  }
}
writeFileSync('../../production/logs/ember-matrix.json', JSON.stringify(results))
