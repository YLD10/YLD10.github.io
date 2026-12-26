import {createHash,randomBytes} from 'node:crypto'

const randomID=()=>randomBytes(32).toString('base64url')
const digest=s=>createHash('sha256').update(s).digest('hex')
const secret=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x)
const ciphertext=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{80,32768}$/.test(x)
const version=x=>Number.isSafeInteger(x)&&x>=0&&x<Number.MAX_SAFE_INTEGER
const stmt=(sql,...args)=>({sql,args})
const fail=(status,error)=>({status,body:{error}})
const ok=body=>({status:200,body})
const head=vault=>stmt('SELECT rev, saved, blob FROM saves WHERE vault=? ORDER BY rev DESC LIMIT 1',vault)

async function allowRegistration(db,client,now){
 const hour=Math.floor(now/3600000)
 const bucket=digest('registration/'+hour+'/'+client)
 const [,entry]=await db.batch([
  stmt('DELETE FROM quotas WHERE hour<?',hour),
  stmt(`INSERT INTO quotas(bucket,hour,hits) VALUES(?,?,1)
        ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits<25`,bucket,hour)
 ],'write')
 return entry.rowsAffected===1
}

export async function operate(db,cmd,auth,client,now=Date.now()){
 if(!secret(auth))return fail(401,'device')
 if(!cmd||typeof cmd.op!=='string')return fail(400,'request')
 const device=digest('device/'+auth)
 const account=await db.execute(stmt('SELECT vault FROM devices WHERE id=?',device))
 const vault=account.rows[0]?.vault
 if(cmd.op==='create'||cmd.op==='join'){
  if(vault)return cmd.op==='create'?ok((await db.execute(head(vault))).rows[0]):fail(409,'linked')
  if(cmd.op==='create'){
   if(!ciphertext(cmd.blob))return fail(400,'data')
   if(!await allowRegistration(db,client,now))return fail(429,'limit')
   const id=randomID()
   const [, ,result]=await db.batch([
    stmt('INSERT INTO devices(id,vault,issued) VALUES(?,?,?)',device,id,now),
    stmt('INSERT INTO saves(vault,rev,saved,blob) VALUES(?,1,?,?)',id,now,cmd.blob),
    head(id)
   ],'write')
   return ok(result.rows[0])
  }
  if(!secret(cmd.code))return fail(400,'code')
  const id=digest('ticket/'+cmd.code)
  // Only the transaction that consumes the invitation receives its wrapped key.
  const [added,consumed,result]=await db.batch([
   stmt(`INSERT INTO devices(id,vault,issued)
         SELECT ?,vault,? FROM tickets WHERE id=? AND expires>?`,device,now,id,now),
   stmt('DELETE FROM tickets WHERE id=? RETURNING wrapped',id),
   stmt(`SELECT rev,saved,blob FROM saves WHERE vault=(SELECT vault FROM devices WHERE id=?)
         ORDER BY rev DESC LIMIT 1`,device)
  ],'write')
  return added.rowsAffected===1?ok({...result.rows[0],wrapped:consumed.rows[0].wrapped}):fail(410,'used')
 }
 if(!vault)return fail(401,'device')
 switch(cmd.op){
  case 'check':{
   if(!version(cmd.rev))return fail(400,'version')
   const result=await db.execute(stmt(`SELECT rev,saved,CASE WHEN rev=? THEN NULL ELSE blob END AS blob
       FROM saves WHERE vault=? ORDER BY rev DESC LIMIT 1`,cmd.rev,vault))
   return ok(result.rows[0])
  }
  case 'write':{
   if(!version(cmd.rev)||!cmd.rev||!ciphertext(cmd.blob))return fail(400,'data')
   // The revision check runs inside the write transaction, never on a prior read.
   const [written,,result]=await db.batch([
    stmt(`INSERT INTO saves(vault,rev,saved,blob)
          SELECT ?,?,?,? WHERE (SELECT max(rev) FROM saves WHERE vault=?)=?`,
     vault,cmd.rev+1,now,cmd.blob,vault,cmd.rev),
    stmt('DELETE FROM saves WHERE vault=? AND rev<=(SELECT max(rev)-5 FROM saves WHERE vault=?)',vault,vault),
    head(vault)
   ],'write')
   if(!written.rowsAffected)return {status:409,body:result.rows[0]}
   return ok({rev:result.rows[0].rev,saved:now})
  }
  case 'list':{
   const result=await db.execute(stmt('SELECT rev, saved, blob FROM saves WHERE vault=? ORDER BY rev DESC LIMIT 5',vault))
   return ok({history:result.rows})
  }
  case 'ticket':{
   if(!secret(cmd.code)||!ciphertext(cmd.wrapped)||cmd.wrapped.length!==95)return fail(400,'code')
   const expires=now+300000
   await db.batch([
    stmt('DELETE FROM tickets WHERE vault=? OR expires<=?',vault,now),
    stmt('INSERT INTO tickets(id,vault,expires,wrapped) VALUES(?,?,?,?)',digest('ticket/'+cmd.code),vault,expires,cmd.wrapped)
   ],'write')
   return ok({expires})
  }
  case 'cancel':
   if(!secret(cmd.code))return fail(400,'code')
   await db.execute(stmt('DELETE FROM tickets WHERE vault=? AND id=?',vault,digest('ticket/'+cmd.code)))
   return ok({cancelled:true})
  default:return fail(400,'request')
 }
}
