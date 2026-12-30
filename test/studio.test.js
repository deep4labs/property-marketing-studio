import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { validateProperty, validateAssets, createMarketingGateway, GatewayError, ASSET_KEYS } from '../marketing-gateway.js';

const ownerPassword = 'synthetic-only-admin-token-not-real';
const hookToken = 'synthetic-only-hook-token-not-real';
const idSecret = 'synthetic-only-idempotency-secret-distinct';
const shareToken = 'test-only-share-token-' + 'x'.repeat(30);
const expiredToken = 'test-only-expired-token-' + 'x'.repeat(30);
const revokedToken = 'test-only-revoked-token-' + 'x'.repeat(30);
const property = { name:'Fixture Residence', price:'₹65 lakh', location:'Fixture City', type:'Apartment / Flat', bhk:'3 BHK', language:'both' };
const result = Object.fromEntries(ASSET_KEYS.map(key => [key, `Synthetic ${key}`]));
const hash = x => createHash('sha256').update(x).digest('hex');
const accesses = new Map([
  [hash(shareToken), {id:'fixture-active', expires_at:'2099-01-01T00:00:00Z', is_active:true, max_visitors:25, visitor_count:0}],
  [hash(expiredToken), {id:'fixture-expired', expires_at:'2000-01-01T00:00:00Z', is_active:true, max_visitors:25, visitor_count:0}],
  [hash(revokedToken), {id:'fixture-revoked', expires_at:'2099-01-01T00:00:00Z', is_active:false, max_visitors:25, visitor_count:0}]
]);
const visitors = new Set(), webhookRequests = [];
let stub, app, base, ownerCookie, logs = '', tmp;
const address = async server => { await new Promise(resolve => server.listen(0,'127.0.0.1',resolve)); return `http://127.0.0.1:${server.address().port}`; };
const sendJson = (res,status,data) => { res.writeHead(status,{'Content-Type':'application/json'}); res.end(JSON.stringify(data)); };
const requestBody = async req => { const chunks=[]; for await(const chunk of req) chunks.push(chunk); return JSON.parse(Buffer.concat(chunks).toString() || '{}'); };
const cookieHeader = res => res.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
const get = (url,options={}) => fetch(base+url,{redirect:'manual',...options});
const post = (url,body,cookie=ownerCookie,extra={}) => get(url,{method:'POST',headers:{cookie,'Content-Type':'application/json',...extra},body:JSON.stringify(body)});
const wav = () => {
  // Synthetic silence, not a song or live/synthetic speech provider call.
  const sampleRate=16000,length=sampleRate*2*2,b=Buffer.alloc(44+length);
  b.write('RIFF',0); b.writeUInt32LE(b.length-8,4); b.write('WAVEfmt ',8); b.writeUInt32LE(16,16);
  b.writeUInt16LE(1,20); b.writeUInt16LE(1,22); b.writeUInt32LE(sampleRate,24); b.writeUInt32LE(sampleRate*2,28);
  b.writeUInt16LE(2,32); b.writeUInt16LE(16,34); b.write('data',36); b.writeUInt32LE(length,40); return b;
};
const photo = color => sharp({create:{width:640,height:480,channels:3,background:color}}).jpeg().toBuffer();
function form(photos, voice=wav(), musicOn=false) {
  const data = new FormData();
  for (let i=0;i<photos.length;i++) data.append('photos',new Blob([photos[i]],{type:'image/jpeg'}),`fixture-${i}.jpg`);
  if (voice) data.append('voiceover',new Blob([voice],{type:'audio/wav'}),'fixture.wav');
  for (const [k,v] of Object.entries(property)) data.append(k,v);
  data.append('musicOn',String(musicOn)); return data;
}
const render = data => get('/api/create-video',{method:'POST',headers:{cookie:ownerCookie},body:data});

before(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(),'property-studio-test-'));
  stub = http.createServer(async (req,res) => {
    const url=new URL(req.url,'http://localhost');
    if (url.pathname==='/rest/v1/shared_access') {
      const access=accesses.get(url.searchParams.get('token_hash')?.slice(3));
      return sendJson(res,200,access || null);
    }
    if (url.pathname==='/rest/v1/rpc/register_access_visitor') {
      const body=await requestBody(req),access=[...accesses.values()].find(a=>a.id===body.p_access_id),key=body.p_access_id+':'+body.p_visitor_id;
      if (!access?.is_active || Date.parse(access.expires_at)<=Date.now()) return sendJson(res,200,false);
      if (visitors.has(key)) return sendJson(res,200,true);
      if (access.visitor_count>=access.max_visitors) return sendJson(res,200,false);
      access.visitor_count++; visitors.add(key); return sendJson(res,200,true);
    }
    if (url.pathname==='/synthetic-webhook') {
      const body=await requestBody(req);
      webhookRequests.push({headers:req.headers,body});
      if (req.headers.authorization!==`Bearer ${hookToken}`) return sendJson(res,401,{});
      if (body.property.name==='Fail Fixture') return sendJson(res,503,{});
      if (body.property.name==='Malformed Fixture') return sendJson(res,200,{description:'incomplete'});
      return sendJson(res,200,result);
    }
    return sendJson(res,404,{});
  });
  const stubBase = await address(stub);
  const locator=http.createServer(); const appBase=await address(locator); await new Promise(resolve=>locator.close(resolve));
  base=appBase;
  app=spawn(process.execPath,['server.js'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:tmp,NODE_ENV:'test',PORT:new URL(base).port,
    FFMPEG_PATH:process.env.FFMPEG_PATH||'ffmpeg',ADMIN_TOKEN:ownerPassword,SUPABASE_URL:stubBase,SUPABASE_SECRET_KEY:'synthetic-db-key',
    N8N_MARKETING_ENABLED:'true',N8N_MARKETING_WEBHOOK_URL:stubBase+'/synthetic-webhook',N8N_MARKETING_WEBHOOK_TOKEN:hookToken,N8N_MARKETING_IDEMPOTENCY_SECRET:idSecret},stdio:['ignore','pipe','pipe']});
  app.stdout.on('data',chunk=>logs+=chunk); app.stderr.on('data',chunk=>logs+=chunk);
  for(let i=0;i<100;i++){try{if((await get('/health')).ok)break;}catch{}await new Promise(r=>setTimeout(r,50));}
  assert.equal((await get('/health')).status,200,logs);
  const login=await post('/api/admin/login',{password:ownerPassword},''); assert.equal(login.status,200); ownerCookie=cookieHeader(login);
});
after(async () => { if(app) {app.kill('SIGTERM'); await new Promise(resolve=>app.once('exit',resolve));} if(stub) await new Promise(resolve=>stub.close(resolve)); if(tmp) await fs.rm(tmp,{recursive:true,force:true}); });

test('property input requires scalar facts and valid language; strips unknown fields',()=>{
  const checked=validateProperty({...property,unknown:'ignored'}); assert.equal(checked.unknown,undefined);
  for(const invalid of [{}, {...property,name:[]},{...property,price:' '},{...property,language:'xx'},{...property,description:'x'.repeat(3001)}]) assert.throws(()=>validateProperty(invalid),GatewayError);
});
test('asset contract accepts only five bounded nonempty strings',()=>{
  assert.deepEqual(validateAssets({...result,secret:'ignored'}),result); assert.throws(()=>validateAssets({}),GatewayError);
});
test('gateway disabled and invalid config fail closed, no fetch',async()=>{
  let calls=0; const fetchImpl=async()=>{calls++;return new Response('{}');};
  for (const env of [{},{N8N_MARKETING_ENABLED:'true',N8N_MARKETING_WEBHOOK_URL:'http://insecure.example',N8N_MARKETING_WEBHOOK_TOKEN:hookToken,N8N_MARKETING_IDEMPOTENCY_SECRET:idSecret}]) {
    const g=createMarketingGateway(env,{fetchImpl}); await assert.rejects(g.generate(validateProperty(property),'scope'),e=>e.status===503);
  } assert.equal(calls,0);
});
test('retry gate reuses one signed key and retries only with explicit verified upstream idempotency',async()=>{
  const calls=[]; const g=createMarketingGateway({N8N_MARKETING_ENABLED:'true',N8N_MARKETING_IDEMPOTENCY_VERIFIED:'true',N8N_MARKETING_WEBHOOK_URL:'https://example.invalid/webhook',N8N_MARKETING_WEBHOOK_TOKEN:hookToken,N8N_MARKETING_IDEMPOTENCY_SECRET:idSecret},{sleep:async()=>{},fetchImpl:async(_url,opts)=>{calls.push(opts);return calls.length===1?new Response('{}',{status:503}):Response.json(result);}});
  assert.deepEqual(await g.generate(validateProperty(property),'scope'),result);assert.equal(calls.length,2);assert.equal(calls[0].headers['Idempotency-Key'],calls[1].headers['Idempotency-Key']);
});
test('public health is side effect free; anonymous main and API protected',async()=>{
  assert.deepEqual(await (await get('/health')).json(),{ok:true});assert.equal((await get('/')).status,302);assert.equal((await post('/api/generate',property,'')).status,401);assert.equal(webhookRequests.length,0);
});
test('owner auth, invalid login, forged cookie, no-cache',async()=>{
  assert.equal((await post('/api/admin/login',{password:'bad'},'')).status,401);
  assert.equal((await get('/',{headers:{cookie:'agyan360_owner=fake'}})).status,302);
  const r=await get('/',{headers:{cookie:ownerCookie}});assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);assert.match(await r.text(),/Property Marketing Studio/);
});
test('owner cannot read server source, env, handover, gateway, or test file',async()=>{
  for(const url of ['/server.js','/.env','/marketing-gateway.js','/test/studio.test.js','/docs/HANDOVER.md','/package-lock.json']) assert.equal((await get(url,{headers:{cookie:ownerCookie}})).status,404,url);
});
test('admin actions require separate admin session',async()=>assert.equal((await post('/api/admin/access',{})).status,401));
test('generation rejects cross-origin and malformed body before any upstream call',async()=>{
  const before=webhookRequests.length;assert.equal((await post('/api/generate',property,ownerCookie,{Origin:'https://evil.invalid'})).status,403);
  assert.equal((await post('/api/generate',{...property,location:[] })).status,400);
  assert.equal((await get('/api/generate',{method:'POST',headers:{cookie:ownerCookie,'Content-Type':'application/json'},body:'{'})).status,400);assert.equal(webhookRequests.length,before);
});
test('authenticated same-scope repeats and simultaneous requests produce one webhook call',async()=>{
  const before=webhookRequests.length;const responses=await Promise.all([post('/api/generate',property),post('/api/generate',property)]);
  for(const r of responses){assert.equal(r.status,200);assert.deepEqual(await r.json(),result);}assert.deepEqual(await (await post('/api/generate',property)).json(),result);
  assert.equal(webhookRequests.length,before+1);const request=webhookRequests.at(-1);assert.equal(request.headers.authorization,`Bearer ${hookToken}`);assert.equal(request.headers['idempotency-key'],request.body.idempotencyKey);assert.equal(request.body.property.name,property.name);assert.equal(request.headers.cookie,undefined);
});
let visitorCookie;
test('valid customer link issues visitor and access cookies; repeat preserves one visitor',async()=>{
  const r=await get('/share/'+shareToken);assert.equal(r.status,302);visitorCookie=cookieHeader(r);assert.match(visitorCookie,/agyan360_visitor=/);assert.match(visitorCookie,/agyan360_access=/);
  assert.equal((await get('/',{headers:{cookie:visitorCookie}})).status,200);assert.equal(accesses.get(hash(shareToken)).visitor_count,1);
  const replay=await get('/share/'+shareToken,{headers:{cookie:visitorCookie}});assert.equal(replay.status,302);assert.equal(accesses.get(hash(shareToken)).visitor_count,1);
});
test('raw share cookie missing visitor denied; expired/revoked links denied',async()=>{
  assert.equal((await post('/api/generate',property,`agyan360_access=${shareToken}`)).status,401);
  for(const token of [expiredToken,revokedToken]) {assert.equal((await get('/share/'+token)).status,403);assert.equal((await post('/api/generate',property,`agyan360_access=${token}; agyan360_visitor=${randomUUID()}`)).status,401);}
});
test('different visitor scope uses distinct idempotency result and webhook key',async()=>{
  const before=webhookRequests.length;const r=await post('/api/generate',property,visitorCookie);assert.equal(r.status,200);assert.equal(webhookRequests.length,before+1);assert.notEqual(webhookRequests[0].headers['idempotency-key'],webhookRequests.at(-1).headers['idempotency-key']);
});
test('visitor cap denies unregistered ID but registered visitor remains valid',async()=>{
  accesses.get(hash(shareToken)).visitor_count=25;
  assert.equal((await post('/api/generate',property,`agyan360_access=${shareToken}; agyan360_visitor=${randomUUID()}`)).status,401);
  assert.equal((await get('/',{headers:{cookie:visitorCookie}})).status,200);
});
test('failed upstream response is not duplicated by immediate manual replay or fallback',async()=>{
  const before=webhookRequests.length;const p={...property,name:'Fail Fixture'};
  assert.equal((await post('/api/generate',p)).status,502);assert.equal((await post('/api/generate',p)).status,502);assert.equal(webhookRequests.length,before+1);
});
test('malformed workflow output rejected, not leaked',async()=>{const r=await post('/api/generate',{...property,name:'Malformed Fixture'});assert.equal(r.status,502);assert.match((await r.json()).error,/incomplete/);});
test('revocation invalidates current visitor on next request',async()=>{
  accesses.get(hash(shareToken)).is_active=false;assert.equal((await post('/api/generate',property,visitorCookie)).status,401);
});
test('invalid uploaded photo rejects and releases render slot',async()=>{
  const bad=await render(form([Buffer.from('fake jpg')]));assert.equal(bad.status,400);assert.match((await bad.json()).error,/valid JPEG/);
});
test('invalid WAV rejects and releases render slot',async()=>{
  const bad=await render(form([await photo('blue')],Buffer.from('not wav')));assert.equal(bad.status,400);assert.match((await bad.json()).error,/valid WAV/);
});
async function verifyMp4(res,name) {
  assert.equal(res.status,200, res.status===200?'':await res.text());assert.equal(res.headers.get('content-type'),'video/mp4');assert.match(res.headers.get('content-disposition'),/attachment/);
  const bytes=Buffer.from(await res.arrayBuffer());assert.ok(bytes.length>10000);const file=path.join(tmp,name);await fs.writeFile(file,bytes);
  const probe=spawnSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file],{encoding:'utf8'});
  assert.equal(probe.status,0,probe.stderr);const data=JSON.parse(probe.stdout);const video=data.streams.find(s=>s.codec_type==='video'),audio=data.streams.find(s=>s.codec_type==='audio');
  assert.equal(video.codec_name,'h264');assert.equal(video.width,720);assert.equal(video.height,1280);assert.equal(video.avg_frame_rate,'15/1');assert.equal(audio.codec_name,'aac');assert.ok(Math.abs(Number(data.format.duration)-15)<0.1,data.format.duration);
  console.log(`Validated ${name}: ${bytes.length} bytes, 720x1280, ${video.avg_frame_rate}, ${data.format.duration}s H264/AAC`);
  return file;
}
test('actual one-photo MP4 validates 720x1280, 15fps, duration, H264/AAC',async()=>{await verifyMp4(await render(form([await photo('#aabbcc')])),'one.mp4');});
test('actual eight-photo MP4 validates duration and optional bundled audio path',async()=>{
  // Existing user-provided bundled music path is reused; no new music is generated.
  const photos=await Promise.all(['red','blue','green','orange','pink','purple','yellow','black'].map(photo));
  await verifyMp4(await render(form(photos,wav(),true)),'eight.mp4');assert.doesNotMatch(logs,/Optional background music file is missing/);
});
