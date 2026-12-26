const read = 'SELECT visits FROM site_traffic WHERE id = 1'
const register = 'INSERT INTO recent_visits(receipt) VALUES(?) ON CONFLICT(receipt) DO NOTHING'

export async function visitCount(db, visit) {
  const result = visit
    ? (await db.batch([
        {sql:register, args:[Buffer.from(visit.replaceAll('-', ''), 'hex')]},
        read
      ], 'write'))[1]
    : await db.execute(read)
  const value = result.rows[0]?.visits
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid visit count')
  return value
}
