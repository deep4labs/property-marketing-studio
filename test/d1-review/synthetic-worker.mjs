// Owner-only synthetic staging worker candidate. No provider or customer data.
// NOT a deployment configuration; do not use for commercial requests.
import {createLedger} from './ledger.mjs';
const encoder=new TextEncoder();
const hex=/^[a-f0-9]{64}$/;
const fields=['name','type','price','bhk','area','location','status','possession','amenities','description','broker','phone','language'];
const facts={name:'Sapphire Grove',type:'Apartment',price:'65 lakh',bhk:'2BHK',area:'1050 sq ft',location:'Sample City',status:'',possession:'',amenities:'',description:'Fictional synthetic staging only',broker:'',phone:''};
const outputs={description:'Fictional Sapphire Grove. For demonstration only.',socialCaption:'Synthetic fixture only.',whatsappMessage:'Synthetic fixture only. Not for sending.',adCopy:'Fictional property demo; not a real listing.',highlights:'2BHK | 1050 sq ft | illustrative 65 lakh'};
const json=(o,status=200)=>Response.json(o,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function sha(text){return new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(text)));}
const toHex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
async function validBearer(header,token){
 if(typeof token!=='string'||token.length<32||token.length>256||typeof header!=='string'||header.length>272)return false;
 const [a,b]=await Promise.all([sha(header),sha('Bearer '+token)]);
 // Compare fixed-size digests; use Cloudflare's timing-safe primitive if available.
 if(typeof crypto.subtle.timingSafeEqual==='function')return crypto.subtle.timingSafeEqual(a,b);
 let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
function normalized(property) {
 if(!property||typeof property!=='object'||Array.isArray(property)||Object.keys(property).length!==fields.length)return null;
 for(const field of fields)if(!Object.hasOwn(property,field)||typeof property[field]!=='string')return null;
 if(!['both','hi','en'].includes(property.language))return null;
 for(const [key,value] of Object.entries(facts))if(property[key]!==value)return null;
 return Object.fromEntries(fields.map(k=>[k,property[k]]));
}
async function boundedJson(request){
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw Error('content type');
 const length=Number(request.headers.get('Content-Length')||0);
 if(!Number.isFinite(length)||length>8192||!request.body)throw Error('body length');
 const reader=request.body.getReader();const chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();throw Error('body too large');}chunks.push(value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname!=='/synthetic-kit'||url.search||request.method!=='POST')return json({error:'Not found'},404);
  if(!await validBearer(request.headers.get('Authorization'),env.PMS_STAGE_TOKEN))return json({error:'Unauthorized'},401);
  let input;
  try{input=await boundedJson(request);}catch{return json({error:'Invalid request'},400);}
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==2||
     !Object.hasOwn(input,'property')||!Object.hasOwn(input,'idempotencyKey')||
     typeof input.idempotencyKey!=='string'||!hex.test(input.idempotencyKey)||
     request.headers.get('Idempotency-Key')!==input.idempotencyKey)return json({error:'Invalid request'},400);
  const p=normalized(input.property);
  if(!p)return json({error:'Only the reviewed fictional staging fixture is accepted'},400);
  if(!env.DB)return json({error:'Staging ledger unavailable'},503);
  // Trusted single stage identity, rather than caller-supplied scope or customer ID.
  const scope=toHex(await sha('property-studio-synthetic-stage-v1'));
  const hash=toHex(await sha(JSON.stringify(p)));
  const ledger=createLedger(env.DB);
  let c;
  try{c=await ledger.reserve(scope,input.idempotencyKey,hash);}catch{return json({error:'Reservation uncertain; do not retry with a different key'},503);}
  if(!c.claimed){
    if(c.state==='COMPLETED')return json(c.cached);
    if(c.state==='CONFLICT')return json({error:'Conflicting payload'},409);
    if(c.state==='RESERVED')return json({error:'Existing request in progress'},409);
    return json({error:'Request ended without verified completion'},503);
  }
  // This stores a deterministic synthetic result. There is deliberately NO AI
  // call, external communication, fallback, or paid operation.
  try {
    await env.DB.prepare('INSERT INTO synthetic_fake_attempts(scope,request_key) VALUES(?,?)').bind(scope,input.idempotencyKey).run();
    if(!await ledger.finish(scope,input.idempotencyKey,hash,c.lease,'COMPLETED',outputs))return json({error:'Completion uncertain'},503);
    return json(outputs);
  } catch {
    // Never reissue this key; even a lost finish acknowledgement may have committed.
    try{await ledger.finish(scope,input.idempotencyKey,hash,c.lease,'UNKNOWN');}catch{}
    return json({error:'Completion uncertain'},503);
  }
 }
}
