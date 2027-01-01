// SANITIZED EQUIVALENT, not a copy of deployed Supabase/RPC or recovered private SQL.
// Disposable PostgreSQL native server. No production credentials/data, hosted DB or provider.
// Reproduce: npm install --ignore-scripts embedded-postgres@17.12.0-beta.19 pg@8.16.3 ; node native-concurrency-test.mjs
import EmbeddedPostgres from 'embedded-postgres';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {randomBytes} from 'node:crypto';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=await fs.mkdtemp(path.join(os.tmpdir(),'pms-native-pg17-fixture-'));
const probe=net.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));
const options={databaseDir:path.join(root,'cluster'),port,user:'fixture_admin',password:randomBytes(32).toString('base64url'),authMethod:'scram-sha-256',persistent:true,autoRehydrateSymlinks:true,postgresFlags:['-h','127.0.0.1','-c','unix_socket_directories=','-c','shared_buffers=32MB','-c','max_connections=12'],onLog:s=>{if(/FATAL|starting PostgreSQL|ready to accept connections|listening on/.test(s))console.log('SERVER',s.trim());}};
let pg=new EmbeddedPostgres(options),running=false,connections=[],passed=0;
const pass=msg=>{passed++;console.log(`PASS ${passed}: ${msg}`);};
async function connect(service=false){const c=pg.getPgClient('postgres','127.0.0.1');await c.connect();connections.push(c);await c.query("SET statement_timeout='8s'");if(service)await c.query('SET ROLE fixture_service');return c;}
async function endAll(){await Promise.all(connections.map(c=>c.end().catch(()=>{})));connections=[];}
async function scalar(c,q,values=[]){const {rows}=await c.query(q,values);return Object.values(rows[0])[0];}
async function waitBlocked(observer,waitingPid,blockingPid){for(let i=0;i<100;i++){const {rows:[row]}=await observer.query('SELECT pg_blocking_pids($1) AS blockers, wait_event_type,wait_event FROM pg_stat_activity WHERE pid=$1',[waitingPid]);if(row?.wait_event_type==='Lock'&&row.blockers.includes(blockingPid)){console.log(`OBSERVED native lock wait: pid=${waitingPid}, blocker=${blockingPid}, event=${row.wait_event_type}/${row.wait_event}`);return;}await sleep(20);}throw Error('Expected concurrent session never observed waiting on the held database transaction.');}
const schema=`
CREATE ROLE fixture_service NOLOGIN;
CREATE ROLE fixture_anon NOLOGIN;
CREATE SCHEMA fixture_gate;
GRANT USAGE ON SCHEMA fixture_gate TO fixture_service,fixture_anon;
CREATE TABLE fixture_gate.invites(id bigint PRIMARY KEY, active boolean NOT NULL, expires_at timestamptz NOT NULL, max_visitors int NOT NULL CHECK(max_visitors>=1), visitor_count int NOT NULL DEFAULT 0 CHECK(visitor_count>=0 AND visitor_count<=max_visitors));
CREATE TABLE fixture_gate.visitors(invite_id bigint NOT NULL REFERENCES fixture_gate.invites(id) ON DELETE CASCADE, visitor text NOT NULL, PRIMARY KEY(invite_id,visitor));
ALTER TABLE fixture_gate.invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE fixture_gate.visitors ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON fixture_gate.invites,fixture_gate.visitors FROM PUBLIC,fixture_service,fixture_anon;
-- Equivalent atomic semantics implemented explicitly with one row lock per invitation.
CREATE FUNCTION fixture_gate.admit(p_invite bigint,p_visitor text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,fixture_gate AS $$
DECLARE row_inv fixture_gate.invites%ROWTYPE;
BEGIN
 SELECT * INTO row_inv FROM fixture_gate.invites WHERE id=p_invite FOR UPDATE;
 IF NOT FOUND OR NOT row_inv.active OR row_inv.expires_at<=clock_timestamp() THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM fixture_gate.visitors WHERE invite_id=p_invite AND visitor=p_visitor) THEN RETURN true; END IF;
 IF row_inv.visitor_count>=row_inv.max_visitors THEN RETURN false; END IF;
 INSERT INTO fixture_gate.visitors VALUES(p_invite,p_visitor);
 UPDATE fixture_gate.invites SET visitor_count=visitor_count+1 WHERE id=p_invite;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION fixture_gate.admit(bigint,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION fixture_gate.admit(bigint,text) TO fixture_service;
CREATE TABLE fixture_gate.reservations(scope text NOT NULL, request_key text NOT NULL, payload_hash text NOT NULL, lease text NOT NULL, deadline timestamptz NOT NULL, state text NOT NULL CHECK(state IN ('RESERVED','COMPLETED','FAILED_FINAL','UNKNOWN')),attempt_count int NOT NULL DEFAULT 1 CHECK(attempt_count=1),cached jsonb,PRIMARY KEY(scope,request_key),CHECK((state='COMPLETED')=(cached IS NOT NULL)));
ALTER TABLE fixture_gate.reservations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON fixture_gate.reservations FROM PUBLIC,fixture_service,fixture_anon;
-- Only the insert winner may claim. Every subsequent state prevents reissue.
CREATE FUNCTION fixture_gate.reserve(p_scope text,p_key text,p_hash text,p_lease text) RETURNS TABLE(outcome text,claimed boolean,cached_result jsonb) LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,fixture_gate AS $$
DECLARE inserted int; row_res fixture_gate.reservations%ROWTYPE;
BEGIN
 INSERT INTO fixture_gate.reservations(scope,request_key,payload_hash,lease,deadline,state) VALUES(p_scope,p_key,p_hash,p_lease,clock_timestamp()+interval '5 minutes','RESERVED') ON CONFLICT(scope,request_key) DO NOTHING;
 GET DIAGNOSTICS inserted=ROW_COUNT;
 IF inserted=1 THEN RETURN QUERY SELECT 'RESERVED'::text,true,NULL::jsonb; RETURN; END IF;
 SELECT * INTO row_res FROM fixture_gate.reservations WHERE scope=p_scope AND request_key=p_key FOR UPDATE;
 IF row_res.payload_hash<>p_hash THEN RETURN QUERY SELECT 'CONFLICT'::text,false,NULL::jsonb; RETURN; END IF;
 IF row_res.state='RESERVED' AND row_res.deadline<=clock_timestamp() THEN
  UPDATE fixture_gate.reservations SET state='UNKNOWN' WHERE scope=p_scope AND request_key=p_key;
  RETURN QUERY SELECT 'UNKNOWN'::text,false,NULL::jsonb; RETURN;
 END IF;
 RETURN QUERY SELECT row_res.state,false,row_res.cached;
END $$;
CREATE FUNCTION fixture_gate.finish(p_scope text,p_key text,p_hash text,p_lease text,p_state text,p_cached jsonb) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,fixture_gate AS $$
DECLARE changed int;
BEGIN
 IF p_state NOT IN('COMPLETED','FAILED_FINAL','UNKNOWN') OR ((p_state='COMPLETED')<>(p_cached IS NOT NULL)) THEN RETURN false; END IF;
 UPDATE fixture_gate.reservations SET state=p_state,cached=p_cached WHERE scope=p_scope AND request_key=p_key AND payload_hash=p_hash AND lease=p_lease AND state='RESERVED' AND deadline>clock_timestamp();
 GET DIAGNOSTICS changed=ROW_COUNT; RETURN changed=1;
END $$;
REVOKE ALL ON FUNCTION fixture_gate.reserve(text,text,text,text), fixture_gate.finish(text,text,text,text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION fixture_gate.reserve(text,text,text,text), fixture_gate.finish(text,text,text,text,text,jsonb) TO fixture_service;
INSERT INTO fixture_gate.invites VALUES(1,true,clock_timestamp()+interval '1 hour',1,0),(2,true,clock_timestamp()+interval '1 hour',2,0),(3,true,clock_timestamp()-interval '1 second',1,0);
`;
const admit=(c,id,v)=>scalar(c,'SELECT fixture_gate.admit($1,$2)',[id,v]);
const reservation=async(c,scope,key,hash,lease)=>(await c.query('SELECT * FROM fixture_gate.reserve($1,$2,$3,$4)',[scope,key,hash,lease])).rows[0];
const finish=(c,scope,key,hash,lease,state,cached=null)=>scalar(c,'SELECT fixture_gate.finish($1,$2,$3,$4,$5,$6::jsonb)',[scope,key,hash,lease,state,cached===null?null:JSON.stringify(cached)]);
const inviteRows=async(c)=>(await c.query('SELECT i.id::int,i.visitor_count,count(v.visitor)::int AS rows FROM fixture_gate.invites i LEFT JOIN fixture_gate.visitors v ON i.id=v.invite_id GROUP BY i.id,i.visitor_count ORDER BY i.id')).rows;
const ledgerRows=async(c)=>(await c.query('SELECT scope,request_key,payload_hash,state,attempt_count,cached FROM fixture_gate.reservations ORDER BY scope,request_key')).rows;
try{
 await pg.initialise();await pg.start();running=true;
 let observer=await connect();console.log('ENGINE:',await scalar(observer,'SELECT version()'));assert.match(await scalar(observer,'SELECT version()'),/^PostgreSQL 17\.12 /);const start=await scalar(observer,'SELECT pg_postmaster_start_time()');
 await observer.query(schema);
 let a=await connect(true),b=await connect(true),c=await connect(true);
 const pids=await Promise.all([observer,a,b,c].map(c=>scalar(c,'SELECT pg_backend_pid()')));assert.equal(new Set(pids).size,4);console.log('INDEPENDENT SESSION PIDs [observer,A,B,C]:',pids.join(','));pass('native PostgreSQL 17.12, four distinct concurrent network connections');
 const roles=await Promise.all([a,b,c].map(c=>scalar(c,'SELECT current_user')));assert.deepEqual(roles,['fixture_service','fixture_service','fixture_service']);
 for(const sql of ['SELECT * FROM fixture_gate.invites','SELECT * FROM fixture_gate.visitors','SELECT * FROM fixture_gate.reservations'])await assert.rejects(a.query(sql),e=>e.code==='42501');
 const anon=await connect();await anon.query('SET ROLE fixture_anon');await assert.rejects(admit(anon,1,'forbidden'),e=>e.code==='42501');await assert.rejects(reservation(anon,'scope-a','forbidden','hash','lease'),e=>e.code==='42501');pass('ordinary role denied RPC; service role denied direct table access');
 // Force genuine overlap. Keep A transaction open, observe B blocked, prove B invite independent through C.
 await a.query('BEGIN');assert.equal(await admit(a,1,'visitor-one'),true);
 const waitingVisitor=admit(b,1,'visitor-two');await waitBlocked(observer,pids[2],pids[1]);
 assert.equal(await admit(c,2,'visitor-one'),true);pass('invite B admits same visitor while invite A row remains locked (independent scope)');
 await a.query('COMMIT');assert.equal(await waitingVisitor,false);
 assert.deepEqual(await inviteRows(observer),[{id:1,visitor_count:1,rows:1},{id:2,visitor_count:1,rows:1},{id:3,visitor_count:0,rows:0}]);pass('cap=1 simultaneous distinct visitors: exactly one admitted, one row, no phantom');
 assert.equal(await admit(b,1,'visitor-one'),true);assert.equal(await admit(c,2,'visitor-one'),true);assert.equal(await admit(c,2,'visitor-two'),true);assert.deepEqual(await inviteRows(observer),[{id:1,visitor_count:1,rows:1},{id:2,visitor_count:2,rows:2},{id:3,visitor_count:0,rows:0}]);pass('same visitor replay at cap does not increment; same visitor across invitations isolated');
 assert.equal(await admit(a,3,'visitor-expired'),false);await observer.query('UPDATE fixture_gate.invites SET active=false WHERE id=1');assert.equal(await admit(a,1,'visitor-one'),false);assert.equal(await admit(b,1,'new-after-revoke'),false);assert.equal(await admit(c,2,'visitor-one'),true);pass('expired and revoked invitations deny new and known visitors; other invite unaffected');
 await observer.query("UPDATE fixture_gate.invites SET expires_at=clock_timestamp()-interval '1 second' WHERE id=2");assert.equal(await admit(c,2,'visitor-one'),false);assert.equal(await admit(b,2,'new-after-expiry'),false);assert.deepEqual(await inviteRows(observer),[{id:1,visitor_count:1,rows:1},{id:2,visitor_count:2,rows:2},{id:3,visitor_count:0,rows:0}]);pass('expiry rejects existing replay and new visitors without changing history');
 // Durable unique reservation and one mock attempt (not a provider).
 const fakeAttempts=new Map();const fakeAttempt=(scope,key,claim)=>{if(claim)fakeAttempts.set(`${scope}/${key}`,(fakeAttempts.get(`${scope}/${key}`)||0)+1);};
 await a.query('BEGIN');const first=await reservation(a,'scope-a','key-main','hash-ok','lease-a');assert.deepEqual(first,{outcome:'RESERVED',claimed:true,cached_result:null});
 const waitingReserve=reservation(b,'scope-a','key-main','hash-ok','lease-b');await waitBlocked(observer,pids[2],pids[1]);
 const independent=await reservation(c,'scope-b','key-main','hash-ok','lease-scope-b');assert.equal(independent.claimed,true);fakeAttempt('scope-b','key-main',independent.claimed);pass('independent scope can reserve same key while first scope unique claim is locked');
 await a.query('COMMIT');const duplicate=await waitingReserve;assert.deepEqual(duplicate,{outcome:'RESERVED',claimed:false,cached_result:null});fakeAttempt('scope-a','key-main',first.claimed);fakeAttempt('scope-a','key-main',duplicate.claimed);assert.equal(fakeAttempts.get('scope-a/key-main'),1);pass('two genuine concurrent same-scope claims: one winner and exactly one simulated provider attempt');
 assert.deepEqual(await reservation(b,'scope-a','key-main','different-payload','lease-b'),{outcome:'CONFLICT',claimed:false,cached_result:null});assert.equal(await finish(b,'scope-a','key-main','hash-ok','lease-b','COMPLETED',{demo:'wrong'}),false);assert.equal(await finish(b,'scope-a','key-main','bad-hash','lease-a','COMPLETED',{demo:'wrong'}),false);pass('payload conflict and wrong lease/hash completion rejected');
 const cached={fixture:'completed synthetic result'};assert.equal(await finish(a,'scope-a','key-main','hash-ok','lease-a','COMPLETED',cached),true);assert.deepEqual(await reservation(b,'scope-a','key-main','hash-ok','lease-b'),{outcome:'COMPLETED',claimed:false,cached_result:cached});assert.equal(await finish(a,'scope-a','key-main','hash-ok','lease-a','UNKNOWN'),false);assert.equal(fakeAttempts.get('scope-a/key-main'),1);pass('completed result replay exact; terminal state immutable; no extra attempt');
 let unknown=await reservation(a,'scope-a','key-unknown','hash-unknown','lease-unknown');assert.equal(unknown.claimed,true);fakeAttempt('scope-a','key-unknown',unknown.claimed);assert.equal(await finish(a,'scope-a','key-unknown','hash-unknown','lease-unknown','UNKNOWN'),true);unknown=await reservation(b,'scope-a','key-unknown','hash-unknown','lease-other');assert.deepEqual(unknown,{outcome:'UNKNOWN',claimed:false,cached_result:null});fakeAttempt('scope-a','key-unknown',unknown.claimed);assert.equal(fakeAttempts.get('scope-a/key-unknown'),1);pass('ambiguous UNKNOWN result never reclaims or retries');
 const expired=await reservation(a,'scope-a','key-expired','hash-expired','lease-expired');assert.equal(expired.claimed,true);await observer.query("UPDATE fixture_gate.reservations SET deadline=clock_timestamp()-interval '1 second' WHERE request_key='key-expired'");assert.equal(await finish(a,'scope-a','key-expired','hash-expired','lease-expired','COMPLETED',{fixture:'late'}),false);assert.deepEqual(await reservation(b,'scope-a','key-expired','hash-expired','lease-new'),{outcome:'UNKNOWN',claimed:false,cached_result:null});pass('expired RESERVED uncertain state becomes UNKNOWN without reclaim or stale completion');
 const finalFailure=await reservation(a,'scope-a','key-fail','hash-fail','lease-fail');assert.equal(finalFailure.claimed,true);assert.equal(await finish(a,'scope-a','key-fail','hash-fail','lease-fail','FAILED_FINAL'),true);assert.deepEqual(await reservation(b,'scope-a','key-fail','hash-fail','lease-new'),{outcome:'FAILED_FINAL',claimed:false,cached_result:null});pass('terminal final failure replay cannot create another claim');
 const durablePending=await reservation(a,'scope-a','key-pending','hash-pending','lease-pending');assert.equal(durablePending.claimed,true);assert.ok((await ledgerRows(observer)).every(r=>r.attempt_count===1));
 const beforeInvites=await inviteRows(observer),beforeLedger=await ledgerRows(observer);await endAll();await pg.stop();running=false;await sleep(50);
 // New postmaster, same data directory; do not initialize again.
 pg=new EmbeddedPostgres(options);await pg.start();running=true;observer=await connect();a=await connect(true);b=await connect(true);
 const resumed=await scalar(observer,'SELECT pg_postmaster_start_time()');assert.ok(resumed.getTime()>start.getTime());const newPids=await Promise.all([observer,a,b].map(c=>scalar(c,'SELECT pg_backend_pid()')));assert.equal(new Set(newPids).size,3);console.log('RESTART native postmaster start timestamps differ; new PIDs [observer,A,B]:',newPids.join(','));
 assert.deepEqual(await inviteRows(observer),beforeInvites);assert.deepEqual(await ledgerRows(observer),beforeLedger);pass('native server stop/restart from same on-disk cluster persists every invite and reservation');
 assert.equal(await admit(a,1,'visitor-one'),false);assert.equal(await admit(b,2,'visitor-one'),false);assert.deepEqual(await reservation(a,'scope-a','key-main','hash-ok','lease-after-restart'),{outcome:'COMPLETED',claimed:false,cached_result:cached});assert.deepEqual(await reservation(b,'scope-a','key-unknown','hash-unknown','lease-after-restart'),{outcome:'UNKNOWN',claimed:false,cached_result:null});assert.deepEqual(await reservation(a,'scope-a','key-expired','hash-expired','lease-after-restart'),{outcome:'UNKNOWN',claimed:false,cached_result:null});assert.deepEqual(await reservation(b,'scope-a','key-pending','hash-pending','lease-after-restart'),{outcome:'RESERVED',claimed:false,cached_result:null});assert.deepEqual(await reservation(b,'scope-a','key-main','wrong-hash','lease-after-restart'),{outcome:'CONFLICT',claimed:false,cached_result:null});assert.deepEqual(await ledgerRows(observer),beforeLedger);pass('post-restart replay: completed, unknown, outstanding reserved and conflict all preserve records; zero reclaims');
 console.log(`TOTAL ${passed}/${passed} native PostgreSQL sanitized-equivalent checks PASS; one mock attempt for concurrent same-scope request, no provider or live DB. This is NOT the deployed live RPC or hosted durable store.`);
}finally{await endAll();if(running)await pg.stop();await fs.rm(root,{recursive:true,force:true});console.log('Disposable on-disk database and synthetic credentials removed.');}
