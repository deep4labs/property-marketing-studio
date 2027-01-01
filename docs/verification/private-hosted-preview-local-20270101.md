# Owner-gated private voice preview staging implementation — 2027-01-01

Owner approved proceeding with owner-only staging preview after reviewing private 15-second bilingual output. Existing public demo and production protected: no media bytes in Git, no new accounts, no provider calls, no customer data, no workflow activation. Existing Render fixture is free, auto-deploy OFF, no real provider/database variables. No credential rotation/new access path. The additive fixture-only `/voice-preview/` route uses exactly the existing owner session; all shared visitors and unauthenticated asset/upload calls deny. Outside fixture mode every preview path 404. Fixed 17-file allowed basenames, byte counts, SHA256 and content types; 2,106,007 bytes. Whole package atomically loaded only after every file verifies (one in-flight upload, rate limits, strict same origin). No ZIP extraction, filesystem write or arbitrary content. Explicit asset serving, no-store/noindex/CSP, single HTTP byte range and HEAD. Existing fixture app remains deterministic/silent, separate private review retains actual voice. The Free service clears these in-memory assets on restart/spin-down; private ZIP is durable backup, repeat upload securely when needed. This release does not activate Gemini or n8n.

Actual browser native form initially returned 403: global no-referrer caused literal Origin null. Setup only now uses Referrer-Policy same-origin with strict Origin validation retained. Loaded preview and assets retain no-referrer. Fresh native picker/upload 303 and browser playback pass below. Concurrent upload denied while first unfinished; abort releases lock without publishing partial content. Exact source:
- server.js: 3c733926dd77909a478b8ed4afc5950d2a4f34ca39d0c0b2b94c9e4f8f71ddce
- private-voice-preview.js: 6dafca40ce985e926bd0b816ade994e419ad013e6968794d955f65cb5db38d69
- test/private-voice-preview.test.js: e08d1107f78986e3c4f82fc93b0e03285d7a26ec5e735d24506923faf60b4a18

Tests run locally with privately supplied reviewed preview directory and actual installed packaged FFmpeg. All passed; actual hosted upload and owner login still need testing after deploy. Reproduce: `PMS_PRIVATE_PREVIEW_DIR=/absolute/private/review PMS_TEST_BROWSER_MODULE=/path/to/compatible/chromium/module node --test test/private-voice-preview.test.js`. Do not commit the private directory. Baseline `FFMPEG_PATH=$PWD/node_modules/ffmpeg-static/ffmpeg npm test`.

```text
PASS unauthenticated/forged/visitor access; missing/foreign Origin, partial/hash/name/path/size/duplicate rejection; complete exact 17-file hash/type/size; single/suffix/open Range/HEAD; invalid ranges rejected; loaded state immutable
PASS restart clears all private media and returns truthful setup
PASS actual browser setup form: owner login, 4+13 file selections, one same-origin multipart POST 303
PASS actual en WAV/MP4 browser playback and exact WAV download
PASS actual hi WAV/MP4 browser playback and exact WAV download
PASS real Chromium 158.0.8127.0 media ranges, bilingual switching, downloads and mobile layout
PASS nonfixture preview routes 404 even for valid owner
✔ private exact upload, serving, media ranges, browser and restart isolation (4333.649986ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4579.255606
npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.

> property-marketing-studio@0.2.0 test
> node --test test/studio.test.js test/fixture.test.js

✔ fixture mode refuses real provider config and weak/non-fixture owner token (1182.134977ms)
✔ fixture mode remains owner-only, labels copy and returns silent WAV with all remote services absent (343.363406ms)
✔ property input requires scalar facts and valid language; strips unknown fields (384.907885ms)
✔ asset contract accepts only five bounded nonempty strings (1.431053ms)
✔ gateway disabled and invalid config fail closed, no fetch (0.987579ms)
✔ retry gate reuses one signed key and retries only with explicit verified upstream idempotency (5.703667ms)
✔ public health is side effect free; anonymous main and API protected (12.945312ms)
✔ owner auth, invalid login, forged cookie, no-cache (17.592393ms)
✔ owner cannot read server source, env, handover, gateway, or test file (11.793229ms)
✔ admin actions require separate admin session (3.002284ms)
✔ generation rejects cross-origin and malformed body before any upstream call (7.529435ms)
✔ authenticated same-scope repeats and simultaneous requests produce one webhook call (38.563069ms)
✔ valid customer link issues visitor and access cookies; repeat preserves one visitor (28.20624ms)
✔ raw share cookie missing visitor denied; expired/revoked links denied (16.708888ms)
✔ different visitor scope uses distinct idempotency result and webhook key (8.918992ms)
✔ visitor cap denies unregistered ID but registered visitor remains valid (10.681252ms)
✔ failed upstream response is not duplicated by immediate manual replay or fallback (5.57974ms)
✔ malformed workflow output rejected, not leaked (5.227967ms)
✔ revocation invalidates current visitor on next request (3.028743ms)
✔ invalid uploaded photo rejects and releases render slot (21.184501ms)
✔ invalid WAV rejects and releases render slot (16.993816ms)
Validated one.mp4: 39366 bytes, 720x1280, 15/1, 15.000000s H264/AAC
✔ actual one-photo MP4 validates 720x1280, 15fps, duration, H264/AAC (667.990496ms)
Validated eight.mp4: 264299 bytes, 720x1280, 15/1, 15.000000s H264/AAC
✔ actual eight-photo MP4 validates duration and optional bundled audio path (2285.547456ms)
ℹ tests 23
ℹ suites 0
ℹ pass 23
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3774.646626

PASS concurrent upload denied 409; partial upload not visible; abort released lock; exact full retry after abort accepted 303.

```
