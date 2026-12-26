import { createClient } from '@libsql/client'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import { pollHandler, polls } from '../lib/poll.js'

export async function start(origin, url = ':memory:') {
  const schema = await readFile(new URL('../schema.sql', import.meta.url), 'utf8')
  const databases = {}
  for (const name of polls) {
    const filename = url === ':memory:' || name === 'openai' ? url : url + '.' + name
    const db = createClient({ url: filename })
    await db.executeMultiple(schema)
    databases[name] = db
  }
  await databases.openai.executeMultiple(await readFile(new URL('../visits.sql', import.meta.url), 'utf8'))
  const handle = pollHandler(name => name === 'visits' ? databases.openai : databases[name], origin)
  const server = createServer(async (req, res) => {
    if (req.url.split('?')[0] !== '/api/poll') return res.writeHead(404).end()
    req.body = ''
    for await (const chunk of req.setEncoding('utf8')) req.body += chunk
    await handle(req, res)
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    endpoint:'http://127.0.0.1:' + server.address().port + '/api/poll',
    db: databases.openai,
    databases,
    close: async () => {
      await new Promise(resolve => server.close(resolve))
      for (const db of Object.values(databases)) db.close()
    }
  }
}
