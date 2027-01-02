// Synthetic staging candidate only. No network calls, provider keys, or deployment.
// db must be an isolated D1 binding (primary reads) or test adapter.
// Scope + normalized payload hash must be computed by the authenticated server,
// never taken from untrusted caller-provided identity. Keep this off production.
const hex = /^[a-f0-9]{64}$/;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const keys = ['description','socialCaption','whatsappMessage','adCopy','highlights'];
const terminal = new Set(['COMPLETED','FAILED_FINAL','UNKNOWN']);
const reserved = 'RESERVED';
export const SCHEMA = `CREATE TABLE IF NOT EXISTS synthetic_kit_reservation (
  scope TEXT NOT NULL CHECK(length(scope)=64),
  request_key TEXT NOT NULL CHECK(length(request_key)=64),
  payload_hash TEXT NOT NULL CHECK(length(payload_hash)=64),
  lease TEXT NOT NULL CHECK(length(lease)=36),
  deadline_ms INTEGER NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('RESERVED','COMPLETED','FAILED_FINAL','UNKNOWN')),
  cached TEXT,
  PRIMARY KEY(scope,request_key),
  CHECK((state='COMPLETED' AND cached IS NOT NULL) OR (state<>'COMPLETED' AND cached IS NULL))
)`;
function identity(scope,key,hash) {
  if (![scope,key,hash].every(v=>typeof v==='string'&&hex.test(v))) throw new TypeError('Invalid opaque identity');
}
function time(ms) {
  if (!Number.isSafeInteger(ms)||ms<0||ms>Number.MAX_SAFE_INTEGER-300000) throw new TypeError('Invalid clock');
}
function encode(value) {
  if (!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==keys.length||
     !keys.every(k=>Object.hasOwn(value,k)&&typeof value[k]==='string'&&value[k].trim()&&value[k].length<=30000))
    throw new TypeError('Invalid synthetic result');
  const json=JSON.stringify(Object.fromEntries(keys.map(k=>[k,value[k].trim()])));
  if (new TextEncoder().encode(json).length>200000) throw new TypeError('Result too large');
  return json;
}
function noClaim(state,cached=null) { return {state,claimed:false,cached}; }
export function createLedger(db,{now=Date.now,newLease=()=>crypto.randomUUID()}={}) {
  const first=(query,...params)=>db.prepare(query).bind(...params).first();
  async function reserve(scope,key,hash) {
    identity(scope,key,hash);
    const clock=now();time(clock);
    const lease=newLease();if(typeof lease!=='string'||!uuid.test(lease))throw new TypeError('Invalid lease');
    // A successful zero-row statement is NOT a claim. Only a returned row allows
    // a downstream attempt; errors/uncertain responses never grant permission.
    const inserted=await first(`INSERT INTO synthetic_kit_reservation
      (scope,request_key,payload_hash,lease,deadline_ms,state,cached)
      VALUES(?,?,?,?,?,'RESERVED',NULL)
      ON CONFLICT(scope,request_key) DO NOTHING RETURNING lease`,scope,key,hash,lease,clock+300000);
    if (inserted?.lease===lease) return {state:reserved,claimed:true,lease,cached:null};
    if (inserted!==null) throw Error('Uncertain reservation response');
    // Preserve ambiguous timeout as UNKNOWN, never reclaim. Guard + no lease exposure.
    await first(`UPDATE synthetic_kit_reservation SET state='UNKNOWN'
      WHERE scope=? AND request_key=? AND payload_hash=? AND state='RESERVED' AND deadline_ms<=?
      RETURNING state`,scope,key,hash,clock);
    const existing=await first(`SELECT payload_hash,state,cached FROM synthetic_kit_reservation
      WHERE scope=? AND request_key=?`,scope,key);
    if (!existing) throw Error('Uncertain reservation state');
    if(existing.payload_hash!==hash)return noClaim('CONFLICT');
    if(existing.state===reserved||existing.state==='UNKNOWN'||existing.state==='FAILED_FINAL')return noClaim(existing.state);
    if(existing.state==='COMPLETED')return noClaim('COMPLETED',JSON.parse(encode(JSON.parse(existing.cached))));
    throw Error('Uncertain reservation state');
  }
  async function finish(scope,key,hash,lease,state,result=null) {
    identity(scope,key,hash);
    if(typeof lease!=='string'||!uuid.test(lease)||!terminal.has(state))throw new TypeError('Invalid completion');
    if(state!=='COMPLETED'&&result!==null)throw new TypeError('Unexpected result');
    const cached=state==='COMPLETED'?encode(result):null;
    const clock=now();time(clock);
    const row=await first(`UPDATE synthetic_kit_reservation SET state=?,cached=?
      WHERE scope=? AND request_key=? AND payload_hash=? AND lease=? AND state='RESERVED' AND deadline_ms>?
      RETURNING state`,state,cached,scope,key,hash,lease,clock);
    return row?.state===state;
  }
  return {reserve,finish};
}
