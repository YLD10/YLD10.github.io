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
export const back = (a = 'back') => tool(a, 'ArrowLeft', '返回')
export const settings = () => tool('options', 'Settings', '设置')
export const help = () => tool('help', 'BookOpen', '玩法说明')
export const primary = (a: string, label: string, icon: Icon = 'ArrowRight') =>
  btn(a, `<span>${label}</span>${i(icon)}`, 'primary')
export function rating(n: number) {
  return `<span class="rating" aria-label="${n} 星">${[1, 2, 3].map((v) => `<b class="${v <= n ? 'lit' : ''}">${i('Star', 16)}</b>`).join('')}</span>`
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
  sheet.innerHTML = `<header class="sheet-h"><h2 id="sheet-title">${p.title}</h2>${p.cancel ? tool('cancel', stack.length > 1 ? 'ArrowLeft' : 'X', stack.length > 1 ? '返回' : '关闭') : ''}</header><div class="sheet-b">${p.body}</div>`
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
    `<p class="prose">${message}</p><footer class="dialog-actions">${btn('cancel', '再想想', 'plain')}${primary(action, label, 'Check')}</footer>`,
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
export const returnLink = (name = '三境') =>
  `<a class="return-link" href="../">${i('ChevronLeft', 17)}${name}</a>`
export const stageTop = () =>
  `<div class="title-nav">${returnLink()}<div class="tools">${help()}${settings()}</div></div>`

const currentGame = document.documentElement.dataset.game!
let cacheStatus = 'pending'
function cacheState(state: string) {
  cacheStatus = state
  const el = q('#offline')
  if (!el) return
  el.hidden = false
  el.textContent =
    state === 'ready'
      ? '画面和声音已备齐，可离线游玩'
      : state === 'failed'
        ? '离线内容未备齐 · 点击重试'
        : '正在准备离线内容'
  el.toggleAttribute('disabled', state !== 'failed')
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.game === currentGame) cacheState(e.data.ok ? 'ready' : 'failed')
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
    '设置',
    `<section class="prefs">
    ${toggle('music', '背景音乐', 'Music', music)}${toggle('sound', '游戏音效', 'Volume2', sfx)}
    ${document.fullscreenEnabled ? group('full', document.fullscreenElement ? '退出全屏' : '全屏游玩', document.fullscreenElement ? 'Minimize' : 'Maximize', 'pref') : ''}
    ${group('saves', '管理存档', 'Save', 'pref')}
    ${group('help', '玩法说明', 'BookOpen', 'pref')}
    <a class="pref" href="../">${i('Gamepad2')}<span>返回三境</span>${i('ChevronRight', 18)}</a>
  </section><button data-a="offline" id="offline" hidden></button>`,
    'compact',
    close,
    replace,
  )
}
type Hooks = {
  action: (act: string, value: string, button: HTMLElement) => void
  saves: (act: string) => void
  interrupt: () => void
  leave: () => void
  esc: () => void
  key?: (e: KeyboardEvent) => void
}
export function boot(h: Hooks) {
  loadPreferences()
  document.addEventListener('soundblocked', () => toast('背景音乐暂未载入，可在设置中重新开启'))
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
        navigator.serviceWorker.controller!.postMessage(currentGame)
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
          if (e instanceof TypeError) toast('此窗口不支持全屏')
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
