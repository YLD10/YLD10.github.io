import { createHash } from 'node:crypto'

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
  return { voter: createHash('sha256').update(vote.id).digest(), choice: vote.choice }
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
    try {
      if (req.method === 'GET') {
        const counts = readResult(await database().execute(summary))
        res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=3')
        return send(200, counts)
      }
      if (req.method !== 'POST') {
        res.setHeader('Allow', 'GET, POST')
        return send(405)
      }
      if (req.headers.origin !== site) return send(403)
      if (req.headers['content-type']?.split(';')[0] !== 'text/plain') return send(415)
      if (Number(req.headers['content-length']) > 128) return send(413)
      const vote = parseVote(req.body)
      if (!vote) return send(400)
      const query = { sql: withSelection, args: [vote.voter] }
      if (!vote.choice) return send(200, readResult(await database().execute(query)))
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
      const [, result] = await database().batch([
        { sql: record, args: [vote.voter, vote.choice] }, query
      ], 'write')
      return send(200, readResult(result))
    } catch (error) {
      console.error(JSON.stringify({ event: 'poll.unavailable', kind: error.name, code: error.code }))
      res.setHeader('Retry-After', '15')
      return send(503)
    }
  }
}
