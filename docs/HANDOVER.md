# Dated staging handover — 2026-12-30

## Exact checkpoint
- Repository: `deep4labs/property-marketing-studio` (existing repository, not a rebuild).
- Verified production/main starting revision: `df5e0c24e8a97922ca9cdcbf89b75d4353e68bd1` (Render live deployment same SHA; main auto-deploy ON, previews OFF). **Never push to main or activate production without verified approval.**
- Isolated branch: `staging/property-studio-20261230`.
- Local tested code checkpoint: `aaf53cbc560cbedaa747cd2b3e1c3b675dad8b4d` (tree `c7d1e7d430b749c80954fae01a8b11473c86a468`). Earlier local code checkpoint `e4e98502e7864e2d139dea30ee9ed5619e078bcb`; existing lockfile-only fix `347da6f6a8def067d568c5f175486309a60991c9` applied at `675c7dc`. Git CLI remote push lacked username credentials; publish identical tested files with repository connector, and use the resulting **remote branch head** as resume SHA. The remote evidence commit may have a different commit SHA because metadata/parentage differ. Confirm main remains at baseline.
- Deployed revision after this staging work: **no new hosted deployment**. Existing production stays on df5e0c2.

## Verified results and limits
| Gate | Status | Evidence |
|---|---|---|
| Existing production backend health | PASS (read-only) | Render df5e0c2 live, free, logs sampled Dec 23–30 reported no error/warn in recent window; cold fresh `/` redirected to `/login` (15.36s), login HTTP 200, `/health` HTTP 200 (1.32s), fresh `/api/health` 401. No hosted generation stress test. |
| Deterministic dependency lock | PASS | Reused existing isolated lockfile fix; `npm ci --ignore-scripts` installed 108 packages. Tests use system FFmpeg. Full ffmpeg-static binary installation script and deployment build are not yet verified. |
| Actual local backend rendering | PASS | Real `/api/create-video` with synthetic JPEG(s) and silent WAV. One photo 40,509 bytes; eight photos with existing bundled background asset 270,271 bytes. ffprobe: H.264/AAC, 720×1280, 15 FPS, 15.000000s. Invalid JPG/WAV rejected and slot recovered. New path reads sequential concat stream, caps decoded pixels, keeps existing asset, avoids FFmpeg escaping in SVG. |
| Local auth, access, validation, recovery | PASS (synthetic/mocked database) | New 23/23 node tests, not the earlier historical 21 cases. Owner login/forged cookies, private file allowlist, separate admin session, JSON validation and origin, mocked registration/replay/cap/revocation, per-actor request isolation, invalid upstream data/failure replay, actual render, and synthetic fixture startup guard. |
| Actual n8n workflow reuse and integration | BLOCKED | Neither named `Property-Marketing-Studio-n8n-Staging.zip` nor `Property-Studio-Express-n8n-Adapter.zip` located in supplied libraries, Drive, chats or repository history. Existing inactive workflow ID/export and credentials not recovered. No duplicate workflow created, no activation or real call. A guarded disabled-by-default local Express compatibility candidate is tested against loopback mock only. |
| Upstream durable dedup/recovery | BLOCKED for live | 10-min bounded memory cache suppresses same actor+facts including failed or concurrent requests; different actors get distinct HMAC keys. Explicit verified-retry flag reuses one key. No durable cross-restart guarantee in local adapter; actual workflow must prove durable idempotency/authorization before either enable flag. |
| Supabase RLS and exact live RPC | BLOCKED | Correct old access-control project not accessible in connected Supabase account. No migrations, writes, or customer access changes. Mock tests verify documented behavior, not live RLS. Reconnect correct existing project; do not apply schema to unrelated projects. |
| Google Stitch generation | BLOCKED | Prompt submission redirected to Google sign-in; no design artifact generated. Implemented tested local premium mobile-first fallback in existing UI (not Stitch output). |
| Local real browser UI | PASS | Chromium 158.0.8127.0; 1440×900, 768×1024, 390×844, 320×640; 0 horizontal overflow, 44px primary CTA. Full desktop and 390px flows: real local Express/gateway through synthetic webhook, five copy assets, TXT export, three PNG poster downloads validated 1080×1350/1920/1080, mock WAV preview/stale-script invalidation, actual FFmpeg MP4 download 15 seconds. No external services called. |
| Live provider voice quality and text quality | BLOCKED | Synthetic text and WAV only; no real Gemini/n8n paid or free calls this pass. Test actual authorized free quota and original provider contract later. |
| Hosted desktop/mobile full flow | PENDING/BLOCKED | No separate staging service existed; free-hours/payment/spend limits not verified. Existing production route read-only checks pass; do not create service until no cost is confirmed and explicit staging permission covers it. |
| GitHub Pages public demo | PENDING (not published) | Private app must never be served on GitHub Pages. Public demo must be separate synthetic/static site only. |
| Production activation/outreach | HOLD | No deployment, merge, outreach, real customer data or paid service actions performed. |

See `verification/api-tests-20261230.txt`, `verification/browser-tests-20261230.txt` and the two synthetic browser screenshot viewport crops. These are recorded from actual local commands after the final code changes. Real browser acquired with temporary npm package `@sparticuz/chromium@158.0.1` because the standard installed Chromium executable was missing and the Playwright CDN download returned 403. No package added to runtime dependencies. Screenshots contain fictional fixture facts only.

## Proposed staging gateway contract (not verified against original workflow)
- Existing protected `POST /api/generate` endpoint remains. Default `N8N_MARKETING_ENABLED=false` preserves current Gemini path; enabling n8n requires exact contract alignment first.
- Candidate outbound HTTPS URL is fixed server-side; rejects URL credentials, query/fragment and redirects. In isolated `NODE_ENV=test` only, loopback HTTP accepted. Shared secret `N8N_MARKETING_WEBHOOK_TOKEN` goes to `Authorization: Bearer …`; private `N8N_MARKETING_IDEMPOTENCY_SECRET` is separate from webhook token. `Idempotency-Key` and JSON `{property,idempotencyKey}`; response must contain five nonempty strings `description`, `socialCaption`, `whatsappMessage`, `adCopy`, `highlights`. Browser never receives either secret. No fallback to direct Gemini following an n8n attempt; bounded response size and timeout.
- Existing workflow's exact webhook auth, request schema, response and idempotency must be inspected before configuring. Do not import duplicate workflows. Keep it inactive until test staging approval. `N8N_MARKETING_IDEMPOTENCY_VERIFIED=false` default; turn true only when original workflow has proven durable dedup across restart/uncertain outcomes. Never retry a paid call merely to make a test pass.
- Access checks require valid cookie pair and existing `register_access_visitor` RPC for visitor validation. Exact live DB cap idempotence, RLS and failure recovery need verification against the correct project before deploying. No established owner/share routes removed; current URL, UI features, media files and existing DB state preserved.

## Future safe hosted fixture configuration
- First verify Render workspace free instance-hours and no payment/spend exposure, and obtain approval for a *separate* temporary owner-only staging service on this branch. Do not clone production credentials or reuse any production URL.
- Set `STUDIO_SYNTHETIC_FIXTURE_MODE=true`, `ADMIN_TOKEN=fixture-<32+ cryptographically random URL-safe chars>` in private staging environment, and `N8N_MARKETING_ENABLED=false`. Do not provide `GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, any n8n credentials/URL, or `APP_BASE_URL`. Startup refuses these in fixture mode, or non-fixture/short owner token. Use tested Node version and real FFmpeg/ffprobe availability; set safe `/health` path. No actual workflow activation.
- Fixture mode has visible synthetic banner, returns explicitly labeled deterministic five assets, and uses silent WAV fixture. Only `Fixture Residence`, `Fixture City` accepted, empty broker/phone. Use synthetic images only; test no real customer data. No shared links can be generated because database is absent; no outbound provider calls. This is distinct from actual n8n integration and live voice verification.
- Verify login/desktop/mobile layouts, five outputs, data preview, PNG/TXT exports, WAV placeholder and MP4 download on the isolated hosted service, then check logs/memory and cleanup service if authorized. Do not make private studio public.

## Reproduce offline
```sh
npm ci --ignore-scripts
npm test                         # system ffmpeg and ffprobe required
# Optional Chromium; use existing Playwright installation with a compatible browser.
npm run test:browser
# Temporary compatible headless-browser alternative (not runtime dependency):
npm install --prefix /tmp/pms-browser-tools --ignore-scripts --no-audit --no-fund @sparticuz/chromium@158.0.1
PMS_TEST_BROWSER_MODULE=/tmp/pms-browser-tools/node_modules/@sparticuz/chromium/build/index.js npm run test:browser
```
Tests spawn isolated local apps using synthetic-only environment. Browser test intercepts TTS using synthetic silent PCM while posting real video creation to local backend. No real property, contact, or external calls. Existing bundled music asset unchanged. Temporary test database mock, files and server cleaned; production database and workflows unchanged.

## Copy-paste resume prompt
```
Continue अGyan360 Property Marketing Studio from GitHub deep4labs/property-marketing-studio branch staging/property-studio-20261230 (inspect current remote HEAD and docs/HANDOVER.md; production remains df5e0c24e8a97922ca9cdcbf89b75d4353e68bd1). Reuse original inactive n8n marketing-kit workflow and original Express adapter ZIP when provided; do not create duplicates or claim live integration from local mocks. Recover exact original workflow ID/export, authenticate securely, confirm request/response and durable idempotency, and reconnect the correct existing Supabase access-control project for read-only RLS/RPC audit with synthetic-only staging tests. Use Google Stitch after secure sign-in, integrate actual resulting design preserving working controls/assets/URLs. First verify no-cost Render staging capacity and explicit approval before creating isolated fixture service; no production deployment/merge, no paid provider calls, no real customer data/outreach. Run npm test and real browser tests, actual hosted desktop/mobile synthetic flow when permitted, preserve customer access and data. Commit exact evidence and updated PASS/FAIL/BLOCKED/PENDING scorecard on same branch; save durable checkpoint before usage limits. GitHub Pages only for a separate static public synthetic demo.
```
