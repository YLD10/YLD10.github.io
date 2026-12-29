import { build, transform } from 'esbuild'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { icons } from './icons.mjs'
const out = '../games/'
const dev = process.argv.includes('--dev')
const names = { ember: '烬关夜守', river: '烟雨行商', nova: '星隼 · 逆轨' }
const sub = { ember: '国风策略塔防', river: '江南水乡经营', nova: '太空弹幕射击' }
const tint = { hub: '#10171b', ember: '#0d1e20', river: '#f5edd6', nova: '#071020' }
const source = (file) => readFileSync('src/' + file, 'utf8')
const checksum = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 12)
function emit(file, content) {
  writeFileSync(out + file, content)
  return file.split('/').pop() + '?v=' + checksum(content)
}
async function html(name) {
  const hub = name === 'hub',
    root = hub ? '' : name + '/'
  const title = hub ? '三境 · 游戏合集' : names[name] + ' · ' + sub[name]
  let script = '',
    markup = ''
  if (hub) markup = source('hub.html')
  else {
    const bundled = await build({
      entryPoints: ['src/' + name + '/main.ts'],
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
    markup = `<main id="app"><div class="loading"><div class="line-load"></div><p>${names[name]}</p></div></main><dialog aria-labelledby="sheet-title"><div class="sheet" tabindex="-1"></div></dialog><div id="note" role="status" aria-live="polite"></div>`
  }
  const style = hub ? source('hub.css') : source('common/base.css') + source(name + '/style.css')
  const css = emit(
    root + 'style.css',
    (await transform(style, { loader: 'css', minify: !dev, charset: 'utf8' })).code,
  )
  const descriptions = {
    hub: '三款原创中文网页游戏，登城布阵、开铺行商、驾驶战机。电脑和手机都可以直接游玩。',
    ember: '带领三位主将和六路守军迎战妖潮，穿越雾岭、丹枫寺、寒玉川和无明渊。',
    river: '在江南春汀镇经营铺子，打通六条商路，和街坊共度四季庆典。',
    nova: '驾驶三架星隼战机穿越四片星域，在密集弹幕中救援、改装、挑战旗舰。',
  }
  const description = descriptions[name]
  const url = 'https://yld10.github.io/games/' + root
  if (hub) {
    emit(
      'icon.svg',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#111c23" d="M0 0H100V100H0Z"/><path fill="#ffdd9c" d="M19 20H82L76 32H13Z M28 43H79L73 55H22Z M14 67H92L86 80H8Z"/><path d="M83 39h11v20H83z" fill="#e86b42"/></svg>',
    )
  } else {
    const manifest = {
      id: '/games/' + root,
      name: names[name].replaceAll(' ', ''),
      short_name: names[name].replaceAll(' ', ''),
      lang: 'zh-CN',
      description,
      start_url: './',
      scope: './',
      display: 'standalone',
      theme_color: tint[name],
      background_color: tint[name],
      categories: ['games'],
      icons: await icons(name),
    }
    emit(root + 'app.webmanifest', JSON.stringify(manifest, null, 2) + '\n')
  }
  emit(
    root + 'index.html',
    `<!doctype html>
<html lang="zh-CN" data-game="${name}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="${tint[name]}">
<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}${hub ? 'ember/' : ''}title.webp">
${hub ? '' : '<link rel="manifest" href="app.webmanifest"><link rel="apple-touch-icon" href="icon-180.png">'}
<link rel="icon" href="icon.svg" type="image/svg+xml">
${hub ? '' : '<link rel="preload" href="title.webp" as="image">'}
<link rel="stylesheet" href="${css}">${script}
</head><body>${markup}
<noscript>请在浏览器中启用 JavaScript 以游玩。</noscript>
${dev ? '' : `<script>if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('${hub ? '' : '../'}sw.js',{updateViaCache:'none'}).then(async()=>{const reg=await navigator.serviceWorker.ready;reg.active.postMessage('${name}')}).catch(e=>console.warn('Offline cache',e)))</script>`}
</body></html>
`,
  )
}
for (const name of ['hub', ...Object.keys(names)]) await html(name)
if (!dev) {
  const manifest = {}
  for (const dir of ['', 'common/', 'ember/', 'river/', 'nova/']) {
    for (const n of readdirSync(out + dir)) {
      if (!/\.(woff2|js|css|mp3|svg|webp|html|webmanifest|png)$/.test(n) || n === 'sw.js') continue
      const file = dir + n
      const buf = readFileSync(out + file)
      manifest[file] = checksum(buf)
    }
  }
  emit(
    'sw.js',
    'const version=' +
      JSON.stringify(checksum(JSON.stringify(manifest))) +
      ', files=' +
      JSON.stringify(manifest) +
      ';\n' +
      source('sw.js'),
  )
}
