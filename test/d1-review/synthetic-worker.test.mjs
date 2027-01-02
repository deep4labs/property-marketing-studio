import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {SCHEMA} from './ledger.mjs';
const token=randomBytes(32).toString('base64url');
const property={name:'Sapphire Grove',type:'Apartment',price:'65 lakh',bhk:'2BHK',area:'1050 sq ft',location:'Sample City',status:'',possession:'',amenities:'',description:'Fictional synthetic staging only',broker:'',phone:'',language:'en'};
const key=createHash('sha256').update('synthetic-http-key').digest('hex');
const contents=f=>readFileSync(new URL(f,import.meta.url),'utf8');
test('local synthetic worker HTTP auth, validation and durable replay',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'pms-worker-test-')),id=randomUUID();
 const start=()=>new Miniflare({...convertV4MiniflareOptions({modules:[
  {type:'ESModule',path:'synthetic-worker.mjs',contents:contents('./synthetic-worker.mjs')},
  {type:'ESModule',path:'ledger.mjs',contents:contents('./ledger.mjs')}
 ],compatibilityDate:'2026-12-17',host:'127.0.0.1',port:0,cf:false,d1Databases:{DB:id},bindings:{PMS_STAGE_TOKEN:token}}),resourcePersistencePath:dir});
 let mf=start(),db;
 const request=(body={property,idempotencyKey:key},opts={})=>mf.dispatchFetch('http://localhost/synthetic-kit',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,'Idempotency-Key':key,...opts},body:JSON.stringify(body)});
 const count=async()=>Number(await db.prepare('SELECT count(*) AS n FROM synthetic_fake_attempts').first('n'));
 let first;
 try{
 db=await mf.getD1Database('DB');await db.prepare(SCHEMA).run();await db.prepare('CREATE TABLE synthetic_fake_attempts (scope TEXT,request_key TEXT,PRIMARY KEY(scope,request_key))').run();
 await t.test('anonymous and invalid bearer rejected, no fake attempt',async()=>{
  assert.equal((await request(undefined,{Authorization:''})).status,401);assert.equal((await request(undefined,{Authorization:'Bearer invalid'})).status,401);assert.equal(await count(),0);
 });
 await t.test('real customer-shaped input, wrong key/header, flat body, malformed/oversize rejected',async()=>{
  for(const resp of [await request({property:{...property,name:'Not the fictional fixture'},idempotencyKey:key}),await request(undefined,{'Idempotency-Key':'bad'}),await request(property),await request({property:{...property,description:'x'.repeat(9000)},idempotencyKey:key}),await request(undefined,{'Content-Type':'text/plain'})])assert.equal(resp.status,400);
  assert.equal(await count(),0);
 });
 await t.test('concurrent requests return actual result or in-progress; exactly one fake attempt',async()=>{
  const responses=await Promise.all([request(),request()]);assert.ok(responses.some(r=>r.status===200));assert.ok(responses.every(r=>[200,409].includes(r.status)));
  first=await responses.find(r=>r.status===200).json();assert.equal(Object.keys(first).length,5);
  assert.equal(await count(),1);
 });
 await t.test('replay returns exact five outputs with no additional attempt',async()=>{
  const r=await request();assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'no-store');assert.deepEqual(await r.json(),first);assert.equal(await count(),1);
 });
 await t.test('same request key with altered language conflicts without output or attempt',async()=>{
  assert.equal((await request({property:{...property,language:'hi'},idempotencyKey:key})).status,409);assert.equal(await count(),1);
 });
 await t.test('deterministic failure becomes UNKNOWN; retry does not reissue after recovery',async()=>{
  const badKey=createHash('sha256').update('fixture-failure-key').digest('hex');
  await db.exec(`CREATE TRIGGER synthetic_failure BEFORE INSERT ON synthetic_fake_attempts WHEN NEW.request_key='${badKey}' BEGIN SELECT RAISE(ABORT,'synthetic failure'); END`);
  const b={property,idempotencyKey:badKey},opts={'Idempotency-Key':badKey};
  assert.equal((await request(b,opts)).status,503);
  assert.equal(await db.prepare('SELECT state FROM synthetic_kit_reservation WHERE request_key=?').bind(badKey).first('state'),'UNKNOWN');
  await db.exec('DROP TRIGGER synthetic_failure');
  assert.equal((await request(b,opts)).status,503);
  assert.equal(await count(),1);
 });
 await t.test('runtime restart keeps replay and never reissues fake attempt',async()=>{
  await mf.dispose();mf=start();db=await mf.getD1Database('DB');
  const r=await request();assert.equal(r.status,200);assert.deepEqual(await r.json(),first);assert.equal(await count(),1);
 });
 await t.test('persisted fake effect with failed completion is uncertain; fresh runtime replay never repeats it',async()=>{
  const lostKey=createHash('sha256').update('fixture-completion-failure').digest('hex');
  const body={property,idempotencyKey:lostKey},opts={'Idempotency-Key':lostKey};
  const attemptsFor=async()=>Number(await db.prepare('SELECT count(*) AS n FROM synthetic_fake_attempts WHERE request_key=?').bind(lostKey).first('n'));
  const row=async()=>db.prepare('SELECT state,cached FROM synthetic_kit_reservation WHERE request_key=?').bind(lostKey).first();
  // Fail ONLY the completion transition. The separate fake effect insert commits first;
  // the fallback UNKNOWN transition is allowed. No real provider or hosted service.
  await db.exec(`CREATE TRIGGER synthetic_completion_failure BEFORE UPDATE OF state ON synthetic_kit_reservation WHEN NEW.request_key='${lostKey}' AND NEW.state='COMPLETED' BEGIN SELECT RAISE(ABORT,'synthetic completion acknowledgement failure'); END`);
  const resp=await request(body,opts);assert.equal(resp.status,503);
  assert.deepEqual(await resp.json(),{error:'Completion uncertain'});
  assert.equal(await attemptsFor(),1);assert.equal(await count(),2);
  assert.deepEqual(await row(),{state:'UNKNOWN',cached:null});
  await db.exec('DROP TRIGGER synthetic_completion_failure');
  // Restart with the same on-disk D1 resources after the completion fault is gone.
  await mf.dispose();mf=start();db=await mf.getD1Database('DB');
  assert.equal(await attemptsFor(),1);assert.deepEqual(await row(),{state:'UNKNOWN',cached:null});
  for(const retry of await Promise.all([request(body,opts),request(body,opts)])){
   assert.equal(retry.status,503);assert.deepEqual(await retry.json(),{error:'Request ended without verified completion'});
  }
  assert.equal(await count(),2);assert.equal(await attemptsFor(),1);assert.deepEqual(await row(),{state:'UNKNOWN',cached:null});
 });
 }finally{await mf.dispose();rmSync(dir,{recursive:true,force:true});}
});
