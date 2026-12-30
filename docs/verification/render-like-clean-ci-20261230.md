# Clean install and installed FFmpeg verification — 2026-12-30

Performed in a new isolated cloud checkout, not the production service. Exact checked-out remote revision `802d2d0f89c60149585e986590f28405cc11053b` (documentation-only follow-up to tested code/evidence commit `2f5c1c9b13599a467d2cf59060eb72477f19b635`). No production credentials, actual n8n/Gemini/Supabase calls, customer records, hosted service creation, or deployments.

## 1. Full clean install (scripts enabled) — PASS

Commands: `git clone --single-branch --branch staging/property-studio-20261230 https://github.com/deep4labs/property-marketing-studio.git <new isolated checkout>`; `git rev-parse HEAD`; `node --version`; `npm --version`; `npm ci`.

Observed terminal output:
```
802d2d0f89c60149585e986590f28405cc11053b
v24.24.0
11.21.3
npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc`.
npm warn install-scripts 2 packages have install scripts not yet covered by allowScripts:
npm warn install-scripts   ffmpeg-static@5.3.0 (install: node install.js)
npm warn install-scripts   sharp@0.34.5 (install: node install/check.js || npm run build)
npm warn install-scripts
npm warn install-scripts Run `npm install-scripts ls` to review, or `npm install-scripts approve <pkg>` to allow.

added 108 packages in 15s
```
Exit 0. `npm config get ignore-scripts` returned `false`. No approval setting, install script policy, or network control was overridden. The warning did not prevent installation in this environment.

Independent runtime verification: `ffmpeg-static@5.3.0` resolved its installed executable `node_modules/ffmpeg-static/ffmpeg`; file existed, executable, 79,826,272 bytes. `node_modules/ffmpeg-static/ffmpeg -version` printed `ffmpeg version 7.0.2-static https://johnvansickle.com/ffmpeg/`. Sharp 0.34.5 imported successfully with libvips 8.17.3.

## 2. Same actual synthetic tests using installed executable — PASS

Command: `FFMPEG_PATH="$PWD/node_modules/ffmpeg-static/ffmpeg" npm test`.

Observed terminal output (complete test result section):
```
✔ fixture mode refuses real provider config and weak/non-fixture owner token (1555.811778ms)
✔ fixture mode remains owner-only, labels copy and returns silent WAV with all remote services absent (466.823153ms)
✔ property input requires scalar facts and valid language; strips unknown fields (453.130031ms)
✔ asset contract accepts only five bounded nonempty strings (1.620036ms)
✔ gateway disabled and invalid config fail closed, no fetch (1.620148ms)
✔ retry gate reuses one signed key and retries only with explicit verified upstream idempotency (15.902841ms)
✔ public health is side effect free; anonymous main and API protected (13.912023ms)
✔ owner auth, invalid login, forged cookie, no-cache (12.559501ms)
✔ owner cannot read server source, env, handover, gateway, or test file (7.493645ms)
✔ admin actions require separate admin session (2.071004ms)
✔ generation rejects cross-origin and malformed body before any upstream call (8.225152ms)
✔ authenticated same-scope repeats and simultaneous requests produce one webhook call (56.925242ms)
✔ valid customer link issues visitor and access cookies; repeat preserves one visitor (29.476714ms)
✔ raw share cookie missing visitor denied; expired/revoked links denied (17.043607ms)
✔ different visitor scope uses distinct idempotency result and webhook key (8.627896ms)
✔ visitor cap denies unregistered ID but registered visitor remains valid (11.271908ms)
✔ failed upstream response is not duplicated by immediate manual replay or fallback (6.306274ms)
✔ malformed workflow output rejected, not leaked (5.636818ms)
✔ revocation invalidates current visitor on next request (5.56167ms)
✔ invalid uploaded photo rejects and releases render slot (26.559452ms)
✔ invalid WAV rejects and releases render slot (25.426287ms)
Validated one.mp4: 39366 bytes, 720x1280, 15/1, 15.000000s H264/AAC
✔ actual one-photo MP4 validates 720x1280, 15fps, duration, H264/AAC (976.455152ms)
Validated eight.mp4: 264299 bytes, 720x1280, 15/1, 15.000000s H264/AAC
✔ actual eight-photo MP4 validates duration and optional bundled audio path (3327.019817ms)
ℹ tests 23
ℹ suites 0
ℹ pass 23
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5349.621071
```
Exit 0. Same 23 tests as prior system FFmpeg verification, now rerun against locked dependency. Different file sizes are expected across FFmpeg versions; both pass dimension, codec, rate and duration checks.

## 3. Default runtime executable selection — PASS

Ran a separate Node integration check against the unchanged app with local `STUDIO_SYNTHETIC_FIXTURE_MODE=true`, a synthetic private owner token, and a child process environment **without `FFMPEG_PATH` and with `PATH=''`**. This makes a PATH fallback to system `ffmpeg` impossible. Authenticated at `/api/admin/login`, checked `/health`, obtained a synthetic silent `/api/generate-voice` WAV, submitted one synthetic Sharp-created JPEG, and called actual `/api/create-video`. Used the parent process system ffprobe explicitly only to inspect the MP4. Temporary scratch files and local child process removed. Exact observed output:
```
PASS default ffmpeg-static autodetection: FFMPEG_PATH unset; child PATH empty; /health 200; owner-only fixture WAV and /api/create-video returned 200.
MP4 verified: 34052 bytes, H.264/AAC, 720x1280, 15/1, 15.000000s.
```
Exit 0. No code changes were necessary. This proves the clean lockfile install and bundled executable path on this cloud host, **not** actual Render deployment/build/resources or live provider integration. Hosted full-flow validation remains blocked pending isolated no-cost staging approval and capacity confirmation.
