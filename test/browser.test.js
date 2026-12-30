// Optional real Chromium viewport and UI integration test. No provider calls or live customer data.
// Install Playwright and a compatible browser in an isolated test host, or set PMS_TEST_BROWSER_MODULE
// to a compatible packaged headless Chromium module. All traffic remains loopback.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import sharp from 'sharp';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const password = 'local-synthetic-browser-test-password';
const hookToken = 'local-synthetic-browser-test-hook';
const assets = Object.fromEntries(['description','socialCaption','whatsappMessage','adCopy','highlights'].map(key=>[key,`Synthetic ${key} for Fixture Residence` ]));
const listen = async server=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));return `http://127.0.0.1:${server.address().port}`};
const fixture = await sharp({create:{width:1200,height:1600,channels:3,background:'#739d90'}}).jpeg().toBuffer();
const wav = Buffer.alloc(44+32000); wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(32000,40);
const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'pms-browser-test-'));
let browser,app,stub,logs='';
try {
  stub=http.createServer(async(req,res)=>{const chunks=[];for await(const chunk of req)chunks.push(chunk);assert.equal(req.headers.authorization,`Bearer ${hookToken}`);const body=JSON.parse(Buffer.concat(chunks).toString());assert.equal(body.property.name,'Fixture Residence');res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(assets));});
  const hook=await listen(stub);const probe=http.createServer();const base=await listen(probe);await new Promise(r=>probe.close(r));
  app=spawn(process.execPath,['server.js'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:tmp,PORT:new URL(base).port,NODE_ENV:'test',ADMIN_TOKEN:password,FFMPEG_PATH:'ffmpeg',N8N_MARKETING_ENABLED:'true',N8N_MARKETING_WEBHOOK_URL:hook+'/mock',N8N_MARKETING_WEBHOOK_TOKEN:hookToken,N8N_MARKETING_IDEMPOTENCY_SECRET:'synthetic-browser-idempotency-secret-separate'},stdio:['ignore','pipe','pipe']});
  app.stdout.on('data',x=>logs+=x);app.stderr.on('data',x=>logs+=x);
  for(let i=0;i<100;i++){try{if((await fetch(base+'/health')).ok)break}catch{}await new Promise(r=>setTimeout(r,50));}
  assert.equal((await fetch(base+'/health')).status,200,logs);
  let launch={headless:true};
  if(process.env.PMS_TEST_BROWSER_MODULE){const packaged=(await import(process.env.PMS_TEST_BROWSER_MODULE)).default; launch={...launch,executablePath:await packaged.executablePath(),args:packaged.args};}
  browser=await chromium.launch(launch);console.log(`Browser: ${browser.version()}`);
  for(const [width,height,full] of [[1440,900,true],[768,1024,false],[390,844,true],[320,640,false]]) {
    const context=await browser.newContext({viewport:{width,height},acceptDownloads:true});const page=await context.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
    await page.route('**/api/generate-voice',route=>route.fulfill({status:200,contentType:'audio/wav',body:wav})); // isolated synthetic WAV response; no paid TTS call
    await page.goto(base+'/');assert.match(page.url(),/\/login$/);await page.locator('#password').fill(password);await page.locator('#go').click();await page.waitForURL(base+'/');
    assert.equal(await page.locator('#generateBtn').isVisible(),true);assert.equal(await page.locator('#downloadVideoBtn').isVisible(),false);
    const measurements=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,window:window.innerWidth,button:Math.round(document.querySelector('#generateBtn').getBoundingClientRect().height),columns:getComputedStyle(document.querySelector('main')).gridTemplateColumns}));
    assert.ok(measurements.scroll<=width,`horizontal overflow ${measurements.scroll} at ${width}`);assert.ok(measurements.button>=44,`touch target ${measurements.button}`);
    console.log(`${width}x${height} owner login and layout PASS: ${JSON.stringify(measurements)}`);
    if(full){
      await page.locator('#name').fill('Fixture Residence');await page.locator('#price').fill('₹65 lakh');await page.locator('#location').fill('Fixture City');await page.locator('#bhk').fill('3 BHK');await page.locator('#area').fill('1450 sq. ft.');
      await page.locator('#generateBtn').click();await page.locator('#out4').waitFor();assert.equal(await page.locator('.output').count(),5);assert.equal(await page.locator('.output .copy').count(),5);
      const txt=page.waitForEvent('download');await page.locator('#downloadKitBtn').click();const textDownload=await txt;const text=await fs.readFile(await textDownload.path(),'utf8');for(const value of Object.values(assets))assert.ok(text.includes(value));
      await page.locator('#photos').setInputFiles({name:'fixture.jpg',mimeType:'image/jpeg',buffer:fixture});await page.locator('#preview img').waitFor();await page.locator('#posterBtn').click();await page.locator('.poster-preview').last().waitFor();
      const sizes=await page.locator('.poster-preview').evaluateAll(images=>images.map(i=>[i.naturalWidth,i.naturalHeight]));assert.deepEqual(sizes,[[1080,1350],[1080,1920],[1080,1080]]);
      for(let i=0;i<3;i++){const ready=page.waitForEvent('download');await page.locator('.poster-card button').nth(i).click();const file=await ready;const data=await sharp(await file.path()).metadata();assert.deepEqual([data.width,data.height],sizes[i]);}
      await page.locator('#suggestVoiceScriptBtn').click();await page.locator('#generateVoiceBtn').click();await page.locator('#voicePreview').waitFor({state:'visible'});
      await page.locator('#voiceScript').fill('नया काल्पनिक वॉयसओवर परीक्षण');assert.equal(await page.locator('#voicePreview').isVisible(),false);await page.locator('#generateVoiceBtn').click();await page.locator('#voicePreview').waitFor({state:'visible'});
      await page.locator('#musicOn').uncheck();await page.locator('#makeVideoBtn').click();await page.locator('#downloadVideoBtn').waitFor({state:'visible',timeout:60000});assert.equal(await page.locator('#propertyVideoPreview').isVisible(),true);
      const pending=page.waitForEvent('download');await page.locator('#downloadVideoBtn').click();const mp4=await pending;const mp4Path=await mp4.path();const ff=spawnSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',mp4Path],{encoding:'utf8'});assert.equal(ff.status,0,ff.stderr);const meta=JSON.parse(ff.stdout);const vid=meta.streams.find(x=>x.codec_type==='video');assert.equal(vid.width,720);assert.equal(vid.height,1280);assert.ok(Math.abs(Number(meta.format.duration)-15)<.1);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      if(process.env.PMS_TEST_SCREENSHOTS)await page.screenshot({path:path.join(process.env.PMS_TEST_SCREENSHOTS,`studio-${width}.png`),fullPage:true});
      console.log(`${width}x${height} full UI flow PASS: 5 real gateway outputs via mock webhook; TXT; 3 PNG downloads (${JSON.stringify(sizes)}); mock WAV invalidation/regeneration; real MP4 download ${meta.format.duration}s`);
    }
    assert.deepEqual(errors,[]);await context.close();
  }
} finally {if(browser)await browser.close();if(app){app.kill('SIGTERM');await new Promise(r=>app.once('exit',r));}if(stub)await new Promise(r=>stub.close(r));await fs.rm(tmp,{recursive:true,force:true});}
