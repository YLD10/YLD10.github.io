import { createHash } from 'node:crypto'

export const polls = ['openai', 'antigravity', 'claude-code']
const choices = ['Good', 'SoSo', 'Fuck']
const browserId = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/
const columns = 'revision, good AS Good, soso AS SoSo, fuck AS Fuck'
const summary = 'SELECT ' + columns + ' FROM totals WHERE id = 1'
const withSelection = 'SELECT ' + columns +
  ', (SELECT choice FROM votes WHERE voter = ?) AS selected FROM totals WHERE id = 1'
const record = `INSERT INTO votes(voter, choice) VALUES (?, ?)
  ON CONFLICT(voter) DO UPDATE SET choice = excluded.choice
  WHERE choice <> excluded.choice`

function parseVote(raw) {
  if (typeof raw !== 'string' || Buffer.byteLength(raw) > 128) return null
  let vote
  try {
    vote = JSON.parse(raw)
  } catch (error) {
    if (error instanceof SyntaxError) return null
    throw error
  }
  if (typeof vote?.id !== 'string' || !browserId.test(vote.id)) return null
  if (vote.choice !== undefined && !choices.includes(vote.choice)) return null
  return { id: vote.id, choice: vote.choice }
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

  // Bound burst traffic per warm instance. Network addresses never enter the vote table.
  const bursts = new Map()
  let minute = 0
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
        vote = parseVote(req.body)
        if (!vote || (poll === 'all' && vote.choice)) return send(400)
      } else if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET, POST')
        return send(405)
      }

      if (!vote?.choice) {
        let data
        if (poll === 'all') {
          const results = await Promise.allSettled(polls.map(name => lookup(name, vote?.id)))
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

      const now = Math.floor(Date.now() / 60000)
      if (now !== minute) {
        bursts.clear()
        minute = now
      }
      const client = req.headers['x-vercel-forwarded-for'] || req.socket.remoteAddress
      const attempts = bursts.get(client) || 0
      if (attempts >= 60 || bursts.size >= 20000) {
        res.setHeader('Retry-After', '60')
        return send(429)
      }
      bursts.set(client, attempts + 1)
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
