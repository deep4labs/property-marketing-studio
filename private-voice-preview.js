import express from 'express';
import multer from 'multer';
import { createHash } from 'node:crypto';

// Trusted, owner-reviewed runtime files only. This manifest contains hashes/lengths,
// never the private media or HTML/JS contents. No filesystem or archive extraction.
export const PREVIEW_MANIFEST = Object.freeze({
  "index.html": Object.freeze({"route":"/index.html","bytes":10774,"sha256":"71ef74387f9c845f94a6b63b7b8a6290c5300a8768d7fd550d8566641301ac11","type":"text/html; charset=utf-8"}),
  "styles.css": Object.freeze({"route":"/styles.css","bytes":11291,"sha256":"af7dfdd61e9194390db267beb6ea471ea1bd0f550c54c7ae41e8506957506d90","type":"text/css; charset=utf-8"}),
  "demo.js": Object.freeze({"route":"/demo.js","bytes":3713,"sha256":"755b3c8a0c72866534d80414e9fcb3f386554f076332b0e24baed78eaa01c3f2","type":"application/javascript; charset=utf-8"}),
  "locales.js": Object.freeze({"route":"/locales.js","bytes":13562,"sha256":"034571d875a20ff5c5df734176bb8db4271be741c33496d6c2d3cdd8835a2f43","type":"application/javascript; charset=utf-8"}),
  "feed-hi.png": Object.freeze({"route":"/assets/feed-hi.png","bytes":64251,"sha256":"4a8bf221dfc2332ce01e0ebedac6d620847b292113834e565820cf96094f8a4b","type":"image/png"}),
  "feed.png": Object.freeze({"route":"/assets/feed.png","bytes":45803,"sha256":"c619ca014b62a33552549b2687cc9cc33851458d327ab19233899d801b1f2719","type":"image/png"}),
  "residence.webp": Object.freeze({"route":"/assets/residence.webp","bytes":18124,"sha256":"48e14f7ea2d775264c24cd185da28840e9db81b4ebe4d6f03cc12022bd6c2122","type":"image/webp"}),
  "sample-kit-hi.txt": Object.freeze({"route":"/assets/sample-kit-hi.txt","bytes":3016,"sha256":"38dd04362d7fd50f479a781865afff7bf8c441db45bba98b51494a6004d31018","type":"text/plain; charset=utf-8"}),
  "sample-kit.txt": Object.freeze({"route":"/assets/sample-kit.txt","bytes":1405,"sha256":"492a0e9be3c747bddf8dcb6e7b6e691949466305c251f097dbdc006311b315c2","type":"text/plain; charset=utf-8"}),
  "sample-video-hi.mp4": Object.freeze({"route":"/assets/sample-video-hi.mp4","bytes":258425,"sha256":"8972960c315a5573fea751250f2c2b010229a25ad2ea366f977cf2ae78d5ae5c","type":"video/mp4"}),
  "sample-video.mp4": Object.freeze({"route":"/assets/sample-video.mp4","bytes":287809,"sha256":"37db79f81d72c282ecdea00b155f1e8fb70f25c6719c4ec78f9a4ea2737728f0","type":"video/mp4"}),
  "sample-voice-hi.wav": Object.freeze({"route":"/assets/sample-voice-hi.wav","bytes":537164,"sha256":"ac54d27af2eff23ec348c31488df395018515101bdd9b6c517ed2da2f03ccbe3","type":"audio/wav"}),
  "sample-voice.wav": Object.freeze({"route":"/assets/sample-voice.wav","bytes":621644,"sha256":"d16647b79b4e422a0d53b964a9f5d4d0c9429041a034c490c91d76eb8984dbed","type":"audio/wav"}),
  "square-hi.png": Object.freeze({"route":"/assets/square-hi.png","bytes":59385,"sha256":"e0280923b61e546dd071d55d3d8aa55f317bd9aa5cf6b4e8ab70c631366cef50","type":"image/png"}),
  "square.png": Object.freeze({"route":"/assets/square.png","bytes":43615,"sha256":"8418f4ed57978f964f9f6dc0908d3c7c9d5a7102c3018092559c446abea64c13","type":"image/png"}),
  "story-hi.png": Object.freeze({"route":"/assets/story-hi.png","bytes":76833,"sha256":"356f8b20d5c1c1b3452e959397a5021474df9d0065ce16496b129529865cd1e5","type":"image/png"}),
  "story.png": Object.freeze({"route":"/assets/story.png","bytes":49193,"sha256":"9e3ca7a31406d29277d5c00fd2949916a6fea98160299a06fca7718a1107a24d","type":"image/png"}),
});
export const PREVIEW_TOTAL_BYTES = Object.values(PREVIEW_MANIFEST).reduce((sum, file) => sum+file.bytes, 0);
const PREVIEW_NAMES = Object.keys(PREVIEW_MANIFEST);
const ROUTES = new Map(Object.entries(PREVIEW_MANIFEST).map(([name, file]) => [file.route, name]));
const MAX_FILE_BYTES = Math.max(...Object.values(PREVIEW_MANIFEST).map(file => file.bytes));
const MAX_REQUEST_BYTES = PREVIEW_TOTAL_BYTES + 64 * 1024; // bounded multipart overhead
const hasName = name => Object.prototype.hasOwnProperty.call(PREVIEW_MANIFEST, name);
const rejected = () => new Error('Preview file verification failed.');

// An upload may contain exactly one of each fixed basename. Per-file streaming
// bounds and one active upload cap retained bytes to the trusted 2,106,007-byte set
// (plus transient one-file Buffer concatenation / multipart parser overhead).
const verifiedMemoryStorage = {
  _handleFile(_req, file, callback) {
    const expected = PREVIEW_MANIFEST[file.originalname];
    const chunks=[]; const hash=createHash('sha256'); let size=0, settled=false;
    const finish=(error,result)=>{ if(settled)return; settled=true; chunks.length=0;callback(error,result); };
    file.stream.on('data', chunk => {
      if (settled) return;
      size += chunk.length;
      if (size > expected.bytes) return finish(rejected());
      hash.update(chunk); chunks.push(chunk);
    });
    file.stream.once('error', () => finish(rejected()));
    file.stream.once('end', () => {
      if (settled) return;
      if(size!==expected.bytes || hash.digest('hex')!==expected.sha256) return finish(rejected());
      finish(null,{buffer:Buffer.concat(chunks,size),size});
    });
  },
  _removeFile(_req,file,callback) { delete file.buffer; callback(null); }
};
const upload = multer({
  storage:verifiedMemoryStorage, preservePath:true,
  limits:{files:PREVIEW_NAMES.length,parts:PREVIEW_NAMES.length+1,fields:0,fieldNameSize:64,fileSize:MAX_FILE_BYTES+1,headerPairs:32},
  fileFilter(req,file,callback) {
    const name=file.originalname;
    if (!hasName(name) || req.previewSeen.has(name)) return callback(rejected());
    req.previewSeen.add(name); callback(null,true);
  }
}).array('files',PREVIEW_NAMES.length);
const CSP = "default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; media-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";
const SETUP_CSP = CSP.replace("form-action 'none'", "form-action 'self'");
function setupPage(loaded) {
  const list=PREVIEW_NAMES.map(name=>`<li><code>${name}</code></li>`).join('');
  const content=loaded
    ? '<p>The complete verified private preview is loaded in this server process. No upload is needed.</p><p><a href="/voice-preview/">Open the private preview</a></p>'
    : `<p>No private preview files are loaded yet. Upload the exact 17 verified runtime files from the private preview backup. No provider call will occur. The complete set is loaded only after every byte and hash matches.</p><form action="/voice-preview/upload" method="post" enctype="multipart/form-data"><p><label>Four top-level runtime files (index.html, styles.css, demo.js, locales.js)<br><input type="file" name="files" multiple required></label></p><p><label>Thirteen files inside assets<br><input type="file" name="files" multiple required></label></p><button type="submit">Verify and load complete private preview</button></form><details><summary>Required 17 filenames</summary><ul>${list}</ul></details>`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Private voice preview setup · अGyan360</title><body><main><h1>Owner-only private voice preview</h1>${content}<p>Memory only: a service restart or spin-down clears all uploaded preview files. Keep the private backup and reload after a restart. This preview is not public and has no share links.</p><p><a href="/">Return to fixture studio</a></p></main></body></html>`;
}
function sendSetup(res,loaded) {
  // Native same-origin form POST must carry its Origin; no-referrer would
  // make Chromium send Origin: null. same-origin still withholds external referers.
  return res.set({'Content-Security-Policy':SETUP_CSP,'Referrer-Policy':'same-origin'}).type('html').send(setupPage(loaded));
}
function validSameOrigin(req) {
  try {
    const supplied=req.get('origin');
    if(!supplied || supplied==='null') return false;
    const expected=new URL(`${req.protocol}://${req.get('host')}`).origin;
    return supplied===expected && (!req.get('sec-fetch-site') || req.get('sec-fetch-site')==='same-origin');
  } catch { return false; }
}
function singleByteRange(value,length) {
  const match=/^bytes=(\d*)-(\d*)$/.exec(value);
  if (!match || (!match[1]&&!match[2])) return null;
  if (!match[1]) {
    const suffix=Number(match[2]); if(!Number.isSafeInteger(suffix)||suffix<=0)return null;
    return [Math.max(0,length-suffix),length-1];
  }
  const start=Number(match[1]),end=match[2]?Number(match[2]):length-1;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=length||end<start)return null;
  return [start,Math.min(end,length-1)];
}
function sendExactFile(req,res,name,buffer) {
  const meta=PREVIEW_MANIFEST[name];
  res.set({'Content-Type':meta.type,'Accept-Ranges':'bytes','Content-Disposition':`inline; filename="${name}"`});
  let bytes=buffer,status=200;
  const range=req.get('range');
  if(range!==undefined) {
    const interval=singleByteRange(range,meta.bytes);
    if(!interval) return res.status(416).set({'Content-Range':`bytes */${meta.bytes}`,'Content-Length':'0'}).end();
    const [start,end]=interval;bytes=buffer.subarray(start,end+1);status=206;
    res.set('Content-Range',`bytes ${start}-${end}/${meta.bytes}`);
  }
  res.status(status).set('Content-Length',String(bytes.length));
  return req.method==='HEAD' ? res.end() : res.end(bytes);
}

export function createPrivateVoicePreview({fixtureMode,isOwnerSession,rateLimit}) {
  const router=express.Router();
  let loaded=null,activeUpload=null;
  router.use((req,res,next)=>{
    res.set({'Cache-Control':'no-store, private, max-age=0','Pragma':'no-cache','X-Robots-Tag':'noindex, nofollow, noarchive','Content-Security-Policy':CSP,'Cross-Origin-Resource-Policy':'same-origin','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'});
    if(!fixtureMode) return res.sendStatus(404);
    if(!isOwnerSession(req)) {
      // Only the actual preview entry may send an anonymous visitor to existing
      // owner login; every asset, upload and setup endpoint denies immediately.
      if ((req.method==='GET'||req.method==='HEAD') && req.path==='/') return res.redirect('/login');
      return res.sendStatus(401);
    }
    next();
  });
  router.get('/setup',(_req,res)=>sendSetup(res,loaded!==null));
  router.post('/upload',rateLimit({windowMs:15*60*1000,max:12,message:'Too many private preview upload attempts; try later.'}),(req,res)=>{
    if(!validSameOrigin(req))return res.status(403).json({error:'Same-origin upload required.'});
    if(loaded)return res.status(409).json({error:'Complete verified preview is already loaded; no replacement is needed.'});
    if(activeUpload)return res.status(409).json({error:'Another private upload is in progress.'});
    if(!req.is('multipart/form-data'))return res.status(415).json({error:'Multipart upload required.'});
    const declared=req.get('content-length');
    if(declared!==undefined && (!/^\d+$/.test(declared)||Number(declared)>MAX_REQUEST_BYTES))return res.status(413).json({error:'Private preview upload exceeds the fixed size limit.'});
    const job={aborted:false};activeUpload=job;req.previewSeen=new Set();
    const release=()=>{if(activeUpload===job)activeUpload=null;};
    const abort=()=>{job.aborted=true;release();};
    req.once('aborted',abort);res.once('close',()=>{if(!res.writableEnded)abort();});
    upload(req,res,error=>{
      try {
        if(job.aborted||res.destroyed)return;
        if(error || !Array.isArray(req.files) || req.files.length!==PREVIEW_NAMES.length || req.previewSeen.size!==PREVIEW_NAMES.length)
          return res.status(error?.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Upload rejected: all 17 exact verified preview files must match their names, byte counts and SHA-256 hashes.'});
        const complete=new Map();let total=0;
        for(const file of req.files){
          const info=PREVIEW_MANIFEST[file.originalname];
          if(!info||complete.has(file.originalname)||!Buffer.isBuffer(file.buffer)||file.size!==info.bytes||createHash('sha256').update(file.buffer).digest('hex')!==info.sha256)return res.status(400).json({error:'Preview verification failed.'});
          total+=file.size;complete.set(file.originalname,file.buffer);
        }
        if(total!==PREVIEW_TOTAL_BYTES||complete.size!==PREVIEW_NAMES.length)return res.status(400).json({error:'Incomplete private preview.'});
        // Whole-map publication only after every file verifies. No partial state.
        loaded=complete;return res.redirect(303,'/voice-preview/');
      } finally { release();req.removeListener('aborted',abort); }
    });
  });
  router.get('*',(req,res)=>{
    if(req.path==='/') {
      if(!req.originalUrl.split('?')[0].endsWith('/'))return res.redirect(308,'/voice-preview/');
      if(!loaded)return sendSetup(res,false);
      return sendExactFile(req,res,'index.html',loaded.get('index.html'));
    }
    const name=ROUTES.get(req.path);
    if(!name||!loaded)return res.sendStatus(404);
    return sendExactFile(req,res,name,loaded.get(name));
  });
  router.use((_req,res)=>res.sendStatus(404));
  return router;
}
