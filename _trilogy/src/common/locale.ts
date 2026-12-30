export const en = typeof document !== 'undefined' && document.documentElement.lang === 'en'
export function l(zh: string, english: string) {
  return en ? english : zh
}
export const count = (n: number, noun: string, plural = noun + 's') => `${n} ${n === 1 ? noun : plural}`
export const hubLink = () =>
  en ? '../en/' : new URLSearchParams(location.search).get('lang') === 'zh' ? '../?lang=zh' : '../'

function returnKey() {
  return 'sanjing.return.' + document.documentElement.dataset.game
}
export function takeView(): string {
  try {
    const key = returnKey()
    const view = sessionStorage.getItem(key)
    sessionStorage.removeItem(key)
    return view ?? 'title'
  } catch (e) {
    if (!(e instanceof DOMException)) throw e
    return 'title'
  }
}
export function switchLanguage(view: string) {
  const lang = en ? 'zh' : 'en'
  try {
    sessionStorage.setItem(returnKey(), view)
    localStorage.setItem('sanjing.language', lang)
  } catch (e) {
    if (!(e instanceof DOMException)) throw e
    // The destination also encodes the language for sessions without browser storage.
  }
  location.replace(new URL(en ? './?lang=zh' : './en/', document.baseURI))
}
