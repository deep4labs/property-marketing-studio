# D1 synthetic staging preparation — 2027-01-02

## Boundary and verified blocker

The owner approved D1 **Free-only** synthetic staging. No paid service, production change or hosted customer test is authorized. Existing Cloudflare account inventory returned zero D1 databases. The connected credential lacks Billing Read: `GET /accounts/{account_id}/subscriptions` returned HTTP 403 (Cloudflare error 10000, missing billing:read/write); account type standard and Workers usage model standard do not establish Free plan. The native Cloudflare Dashboard login displayed "There was a problem with verification. Please reload and try again." before and after one reload. No login/credential submission, provisioning, deployment, webhook registration, database mutation or provider invocation followed. Owner asked for confirmation of the current Workers Free plan (no payment details). 

D1 uses SQLite; an alternate ledger does **not** prove deployed Supabase PostgreSQL RPC, tenant authorization, RLS execution or exact Render-to-Supabase binding. Prior 28/28 live catalog assertions and 16/16 native isolated Postgres checks remain separate evidence. The exact same-ID original n8n workflow is still inactive; no candidate imported or provider enabled.

## Offline implementation and execution

Review-only test location `test/d1-review/`, isolated dependencies; not referenced by the application or deployment. No config, no account credentials, DNS, public URL or real data. The worker only accepts the exact fictional Sapphire Grove sample (English/Hindi/both selection), matching nested request envelope/key, a dedicated bearer secret injected at runtime, 8 KiB body cap, opaque internal scope/hash, and produces five deterministic **synthetic** strings. No external communication or AI provider access. Unauthenticated calls and other input are rejected. The immutable scoped unique reservation relies on a returned INSERT row, not batch success. It rejects payload conflict, wrong lease/hash, expiry, stale or terminal completion, and fails closed after lost/uncertain outcomes; no fallback or automatic retry. Successful outputs replay without an additional synthetic attempt. This is a synthetic test candidate; do not use commercially.

Commands (Node 24.24.0, SQLite 3.54.1, pinned Miniflare 5.20261217.1 / workerd 1.20261217.1, no cloud deployment):

```sh
cd test/d1-review
npm ci --no-audit --no-fund
node --test ledger.test.mjs miniflare-ledger.test.mjs synthetic-worker.test.mjs
```

Actual final run: **27/27 Node test runner PASS, 0 failed/skipped**, comprising 24 named child checks and 3 parent suites. [Exact final test output](d1-review-tests-20270102.txt). 
- Native SQLite: 11 checks with two independent concurrent worker connections released from a shared barrier, exactly one claim and one fake attempt persisted, conflict/scope/lease/key/timeout/failure/uncertain checks, same-file reopen.
- Actual **local** Miniflare workerd D1 binding: 6 checks including two simultaneous binding callers, one fake attempt, actual `batch.success=true, meta.changes=0` for unmatched UPDATE, atomic claim by returned row, replay and durable restart. Initial Miniflare 5 constructor rejected legacy v4 options; converted using installed exported compatibility API, then corrected persistence to explicit v5 `resourcePersistencePath` after first restart test failed with missing table. Final revised exact suite passed.
- Local synthetic HTTP worker: 7 checks including auth rejection, strictly bounded fictional input, two concurrent requests and one persisted fake attempt, byte-equivalent JSON replay, conflicts, deterministic synthetic failure marked UNKNOWN and still refused after trigger removal, restart and exact replay. All local databases/ephemeral fixture auth values were removed at test exit. No live calls.

Source SHA256:
- ledger.mjs: a2bd42b517261075409cd3f0e0da5bfe940c914916ac8c2e7f70ed77bd36adf1
- ledger.test.mjs: b17e1b578677520e5e6f2a612c7d35a4bea05972b49ad6c973b921aee94dfc68
- miniflare-ledger.test.mjs: 3880a1fe99be455a49b7978d8644902cd6f3f7f3c8e61eae7fce78a1864db797
- synthetic-worker.mjs: a93e26d4b1df480aaa4e6bb36729dc4399256a84fe52e8a60b764bfe3d1891a8
- synthetic-worker.test.mjs: b64e90a4d11a2210d0dae09e8f96b8a529f9a984cef882f880128cc5cad2bc38
- package.json: 50d48466750f76a2b8cb07b0913dfce13f2d9077cd3d3f709a1061ac24102044
- package-lock.json: 7ce53cefa5f58c09eed523d5ffff03b4361b3ca7a7def7025ee4d30136baa9b9
- exact final test log: 2e5178aecec9c96f0cfdca22da309e857364cab09a3c326d06c8ceba18581032

Cloudflare references: [D1 atomic batch behavior](https://developers.cloudflare.com/d1/worker-api/d1-database/), [Miniflare D1 testing](https://developers.cloudflare.com/workers/testing/miniflare/storage/d1/), [D1 free plan pricing](https://developers.cloudflare.com/d1/platform/pricing/).

## Resume with strict gates
1. Verify actual Workers Free plan in the connected account before creating any D1 database or Worker. No paid subscription, no plan change. Connected permissions alone are not plan proof.
2. Confirm separate synthetic staging endpoint access, isolated DB and secure narrowly scoped stage token. No broad Cloudflare token in n8n; no token in chat or code.
3. Reconcile original same-ID inactive n8n workflow with reviewed contract, dedicated header auth and synthetic-only D1 test path. Do not import duplicate or auto-bind unrelated credentials; preserve current export and inactive state; no publish/production activation. Verify actual authenticated ingress, duplicate/replay, one attempt and failure/recovery with exact staging fixture. A fake-provider pass is not Gemini generation.
4. Keep hosted Supabase access-isolation execution and hosted Render integration/mobile voiced retest separately pending. Production and public synthetic demo unchanged. Do not redeploy fixture service for test-only code. Use only existing authorized resources and explicit approvals.
