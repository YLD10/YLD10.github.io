const endpoint = 'https://yld10-reset-poll.vercel.app/api/poll'
const idKey = 'christmas-reset.voter'
const syncKey = 'christmas-reset.revision'
const $ = selector => document.querySelector(selector)
const options = [...document.querySelectorAll('[data-vote]')]
const names = options.map(button => button.dataset.vote)
const columns = document.querySelectorAll('.stats dd')
const segments = document.querySelectorAll('.bar i')
const count = new Intl.NumberFormat('en-US')
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 })
const votes = n => count.format(n) + (n === 1 ? ' vote' : ' votes')
let revision = -1
let selected = null
let pending = null
let errorMessage = ''
let refreshTimer, noticeTimer
let generation = 0

function status(state) {
  $('#results').dataset.state = state
  $('#state').textContent = {
    live: 'Live results',
    offline: revision >= 0 ? 'Last known results' : 'Reconnecting…'
  }[state]
}

function showChoice() {
  for (const option of options) {
    option.setAttribute('aria-pressed', option.dataset.vote === selected)
    option.setAttribute('aria-busy', option.dataset.vote === pending)
  }
  $('#hint').dataset.kind = errorMessage ? 'error' : selected ? 'saved' : ''
  $('#hint').textContent = errorMessage || (pending ? 'Saving your vote…'
    : selected ? 'You picked ' + selected + '. Choose another to switch.'
    : 'One vote per browser. No sign-in needed.')
}

function display(data) {
  if (data.revision < revision) return
  status('live')
  if ('selected' in data) {
    selected = data.selected
    showChoice()
  }
  if (data.revision === revision) return
  revision = data.revision
  const total = names.reduce((sum, key) => sum + data[key], 0)
  $('#total').textContent = votes(total)
  names.forEach((name, i) => {
    const ratio = total ? data[name] / total : 0
    segments[i].style.width = ratio * 100 + '%'
    columns[i].querySelector('strong').textContent = ratio > 0 && ratio < .001 ? '<0.1%'
      : ratio < 1 && ratio > .999 ? '>99.9%' : percent.format(ratio)
    columns[i].querySelector('span').textContent = votes(data[name])
  })
}

function readId() {
  try {
    const id = localStorage.getItem(idKey)
    return /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/.test(id) ? id : null
  } catch (error) {
    if (error.name === 'SecurityError') return null
    throw error
  }
}

async function request(id, choice) {
  const response = await fetch(endpoint, {
    method: id ? 'POST' : 'GET',
    body: id ? JSON.stringify({ id, choice }) : undefined,
    credentials: 'omit',
    signal: AbortSignal.timeout(9500)
  })
  if (!response.ok) throw Object.assign(new Error('Poll request failed'), { status: response.status })
  const data = await response.json()
  if (!['revision', ...names].every(field => Number.isSafeInteger(data?.[field]) && data[field] >= 0)
    || (id && data.selected !== null && !names.includes(data.selected))) {
    throw new TypeError('Invalid poll response')
  }
  return data
}

function schedule() {
  clearTimeout(refreshTimer)
  if (!document.hidden && navigator.onLine) refreshTimer = setTimeout(refresh, 15000)
}

async function refresh() {
  clearTimeout(refreshTimer)
  if (document.hidden || pending) return
  const version = ++generation
  const id = readId()
  try {
    const data = await request(id)
    if (version !== generation) return
    if (!id) selected = null
    display(data)
    showChoice()
  } catch (error) {
    if (version === generation) status('offline')
  } finally {
    if (version === generation) schedule()
  }
}

async function submit(name) {
  if (pending || (name === selected && !errorMessage)) return
  ++generation
  clearTimeout(refreshTimer)
  errorMessage = ''
  pending = name
  showChoice()
  try {
    let id = readId()
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem(idKey, id)
    }
    const data = await request(id, name)
    display(data)
    localStorage.setItem(syncKey, String(data.revision))
  } catch (error) {
    if (error.status === 429) errorMessage = 'Too many votes. Try again in a minute.'
    else if (['SecurityError','QuotaExceededError'].includes(error.name)) errorMessage = 'Allow site storage to vote.'
    else {
      errorMessage = 'Vote unconfirmed. Pick an option to retry.'
      status('offline')
    }
  } finally {
    pending = null
    showChoice()
    schedule()
  }
}

for (const option of options) {
  const name = option.dataset.vote
  option.setAttribute('aria-label', 'Vote ' + name)
  option.addEventListener('click', () => submit(name))
}
window.addEventListener('storage', event => {
  if (event.key === syncKey || event.key === null) refresh()
})
document.addEventListener('visibilitychange', refresh)
window.addEventListener('pageshow', event => { if (event.persisted) refresh() })
window.addEventListener('online', refresh)
window.addEventListener('offline', () => {
  clearTimeout(refreshTimer)
  status('offline')
})

$('#share').addEventListener('click', async () => {
  const url = $('link[rel=canonical]').href
  if (navigator.share) {
    try {
      await navigator.share({ title: $('#title').textContent, url })
      return
    } catch (error) {
      if (error.name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    clearTimeout(noticeTimer)
    $('#notice').textContent = 'Poll link copied'
    noticeTimer = setTimeout(() => { $('#notice').textContent = '' }, 2600)
  } catch {
    $('#address').value = url
    $('#link-dialog').showModal()
    $('#address').select()
  }
})
$('#address').addEventListener('click', event => event.currentTarget.select())
refresh()
