import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
const admin='fixture-'+'x'.repeat(40); // Synthetic-only test password, not a deployed credential.
const common={PATH:process.env.PATH,HOME:process.env.HOME,NODE_ENV:'test',STUDIO_SYNTHETIC_FIXTURE_MODE:'true',ADMIN_TOKEN:admin,FFMPEG_PATH:'ffmpeg'};

test('fixture mode refuses real provider config and weak/non-fixture owner token',()=>{
  for(const extra of [{GEMINI_API_KEY:'fake-not-real'},{SUPABASE_URL:'https://example.invalid'},{N8N_MARKETING_ENABLED:'true'},{N8N_MARKETING_WEBHOOK_TOKEN:'fake-not-real'},{ADMIN_TOKEN:'not-fixture'}]){
    const result=spawnSync(process.execPath,['server.js'],{env:{...common,...extra},encoding:'utf8',timeout:3000});assert.equal(result.status,1,result.stderr);assert.match(result.stderr,/Synthetic fixture mode requires/);
  }
});
test('fixture mode remains owner-only, labels copy and returns silent WAV with all remote services absent',async()=>{
  const temp=http.createServer();await new Promise(r=>temp.listen(0,'127.0.0.1',r));const port=temp.address().port;await new Promise(r=>temp.close(r));
  const base=`http://127.0.0.1:${port}`;const app=spawn(process.execPath,['server.js'],{env:{...common,PORT:String(port)},stdio:'ignore'});
  const post=(url,data,cookie='')=>fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json',cookie},body:JSON.stringify(data)});
  try{
    for(let i=0;i<100;i++){try{if((await fetch(base+'/health')).ok)break}catch{}await new Promise(r=>setTimeout(r,50));}
    assert.equal((await post('/api/generate',{name:'Fixture Residence',location:'Fixture City',price:'₹65 lakh'})).status,401);
    const login=await post('/api/admin/login',{password:admin});assert.equal(login.status,200);const cookie=login.headers.getSetCookie()[0].split(';')[0];
    const home=await fetch(base+'/',{headers:{cookie}});assert.match(await home.text(),/Synthetic fixture mode — owner-only test/);
    const fixture={name:'Fixture Residence',location:'Fixture City',price:'₹65 lakh'};
    const copy=await post('/api/generate',fixture,cookie);assert.equal(copy.status,200);assert.equal(Object.keys(await copy.json()).length,5);
    const repeat=await post('/api/generate',{...fixture,phone:'1234'},cookie);assert.equal(repeat.status,400);
    const invalid=await post('/api/generate',{...fixture,name:'other'},cookie);assert.equal(invalid.status,400);
    const voice=await post('/api/generate-voice',{text:'Synthetic silent fixture script'},cookie);assert.equal(voice.status,200);assert.equal(voice.headers.get('content-type'),'audio/wav');const wav=Buffer.from(await voice.arrayBuffer());assert.equal(wav.toString('ascii',0,4),'RIFF');assert.ok(wav.subarray(44).every(x=>x===0));
    assert.equal((await fetch(base+'/share/'+'a'.repeat(40))).status,503);
  } finally {app.kill('SIGTERM');await new Promise(r=>app.once('exit',r));}
});
