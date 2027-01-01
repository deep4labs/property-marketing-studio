// Local only: the 17 reviewed files must be supplied privately, never in Git.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { PREVIEW_MANIFEST, PREVIEW_TOTAL_BYTES } from '../private-voice-preview.js';
const source=process.env.PMS_PRIVATE_PREVIEW_DIR;
assert.ok(source,'Supply PMS_PRIVATE_PREVIEW_DIR from the private verified archive outside Git.');
const names=Object.keys(PREVIEW_MANIFEST), files=new Map(), sha=bytes=>createHash('sha256').update(bytes).digest('hex');
for(const name of names){const meta=PREVIEW_MANIFEST[name];const bytes=await fs.readFile(path.join(source,meta.route.slice(1)));assert.equal(bytes.length,meta.bytes);assert.equal(sha(bytes),meta.sha256);files.set(name,bytes);}
assert.equal(files.size,17);assert.equal([...files.values()].reduce((sum,b)=>sum+b.length,0),PREVIEW_TOTAL_BYTES);
const pw='fixture-'+randomBytes(32).toString('base64url');
const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'pms-private-voice-test-'));
async function start(fixture=true){const p=http.createServer();await new Promise(r=>p.listen(0,'127.0.0.1',r));const port=p.address().port;await new Promise(r=>p.close(r));const base=`http://127.0.0.1:${port}`;const app=spawn(process.execPath,['server.js'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:tmp,NODE_ENV:'test',PORT:String(port),STUDIO_SYNTHETIC_FIXTURE_MODE:String(fixture),ADMIN_TOKEN:pw},stdio:['ignore','pipe','pipe']});let logs='';app.stdout.on('data',x=>logs+=x);app.stderr.on('data',x=>logs+=x);for(let i=0;i<100;i++){try{if((await fetch(base+'/health')).ok)break}catch{}await new Promise(r=>setTimeout(r,50));}assert.equal((await fetch(base+'/health')).status,200,logs);return {app,base,stop:()=>{app.kill('SIGTERM');return new Promise(r=>app.once('exit',r));}};}
async function login(base){const response=await fetch(base+'/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:pw})});assert.equal(response.status,200);return response.headers.getSetCookie()[0].split(';')[0];}
const form=entries=>{const result=new FormData();for(const [name,bytes] of entries)result.append('files',new Blob([bytes]),name);return result;};
async function checkPrivateBrowser(base){
 const require=createRequire(import.meta.url);const {chromium}=require('playwright');let opts={headless:true};
 if(process.env.PMS_TEST_BROWSER_MODULE){const p=(await import(process.env.PMS_TEST_BROWSER_MODULE)).default;opts={...opts,executablePath:await p.executablePath(),args:p.args};}
 const browser=await chromium.launch(opts);const ctx=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});const page=await ctx.newPage();const errors=[];const ranged=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()===206&&/\.mp4|\.wav/.test(r.url()))ranged.push(r.url());});
 try{await page.goto(base+'/voice-preview/');assert.match(page.url(),/\/login$/);await page.locator('#password').fill(pw);await page.locator('#go').click();await page.waitForURL(base+'/');await page.getByRole('link',{name:'Private verified voice preview'}).click();await page.waitForURL(base+'/voice-preview/');
  assert.match(await page.locator('main').innerText(),/No private preview files are loaded yet/);
  const entries=Object.values(PREVIEW_MANIFEST);
  const inputs=page.locator('input[type=file]');await inputs.nth(0).setInputFiles(entries.filter(x=>!x.route.startsWith('/assets/')).map(meta=>path.join(source,meta.route.slice(1))));await inputs.nth(1).setInputFiles(entries.filter(x=>x.route.startsWith('/assets/')).map(meta=>path.join(source,meta.route.slice(1))));
  const uploadResponse=page.waitForResponse(r=>r.url()===base+'/voice-preview/upload');await page.getByRole('button',{name:'Verify and load complete private preview'}).click();const post=await uploadResponse;assert.equal(post.status(),303);assert.equal(await post.request().headerValue('origin'),base);await page.waitForURL(base+'/voice-preview/');console.log('PASS actual browser setup form: owner login, 4+13 file selections, one same-origin multipart POST 303');
  assert.match(await page.title(),/Private review/);assert.equal(await page.locator('[role="tab"]').count(),5);
  const video=page.locator('video');const audio=page.locator('audio');
  for(const lang of ['en','hi']){
   if(lang==='hi')await page.locator('[data-lang="hi"]').click();
   const suffix=lang==='hi'?'-hi':'';assert.match(await audio.getAttribute('src'),new RegExp(`sample-voice${suffix}\\.wav$`));assert.match(await video.locator('source').getAttribute('src'),new RegExp(`sample-video${suffix}\\.mp4$`));
   await audio.evaluate(async a=>{await a.play()});await page.waitForFunction(()=>document.querySelector('audio').currentTime>0.1);await audio.evaluate(a=>a.pause());
   await video.evaluate(async v=>{await v.play()});await page.waitForFunction(()=>document.querySelector('video').currentTime>0.1);assert.ok(Math.abs((await video.evaluate(v=>v.duration))-15)<0.1);await video.evaluate(v=>v.pause());
   const download=page.waitForEvent('download');await page.locator(`a[download][href="assets/sample-voice${suffix}.wav"]`).click();const wav=await download;assert.equal(sha(await fs.readFile(await wav.path())),PREVIEW_MANIFEST[`sample-voice${suffix}.wav`].sha256);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);console.log(`PASS actual ${lang} WAV/MP4 browser playback and exact WAV download`);
  }
  assert.ok(ranged.some(url=>url.endsWith('.mp4'))&&ranged.some(url=>url.endsWith('.wav')),'actual browser requested media byte ranges');assert.deepEqual(errors,[]);console.log(`PASS real Chromium ${browser.version()} media ranges, bilingual switching, downloads and mobile layout`);
 }finally{await ctx.close();await browser.close();}
}
test('private exact upload, serving, media ranges, browser and restart isolation',async()=>{
 const first=await start();let {base}=first;let cookie;const call=(url,opts={})=>fetch(base+'/voice-preview'+url,{redirect:'manual',...opts});const get=(url,headers={})=>call(url,{headers:{cookie,...headers}});const upload=(entries,headers={origin:base})=>call('/upload',{method:'POST',headers:{cookie,...headers},body:form(entries)});
 try{
  assert.equal((await call('/')).status,302);assert.equal((await call('/assets/sample-voice.wav')).status,401);assert.equal((await call('/setup',{headers:{cookie:'agyan360_owner=forged'}})).status,401);assert.equal((await call('/assets/sample-video.mp4',{headers:{cookie:'agyan360_visitor=aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa; agyan360_access=forged'}})).status,401);
  assert.equal((await call('/upload',{method:'POST',headers:{origin:base},body:form([['index.html',files.get('index.html')]])})).status,401);
  cookie=await login(base);let r=await get('/');assert.equal(r.status,200);assert.match(await r.text(),/No private preview files are loaded yet/);assert.match(r.headers.get('content-security-policy'),/form-action 'self'/);assert.equal(r.headers.get('referrer-policy'),'same-origin');assert.equal((await get('/assets/sample-voice.wav')).status,404);
  assert.equal((await get('')).status,308);assert.equal((await get('')).headers.get('location'),'/voice-preview/');
  assert.equal((await upload([['index.html',files.get('index.html')]],{})).status,403);
  assert.equal((await upload([['index.html',files.get('index.html')]],{origin:'https://evil.invalid'})).status,403);
  assert.equal((await upload([['index.html',files.get('index.html')]],{origin:base,'sec-fetch-site':'cross-site'})).status,403);
  assert.equal((await upload([['index.html',files.get('index.html')]])).status,400);
  const forged=Buffer.from(files.get('index.html'));forged[0]^=1;assert.equal((await upload([['index.html',forged]])).status,400);
  assert.equal((await upload([['untrusted.html',files.get('index.html')]])).status,400);
  assert.equal((await upload([['index.html',files.get('index.html')],['index.html',files.get('index.html')]])).status,400);
  assert.equal((await upload([['../index.html',files.get('index.html')]])).status,400);
  assert.equal((await upload([['index.html',Buffer.alloc(PREVIEW_MANIFEST['index.html'].bytes+1)]])).status,400);
  assert.equal((await get('/assets/sample-video.mp4')).status,404);assert.match(await (await get('/')).text(),/No private preview files are loaded yet/);
  r=await upload([...files]);assert.equal(r.status,303,await r.text());assert.equal(r.headers.get('location'),'/voice-preview/');
  for(const [name,meta] of Object.entries(PREVIEW_MANIFEST)){
   r=await get(meta.route);assert.equal(r.status,200,name);assert.equal(r.headers.get('content-type'),meta.type);assert.equal(Number(r.headers.get('content-length')),meta.bytes);assert.equal(sha(Buffer.from(await r.arrayBuffer())),meta.sha256,name);assert.match(r.headers.get('cache-control'),/no-store/);assert.match(r.headers.get('x-robots-tag'),/noindex/);assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);assert.equal(r.headers.get('referrer-policy'),'no-referrer');
  }
  r=await get('/');assert.equal(sha(Buffer.from(await r.arrayBuffer())),PREVIEW_MANIFEST['index.html'].sha256);
  const media='/assets/sample-voice.wav',meta=PREVIEW_MANIFEST['sample-voice.wav'];r=await call(media,{method:'HEAD',headers:{cookie}});assert.equal(r.status,200);assert.equal(Number(r.headers.get('content-length')),meta.bytes);assert.equal((await r.arrayBuffer()).byteLength,0);
  for(const [range,start,end] of [['bytes=0-99',0,99],['bytes=17-',17,meta.bytes-1],['bytes=-64',meta.bytes-64,meta.bytes-1]]){r=await get(media,{range});assert.equal(r.status,206);assert.equal(r.headers.get('content-range'),`bytes ${start}-${end}/${meta.bytes}`);assert.deepEqual(Buffer.from(await r.arrayBuffer()),files.get('sample-voice.wav').subarray(start,end+1));}
  for(const range of ['bytes=0-1,4-5',`bytes=${meta.bytes}-`,'bytes=10-8','bytes=-0']){r=await get(media,{range});assert.equal(r.status,416);assert.equal(r.headers.get('content-range'),`bytes */${meta.bytes}`);}
  assert.equal((await get('/assets/unknown.wav')).status,404);assert.equal((await get('/assets/%2e%2e%2findex.html')).status,404);assert.equal((await call(media)).status,401);
  assert.equal((await upload([['index.html',files.get('index.html')]])).status,409);assert.equal(sha(Buffer.from(await (await get(media)).arrayBuffer())),meta.sha256);
  console.log('PASS unauthenticated/forged/visitor access; missing/foreign Origin, partial/hash/name/path/size/duplicate rejection; complete exact 17-file hash/type/size; single/suffix/open Range/HEAD; invalid ranges rejected; loaded state immutable');
 }finally{await first.stop();}
 const second=await start();base=second.base;try{cookie=await login(base);assert.match(await (await get('/')).text(),/No private preview files are loaded yet/);assert.equal((await get('/assets/sample-voice.wav')).status,404);console.log('PASS restart clears all private media and returns truthful setup');if(process.env.PMS_TEST_BROWSER_MODULE)await checkPrivateBrowser(base);}finally{await second.stop();}
 const third=await start(false);base=third.base;try{cookie=await login(base);assert.equal((await get('/')).status,404);assert.equal((await get('/assets/sample-voice.wav')).status,404);assert.equal((await call('/')).status,404);assert.equal((await upload([...files])).status,404);console.log('PASS nonfixture preview routes 404 even for valid owner');}finally{await third.stop();await fs.rm(tmp,{recursive:true,force:true});}
});
