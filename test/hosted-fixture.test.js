// Explicit fixture-only smoke test: no interception, external providers, or customer data.
// Set PMS_FIXTURE_BASE to a separately approved fixture deployment or loopback.
// For HTTPS also set PMS_FIXTURE_EXPECTED_HOST to its exact separately verified hostname.
// PMS_FIXTURE_TOKEN_FILE must be a private file outside the repository.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const target=new URL(process.env.PMS_FIXTURE_BASE||'http://127.0.0.1:3000');
assert.ok((target.protocol==='http:' && target.hostname==='127.0.0.1') || (target.protocol==='https:' && target.hostname===process.env.PMS_FIXTURE_EXPECTED_HOST && target.hostname.endsWith('.onrender.com') && target.hostname!=='property-marketing-studio.onrender.com'), 'Only isolated named fixture or loopback; production forbidden');
assert.equal(target.pathname,'/'); assert.equal(target.search,''); assert.equal(target.hash,'');
const base=target.origin;
const tokenPath=process.env.PMS_FIXTURE_TOKEN_FILE; assert.ok(tokenPath);
const st=await fs.stat(tokenPath); assert.equal(st.mode&0o077,0,'Token file must be owner-only');
const password=(await fs.readFile(tokenPath,'utf8')).trim(); assert.match(password,/^fixture-[A-Za-z0-9_-]{32,}$/);
const fixture={name:'Fixture Residence',location:'Fixture City',price:'₹65 lakh'};
const keys=['description','socialCaption','whatsappMessage','adCopy','highlights'];
const photograph=await sharp({create:{width:720,height:960,channels:3,background:'#739d90'}}).jpeg().toBuffer();
const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'pms-fixture-only-'));
let browser;let passed=0;
const pass=label=>{passed++;console.log('PASS',label)};
try{
 const publicHealth=await fetch(base+'/health');assert.equal(publicHealth.status,200);pass('public /health 200');
 const guest=await fetch(base+'/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(fixture)});assert.equal(guest.status,401);pass('anonymous generation rejected');
 let launch={headless:true};
 if(process.env.PMS_TEST_BROWSER_MODULE){const packed=(await import(process.env.PMS_TEST_BROWSER_MODULE)).default;launch={...launch,executablePath:await packed.executablePath(),args:packed.args};}
 if (target.protocol==='https:' && process.env.HTTPS_PROXY) { const proxy=new URL(process.env.HTTPS_PROXY); assert.ok(!proxy.username&&!proxy.password,'Proxy credentials must not be handled by this test'); launch.proxy={server:proxy.origin}; }
 browser=await chromium.launch(launch);
 console.log('Browser:',browser.version());
 for(const [w,h,full] of [[1440,900,true],[768,1024,false],[390,844,true],[360,800,false],[320,640,false]]){
  const ctx=await browser.newContext({viewport:{width:w,height:h},acceptDownloads:true});
  const page=await ctx.newPage();const errors=[];let fixtureProviderRequests=0;page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if([base+'/api/generate',base+'/api/generate-voice',base+'/api/create-video'].includes(r.url()))fixtureProviderRequests++;});
  try{
   await page.goto(base+'/',{waitUntil:'domcontentloaded',timeout:60000});assert.match(page.url(),/\/login$/);
   await page.locator('#password').fill(password);await page.locator('#go').click();await page.waitForURL(base+'/',{timeout:60000});
   await page.getByText('Synthetic fixture mode — owner-only test.',{exact:false}).waitFor();
   const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,button:Math.round(document.querySelector('#generateBtn').getBoundingClientRect().height),stepper:Math.round(document.querySelector('.workflow-nav').getBoundingClientRect().height),firstInputTop:Math.round(document.querySelector('#name').getBoundingClientRect().top)}));
   assert.ok(layout.scroll<=w);assert.ok(layout.button>=44);if(w<=430){assert.ok(layout.stepper<=70,'mobile stepper must stay compact');assert.ok(layout.firstInputTop<720,'first field should be near mobile fold');}pass(`${w}x${h} actual owner login, fixture-only banner and layout ${JSON.stringify(layout)}`);
   if(full){
    if(w===390){
     assert.match(await page.locator('#name').getAttribute('placeholder'),/Fixture Residence/);assert.match(await page.locator('#location').getAttribute('placeholder'),/Fixture City/);
     await page.locator('#name').fill('Non-fixture example');await page.locator('#location').fill('Other City');await page.locator('#price').fill(fixture.price);
     const before=fixtureProviderRequests;await page.locator('#generateBtn').click();assert.match(await page.locator('#results').innerText(),/owner-only demo accepts Fixture Residence, Fixture City/);assert.equal(await page.locator('#downloadKitBtn').isEnabled(),false);
     await page.locator('#voiceScript').fill('Synthetic guard test input');await page.locator('#generateVoiceBtn').click();assert.match(await page.locator('#voiceStatus').innerText(),/real property generation is disabled/);assert.equal(fixtureProviderRequests,before);pass('390 wrong fixture inputs blocked visibly with zero generation/voice requests');
     await page.locator('#loadFixtureSampleBtn').click();await page.getByText('Fictional details and a labeled synthetic image loaded.',{exact:false}).waitFor();assert.equal(await page.locator('#name').inputValue(),fixture.name);assert.equal(await page.locator('#location').inputValue(),fixture.location);assert.equal(await page.locator('#broker').inputValue(),'');assert.equal(await page.locator('#phone').inputValue(),'');assert.equal(await page.locator('#photos').evaluate(el=>el.files.length),1);assert.equal(fixtureProviderRequests,before);pass('390 sample button loads synthetic-only details/image locally');
    }
    await page.locator('#name').fill(fixture.name);await page.locator('#price').fill(fixture.price);await page.locator('#location').fill(fixture.location);await page.locator('#bhk').fill('3 BHK');await page.locator('#area').fill('1450 sq. ft.');
    const capture=page.waitForResponse(r=>r.url()===base+'/api/generate'&&r.request().method()==='POST');await page.locator('#generateBtn').click();const copy=await capture;assert.equal(copy.status(),200);const assets=await copy.json();assert.deepEqual(Object.keys(assets).sort(),keys.slice().sort());for(const value of Object.values(assets))assert.ok(value.includes('[SYNTHETIC FIXTURE — NOT FOR PUBLISHING]'));
    await page.locator('#out4').waitFor();assert.equal(await page.locator('.output').count(),5);pass(`${w} actual deterministic five-output UI`);
    const txtPromise=page.waitForEvent('download');await page.locator('#downloadKitBtn').click();const txt=await txtPromise;const contents=await fs.readFile(await txt.path(),'utf8');for(const value of Object.values(assets))assert.ok(contents.includes(value));pass(`${w} TXT download contents`);
    await page.locator('#photos').setInputFiles({name:'fixture.jpg',mimeType:'image/jpeg',buffer:photograph});await page.locator('#preview img').waitFor();await page.locator('#posterBtn').click();await page.locator('.poster-preview').last().waitFor();
    const sizes=await page.locator('.poster-preview').evaluateAll(imgs=>imgs.map(i=>[i.naturalWidth,i.naturalHeight]));assert.deepEqual(sizes,[[1080,1350],[1080,1920],[1080,1080]]);
    for(let i=0;i<3;i++){const download=page.waitForEvent('download');await page.locator('.poster-card button').nth(i).click();const f=await download;const dim=await sharp(await f.path()).metadata();assert.deepEqual([dim.width,dim.height],sizes[i]);}pass(`${w} three actual PNG downloads`);
    await page.locator('#suggestVoiceScriptBtn').click();let voice=page.waitForResponse(r=>r.url()===base+'/api/generate-voice');await page.locator('#generateVoiceBtn').click();const wav=await voice;assert.equal(wav.status(),200);const bytes=await wav.body();assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.length,32044);assert.ok(bytes.subarray(44).every(x=>x===0));await page.locator('#voicePreview').waitFor({state:'visible'});assert.match(await page.locator('#voiceStatus').innerText(),/NOT a Gemini female voice/);pass(`${w} actual server synthetic silent WAV explicitly labeled`);
    await page.locator('#voiceScript').fill('नया काल्पनिक वॉयसओवर परीक्षण');assert.equal(await page.locator('#voicePreview').isVisible(),false);voice=page.waitForResponse(r=>r.url()===base+'/api/generate-voice');await page.locator('#generateVoiceBtn').click();assert.equal((await voice).status(),200);await page.locator('#voicePreview').waitFor({state:'visible'});pass(`${w} stale audio reset and regeneration`);
    await page.locator('#musicOn').uncheck();const render=page.waitForResponse(r=>r.url()===base+'/api/create-video',{timeout:165000});await page.locator('#makeVideoBtn').click();const result=await render;assert.equal(result.status(),200);await page.locator('#downloadVideoBtn').waitFor({state:'visible',timeout:165000});
    const download=page.waitForEvent('download');await page.locator('#downloadVideoBtn').click();const mp4=await download;const metaResult=spawnSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',await mp4.path()],{encoding:'utf8'});assert.equal(metaResult.status,0,metaResult.stderr);const m=JSON.parse(metaResult.stdout);const v=m.streams.find(s=>s.codec_type==='video');const a=m.streams.find(s=>s.codec_type==='audio');assert.equal(v.codec_name,'h264');assert.equal(a.codec_name,'aac');assert.deepEqual([v.width,v.height,v.r_frame_rate],[720,1280,'15/1']);assert.ok(Math.abs(Number(m.format.duration)-15)<0.1);pass(`${w} actual FFmpeg MP4 H264/AAC 720x1280 15fps ${m.format.duration}s`);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    if(process.env.PMS_TEST_SCREENSHOTS)await page.screenshot({path:path.join(process.env.PMS_TEST_SCREENSHOTS,`fixture-${w}.png`),fullPage:true});
   }
   if(!full&&w===360&&process.env.PMS_TEST_SCREENSHOTS)await page.screenshot({path:path.join(process.env.PMS_TEST_SCREENSHOTS,'fixture-360.png')});
   assert.deepEqual(errors,[]);pass(`${w} no page JS errors`);
  } finally{await ctx.close()}
 }
 console.log(`TOTAL ${passed}/${passed} fixture checks passed; ${target.hostname==='127.0.0.1'?'LOCAL ONLY':'HOSTED synthetic only'}`);
}finally{if(browser)await browser.close();await fs.rm(tmp,{recursive:true,force:true});}
