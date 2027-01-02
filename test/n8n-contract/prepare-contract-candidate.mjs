// Offline-only patch against the exact original native n8n export.
// Not a deploy/import tool. Provider nodes are deliberately disabled.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export const ORIGINAL_SHA256 = 'a56c6f59723883e4fb9d22f181e261dc64a5e2d0c05aa060dcc39def477c9619';
const allowed = ['name','type','price','bhk','area','location','status','possession','amenities','description','broker','phone','language'];
const keys = ['description','socialCaption','whatsappMessage','adCopy','highlights'];

export function prepareCandidate(raw) {
  if (createHash('sha256').update(raw).digest('hex') !== ORIGINAL_SHA256) {
    throw new Error('Refuse unexpected workflow export; compare the original first.');
  }
  const w = JSON.parse(raw);
  if (w.active !== false || w.nodes.length !== 10 || !w.id.endsWith('P5hUSV9x') ||
      w.nodes.some(n => Object.keys(n.credentials ?? {}).length) || Object.keys(w.pinData ?? {}).length) {
    throw new Error('Refuse altered, active, credential-bound or pinned workflow.');
  }
  const node = name => {
    const found = w.nodes.filter(n => n.name === name);
    if (found.length !== 1) throw new Error('Expected exactly one node: ' + name);
    return found[0];
  };
  const inputNode = node('Validate property and build prompt');
  const original = inputNode.parameters.jsCode;
  const i = original.indexOf('const instruction=');
  if (i < 0 || !original.includes('return [{json:{ok:true,geminiBody}}];')) throw new Error('Unknown validator source');
  const prefix = `const allowed=${JSON.stringify(allowed)};
const bad=message=>[{json:{ok:false,status:400,response:{error:message}}}];
const isObject=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const body=$json.body;
if(!isObject(body)||Object.keys(body).length!==2||!Object.prototype.hasOwnProperty.call(body,'property')||!Object.prototype.hasOwnProperty.call(body,'idempotencyKey')) return bad('Invalid marketing request envelope.');
const key=body.idempotencyKey;
const headers=$json.headers;
if(!isObject(headers)||typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key)) return bad('Invalid idempotency key.');
const headerValues=Object.entries(headers).filter(([k])=>k.toLowerCase()==='idempotency-key').map(([,v])=>v);
if(headerValues.length!==1||typeof headerValues[0]!=='string'||headerValues[0]!==key) return bad('Idempotency header does not match.');
if(!isObject(body.property)) return bad('Property details must be an object.');
const property={};
for(const field of allowed){
 const value=body.property[field]??'';
 if(typeof value!=='string'||value.length>3000||value.includes(String.fromCharCode(0))) return bad('Invalid '+field+'. Use text up to 3000 characters.');
 property[field]=value.trim();
}
if(!property.name||!property.price||!property.location) return bad('Property name, price and location are required.');
property.language||='both';
if(!['both','hi','en'].includes(property.language)) return bad('Language must be both, hi or en.');
`;
  inputNode.parameters.jsCode = prefix + original.slice(i).replace('return [{json:{ok:true,geminiBody}}];','return [{json:{ok:true,geminiBody,idempotencyKey:key}}];');
  const decoder = `const keys=${JSON.stringify(keys)};
const generic={error:'Property content generation failed. Please review credentials or try again later.'};
const fail=status=>[{json:{ok:false,retry:false,status,response:generic}}];
if(!$json||typeof $json!=='object'||$json.error) return fail(503);
const status=Number($json.statusCode??0);
if(!Number.isInteger(status)||status<200||status>=300) return fail(status===429?429:503);
try {
 const payload=$json.body;
 const parts=payload?.candidates?.[0]?.content?.parts;
 if(!Array.isArray(parts)||!parts.length||parts.some(p=>typeof p?.text!=='string')) return fail(502);
 const raw=parts.map(p=>p.text).join('').trim();
 if(raw.length>200000) return fail(502);
 const value=JSON.parse(raw);
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==keys.length||
   !keys.every(k=>Object.prototype.hasOwnProperty.call(value,k)&&typeof value[k]==='string'&&value[k].trim()&&value[k].length<=30000)) return fail(502);
 return [{json:{ok:true,retry:false,status:200,response:Object.fromEntries(keys.map(k=>[k,value[k].trim()]))}}];
} catch { return fail(502); }`;
  for (const name of ['Check primary response','Check fallback response']) node(name).parameters.jsCode = decoder;
  for (const name of ['Gemini primary','Gemini fallback']) {
    const n = node(name);
    // Importing a contract-only candidate must not call a provider.
    n.disabled = true;
    n.retryOnFail = false;
  }
  return w;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , originalPath, outputPath] = process.argv;
  if (!originalPath || !outputPath || originalPath === outputPath) {
    throw new Error('Usage: node prepare-contract-candidate.mjs ORIGINAL_EXPORT PRIVATE_NEW_OUTPUT');
  }
  const result = prepareCandidate(await readFile(originalPath));
  await writeFile(outputPath, JSON.stringify(result, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  console.log('Created offline review-only candidate; inactive, providers disabled, no credential binding.');
}
