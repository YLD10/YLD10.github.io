import { createClient } from '@libsql/client/http'
import { pollHandler } from '../lib/poll.js'

const clients = new Map()
const settings = {
  visits: [process.env.TURSO_DATABASE_URL, process.env.VISITS_AUTH_TOKEN],
  openai: [process.env.TURSO_DATABASE_URL, process.env.TURSO_AUTH_TOKEN],
  antigravity: [process.env.ANTIGRAVITY_DATABASE_URL, process.env.ANTIGRAVITY_AUTH_TOKEN],
  'claude-code': [process.env.CLAUDE_CODE_DATABASE_URL, process.env.CLAUDE_CODE_AUTH_TOKEN]
}

function connect(poll) {
  if (clients.has(poll)) return clients.get(poll)
  const [uri, authToken] = settings[poll]
  const url = new URL(uri)
  if (!['libsql:', 'https:'].includes(url.protocol) || !url.hostname.endsWith('.turso.io') || !authToken) {
    throw new Error('Invalid poll database configuration')
  }
  const client = createClient({
    url: 'https://' + url.host,
    authToken,
    fetch: (request, options) => fetch(request, { ...options, signal: AbortSignal.timeout(6500) })
  })
  clients.set(poll, client)
  return client
}

export default pollHandler(connect, 'https://yld10.github.io')
