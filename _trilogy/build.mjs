import { build, transform } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { icons } from './icons.mjs'

const out = '../games/'
const dev = process.argv.includes('--dev')
const pages = {
  hub: {
    color: '#10171b',
    zh: ['三境', '游戏合集', '三款原创网页游戏，登城布阵、开铺行商、驾驶战机。电脑和手机都可以直接游玩。'],
    en: [
      'Three Worlds',
      'Arcade',
      'Three games. Defend a mountain pass, grow a riverside town or fly a starfighter. Play free in your browser, on desktop or mobile.',
    ],
  },
  ember: {
    color: '#0d1e20',
    zh: ['烬关夜守', '国风策略塔防', '带领三位主将和六路守军迎战妖潮，穿越雾岭、丹枫寺、寒玉川和无明渊。'],
    en: [
      'Emberwatch',
      'Tower Defense',
      'Command the night watch. Deploy six heroes, combine fire and frost, and hold the mountain gates against a tide of spirits.',
    ],
  },
  river: {
    color: '#f5edd6',
    zh: ['烟雨行商', '江南水乡经营', '在江南春汀镇经营铺子，打通六条商路，和街坊共度四季庆典。'],
    en: [
      'Silk & Sails',
      'River Town Builder',
      'Raise a trading town on the canals of Jiangnan. Grow tea, weave silk and sail to six ports at your own pace.',
    ],
  },
  nova: {
    color: '#071020',
    zh: ['星隼·逆轨', '太空弹幕射击', '驾驶三架星隼战机穿越四片星域，在密集弹幕中救援、改装、挑战旗舰。'],
    en: [
      'Starfalcon',
      'Reverse Orbit',
      'Pilot three fighters through a collapsing orbital defense ring. Dodge lasers, rescue pilots and build a new loadout on every flight.',
    ],
  },
}
const source = (file) => readFileSync('src/' + file, 'utf8')
const attr = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
const checksum = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 12)
function emit(file, content) {
  writeFileSync(out + file, content)
  return file.split('/').pop() + '?v=' + checksum(content)
}

// Resolve before loading typefaces or painting the title screen.
function language() {
  const explicit = new URLSearchParams(location.search).get('lang')
  let saved
  try {
    saved = localStorage.getItem('sanjing.language')
  } catch (e) {
    if (!(e instanceof DOMException)) throw e
  }
  const prefs = [explicit, document.documentElement.lang === 'en' ? 'en' : null, saved]
  const lang =
    prefs.find((v) => v === 'en' || v === 'zh') ?? (/^zh\b/i.test(navigator.language) ? 'zh' : 'en')
  return lang === 'en' ? 'en' : 'zh-CN'
}

function prepareOffline() {
  const worker = navigator.serviceWorker
  const game = document.documentElement.dataset.game
  const url = new URL((game === 'hub' ? '' : '../') + 'sw.js', document.baseURI)
  const request = () => worker.controller?.postMessage(game)
  async function start() {
    try {
      const reg = await worker.register(url, { updateViaCache: 'none' })
      const next = reg.installing || reg.waiting
      if (next) {
        next.addEventListener('statechange', () => {
          if (next.state === 'redundant') document.dispatchEvent(new Event('offline-incomplete'))
        })
      } else request()
    } catch (error) {
      if (worker.controller) request()
      else console.warn('Offline copy unavailable', error)
    }
  }
  worker.addEventListener('controllerchange', request)
  document.addEventListener('offline-retry', start)
  window.addEventListener('load', start)
}

async function html(key) {
  const page = pages[key],
    hub = key === 'hub',
    root = hub ? '' : key + '/'
  const canonical = 'https://yld10.github.io/games/' + root
  mkdirSync(out + root + 'en/', { recursive: true })
  let script = ''
  if (hub) {
    emit(
      'icon.svg',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#111c23" d="M0 0H100V100H0Z"/><path fill="#ffdd9c" d="M19 20H82L76 32H13Z M28 43H79L73 55H22Z M14 67H92L86 80H8Z"/><path d="M83 39h11v20H83z" fill="#e86b42"/></svg>',
    )
  } else {
    const bundled = await build({
      entryPoints: ['src/' + key + '/main.ts'],
      bundle: true,
      minify: !dev,
      format: 'iife',
      target: ['safari16', 'chrome108', 'firefox114'],
      write: false,
      legalComments: 'none',
      charset: 'utf8',
    })
    const js = emit(root + 'main.js', bundled.outputFiles[0].contents)
    script = `<script defer src="${js}"></script>`
  }
  const styles = hub
    ? source('hub.css') + source('hub.en.css')
    : source('common/base.css') +
      source(key + '/style.css') +
      source('common/english.css') +
      source(key + '/english.css')
  const css = emit(
    root + 'style.css',
    (
      await transform(styles, {
        loader: 'css',
        target: ['safari16', 'chrome108', 'firefox114'],
        minify: !dev,
        charset: 'utf8',
      })
    ).code,
  )
  const images = hub ? [] : await icons(key)
  for (const code of ['zh', 'en']) {
    const english = code === 'en',
      lang = english ? 'en' : 'zh-CN'
    const [name, tagline, description] = page[code]
    const title = name + ' · ' + tagline
    const entry = root + (english ? 'en/' : '')
    const url = canonical + (english ? 'en/' : '')
    const manifest = english ? 'app.en.webmanifest' : 'app.webmanifest'
    if (!hub) {
      emit(
        root + manifest,
        JSON.stringify(
          {
            id: '/games/' + root,
            name,
            short_name: name,
            lang,
            description,
            start_url: english ? './en/' : './',
            scope: './',
            display: 'standalone',
            theme_color: page.color,
            background_color: page.color,
            categories: ['games'],
            icons: images,
          },
          null,
          2,
        ) + '\n',
      )
    }
    const markup = (en) =>
      hub
        ? source(en ? 'hub.en.html' : 'hub.html')
        : `<main id="app"><div class="loading"><div class="line-load"></div><p>${attr(page[en ? 'en' : 'zh'][0])}</p></div></main><dialog aria-labelledby="sheet-title"><div class="sheet" tabindex="-1"></div></dialog><div id="note" role="status" aria-live="polite"></div>`
    const alternate = page[english ? 'zh' : 'en']
    emit(
      entry + 'index.html',
      `<!doctype html>
<html lang="${lang}" data-game="${key}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${english ? '<base href="../">' : ''}<meta name="theme-color" content="${page.color}">
<title>${attr(title)}</title>
<meta name="description" content="${attr(description)}">
<meta property="og:title" content="${attr(title)}">
<meta property="og:description" content="${attr(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${english ? 'en_US' : 'zh_CN'}">
<meta property="og:locale:alternate" content="${english ? 'zh_CN' : 'en_US'}">
<meta property="og:image" content="${url}preview.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:alt" content="${attr(hub ? (english ? 'Emberwatch, Silk & Sails and Starfalcon' : '烬关夜守、烟雨行商、星隼·逆轨') : title)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${canonical}en/">
<link rel="alternate" hreflang="zh" href="${canonical}?lang=zh">
<link rel="alternate" hreflang="x-default" href="${canonical}">
<script>document.documentElement.lang=(${language.toString()})();if(document.documentElement.lang!=='${lang}'){
document.title=${JSON.stringify(alternate[0] + ' · ' + alternate[1])};
document.querySelector('meta[name="description"]').content=${JSON.stringify(alternate[2])}
}</script>
${hub ? '' : `<link rel="apple-touch-icon" href="icon-180.png"><script>{const m=document.createElement('link');m.rel='manifest';m.href=document.documentElement.lang==='en'?'app.en.webmanifest':'app.webmanifest';document.head.append(m)}</script>`}
<link rel="icon" href="icon.svg" type="image/svg+xml">
${hub ? '' : '<link rel="preload" href="title.webp" as="image">'}
<link rel="stylesheet" href="${css}">${script}
</head><body><div id="screen">${markup(english)}</div>
<script>if(document.documentElement.lang!=='${lang}')document.getElementById('screen').innerHTML=${JSON.stringify(markup(!english))};
${hub ? source('hub.js') : ''}
</script>
<noscript>${english ? 'Enable JavaScript to play.' : '请在浏览器中启用 JavaScript 以游玩。'}</noscript>
${dev ? '' : `<script>if('serviceWorker' in navigator)(${prepareOffline.toString()})()</script>`}
</body></html>`,
    )
  }
}
// The first town view uses screen-size textures, then switches to full resolution.
for (const name of [
  'quay',
  'storefront',
  'district',
  'canal',
  'commodities',
  'village',
  'festive',
  'trade',
  'citizens',
  'seasons',
]) {
  const width =
    name === 'quay' ? 1024 : name === 'citizens' ? 534 : name === 'village' || name === 'festive' ? 642 : 810
  const file = 'river/' + name + '.webp'
  emit(
    'river/first-' + name + '.webp',
    await sharp(out + file)
      .resize({ width })
      .webp({ quality: 82, alphaQuality: 93, effort: 4 })
      .toBuffer(),
  )
}
for (const game of Object.keys(pages)) await html(game)
if (!dev) {
  const manifest = {}
  for (const prefix of ['', 'common/', 'ember/', 'river/', 'nova/']) {
    for (const dir of prefix === 'common/' ? [prefix] : [prefix, prefix + 'en/']) {
      for (const n of readdirSync(out + dir)) {
        if (!/\.(woff2|js|css|mp3|svg|webp|html|webmanifest|png)$/.test(n) || n === 'sw.js') continue
        const file = dir + n
        manifest[file] = checksum(readFileSync(out + file))
      }
    }
  }
  const worker = await build({
    entryPoints: ['src/sw.js'],
    bundle: true,
    write: false,
    format: 'iife',
    target: ['safari16', 'chrome108', 'firefox114'],
    legalComments: 'none',
  })
  emit(
    'sw.js',
    'const version=' +
      JSON.stringify(checksum(JSON.stringify(manifest))) +
      ', files=' +
      JSON.stringify(manifest) +
      ';\n' +
      worker.outputFiles[0].text,
  )
}
