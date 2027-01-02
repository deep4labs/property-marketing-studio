import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepareCandidate } from './prepare-contract-candidate.mjs';
const raw = readFileSync(process.env.PMS_ORIGINAL_EXPORT);
const original = JSON.parse(raw);
const candidate = prepareCandidate(raw);
const code = name => candidate.nodes.find(n=>n.name===name).parameters.jsCode;
const run = (name,json) => new Function('$json', code(name))(json)[0].json;
const k = 'a'.repeat(64);
const prop = {name:'Fixture Residence', price:'65 lakh',location:'Fixture City',language:'both'};
const request = (property=prop, key=k, headers={'idempotency-key':key})=>({body:{property,idempotencyKey:key},headers});
const validate = input=>run('Validate property and build prompt',input);
const keys = ['description','socialCaption','whatsappMessage','adCopy','highlights'];
const kit = Object.fromEntries(keys.map(x=>[x,' fictional '+x+' ']));
const wrap=(v,statusCode=200)=>({statusCode,body:{candidates:[{content:{parts:[{text:JSON.stringify(v)}]}}]}});
const decode=(v)=>run('Check primary response',v);
test('refuse altered export',()=>assert.throws(()=>prepareCandidate(Buffer.concat([raw,Buffer.from(' ')]))));
test('preserve ID, inactive, exact graph and safe provider state',()=>{
 assert.equal(candidate.id, original.id); assert.equal(candidate.active,false);
 assert.equal(candidate.nodes.length,10); assert.deepEqual(candidate.connections,original.connections);
 assert.deepEqual(candidate.settings,original.settings);assert.deepEqual(candidate.pinData,original.pinData);
 assert.deepEqual(candidate.nodes.map(n=>n.id),original.nodes.map(n=>n.id));
 assert.equal(candidate.nodes.filter(n=>Object.keys(n.credentials??{}).length).length,0);
 for(const n of candidate.nodes.filter(n=>n.name.startsWith('Gemini '))) {assert.equal(n.disabled,true);assert.equal(n.retryOnFail,false);}
});
test('nested request matches contract and key stays out of provider prompt',()=>{
 const v=validate(request());assert.equal(v.ok,true);assert.equal(v.idempotencyKey,k);
 assert.match(JSON.stringify(v.geminiBody),/Fixture Residence/);assert.ok(!JSON.stringify(v.geminiBody).includes(k));
});
test('flat, missing and unexpected envelope fields rejected',()=>{
 for(const x of [prop,{body:prop},{body:{property:prop,idempotencyKey:k,extra:1},headers:{'idempotency-key':k}}]) assert.equal(validate(x).status,400);
});
test('header matching and canonical single header',()=>{
 for(const h of [{},{'idempotency-key':'b'.repeat(64)},{'idempotency-key':[k]},{'idempotency-key':k,'Idempotency-Key':k}]) assert.equal(validate(request(prop,k,h)).status,400);
 assert.equal(validate(request(prop,k,{'Idempotency-Key':k})).ok,true);
 assert.equal(validate(request(prop,'x',{'idempotency-key':'x'})).status,400);
});
test('input validation matches adapter and strips unknown fields',()=>{
 for(const p of [{...prop,name:''},{...prop,price:42},{...prop,name:'x'.repeat(3001)},{...prop,description:'a\0b'},{...prop,language:'hindi'},[]]) assert.equal(validate(request(p)).status,400);
 const valid=validate(request({...prop,language:'',unknown:'should not reach prompt'}));
 assert.equal(valid.ok,true);assert.ok(!JSON.stringify(valid.geminiBody).includes('should not reach prompt'));
});
test('exact validated five-string output',()=>{
 const r=decode(wrap(kit));assert.equal(r.ok,true);assert.equal(r.retry,false);assert.deepEqual(Object.keys(r.response),keys);
 assert.equal(r.response.description,'fictional description');
});
test('incomplete, extra, nonstring, empty and oversized results fail closed',()=>{
 const incomplete={...kit};delete incomplete.highlights;
 for(const value of [incomplete,{...kit,extra:'x'},{...kit,description:42},{...kit,description:' '},{...kit,description:'x'.repeat(30001)},[]]) {
  const r=decode(wrap(value));assert.equal(r.ok,false);assert.equal(r.retry,false);
 }
 assert.equal(decode(wrap({...kit,description:'x'.repeat(30000)})).ok,true);
});
test('every non-2xx and malformed outcome cannot trigger fallback',()=>{
 for(const s of [400,401,403,404,408,429,500,502,503,504]) {
  const r=decode(wrap(kit,s));assert.equal(r.ok,false);assert.equal(r.retry,false);
 }
 for(const x of [{error:'network'},{body:{}},{statusCode:200,body:{candidates:[{content:{parts:[{text:'not json'}]}}]}}]) {assert.equal(decode(x).ok,false);assert.equal(decode(x).retry,false);}
 assert.deepEqual(run('Check fallback response',wrap(kit)),decode(wrap(kit)));
});
