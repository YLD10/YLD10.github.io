import {createClient} from '@libsql/client/http'
import {operate} from '../lib/store.js'
const origin='https://yld10.github.io'
let db
function connect(){
 const url=new URL(process.env.TURSO_DATABASE_URL)
 if(url.protocol!=='libsql:'||!url.hostname.endsWith('.turso.io')||!process.env.TURSO_AUTH_TOKEN)throw Error('Database configuration')
 return createClient({url:url.href,authToken:process.env.TURSO_AUTH_TOKEN})
}
export default async function sync(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Vary','Origin')
 res.setHeader('X-Content-Type-Options','nosniff')
 if(req.headers.origin!==origin)return res.status(403).end()
 res.setHeader('Access-Control-Allow-Origin',origin)
 if(req.method==='OPTIONS'){
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type')
  res.setHeader('Access-Control-Max-Age','3600')
  return res.status(204).end()
 }
 if(req.method!=='POST')return res.status(405).end()
 if(!/^application\/json(;|$)/i.test(req.headers['content-type']||''))return res.status(415).end()
 if(Number(req.headers['content-length'])>34816)return res.status(413).end()
 const token=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization||'')?.[1]
 let cmd
 try{cmd=req.body}catch{return res.status(400).end()}
 if(!cmd||typeof cmd!=='object'||Buffer.byteLength(JSON.stringify(cmd))>34816)return res.status(400).end()
 try{
  db??=connect()
  const client=String(req.headers['x-vercel-forwarded-for']||req.socket.remoteAddress).split(',')[0]
  const {status,body}=await operate(db,cmd,token,client)
  res.status(status).json(body)
 }catch{
  // Do not log device credentials, pairing tickets or save bodies.
  res.status(503).json({error:'unavailable'})
 }
}
