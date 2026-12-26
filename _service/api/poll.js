import { createClient } from '@libsql/client/http'
import { pollHandler } from '../lib/poll.js'

let db
function connect() {
  if (db) return db
  const url = new URL(process.env.TURSO_DATABASE_URL)
  const authToken = process.env.TURSO_AUTH_TOKEN
  if (!['libsql:', 'https:'].includes(url.protocol) || !url.hostname.endsWith('.turso.io') || !authToken) {
    throw new Error('Invalid poll database configuration')
  }
  db = createClient({
    url: 'https://' + url.host,
    authToken,
    fetch: (request, options) => fetch(request, { ...options, signal: AbortSignal.timeout(6500) })
  })
  return db
}

export default pollHandler(connect, 'https://yld10.github.io')
