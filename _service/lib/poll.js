import { createHash } from 'node:crypto'
import { visitCount } from './visits.js'

export const polls = ['openai', 'antigravity', 'claude-code']
const choices = ['Good', 'SoSo', 'Fuck']
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/
const columns = 'revision, good AS Good, soso AS SoSo, fuck AS Fuck'
const summary = 'SELECT ' + columns + ' FROM totals WHERE id = 1'
const withSelection = 'SELECT ' + columns +
  ', (SELECT choice FROM votes WHERE voter = ?) AS selected FROM totals WHERE id = 1'
const record = `INSERT INTO votes(voter, choice) VALUES (?, ?)
  ON CONFLICT(voter) DO UPDATE SET choice = excluded.choice
  WHERE choice <> excluded.choice`

function parsePayload(raw, poll) {
  if (typeof raw !== 'string' || Buffer.byteLength(raw) > 128) return null
  let vote
  try {
    vote = JSON.parse(raw)
  } catch (error) {
    if (error instanceof SyntaxError) return null
    throw error
  }
  if (!vote || typeof vote !== 'object' || Array.isArray(vote)) return null
  const { id, choice, visit } = vote
  if (id !== undefined && (typeof id !== 'string' || !uuid.test(id))) return null
  if (visit !== undefined && (poll !== 'all' || typeof visit !== 'string' || !uuid.test(visit))) return null
  if (choice !== undefined && (poll === 'all' || !choices.includes(choice))) return null
  return id || visit ? {id, choice, visit} : null
}

function voterKey(poll, id) {
  const key = poll === 'openai' ? id : poll + '/' + id
  return createHash('sha256').update(key).digest()
}

function logFailure(error, poll) {
  console.error(JSON.stringify({ event: 'poll.unavailable', poll, kind: error.name, code: error.code }))
}

function readResult(result) {
  const row = result.rows[0]
  if (!['revision', ...choices].every(field => Number.isSafeInteger(row?.[field]) && row[field] >= 0)
    || ('selected' in row && row.selected !== null && !choices.includes(row.selected))) {
    throw new Error('Invalid tally')
  }
  return row
}

export function pollHandler(database, site) {
  async function lookup(poll, id) {
    const query = id ? { sql: withSelection, args: [voterKey(poll, id)] } : summary
    return readResult(await database(poll).execute(query))
  }

  // A separate, short-lived burst budget keeps traffic spikes from blocking votes.
  const writes = { visits: new Map(), votes: new Map() }
  let minute = 0
  function admit(req, operation) {
    const now = Math.floor(Date.now() / 60000)
    if (now !== minute) {
      writes.visits.clear()
      writes.votes.clear()
      minute = now
    }
    const addresses = writes[operation]
    const client = req.headers['x-vercel-forwarded-for'] || req.socket.remoteAddress
    const attempts = addresses.get(client) || 0
    if (attempts >= 60 || addresses.size >= 20000) return false
    addresses.set(client, attempts + 1)
    return true
  }

  async function traffic(req, visit) {
    const receipt = visit && admit(req, 'visits') ? visit : undefined
    return visitCount(database('visits'), receipt)
  }

  return async function handle(req, res) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Access-Control-Allow-Origin', site)
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    const send = (status, value) => res.writeHead(status).end(JSON.stringify(value))
    if (req.headers.origin && req.headers.origin !== site) return send(403)
    const params = new URL(req.url, site).searchParams
    const poll = params.get('poll') ?? 'openai'
    if (params.getAll('poll').length > 1 || (poll !== 'all' && !polls.includes(poll))) return send(400)

    try {
      let vote
      if (req.method === 'POST') {
        if (req.headers.origin !== site) return send(403)
        if (req.headers['content-type']?.split(';')[0] !== 'text/plain') return send(415)
        if (Number(req.headers['content-length']) > 128) return send(413)
        vote = parsePayload(req.body, poll)
        if (!vote) return send(400)
      } else if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET, POST')
        return send(405)
      }

      if (!vote?.choice) {
        let data
        if (poll === 'all') {
          const [views, ...results] = await Promise.allSettled([
            traffic(req, vote?.visit),
            ...polls.map(name => lookup(name, vote?.id))
          ])
          if (views.status === 'fulfilled') {
            res.setHeader('Access-Control-Expose-Headers', 'X-Page-Views')
            res.setHeader('X-Page-Views', String(views.value))
          } else {
            logFailure(views.reason, 'visits')
          }
          data = {}
          for (const [i, result] of results.entries()) {
            const name = polls[i]
            if (result.status === 'rejected') {
              logFailure(result.reason, name)
              data[name] = null
            } else {
              data[name] = result.value
            }
          }
          if (results.every(result => result.status === 'rejected')) return send(503)
        } else {
          data = await lookup(poll, vote?.id)
        }
        if (req.method === 'GET' && !Object.values(data).includes(null)) {
          res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=3')
        }
        return send(200, data)
      }

      if (!admit(req, 'votes')) {
        res.setHeader('Retry-After', '60')
        return send(429)
      }
      const voter = voterKey(poll, vote.id)
      const [, result] = await database(poll).batch([
        { sql: record, args: [voter, vote.choice] },
        { sql: withSelection, args: [voter] }
      ], 'write')
      return send(200, readResult(result))
    } catch (error) {
      logFailure(error, poll)
      res.setHeader('Retry-After', '15')
      return send(503)
    }
  }
}
