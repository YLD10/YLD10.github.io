{
  const english = document.documentElement.lang === 'en'
  const forceChinese = new URLSearchParams(location.search).get('lang') === 'zh'
  const portals = Array.from(document.querySelectorAll('.portal'), (link) => {
    const href = link.getAttribute('href') + (forceChinese ? '?lang=zh' : '')
    const action = link.querySelector('.step')
    return { link, href, game: href.split('/')[0], action, original: action.textContent }
  })
  document.querySelector('.language').addEventListener('click', () => {
    try {
      localStorage.setItem('sanjing.language', english ? 'zh' : 'en')
    } catch (e) {
      if (!(e instanceof DOMException)) throw e
    }
  })
  const worker = navigator.serviceWorker
  function renderLibrary(games) {
    const online = navigator.onLine
    document.querySelector('.old').hidden = !online
    for (const { link, href, game, action, original } of portals) {
      if (online || games.includes(game)) {
        link.setAttribute('href', href)
        link.removeAttribute('aria-disabled')
        action.textContent = online ? original : english ? 'Play offline' : '离线游玩'
      } else {
        link.removeAttribute('href')
        link.setAttribute('aria-disabled', 'true')
        action.textContent = english ? 'Connect to play' : '联网后可玩'
      }
    }
  }
  function refreshLibrary() {
    renderLibrary([])
    if (!navigator.onLine) worker?.controller?.postMessage('library')
  }
  worker?.addEventListener('message', (e) => {
    if (e.source === worker.controller && Array.isArray(e.data?.installed)) renderLibrary(e.data.installed)
  })
  worker?.addEventListener('controllerchange', refreshLibrary)
  window.addEventListener('online', refreshLibrary)
  window.addEventListener('offline', refreshLibrary)
  window.addEventListener('pageshow', refreshLibrary)
  refreshLibrary()
}
