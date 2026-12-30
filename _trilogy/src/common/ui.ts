import { l, en, hubLink, switchLanguage, count } from './locale'
import { i, type Icon } from './icons'
import { audible, changeSound, fx, loadPreferences, quiet, unlock } from './audio'

export const q = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)!
export const app = q('#app')
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const btn = (act: string, label: string, style = '', extra = '') =>
  `<button type="button" class="${style}" data-a="${act}" ${extra}>${label}</button>`
export const tool = (act: string, icon: Icon, label: string, cls = '') =>
  btn(act, i(icon), 'icon-btn ' + cls, `aria-label="${label}" title="${label}"`)
export const group = (a: string, label: string, icon: Icon, cls = '') =>
  btn(a, `${i(icon)}<span>${label}</span>`, 'with-icon ' + cls)
export const back = (a = 'back') => tool(a, 'ArrowLeft', l('返回', 'Back'))
export const settings = () => tool('options', 'Settings', l('设置', 'Settings'))
export const help = () => tool('help', 'BookOpen', l('玩法说明', 'How to play'))
export const primary = (a: string, label: string, icon: Icon = 'ArrowRight', disabled = false) =>
  btn(a, `<span>${label}</span>${i(icon)}`, 'primary', disabled ? 'disabled' : '')
export function loadScene(label: string, exit: 'title' | 'home') {
  app.innerHTML = `<section class="loading"><progress max="1" value="0" aria-label="${label}"></progress><p role="status">${label}</p>${group(exit, l('返回标题页', 'Back to title'), 'ArrowLeft')}</section>`
}
export function rating(n: number) {
  return `<span class="rating" aria-label="${en ? count(n, 'star') : n + ' 星'}">${[1, 2, 3].map((v) => `<b class="${v <= n ? 'lit' : ''}">${i('Star', 16)}</b>`).join('')}</span>`
}
export function txt(sel: string, value: string | number) {
  const node = q(sel),
    label = String(value)
  if (node.textContent !== label) node.textContent = label
}
export function mark(sel: string, value: string) {
  const node = q(sel)
  if (node.dataset.value !== value) {
    node.dataset.value = value
    node.innerHTML = value
  }
}
const note = q('#note')
let noteTimer = 0
export function toast(label: string, ms = 2500) {
  clearTimeout(noteTimer)
  const owner = document.querySelector('dialog[open]') || document.body
  if (note.parentNode !== owner) owner.appendChild(note)
  note.textContent = label
  note.classList.add('show')
  noteTimer = window.setTimeout(() => note.classList.remove('show'), ms)
}

type Page = {
  title: string
  body: string
  cls: string
  cancel: (() => void) | null
  top: number
  focus: HTMLElement | null
}
const dialog = q<HTMLDialogElement>('dialog'),
  sheet = q('.sheet', dialog)
const stack: Page[] = []
export const isOpen = () => dialog.open
export function hideAll() {
  stack.length = 0
  dialog.close()
  if (dialog.contains(note)) document.body.append(note)
  sheet.replaceChildren()
}
export function close() {
  stack.pop()
  if (!stack.length) {
    hideAll()
    return
  }
  renderSheet()
}
export function cancel() {
  const top = stack.at(-1)
  if (!top || !top.cancel) return
  top.cancel()
}
function renderSheet() {
  const p = stack.at(-1)!
  sheet.className = 'sheet ' + p.cls
  sheet.innerHTML = `<header class="sheet-h"><h2 id="sheet-title">${p.title}</h2>${p.cancel ? tool('cancel', stack.length > 1 ? 'ArrowLeft' : 'X', stack.length > 1 ? l('返回', 'Back') : l('关闭', 'Close')) : ''}</header><div class="sheet-b">${p.body}</div>`
  if (sheet.querySelector('#offline') && navigator.serviceWorker?.controller) cacheState(cacheStatus)
  if (!dialog.open) dialog.showModal()
  q('.sheet-b').scrollTop = p.top
  const target = p.focus?.dataset.a
  const button = target
    ? Array.from(sheet.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.dataset.a === target)
    : null
  ;(button || sheet.querySelector<HTMLElement>('button:not(:disabled)') || sheet).focus({
    preventScroll: true,
  })
}
export function modal(
  title: string,
  body: string,
  cls = '',
  onCancel: (() => void) | null = close,
  replace = false,
) {
  let top = 0,
    focus = null
  if (stack.length) {
    const p = stack.at(-1)!
    p.top = q('.sheet-b').scrollTop
    p.focus = document.activeElement as HTMLElement
    if (replace) {
      stack.pop()
      top = p.top
      focus = p.focus
    }
  }
  stack.push({ title, body, cls, cancel: onCancel, top, focus })
  renderSheet()
}
export function confirmChoice(title: string, message: string, action: string, label: string) {
  modal(
    title,
    `<p class="prose">${message}</p><footer class="dialog-actions">${btn('cancel', l('再想想', 'Cancel'), 'plain')}${primary(action, label, 'Check')}</footer>`,
    'compact',
  )
}
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  cancel()
})
let startOutside = false
dialog.addEventListener('pointerdown', (e) => {
  startOutside = e.target === dialog
})
dialog.addEventListener('click', (e) => {
  if (startOutside && e.target === dialog) cancel()
  startOutside = false
})
let swipe: { x: number; y: number } | undefined
dialog.addEventListener(
  'touchstart',
  (e) => {
    const content = (e.target as HTMLElement).closest('.sheet-b')
    swipe =
      e.touches.length === 1 && (!content || content.scrollTop <= 0)
        ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
        : undefined
  },
  { passive: true },
)
dialog.addEventListener('touchcancel', () => (swipe = undefined))
dialog.addEventListener(
  'touchend',
  (e) => {
    if (!swipe) return
    const t = e.changedTouches[0],
      dy = t.clientY - swipe.y
    if (dy > 80 && dy > 1.4 * Math.abs(t.clientX - swipe.x)) cancel()
    swipe = undefined
  },
  { passive: true },
)

export function swipePages(el: HTMLElement, next: (d: number) => void) {
  let from: Touch | undefined
  el.addEventListener(
    'touchstart',
    (e) => {
      from = e.touches.length === 1 ? e.touches[0] : undefined
    },
    { passive: true },
  )
  el.addEventListener('touchcancel', () => (from = undefined))
  el.addEventListener(
    'touchend',
    (e) => {
      if (!from) return
      const diff = e.changedTouches[0].clientX - from.clientX
      if (Math.abs(diff) > 56 && Math.abs(diff) > 1.45 * Math.abs(e.changedTouches[0].clientY - from.clientY))
        next(diff > 0 ? -1 : 1)
      from = undefined
    },
    { passive: true },
  )
}
export const returnLink = (name = l('三境', 'Arcade')) =>
  `<a class="return-link" href="${hubLink()}">${i('ChevronLeft', 17)}${name}</a>`
const languageButton = () =>
  btn(
    'language',
    `${i('Languages', 19)}<span lang="${en ? 'zh-CN' : 'en'}">${en ? '中文' : 'English'}</span>`,
    'lang-choice',
    'aria-label="' + (en ? 'Switch to Chinese' : 'Switch to English') + '"',
  )
export const stageTop = () =>
  `<div class="title-nav">${returnLink()}<div class="tools">${languageButton()}${help()}${settings()}</div></div>`

const currentGame = document.documentElement.dataset.game!
let cacheStatus = 'pending'
function cacheState(state: string) {
  cacheStatus = state
  const el = q('#offline')
  if (!el) return
  el.hidden = false
  el.textContent =
    state === 'ready'
      ? l('画面和声音已备齐，可离线游玩', 'Ready to play offline')
      : state === 'failed'
        ? l('离线内容未备齐 · 点击重试', 'Offline download incomplete. Tap to retry.')
        : l('正在准备离线内容', 'Preparing offline play…')
  el.toggleAttribute('disabled', state !== 'failed')
}
if ('serviceWorker' in navigator) {
  document.addEventListener('offline-incomplete', () => cacheState('failed'))
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.bilingual && e.data.game === currentGame) cacheState(e.data.ok ? 'ready' : 'failed')
  })
}
function options(replace = false) {
  const { music, sfx } = audible()
  const toggle = (act: string, label: string, icon: Icon, on: boolean) =>
    btn(
      act,
      `${i(icon)}<span>${label}</span><b class="switch"></b>`,
      'pref',
      `role="switch" aria-checked="${on}"`,
    )
  modal(
    l('设置', 'Settings'),
    `<section class="prefs"><button type="button" class="pref" data-a="language">${i('Languages')}<span>${l('语言', 'Language')}</span><b lang="${en ? 'zh-CN' : 'en'}">${en ? '中文' : 'English'}</b>${i('ChevronRight', 18)}</button>
    ${toggle('music', l('背景音乐', 'Music'), 'Music', music)}${toggle('sound', l('游戏音效', 'Sound effects'), 'Volume2', sfx)}
    ${document.fullscreenEnabled ? group('full', document.fullscreenElement ? l('退出全屏', 'Exit fullscreen') : l('全屏游玩', 'Fullscreen'), document.fullscreenElement ? 'Minimize' : 'Maximize', 'pref') : ''}
    ${group('saves', l('管理存档', 'Game saves'), 'Save', 'pref')}
    ${group('help', l('玩法说明', 'How to play'), 'BookOpen', 'pref')}
    <a class="pref" href="${hubLink()}">${i('Gamepad2')}<span>${l('返回三境', 'Back to Three Worlds')}</span>${i('ChevronRight', 18)}</a>
  </section><button data-a="offline" id="offline" hidden></button>`,
    'compact',
    close,
    replace,
  )
}
type Hooks = {
  action: (act: string, value: string, button: HTMLElement) => void
  saves: (act: string) => void
  languageView: () => string | false
  interrupt: () => void
  leave: () => void
  esc: () => void
  key?: (e: KeyboardEvent) => void
}
export function boot(h: Hooks) {
  loadPreferences()
  document.addEventListener('soundblocked', () =>
    toast(
      l('背景音乐暂未载入，可在设置中重新开启', 'Music didn’t load. Try turning it on again in Settings.'),
    ),
  )
  document.addEventListener('click', async (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')
    if (
      !target ||
      !target.isConnected ||
      target.matches(':disabled') ||
      (isOpen() && !dialog.contains(target))
    )
      return
    const [act, val = ''] = target.dataset.a!.split(':')
    if (act === 'language') {
      const view = h.languageView()
      if (view === false)
        toast(l('进度无法写入，请先从设置导出存档', 'Can’t save progress. Export a copy in Settings first.'))
      else switchLanguage(view)
      return
    }
    if (act !== 'music') unlock()
    fx('tap')
    switch (act) {
      case 'cancel':
        cancel()
        break
      case 'options':
        options()
        break
      case 'reload':
        location.reload()
        break
      case 'offline':
        cacheState('pending')
        document.dispatchEvent(new Event('offline-retry'))
        break
      case 'music':
      case 'sound':
        changeSound(act)
        unlock()
        options(true)
        break
      case 'full':
        try {
          if (document.fullscreenElement) await document.exitFullscreen()
          else await document.documentElement.requestFullscreen()
          if (isOpen()) options(true)
        } catch (e) {
          if (e instanceof TypeError)
            toast(l('此窗口不支持全屏', 'Fullscreen isn’t available in this window.'))
          else throw e
        }
        break
      case 'saves':
      case 'export':
      case 'import':
      case 'commit-import':
      case 'restore':
      case 'restore-now':
        h.saves(act)
        break
      default:
        h.action(act, val, target)
    }
  })
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || isOpen()) return
    if (e.key === 'Escape') {
      e.preventDefault()
      h.esc()
      return
    }
    if (e.key === 'Enter' && document.activeElement?.matches('a:focus-visible')) return
    h.key?.(e)
  })
  window.addEventListener('blur', h.interrupt)
  document.addEventListener('visibilitychange', () => {
    quiet(document.hidden)
    if (document.hidden) {
      h.interrupt()
      h.leave()
    }
  })
  window.addEventListener('pagehide', () => {
    quiet(true)
    h.interrupt()
    h.leave()
  })
  window.addEventListener('pageshow', () => quiet(document.hidden))
}
