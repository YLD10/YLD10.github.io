import { works } from './works'
import { en } from '../common/locale'
import { original, seasons, goods, buildings, chapters, festivals, tales, ports } from './world'

// Both language editions write the v1 journal format. Read it in the player's current language.
const words = new Map<string, string>()
if (en) {
  works.forEach((w) => words.set(w.name, w.english))
  original.goods.forEach((name, i) => words.set(name, goods[i]))
  original.buildings.forEach((b, i) => words.set(b.name, buildings[i].name))
  original.ports.forEach((p, i) => words.set(p.name, ports[i].name))
  original.chapters.forEach((c, i) => words.set(c[0], chapters[i][0]))
  original.festivals.forEach((f, i) => {
    words.set(f.name, festivals[i].name)
    words.set(f.landmark, festivals[i].landmark)
  })
  original.tales.forEach((v, i) =>
    v.choices.forEach((c, j) =>
      words.set(v.title + ' · ' + c[4], tales[i].title + ' · ' + tales[i].choices[j][4]),
    ),
  )
}
const term = (s: string) => words.get(s) ?? s
const cargo = (text: string) =>
  text
    .split('、')
    .map((part) => {
      const [name, n] = part.split(' ×')
      return term(name) + ' ×' + n
    })
    .join(', ')

function details(s: string) {
  let m
  if ((m = /^再访(.+) · (\d+) 阶$/.exec(s))) return `Revisited ${term(m[1])} · Rank ${m[2]}`
  if ((m = /^修成(.+) · (\d+) 阶$/.exec(s))) return `Restored ${term(m[1])} · Rank ${m[2]}`
  if ((m = /^建成(.+)$/.exec(s))) return 'Built ' + term(m[1])
  if ((m = /^(.+)升至 (\d+) 阶$/.exec(s))) return `Upgraded ${term(m[1])} to level ${m[2]}`
  if ((m = /^拆除(.+)$/.exec(s))) return 'Removed ' + term(m[1])
  if ((m = /^(购入|售出|交付)(.+)，[付得] (\d+) 文$/.exec(s))) {
    const verb = m[1] === '购入' ? 'Bought' : m[1] === '售出' ? 'Sold' : 'Delivered'
    return `${verb} ${cargo(m[2])} · ${m[1] === '购入' ? '−' : '+'}${m[3]} coins`
  }
  if ((m = /^启航前往(.+)，载(.+)$/.exec(s))) return `Sailed for ${term(m[1])} · ${cargo(m[2])}`
  if ((m = /^完成「(.+)」，收入 (\d+) 文$/.exec(s))) return `Completed “${term(m[1])}” · +${m[2]} coins`
  if ((m = /^收市 · 钱 ([+-]\d+) 文，声望 \+(\d+)(?:，(.+)归船)?$/.exec(s))) {
    const ports = m[3]?.split('、').map(term).join(', ')
    return `Day’s end · ${m[1]} coins · +${m[2]} renown${ports ? ' · Back from ' + ports : ''}`
  }
  if (s === '疏通水闸，得木料 3、铜钱 35') return 'Cleared the locks · +3 timber · +35 coins'
  if ((m = /^(.+) · 送交 (.+)$/.exec(s))) return `${term(m[1])} · Contributed ${cargo(m[2])}`
  if ((m = /^举办(.+)，获赠(.+)$/.exec(s))) return `Hosted ${term(m[1])} · Earned ${term(m[2])}`
  return term(s)
}
export function ledgerLine(raw: string) {
  if (!en) return raw
  if (raw === '春汀行会重新开张，旧铺留有 265 文') return 'Chunting Guildhall reopened with 265 coins.'
  const line = /^(\d+) 年 · ([春夏秋冬]) (\d+) 日　(.+)$/.exec(raw)
  if (!line) return raw
  return `Y${line[1]} · ${seasons[original.seasons.indexOf(line[2])]} ${line[3]} — ${details(line[4])}`
}
