import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {createClient} from '@libsql/client'
import {operate} from '../lib/store.js'
const id=()=>randomBytes(32).toString('base64url'),blob=()=>randomBytes(400).toString('base64url')
test('pairing, isolation, concurrency, retention and recovery',async t=>{
 const db=createClient({url:'file::memory:'})
 t.after(()=>db.close())
 await db.executeMultiple(readFileSync('schema.sql','utf8'))
 const owner=id(),other=id(),phone=id(),start=Date.now()
 const call=(key,op,args={},time=start)=>operate(db,{op,...args},key,'local',time)
 assert.equal((await call(id(),'check',{rev:0})).status,401)
 assert.equal((await call(owner,'create',{blob:'bad'})).status,400)
 const one=blob()
 assert.equal((await call(owner,'create',{blob:one})).body.blob,one)
 assert.equal((await call(owner,'create',{blob:blob()})).body.blob,one)
 await call(other,'create',{blob:blob()})
 const ticket=async()=>{
  const code=id(),wrapped=randomBytes(71).toString('base64url')
  const invite=await call(owner,'ticket',{code,wrapped})
  assert.equal(invite.status,200)
  return {code}
 }
 const expired=await ticket()
 assert.equal((await call(id(),'join',expired,start+300001)).status,410)
 const old=await ticket()
 const qr=await ticket()
 assert.equal((await call(id(),'join',old)).status,410)
 assert.equal((await call(phone,'join',qr)).body.blob,one)
 assert.equal((await call(id(),'join',qr)).status,410)
 const cancel=await ticket()
 await call(owner,'cancel',cancel)
 assert.equal((await call(id(),'join',cancel)).status,410)
 const changes=await Promise.all([call(owner,'write',{rev:1,blob:blob()}),call(phone,'write',{rev:1,blob:blob()})])
 assert.deepEqual(changes.map(x=>x.status).sort(),[200,409])
 assert.equal((await call(phone,'check',{rev:2})).body.blob,null)
 assert.ok((await call(owner,'check',{rev:1})).body.blob)
 for(let rev=2;rev<8;rev++)assert.equal((await call(phone,'write',{rev,blob:blob()})).body.rev,rev+1)
 assert.deepEqual((await call(owner,'list')).body.history.map(e=>e.rev),[8,7,6,5,4])
 assert.equal((await call(other,'list')).body.history.length,1)
 assert.equal((await call(owner,'write',{rev:8,blob:'x'.repeat(32769)})).status,400)
})
