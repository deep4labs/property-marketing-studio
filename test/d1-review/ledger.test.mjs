// Offline real SQLite (D1 SQL equivalent), NOT hosted D1 or Supabase RLS evidence.
// Run Node 24+: node --test ledger.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {SCHEMA,createLedger} from './ledger.mjs';
const digest=s=>createHash('sha256').update(s).digest('hex');
const a=digest('synthetic-a'), b=digest('synthetic-b'), key=digest('request'), hash=digest('property');
const sample={description:'Fictional Sapphire Grove',socialCaption:'Synthetic caption',whatsappMessage:'Synthetic message',adCopy:'Synthetic ad',highlights:'Synthetic highlights'};
const open=file=>{const sql=new DatabaseSync(file,{timeout:8000});sql.exec('PRAGMA busy_timeout=8000');return {sql,db:{prepare:q=>({bind:(...v)=>({first:async()=>sql.prepare(q).get(...v)??null})})}};};
if(!isMainThread){
 const {sql,db}=open(workerData.file);
 const barrier=new Int32Array(workerData.barrier);
 Atomics.add(barrier,0,1);Atomics.notify(barrier,0);Atomics.wait(barrier,1,0);
 try{
  const claim=await createLedger(db).reserve(a,key,hash);
  // Fake attempt tracked on disk, exactly one row is inserted by the real claim winner.
  if(claim.claimed)sql.prepare('INSERT INTO fake_attempts(scope,request_key) VALUES(?,?)').run(a,key);
  parentPort.postMessage({claim});
 }catch(e){parentPort.postMessage({error:e.message});}
 finally{sql.close();}
}else{
 const dir=mkdtempSync(join(tmpdir(),'pms-d1-local-'));const file=join(dir,'ledger.sqlite');
 let {sql,db}=open(file);sql.exec('PRAGMA journal_mode=WAL');sql.exec(SCHEMA);
 sql.exec('CREATE TABLE fake_attempts(scope TEXT,request_key TEXT)');
 let now=Date.now(),ledger=createLedger(db,{now:()=>now}),winner;
 const attemptCount=()=>sql.prepare('SELECT count(*) AS n FROM fake_attempts').get().n;
 test('D1-compatible SQLite isolation, claims and recovery', async t=>{
 try{
 await t.test('engine version and real concurrent independent SQLite connections',async()=>{
  console.log('SQLite version',sql.prepare('SELECT sqlite_version() AS v').get().v);
  const barrier=new SharedArrayBuffer(8), flags=new Int32Array(barrier);
  const workers=[1,2].map(()=>new Worker(new URL(import.meta.url),{workerData:{file,barrier}}));
  try {
   const results=workers.map(w=>new Promise((resolve,reject)=>{w.once('message',resolve);w.once('error',reject);w.once('exit',code=>{if(code!==0)reject(Error('Worker exit '+code));});}));
   const deadline=Date.now()+10000;
   while(Atomics.load(flags,0)<2){if(Date.now()>deadline)throw Error('Concurrent callers never became ready');await new Promise(r=>setTimeout(r,10));}
   Atomics.store(flags,1,1);Atomics.notify(flags,1,2);
   const outcomes=await Promise.all(results);assert.ok(outcomes.every(x=>!x.error),JSON.stringify(outcomes));
   assert.equal(outcomes.filter(x=>x.claim.claimed).length,1);
   winner=outcomes.find(x=>x.claim.claimed).claim;
   assert.deepEqual(outcomes.find(x=>!x.claim.claimed).claim,{state:'RESERVED',claimed:false,cached:null});
   assert.equal(attemptCount(),1);
  } finally {await Promise.all(workers.map(w=>w.terminate()));}
 });
 await t.test('zero rows returning null never claims, no second attempt',async()=>{assert.deepEqual(await ledger.reserve(a,key,hash),{state:'RESERVED',claimed:false,cached:null});assert.equal(attemptCount(),1);});
 await t.test('different payload same scoped key conflicts',async()=>{assert.deepEqual(await ledger.reserve(a,key,digest('different')),{state:'CONFLICT',claimed:false,cached:null});});
 await t.test('same key in distinct scope reserves independently; wrong scope never reads A cache',async()=>{const claim=await ledger.reserve(b,key,hash);assert.equal(claim.claimed,true);assert.equal(await ledger.finish(b,key,hash,winner.lease,'COMPLETED',sample),false);assert.equal(await ledger.finish(b,key,hash,claim.lease,'FAILED_FINAL'),true);});
 await t.test('wrong lease or hash completion rejected',async()=>{assert.equal(await ledger.finish(a,key,hash,crypto.randomUUID(),'COMPLETED',sample),false);assert.equal(await ledger.finish(a,key,digest('different'),winner.lease,'COMPLETED',sample),false);});
 await t.test('completion exact replay; no claim or terminal overwrite',async()=>{assert.equal(await ledger.finish(a,key,hash,winner.lease,'COMPLETED',sample),true);assert.deepEqual(await ledger.reserve(a,key,hash),{state:'COMPLETED',claimed:false,cached:sample});assert.equal(await ledger.finish(a,key,hash,winner.lease,'UNKNOWN'),false);assert.equal(attemptCount(),1);});
 await t.test('invalid identity and result rejected before completion',async()=>{await assert.rejects(ledger.reserve('bad',key,hash),/identity/);const k=digest('invalid-result'),c=await ledger.reserve(a,k,hash);await assert.rejects(ledger.finish(a,k,hash,c.lease,'COMPLETED',{...sample,extra:'bad'}),/result/);assert.equal(await ledger.finish(a,k,hash,c.lease,'FAILED_FINAL'),true);});
 await t.test('ambiguous outcomes never reclaim; final failure cannot retry',async()=>{const k=digest('unknown'),c=await ledger.reserve(a,k,hash);assert.equal(await ledger.finish(a,k,hash,c.lease,'UNKNOWN'),true);assert.deepEqual(await ledger.reserve(a,k,hash),{state:'UNKNOWN',claimed:false,cached:null});assert.deepEqual(await ledger.reserve(b,key,hash),{state:'FAILED_FINAL',claimed:false,cached:null});});
 await t.test('expiry and late provider result become UNKNOWN, never reissue',async()=>{const k=digest('expired'),c=await ledger.reserve(a,k,hash);now+=300001;assert.equal(await ledger.finish(a,k,hash,c.lease,'COMPLETED',sample),false);assert.deepEqual(await ledger.reserve(a,k,hash),{state:'UNKNOWN',claimed:false,cached:null});assert.deepEqual(await ledger.reserve(a,k,hash),{state:'UNKNOWN',claimed:false,cached:null});});
 await t.test('lost response after successful INSERT remains reserved without a second claim',async()=>{const k=digest('lost');const real=db;const faultDb={prepare:q=>({bind:(...v)=>({first:async()=>{const result=await real.prepare(q).bind(...v).first();if(q.includes('INSERT INTO'))throw Error('synthetic transport loss');return result;}})})};await assert.rejects(createLedger(faultDb,{now:()=>now}).reserve(a,k,hash),/transport loss/);assert.deepEqual(await ledger.reserve(a,k,hash),{state:'RESERVED',claimed:false,cached:null});});
 await t.test('close and reopen file, complete and uncertain states persist',async()=>{sql.close();({sql,db}=open(file));ledger=createLedger(db,{now:()=>now});assert.deepEqual(await ledger.reserve(a,key,hash),{state:'COMPLETED',claimed:false,cached:sample});assert.deepEqual(await ledger.reserve(a,digest('unknown'),hash),{state:'UNKNOWN',claimed:false,cached:null});assert.deepEqual(await ledger.reserve(a,digest('expired'),hash),{state:'UNKNOWN',claimed:false,cached:null});assert.deepEqual(await ledger.reserve(a,digest('lost'),hash),{state:'RESERVED',claimed:false,cached:null});assert.equal(attemptCount(),1);});
 }finally{sql.close();rmSync(dir,{recursive:true,force:true});}
 });
}
