import { showChart } from './charts.js?v=66dacd129'

const endpoint = 'https://yld10-reset-poll.vercel.app/api/poll'
const idKey = 'christmas-reset.voter'
const syncKey = 'christmas-reset.revision'
const $ = selector => document.querySelector(selector)
const names = ['Good', 'SoSo', 'Fuck']
const count = new Intl.NumberFormat('en-US')
const percent = new Intl.NumberFormat('en-US', {style:'percent',maximumFractionDigits:1})
const votes = n => count.format(n) + (n === 1 ? ' vote' : ' votes')
const mobile = matchMedia('(max-width:960px)')
const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)')
const panels = [...document.querySelectorAll('.poll')].map(node => ({
  node, id:node.id, name:node.querySelector('h2').textContent,
  apiKey:node.id === 'anthropic' ? 'claude-code' : node.id,
  tab:$('#tab-' + node.id), choices:[...node.querySelectorAll('[data-vote]')],
  stats:[...node.querySelectorAll('.stats div')], canvas:node.querySelector('canvas'),
  revision:-1, selected:null, pending:null, notice:'', write:0
}))
const canonical = $('link[rel=canonical]').href
const directLink = panel => canonical + '?poll=' + panel.id
// Only the first visible load writes. Network retries reuse its receipt.
let pageReceipt = crypto.randomUUID()
let lastVisits = -1
let active = 0
let refreshTimer, noticeTimer, generation = 0

function displayStatus(panel, state) {
  panel.node.dataset.state = state
  const online = panel.total === 0 ? 'Be the first to vote' : 'Live results'
  const offline = panel.revision < 0 ? 'Reconnecting…' : 'Last known results'
  const label = panel.node.querySelector('.state')
  const text = state === 'live' ? online : offline
  if (label.textContent !== text) label.textContent = text
}

function showChoice(panel) {
  for (const option of panel.choices) {
    option.setAttribute('aria-pressed', option.dataset.vote === panel.selected)
    option.setAttribute('aria-busy', option.dataset.vote === panel.pending)
  }
  const hint = panel.node.querySelector('.hint')
  hint.dataset.kind = panel.notice ? 'error' : ''
  const message = panel.notice || (panel.pending ? 'Saving your vote…' :
    panel.selected ? 'You voted ' + panel.selected + '. Pick another to switch.' :
    mobile.matches ? 'One vote per poll. No sign-in needed.' : '')
  if (message !== hint.textContent) hint.textContent = message
}

function display(panel, data, chosen) {
  if (data.revision < panel.revision) return
  const total = names.reduce((sum,name) => sum+data[name],0)
  panel.total = total
  displayStatus(panel,'live')
  panel.selected = data.selected ?? null
  showChoice(panel)
  if (data.revision === panel.revision) return
  panel.revision = data.revision
  panel.node.querySelector('.total').textContent = votes(total)
  const announcement = [panel.name, votes(total)]
  const ratios = names.map((name,i) => {
    const n = data[name]
    const ratio = total ? n / total : 0
    const share = ratio > 0 && ratio < .001 ? '<0.1%' : ratio < 1 && ratio > .999 ? '>99.9%' : percent.format(ratio)
    const item = panel.stats[i]
    item.toggleAttribute('data-empty', n === 0)
    const unit = document.createElement('small')
    unit.textContent = '%'
    item.querySelector('strong').replaceChildren(share.slice(0,-1),unit)
    item.querySelector('dd span').textContent = votes(n)
    announcement.push(name + ' ' + votes(n) + ' (' + share + ')')
    return ratio
  })
  panel.node.querySelector('.spoken').textContent = announcement.join('. ')
  showChart(panel.canvas,ratios,names.indexOf(chosen))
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

function valid(data,personal) {
  return ['revision',...names].every(key => Number.isSafeInteger(data?.[key]) && data[key] >= 0)
    && (!personal || data.selected === null || names.includes(data.selected))
}

function updateVisits(header) {
  if (!header || !/^\d+$/.test(header)) return
  const n = Number(header)
  if (!Number.isSafeInteger(n) || n < lastVisits) return
  pageReceipt = undefined
  if (n === lastVisits) return
  lastVisits = n
  $('#visit-total').textContent = count.format(n) + (n === 1 ? ' visit' : ' visits')
}

async function request(poll,id,choice) {
  const visit = poll === 'all' ? pageReceipt : undefined
  const body = id || visit ? JSON.stringify({id:id ?? undefined,choice,visit}) : undefined
  const response = await fetch(endpoint + '?poll=' + poll, {
    method:body ? 'POST' : 'GET', body,
    credentials:'omit',signal:AbortSignal.timeout(9500)
  })
  if (!response.ok) throw Object.assign(new Error('Poll request failed'), {status:response.status})
  if (poll === 'all') updateVisits(response.headers.get('X-Page-Views'))
  return response.json()
}

function schedule() {
  clearTimeout(refreshTimer)
  if (!document.hidden && navigator.onLine) refreshTimer = setTimeout(refresh,15000)
}

async function refresh() {
  clearTimeout(refreshTimer)
  if (document.hidden) return
  const version = ++generation
  const requests = panels.map(panel => panel.write)
  const id = readId()
  let data
  try {
    data = await request('all',id)
  } catch {
    data = null
  }
  if (version !== generation) return
  panels.forEach((panel,i) => {
    if (panel.pending || panel.write !== requests[i]) return
    const result = data?.[panel.apiKey]
    if (!valid(result,id)) {
      displayStatus(panel,'offline')
      return
    }
    panel.notice = ''
    display(panel,result)
  })
  schedule()
}

async function submit(panel,name) {
  if (panel.pending || (name === panel.selected && !panel.notice)) return
  panel.write++
  panel.pending = name
  panel.notice = ''
  showChoice(panel)
  try {
    let id = readId()
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem(idKey,id)
    }
    const result = await request(panel.apiKey,id,name)
    if (!valid(result,true) || result.selected !== name) throw new TypeError('Unexpected vote response')
    display(panel,result,name)
    localStorage.setItem(syncKey,panel.apiKey + '/' + result.revision)
  } catch (error) {
    if (error.status === 429) panel.notice = 'Too many votes. Try again in a minute.'
    else if (['SecurityError','QuotaExceededError'].includes(error.name)) panel.notice = 'Allow site storage to vote.'
    else {
      panel.notice = 'Vote unconfirmed. Tap an option to retry.'
      displayStatus(panel,'offline')
    }
  } finally {
    panel.pending = null
    panel.write++
    showChoice(panel)
    schedule()
  }
}

function choose(index, navigate=false, focus=false) {
  const direction = index > active ? 'next' : 'prev'
  const changed = index !== active
  active = index
  const selected = panels[index]
  if (navigate) history.replaceState(null, '', '?poll=' + selected.id)
  const linked = new URLSearchParams(location.search).get('poll')
  panels.forEach((panel,i) => {
    const on = i === index
    panel.node.hidden = mobile.matches && !on
    panel.node.dataset.active = String(linked === panel.id)
    if (mobile.matches) {
      panel.node.setAttribute('role','tabpanel')
      panel.node.setAttribute('aria-labelledby',panel.tab.id)
    } else {
      panel.node.removeAttribute('role')
      panel.node.setAttribute('aria-labelledby','label-' + panel.id)
    }
    delete panel.node.dataset.swipe
    panel.tab.setAttribute('aria-selected',on)
    panel.tab.tabIndex = on ? 0 : -1
    showChoice(panel)
  })
  if (navigate && changed && !reducedMotion.matches) selected.node.dataset.swipe = direction
  if (focus) selected.tab.focus({preventScroll:true})
  document.title = (mobile.matches || selected.id === linked ? selected.name + ' · ' : '') + 'Christmas Reset Polls'
}

function followLocation(){
  const key = new URLSearchParams(location.search).get('poll')
  const index = panels.findIndex(panel => panel.id === key || panel.apiKey === key)
  choose(Math.max(0,index), index >= 0 && panels[index].id !== key)
}
function notify(message) {
  clearTimeout(noticeTimer)
  $('#notice').textContent = message
  noticeTimer = setTimeout(()=>$('#notice').textContent='',2400)
}
async function copyLink(url) {
  try {
    await navigator.clipboard.writeText(url)
    notify('Poll link copied')
  } catch {
    $('#address').value = url
    $('#link-dialog').showModal()
    $('#address').select()
  }
}

for (const [i,panel] of panels.entries()) {
  for (const option of panel.choices) {
    const name = option.dataset.vote
    option.setAttribute('aria-label','Vote ' + name + ' for ' + panel.name)
    option.addEventListener('click',()=>submit(panel,name))
  }
  panel.node.querySelector('.link').addEventListener('click',()=>copyLink(directLink(panel)))
  panel.tab.addEventListener('click',()=>choose(i,true))
  panel.tab.addEventListener('keydown',event=>{
    const destinations={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}
    if (!Object.hasOwn(destinations,event.key)) return
    event.preventDefault()
    choose(destinations[event.key],true,true)
  })
}
let gesture
const track=$('#polls')
track.addEventListener('touchstart',event=>{
  const touches=event.touches
  gesture=mobile.matches && touches.length===1 ? {x:touches[0].clientX,y:touches[0].clientY} : null
},{passive:true})
track.addEventListener('touchcancel',()=>{gesture=null})
track.addEventListener('touchend',event=>{
  if (!gesture) return
  const dx=event.changedTouches[0].clientX-gesture.x
  const dy=event.changedTouches[0].clientY-gesture.y
  gesture=null
  if (Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.7) {
    choose((active+(dx<0?1:2))%3,true)
  }
},{passive:true})

$('#share').addEventListener('click',async()=>{
  const panel=panels[active]
  const specific=mobile.matches || panel.node.dataset.active==='true'
  const url=specific?directLink(panel):canonical
  if (navigator.share) {
    try {
      await navigator.share({title:document.title,url})
      return
    } catch (error) {
      if (error.name==='AbortError') return
    }
  }
  await copyLink(url)
})
$('#address').addEventListener('click',event=>event.currentTarget.select())
window.addEventListener('popstate',followLocation)
mobile.addEventListener('change',()=>choose(active))
window.addEventListener('storage',event=>{
  if (event.key===syncKey||event.key===null) refresh()
})
document.addEventListener('visibilitychange',refresh)
window.addEventListener('pageshow',event=>{if(event.persisted)refresh()})
window.addEventListener('online',refresh)
window.addEventListener('offline',()=>{
  ++generation
  clearTimeout(refreshTimer)
  for (const panel of panels) displayStatus(panel,'offline')
})
followLocation()
refresh()
