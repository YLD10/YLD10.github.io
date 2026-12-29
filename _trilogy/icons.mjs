import sharp from 'sharp'
import { writeFileSync, mkdirSync } from 'node:fs'
const art = {
  ember: {
    background: ['#184143', '#091d28'],
    colors: ['#fff4b8', '#e29538', '#fa5926', '#a71d1e'],
    body: `<path fill="url(#accent)" d="M74 30C83 11 57 3 39 16Q28 25 19 20Q24 27 36 24C29 32 11 32 7 47L15 43Q4 57 17 69C12 57 23 53 31 52Q44 50 50 34Q55 22 68 25L68 30Z"/>
   <path fill="#ff9d3f" d="M11 51C20 40 38 48 48 29Q42 46 30 48Q16 49 11 58Z"/>
   <path fill="url(#gold)" d="M62 28H74V34C84 37 89 44 90 54Q78 50 68 58Q57 50 46 54Q47 40 62 34Z"/>
   <path fill="#8d461a" d="M65 36H71L68 53Z"/>
   <path fill="url(#gold)" fill-rule="evenodd" d="M44 57Q56 54 68 63Q80 54 92 57L91 66L96 79L83 88L81 70L78 92L68 85L57 92L54 70L52 88L36 80L43 69Z M51 61L65 69Q59 76 51 66Z M85 61L71 69Q77 76 85 66Z"/>
   <path fill="#fffad2" d="M68 64L71 73L68 82L65 73Z"/>`,
  },
  river: {
    background: ['#fff2cc', '#f5cf8d'],
    colors: ['#24756b', '#053d39', '#eb692b', '#ab321d'],
    body: `<path fill="#703e1a" d="M53 12H58V74H53Z"/>
   <path fill="url(#accent)" d="M38 11C61 12 98 24 78 59Q66 51 45 57Q55 33 38 11Z"/>
   <path fill="#ffb451" d="M50 19C64 24 74 36 72 50Q65 47 54 48Q58 35 50 19Z"/>
   <path fill="#af3720" d="M48 9L34 5L30 11L44 14Z"/>
   <path fill="url(#gold)" d="M6 60Q17 59 21 48H43Q43 55 50 60L43 61V73H38V61H31V73H26V61H19V72H14V61Z"/>
   <path fill="url(#gold)" d="M6 68Q56 82 81 67L85 60L95 58Q89 79 74 88H24Q12 83 6 68Z"/>
   <path fill="#5fafa0" d="M16 75Q51 86 80 72Q62 90 22 81Z"/>
   <path fill="#f8f9c8" d="M58 59Q67 55 76 61L58 63Z"/>`,
  },
  nova: {
    background: ['#12336d', '#071124'],
    colors: ['#ffffff', '#85dcff', '#ffae37', '#ff4d26'],
    body: `<path fill="#40dfff" d="M31 61L36 66L4 88Z M42 71L47 75L13 96Z"/>
   <path fill="#2780ba" d="M8 86L33 62L34 65Z M15 94L44 73L46 74Z"/>
   <path fill="url(#gold)" d="M94 5L81 31L63 49L61 79L48 90L42 68L30 74L24 68L30 56L8 50L20 38L51 35L69 17Z"/>
   <path fill="#3b6795" d="M94 5L66 41L42 68L31 73Z M32 52L50 37L26 39L15 49Z"/>
   <path fill="#d1ebff" d="M55 59L61 51L57 77L49 84Z"/>
   <path fill="url(#accent)" d="M14 50L24 41L31 40L20 52Z M48 84L57 74L56 81L49 89Z M26 67L41 53L36 65L29 71Z"/>
   <path fill="#06162c" d="M55 41C62 27 71 20 82 21Q80 28 55 41Z"/>
   <path fill="#45dfff" d="M61 35Q69 22 78 23Z"/>`,
  },
}
function vector(name, maskable) {
  const {
    background: [a, b],
    colors: [light, dark, top, bottom],
    body,
  } = art[name]
  const k = maskable ? (name === 'nova' ? 0.61 : 0.66) : 0.92
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="1024" height="1024">
 <defs>
  <linearGradient id="ground" x1="0" y1="0" x2="0.3" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
  <linearGradient id="gold" x1="0.18" y1="0" x2="0.8" y2="1"><stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
  <linearGradient id="accent" x1="0.25" y1="0" x2="0.6" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
 </defs>
 <path fill="url(#ground)" d="M0 0H100V100H0Z"/>
 <g transform="translate(50 50) scale(${k}) translate(-50 -50)">${body}</g>
</svg>`
}
export async function icons(name) {
  const logo = Buffer.from(vector(name, false))
  const dir = '../games/' + name + '/'
  writeFileSync(dir + 'icon.svg', logo)
  const variants = []
  for (const [size, mask] of [
    [180, false],
    [192, false],
    [512, false],
    [512, true],
  ]) {
    const src = mask ? 'maskable.png' : `icon-${size}.png`
    await sharp(mask ? Buffer.from(vector(name, true)) : logo)
      .resize(size)
      .removeAlpha()
      .png({ compressionLevel: 9 })
      .toFile(dir + src)
    if (size !== 180)
      variants.push({ src, type: 'image/png', sizes: `${size}x${size}`, purpose: mask ? 'maskable' : 'any' })
  }
  return variants
}
if (process.argv.includes('--proof')) {
  const dest = '../../production/art/icons'
  mkdirSync(dest, { recursive: true })
  const tiles = []
  for (const [j, k] of Object.keys(art).entries()) {
    const master = Buffer.from(vector(k, false)),
      safe = Buffer.from(vector(k, true))
    for (const [path, data] of [
      [k, master],
      [k + '-mask', safe],
    ]) {
      await sharp(data)
        .removeAlpha()
        .png()
        .toFile(dest + '/' + path + '.png')
      writeFileSync(dest + '/' + path + '.svg', data)
    }
    const row = j * 222
    let start = 10
    for (const sz of [180, 120, 60, 40, 29, 20, 16]) {
      const size = sz + 20
      const fill = ['#f6f4ed', '#11171e', '#db7363', '#2975ab', '#9d9e98', '#373139', '#f4f4f4'][
        [180, 120, 60, 40, 29, 20, 16].indexOf(sz)
      ]
      const bg = await sharp({ create: { width: size, height: 206, channels: 3, background: fill } })
        .png()
        .toBuffer()
      tiles.push({ top: row + 8, left: start, input: bg })
      const input = await sharp(master).resize(sz).png().toBuffer()
      tiles.push({ input, top: row + 111 - Math.floor(sz / 2), left: start + 10 })
      start += size + 4
    }
    const mask = Buffer.from(
      '<svg width="152" height="152"><circle cx="76" cy="76" r="76" fill="white"/></svg>',
    )
    const input = await sharp(safe)
      .resize(152)
      .ensureAlpha()
      .composite([{ input: mask, blend: 'dest-in' }])
      .png()
      .toBuffer()
    tiles.push({ input, top: row + 35, left: 697 })
  }
  await sharp({ create: { width: 882, height: 666, channels: 3, background: '#d2d5de' } })
    .composite(tiles)
    .png()
    .toFile(dest + '/proof.png')
}
