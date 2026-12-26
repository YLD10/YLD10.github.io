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
