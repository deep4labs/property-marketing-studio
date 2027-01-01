# Final completion gate recheck — 2027-01-01

## Exact protected state (06:38–06:44 UTC)
- Staging inspected and tested: `886f4385e61c63cbd75f5e7f0e747349f9fc2dc4`; separate owner-only Render fixture live at runtime `9614787694c9303ec2ea3d271b7f3f403d6baec1`, deploy `dep-dcqvg608v5cc73ahvkh0`, Free, manual deploy, /health. GitHub compare indicates only docs/evidence and test code since deployed revision, no runtime changes. Fresh /health HTTP 200 (cold 13.54s), anonymous /api/health 401 (4.57s), / redirected to login (2.01s); no error/warn entries returned since deploy (not proof no errors exist).
- Production main remains `df5e0c24e8a97922ca9cdcbf89b75d4353e68bd1`, existing production deploy `dep-dchq4u7f3r2c73b36o50`; not modified. Public static demo remains `efbf80ba933d8a2cc163e062daae611d36d76a9d`. No public publication, merge, restart, deploy, provider generation, workflow creation/activation, customer data reads/writes or paid calls this pass.
- This report is a documentation-only staging checkpoint; no runtime deploy is needed merely for evidence additions.

## Scorecard
| Gate | Status | Actual evidence / remaining blocker |
|---|---|---|
| Branch HEAD and live Render revision | PASS | Exact refs checked with git ls-remote; service live deployment checked through Render. |
| 23 backend regressions, local fixture QA | PASS | Fresh clean npm ci installed 108 packages; ffmpeg-static 7.0.2-static, 79,826,272 bytes, Sharp 0.35.6/libvips 8.18.8; 23/23 backend + 26/26 fixture browser + 4/4 recovery + 8/8 security = 61/61 named tests. Additional nonfixture browser four viewports and two complete flows passed. All local synthetic / mocked, no external provider. |
| Existing hosted owner-only fixture | PRIOR PASS, current public gates PASS | Prior 41/41 owner-only hosted checks on exact runtime; new health/auth redirect read-only checks above. Fresh owner-authenticated hosted QA blocked by existing private fixture session/token unavailable here. |
| Public static bilingual demo | PASS (existing silent samples only) | Fresh 16/16 HTTP200 byte-for-byte matches to existing public branch; 7/7 boundary paths 404: server.js, package.json, .env, api/health, api/generate, login, admin. Local browser serving same commit: 24/24 desktop 1440/mobile 390 bilingual checks, native downloads, silent playback. Direct headless hosted attempt hit ERR_EMPTY_RESPONSE then proxy TLS ERR_CERT_AUTHORITY_INVALID; no cert bypass. Subsequently actual cloud browser opened live page, switched HI→EN and checked matching six download paths, Hindi metadata duration=15s and no overflow (1348≤1363). Both native live MP4 downloads completed and matched exact SHA-256/length below. Existing prior hosted browser report remains 61/61. |
| Actual Google AI Studio WAV files | BLOCKED | Previous report verified Hindi preview 11.18s and English ~12s UI with native download timing out; no exported bytes. Current available cloud browser does not contain either original result tab; Library search found no matching new narration WAV. Do not regenerate, extract data URLs, bypass restrictions, or use the raw private voice-reference WAVs as narration. |
| Voice-enabled synchronized video | BLOCKED; mux preflight PASS | FFmpeg 7.1.6 preflight using non-speech diagnostic markers of 11.18 and 12s, on original fictional visuals, preserved the H.264 packet hash exactly, AAC 24k mono, both streams/format exactly 15s; decoded late marker and silent pad checked, no truncation. These are test-only markers, not voice; never publish or deliver them. Both original visuals have embedded "silent sample" footers and three five-second stages; re-render truthful footers/captions and align actual clause cues only after hearing both real WAVs. |
| Original n8n inventory and hosted adapter | BLOCKED | Original inactive 10-node workflow identified previously; export SHA-256 a56c6f59723883e4fb9d22f181e261dc64a5e2d0c05aa060dcc39def477c9619; same-ID inactive unimported candidate SHA-256 14b68c601c67e4b37387fedf63e88ad946fa866bf70665a86946655a583bb15a. Prior 17 original + 15 candidate VM checks, 14 local durable SQL/restart checks. Current existing Free n8n service has live deploy dep-dcn4eqkipgvc73b9rh1g, but GET /healthz and unauthenticated /api/v1/workflows both timed out (30s); current inventory/credential binding not independently accessible. No workflow calls, import, duplicate or activation. Flat vs nested request contract, unsafe fallback, durable reservation and credential binding remain unresolved. Keep adapter flags OFF. |
| Live Supabase customer isolation | BLOCKED (prior catalog/isolated PASS) | Prior catalog RLS both tables, unique token/access visitor keys, service_role-only register_access_visitor RPC; 28 genuine isolated PostgreSQL checks. Current connected account lists only unrelated Smart Reader and Mission School staging, not existing access-control project. No live query or write to unrelated DBs; no hosted concurrent or cross-restart customer isolation proof. |
| Genuine Stitch-based mobile UI | PASS for synthetic functionality | Prior genuine four artboards integrated; fresh 26 fixture browser assertions across 1440/768/390/360/320 widths. No horizontal overflow, 44px CTA, fictional sample button and five output assets; actual PNG/TXT/MP4. Voice remains truthful silent fixture; real provider integration is not complete. |

## Public assets — native download confirmation
- English sample-video.mp4: 52,815 bytes, SHA256 `28d8a4a803c0e2d5ef3670320bc45ad1328276fa863c1a03247fff4e10e3c21c`
- Hindi sample-video-hi.mp4: 52,126 bytes, SHA256 `0959ebc7531588c7f8748efb7594cbdcd83e3cc39b1b560193aca7bc42d8e23e`
- Both public MP4s intentionally silent, H264/AAC 720×1280 15fps and 15.000000s. No claim of real voice.

## Diagnostic mux (private local temporary files, not voice or release assets)
Using the existing localized MP4s, replace AAC via FFmpeg `-map 0:v:0 -map 1:a:0 -c:v copy -af apad=whole_dur=15 -c:a aac -ar 24000 -ac 1 -t 15 -movflags +faststart`. Marker WAVs contain only 3 short diagnostic impulses at 0.10s, duration/2, duration-0.12s.
- HI marker WAV SHA256 9bad45ed74f60e3c172b285e9987c3237da6457b563f3281ec1e179641393763; decoded groups 0.10–0.15, 5.59–5.64, 11.06–11.11s; both original and muxed video stream SHA256 9bd23f834eb5b1b8f3a96bf9871fdadaa4842aa6dc8d229c8e34f654daa36006. PASS timing + silence pad.
- EN marker WAV SHA256 9835c9b5d4c21cf7b1c251353aaa0ec65047643c217430098434e61a70e47d5c; decoded groups 0.10–0.15, 6.00–6.05, 11.88–11.93s; both original and muxed video stream SHA256 acf24b9a0a26821430c47038d08ad8ad0fe4b0d2106d595e2bb980d426d1906f. PASS timing + silence pad.
- Both outputs exactly 15s video/audio streams, 15fps, H264/AAC 24k mono, silence after source duration. Decoded AAC 15.0187s due to codec frame padding. Do not publish test markers or treat technical preflight as voice/caption verification.

## Single immediate unblock
Open the existing result dialogs in the original signed-in Google AI Studio browser and use their native **Download** once to export the actual generated Hindi and English WAVs, then attach the two files privately to the current Dot. Do not regenerate. If the native export is unavailable, preserve dialogs and report exact error; no security workaround. Then verify actual PCM/codec, independent listening and transcription against the fictional scripts in the previous voice-preview evidence, durations, SHA-256, language, distinctness, voice and sentence timing. Re-render existing visuals/captions with real verified audio, verify both actual 15s MP4s and desktop/mobile playback/native download while preserving public demo unchanged. Real n8n and Supabase gates separately need original authorized account access, exact export/credential binding and an isolated durable no-cost test store; no production activation.
 
## Actual command evidence
`npm ci` (exit 0), `FFMPEG_PATH=$PWD/node_modules/ffmpeg-static/ffmpeg npm test`, existing nonfixture browser and fixture browser/recovery/security scripts. Raw-log SHA-256: backend 6f34685f1a6f65d7768e9b905dc2d37e3d652a9e725fe99fcf52e4ed7aa1f5c3; fixture 98be74d077a07f6aa0b97b27855d5c0c6fa343ce1a071ae7d344684c9bda5882; nonfixture 99bd337ca2675afa764405e3cff79d71885377c68b141639beaf8dd1bb091480.

```text
--- backend.txt ---
886f4385e61c63cbd75f5e7f0e747349f9fc2dc4
ffmpeg-static true 79826272
sharp 0.35.6 libvips 8.18.8
ffmpeg version 7.0.2-static https://johnvansickle.com/ffmpeg/  Copyright (c) 2000-2024 the FFmpeg developers
npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.

> property-marketing-studio@0.2.0 test
> node --test test/studio.test.js test/fixture.test.js

✔ fixture mode refuses real provider config and weak/non-fixture owner token (2098.239958ms)
✔ fixture mode remains owner-only, labels copy and returns silent WAV with all remote services absent (389.680665ms)
✔ property input requires scalar facts and valid language; strips unknown fields (512.090769ms)
✔ asset contract accepts only five bounded nonempty strings (0.962818ms)
✔ gateway disabled and invalid config fail closed, no fetch (0.700986ms)
✔ retry gate reuses one signed key and retries only with explicit verified upstream idempotency (5.298343ms)
✔ public health is side effect free; anonymous main and API protected (10.351741ms)
✔ owner auth, invalid login, forged cookie, no-cache (11.274282ms)
✔ owner cannot read server source, env, handover, gateway, or test file (7.931714ms)
✔ admin actions require separate admin session (1.966446ms)
✔ generation rejects cross-origin and malformed body before any upstream call (7.938344ms)
✔ authenticated same-scope repeats and simultaneous requests produce one webhook call (38.225891ms)
✔ valid customer link issues visitor and access cookies; repeat preserves one visitor (26.502729ms)
✔ raw share cookie missing visitor denied; expired/revoked links denied (15.200347ms)
✔ different visitor scope uses distinct idempotency result and webhook key (8.111206ms)
✔ visitor cap denies unregistered ID but registered visitor remains valid (9.939202ms)
✔ failed upstream response is not duplicated by immediate manual replay or fallback (8.486149ms)
✔ malformed workflow output rejected, not leaked (3.439724ms)
✔ revocation invalidates current visitor on next request (2.53184ms)
✔ invalid uploaded photo rejects and releases render slot (18.187644ms)
✔ invalid WAV rejects and releases render slot (35.54806ms)
Validated one.mp4: 39366 bytes, 720x1280, 15/1, 15.000000s H264/AAC
✔ actual one-photo MP4 validates 720x1280, 15fps, duration, H264/AAC (2324.469807ms)
Validated eight.mp4: 264299 bytes, 720x1280, 15/1, 15.000000s H264/AAC
✔ actual eight-photo MP4 validates duration and optional bundled audio path (2736.214195ms)
ℹ tests 23
ℹ suites 0
ℹ pass 23
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6098.03445
--- fixture-browser-recovery-security.txt ---
FRESH LOOPBACK fixture app, bundled ffmpeg auto-selection, no provider/db configuration: test/hosted-fixture.test.js
PASS public /health 200
PASS anonymous generation rejected
Browser: 158.0.8127.0
PASS 1440x900 actual owner login, fixture-only banner and layout {"width":1440,"scroll":1440,"button":44,"stepper":60,"firstInputTop":651}
PASS 1440 actual deterministic five-output UI
PASS 1440 TXT download contents
PASS 1440 three actual PNG downloads
PASS 1440 actual server synthetic silent WAV explicitly labeled
PASS 1440 stale audio reset and regeneration
PASS 1440 actual FFmpeg MP4 H264/AAC 720x1280 15fps 15.000000s
PASS 1440 no page JS errors
PASS 768x1024 actual owner login, fixture-only banner and layout {"width":768,"scroll":768,"button":44,"stepper":52,"firstInputTop":516}
PASS 768 no page JS errors
PASS 390x844 actual owner login, fixture-only banner and layout {"width":390,"scroll":390,"button":44,"stepper":52,"firstInputTop":652}
PASS 390 wrong fixture inputs blocked visibly with zero generation/voice requests
PASS 390 sample button loads synthetic-only details/image locally
PASS 390 actual deterministic five-output UI
PASS 390 TXT download contents
PASS 390 three actual PNG downloads
PASS 390 actual server synthetic silent WAV explicitly labeled
PASS 390 stale audio reset and regeneration
PASS 390 actual FFmpeg MP4 H264/AAC 720x1280 15fps 15.000000s
PASS 390 no page JS errors
PASS 360x800 actual owner login, fixture-only banner and layout {"width":360,"scroll":360,"button":44,"stepper":52,"firstInputTop":652}
PASS 360 no page JS errors
PASS 320x640 actual owner login, fixture-only banner and layout {"width":320,"scroll":320,"button":44,"stepper":52,"firstInputTop":675}
PASS 320 no page JS errors
TOTAL 26/26 fixture checks passed; LOCAL ONLY
FRESH LOOPBACK fixture app, bundled ffmpeg auto-selection, no provider/db configuration: test/fixture-recovery.test.js
PASS invalid JPEG rejected 400
PASS invalid WAV rejected 400
PASS valid eight-photo render after rejection: 126795 bytes, H264/AAC 720x1280 15/1 15.000000s
PASS post-render /health HTTP200
4/4 LOCAL recovery checks PASS
FRESH LOOPBACK fixture app, bundled ffmpeg auto-selection, no provider/db configuration: test/fixture-security.test.js
PASS anonymous protected API 401
PASS owner-only fixture marker; no-store/noindex
PASS protected source route /server.js 404
PASS protected source route /marketing-gateway.js 404
PASS protected source route /.env 404
PASS protected source route /docs/HANDOVER.md 404
PASS protected source route /test/hosted-fixture.test.js 404
PASS sharing disabled in fixture (503)
8/8 LOCAL security checks PASS
--- nonfixture-browser.txt ---
npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.

> property-marketing-studio@0.2.0 test:browser
> node test/browser.test.js

Browser: 158.0.8127.0
1440x900 owner login and layout PASS: {"scroll":1440,"window":1440,"button":44,"columns":"742px 530px"}
1440x900 full UI flow PASS: 5 real gateway outputs via mock webhook; TXT; 3 PNG downloads ([[1080,1350],[1080,1920],[1080,1080]]); mock WAV invalidation/regeneration; real MP4 download 15.000000s
768x1024 owner login and layout PASS: {"scroll":768,"window":768,"button":44,"columns":"736px"}
390x844 owner login and layout PASS: {"scroll":390,"window":390,"button":44,"columns":"358px"}
390x844 full UI flow PASS: 5 real gateway outputs via mock webhook; TXT; 3 PNG downloads ([[1080,1350],[1080,1920],[1080,1080]]); mock WAV invalidation/regeneration; real MP4 download 15.000000s
320x640 owner login and layout PASS: {"scroll":320,"window":320,"button":44,"columns":"288px"}

--- public-static-local.txt ---
PASS 1 1440 HTTP200
PASS 2 1440 hi translation/layout
PASS 3 1440 hi five sample copy cards
PASS 4 1440 hi 3 posters
PASS 5 1440 hi existing silent MP4 playback
PASS 6 1440 hi six byte-identical native downloads
PASS 7 1440 en translation/layout
PASS 8 1440 en five sample copy cards
PASS 9 1440 en 3 posters
PASS 10 1440 en existing silent MP4 playback
PASS 11 1440 en six byte-identical native downloads
PASS 12 1440 no page errors/external requests
PASS 13 390 HTTP200
PASS 14 390 hi translation/layout
PASS 15 390 hi five sample copy cards
PASS 16 390 hi 3 posters
PASS 17 390 hi existing silent MP4 playback
PASS 18 390 hi six byte-identical native downloads
PASS 19 390 en translation/layout
PASS 20 390 en five sample copy cards
PASS 21 390 en 3 posters
PASS 22 390 en existing silent MP4 playback
PASS 23 390 en six byte-identical native downloads
PASS 24 390 no page errors/external requests
TOTAL 24 PASS

```
