import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { start } from './local.js'

const origin = 'https://yld10.github.io'
const post = (endpoint, input) => fetch(endpoint, { method:'POST', headers:{ origin }, body:JSON.stringify(input) })
const empty = { revision:0, Good:0, SoSo:0, Fuck:0 }

test('initial totals, concurrent clicks, switching and recovery after restart', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'reset-votes-'))
  const file = 'file:' + join(dir, 'poll.db')
  let api = await start(origin, file)
  try {
    const {endpoint} = api
    const id = crypto.randomUUID()
    assert.deepEqual(await (await fetch(endpoint)).json(), empty)
    assert.deepEqual(await (await post(endpoint, {id})).json(), {...empty,selected:null})
    await Promise.all(Array.from({length:8},()=>post(endpoint, {id,choice:'Good'})))
    assert.deepEqual(await (await post(endpoint,{id})).json(), {...empty,revision:1,Good:1,selected:'Good'})
    const votes = Array.from({length:24},(_,i)=>({id:crypto.randomUUID(),choice:['Good','SoSo','Fuck'][i%3]}))
    await Promise.all(votes.map(vote=>post(endpoint,vote)))
    await post(endpoint,{id,choice:'SoSo'})
    await post(endpoint,{id,choice:'Fuck'})
    const result = {revision:27,Good:8,SoSo:8,Fuck:9}
    assert.deepEqual(await (await fetch(endpoint)).json(), result)
    await api.close()
    api = await start(origin, file)
    assert.deepEqual(await (await post(api.endpoint,{id})).json(), {...result,selected:'Fuck'})
    const check = await api.db.execute('SELECT count(*) AS n FROM votes WHERE length(voter) = 32')
    assert.equal(check.rows[0].n,25)
    await api.db.execute('DELETE FROM votes')
    assert.deepEqual(await (await fetch(api.endpoint)).json(), {...empty,revision:52})
  } finally {
    await api.close()
    await rm(dir,{recursive:true})
  }
})

test('only the public tally is cacheable, untrusted input cannot create a vote',async t=>{
  const {endpoint,close}=await start(origin)
  t.after(close)
  const id=crypto.randomUUID()
  const response=await fetch(endpoint)
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),origin)
  assert.equal(response.headers.get('Vercel-CDN-Cache-Control'),'public, s-maxage=3')
  assert.equal((await post(endpoint,{id})).headers.get('Vercel-CDN-Cache-Control'),null)
  const req=(body,headers={origin})=>fetch(endpoint,{method:'POST',headers,body})
  assert.equal((await req('{}',{})).status,403)
  assert.equal((await req('{}',{origin:'https://example.org'})).status,403)
  assert.equal((await req('{}',{origin,'Content-Type':'application/json'})).status,415)
  assert.equal((await req('x'.repeat(220))).status,413)
  assert.equal((await req('{!')).status,400)
  assert.equal((await post(endpoint,{id:'bad',choice:'Good'})).status,400)
  assert.equal((await post(endpoint,{id,choice:'other'})).status,400)
  assert.equal((await post(endpoint,{id,choice:null})).status,400)
  assert.deepEqual(await (await fetch(endpoint)).json(),empty)
})

test('repeated voting is limited without blocking reads',async t=>{
  const {endpoint,close}=await start(origin)
  t.after(close)
  const ballot={id:crypto.randomUUID(),choice:'Good'}
  for(let i=0;i<60;i++) assert.equal((await post(endpoint,ballot)).status,200)
  assert.equal((await post(endpoint,ballot)).status,429)
  assert.equal((await fetch(endpoint)).status,200)
})

test('the legacy OpenAI ballot and the other two polls stay independent', async t => {
  const {endpoint,close,databases} = await start(origin)
  t.after(close)
  const id = crypto.randomUUID()
  const address = name => endpoint + '?poll=' + name
  const readAll = async () => (await post(address('all'), {id})).json()
  await post(endpoint, {id,choice:'Good'})
  const snapshot = await readAll()
  assert.equal(snapshot.openai.selected,'Good')
  assert.equal(snapshot.antigravity.selected,null)
  assert.equal(snapshot['claude-code'].selected,null)
  const batch = await Promise.all([
    post(address('antigravity'),{id,choice:'Fuck'}),
    post(address('claude-code'),{id,choice:'SoSo'}),
    post(address('openai'),{id,choice:'Good'})
  ])
  for (const response of batch) assert.equal(response.status,200)
  const all = await readAll()
  assert.equal(all.openai.Good,1)
  assert.equal(all.antigravity.Fuck,1)
  assert.equal(all['claude-code'].SoSo,1)
  assert.equal(all.openai.revision,1)
  await post(address('antigravity'),{id,choice:'SoSo'})
  const switched = await readAll()
  assert.deepEqual(switched.openai,all.openai)
  assert.deepEqual(switched['claude-code'],all['claude-code'])
  assert.equal(switched.antigravity.SoSo,1)
  assert.equal(switched.antigravity.Fuck,0)
  const keys = await Promise.all(Object.values(databases).map(async db =>
    (await db.execute('SELECT hex(voter) AS k FROM votes')).rows[0].k))
  assert.equal(new Set(keys).size,3)
  const response = await fetch(address('all'))
  assert.equal(response.headers.get('Vercel-CDN-Cache-Control'),'public, s-maxage=3')
  for (const row of Object.values(await response.json())) assert.ok(!('selected' in row))
  const personal = await post(address('all'),{id})
  assert.equal(personal.headers.get('Vercel-CDN-Cache-Control'),null)
  assert.deepEqual(await (await fetch(endpoint)).json(),{...empty,Good:1,revision:1})
})

test('a malformed or ambiguous product never changes any vote',async t=>{
  const {endpoint,close}=await start(origin)
  t.after(close)
  const ballot={id:crypto.randomUUID(),choice:'SoSo'}
  for (const poll of ['all','bogus','','constructor','__proto__','claude-code&poll=openai']) {
    assert.equal((await post(endpoint+'?poll='+poll,ballot)).status,400)
  }
  const snapshot=await (await fetch(endpoint+'?poll=all')).json()
  assert.deepEqual(snapshot,{openai:empty,antigravity:empty,'claude-code':empty})
})

test('an unavailable provider does not blank working totals or cache a partial read', async t=>{
  const {endpoint,databases,close}=await start(origin)
  t.after(close)
  const errors=[]
  t.mock.method(console,'error',line=>errors.push(JSON.parse(line)))
  await databases.antigravity.execute('DROP TABLE totals')
  const response=await fetch(endpoint+'?poll=all')
  assert.equal(response.status,200)
  assert.equal(response.headers.get('Vercel-CDN-Cache-Control'),null)
  assert.deepEqual(await response.json(),{openai:empty,antigravity:null,'claude-code':empty})
  assert.deepEqual(errors.map(entry=>entry.poll),['antigravity'])
  assert.equal((await fetch(endpoint+'?poll=antigravity')).status,503)
  assert.equal((await fetch(endpoint)).status,200)
})
