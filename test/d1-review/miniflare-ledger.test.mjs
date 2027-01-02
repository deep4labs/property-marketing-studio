// Actual local workerd/D1 emulator, not a hosted Cloudflare or Supabase test.
// Install miniflare@5.20261217.1 into this isolated test directory, then run:
// node --test miniflare-ledger.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {randomUUID,createHash} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {SCHEMA,createLedger} from './ledger.mjs';
const h=s=>createHash('sha256').update(s).digest('hex');
const scope=h('synthetic-scope-a'), other=h('synthetic-scope-b'), payload=h('fictional-payload'), key=h('one-request');
const result={description:'Fictional Sapphire Grove',socialCaption:'Synthetic caption',whatsappMessage:'Synthetic message',adCopy:'Synthetic ad',highlights:'Synthetic highlights'};
test('local D1 binding with persistent workerd storage',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'pms-miniflare-'));
 const id=randomUUID();
 const start=()=>new Miniflare({...convertV4MiniflareOptions({modules:true,script:'export default {fetch(){return new Response("offline fixture")}}',compatibilityDate:'2026-12-17',host:'127.0.0.1',port:0,cf:false,d1Databases:{DB:id}}),resourcePersistencePath:dir});
 let mf=start(),db,ledger,clock=Date.now(),winner;
 try{
 db=await mf.getD1Database('DB');
 await db.prepare(SCHEMA).run();
 await db.prepare('CREATE TABLE fake_attempts (scope TEXT NOT NULL, key TEXT NOT NULL)').run();
 const attempts=async()=>Number(await db.prepare('SELECT count(*) AS n FROM fake_attempts').first('n'));
 ledger=createLedger(db,{now:()=>clock});
 await t.test('two simultaneous binding callers, exactly one real claim and fake attempt',async()=>{
  const outcomes=await Promise.all([1,2].map(async()=>{const c=await createLedger(db,{now:()=>clock}).reserve(scope,key,payload);if(c.claimed)await db.prepare('INSERT INTO fake_attempts VALUES(?,?)').bind(scope,key).run();return c;}));
  assert.equal(outcomes.filter(c=>c.claimed).length,1);
  assert.deepEqual(outcomes.find(c=>!c.claimed),{state:'RESERVED',claimed:false,cached:null});
  winner=outcomes.find(c=>c.claimed);assert.equal(await attempts(),1);
 });
 await t.test('actual D1 batch success with zero changed rows is not a claim',async()=>{
  const [batch]=await db.batch([db.prepare('UPDATE synthetic_kit_reservation SET state=? WHERE scope=? AND request_key=?').bind('UNKNOWN',other,key)]);
  assert.equal(batch.success,true);assert.equal(batch.meta.changes,0);
  assert.deepEqual(await ledger.reserve(scope,key,payload),{state:'RESERVED',claimed:false,cached:null});
  assert.equal(await attempts(),1);
 });
 await t.test('payload mismatch conflicts and another scope cannot finish winner',async()=>{
  assert.equal((await ledger.reserve(scope,key,h('different'))).state,'CONFLICT');
  const c=await ledger.reserve(other,key,payload);assert.equal(c.claimed,true);
  assert.equal(await ledger.finish(other,key,payload,winner.lease,'COMPLETED',result),false);
  assert.equal(await ledger.finish(other,key,payload,c.lease,'FAILED_FINAL'),true);
 });
 await t.test('exact completed replay and wrong lease rejection, no additional attempts',async()=>{
  assert.equal(await ledger.finish(scope,key,payload,randomUUID(),'COMPLETED',result),false);
  assert.equal(await ledger.finish(scope,key,payload,winner.lease,'COMPLETED',result),true);
  assert.deepEqual(await ledger.reserve(scope,key,payload),{state:'COMPLETED',claimed:false,cached:result});
  assert.equal(await ledger.finish(scope,key,payload,winner.lease,'UNKNOWN'),false);
  assert.equal(await attempts(),1);
 });
 const expired=h('expired'),pending=h('pending'),ambig=h('unknown');
 await t.test('expired, failed and uncertain state cannot reserve again',async()=>{
  const e=await ledger.reserve(scope,expired,payload);clock+=300001;
  assert.equal(await ledger.finish(scope,expired,payload,e.lease,'COMPLETED',result),false);
  assert.deepEqual(await ledger.reserve(scope,expired,payload),{state:'UNKNOWN',claimed:false,cached:null});
  const a=await ledger.reserve(scope,ambig,payload);assert.equal(await ledger.finish(scope,ambig,payload,a.lease,'UNKNOWN'),true);
  assert.equal((await ledger.reserve(scope,ambig,payload)).claimed,false);
  assert.equal((await ledger.reserve(other,key,payload)).state,'FAILED_FINAL');
  assert.equal((await ledger.reserve(scope,pending,payload)).claimed,true);
 });
 await t.test('dispose and open a new runtime over persisted D1 disk storage',async()=>{
  await mf.dispose();mf=start();db=await mf.getD1Database('DB');ledger=createLedger(db,{now:()=>clock});
  assert.deepEqual(await ledger.reserve(scope,key,payload),{state:'COMPLETED',claimed:false,cached:result});
  assert.deepEqual(await ledger.reserve(scope,pending,payload),{state:'RESERVED',claimed:false,cached:null});
  assert.deepEqual(await ledger.reserve(scope,expired,payload),{state:'UNKNOWN',claimed:false,cached:null});
  assert.deepEqual(await ledger.reserve(scope,ambig,payload),{state:'UNKNOWN',claimed:false,cached:null});
  assert.deepEqual(await ledger.reserve(other,key,payload),{state:'FAILED_FINAL',claimed:false,cached:null});
  assert.equal(await attempts(),1);
 });
 }finally{await mf.dispose();rmSync(dir,{recursive:true,force:true});}
});
