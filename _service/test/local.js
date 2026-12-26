import { createClient } from '@libsql/client'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import { pollHandler } from '../lib/poll.js'

export async function start(origin, url = ':memory:') {
  const db = createClient({ url })
  await db.executeMultiple(await readFile(new URL('../schema.sql', import.meta.url), 'utf8'))
  const handle = pollHandler(() => db, origin)
  const server = createServer(async (req, res) => {
    if (req.url !== '/api/poll') return res.writeHead(404).end()
    req.body = ''
    for await (const chunk of req.setEncoding('utf8')) req.body += chunk
    await handle(req, res)
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    endpoint:'http://127.0.0.1:' + server.address().port + '/api/poll',
    db,
    close: async () => {
      await new Promise(resolve => server.close(resolve))
      db.close()
    }
  }
}
