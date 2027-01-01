# Native PostgreSQL 17.12 isolated concurrency and restart proof — 2027-01-01

**PASS — 16/16 each in two independent runs.** This is a disposable, sanitized equivalent of the documented visitor cap/isolation and reserve-before-send semantics, **not** the exact deployed Supabase RPC body or recovered private n8n SQL. Original raw private body unavailable in this session. Actual native PostgreSQL 17.12 Linux x86_64; no WASM, Docker, new cloud database, paid call or live provider. Four distinct real backend sessions; observed PostgreSQL transaction locks during contention, independent scope still progressed. One winner and one fake attempt for same scoped idempotency key; cached completion and terminal/uncertain non-reclaim preserved across native postmaster restart of same on-disk disposable cluster. Local ordinary role denied RPC and direct table access; service role denied direct table access. Exact SQL and test script are separate under test/native-pg17, not runtime/migration code. SQL uses synthetic-only row locking and state names, not the actual live RPC algorithm. Neither live hosted Supabase isolation nor actual n8n runtime, credentials, provider behavior, or cross-service durable deployment is proven here.

Reproduce on Linux, separate disposable process, not an existing cluster: `cd test/native-pg17 && npm ci --ignore-scripts --no-audit --no-fund && node native-concurrency-test.mjs`. Exact lock pins embedded-postgres and native Linux package 17.12.0-beta.19, pg 8.16.3; tool's autoRehydrateSymlinks fills local executable links. Loopback 127.0.0.1 only, fresh randomly generated credentials, no Unix socket required. Both test database clusters and credentials removed on exit. Not installed in runtime dependencies. No deployment required for test-only commit. Service still needs secure existing owner login for private voice upload; original live n8n/Supabase access gates remain blocked.

```text
SERVER 2027-01-01 16:08:43.395 IST [36] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-gnu, compiled by gcc (Ubuntu 7.5.0-3ubuntu1~18.04) 7.5.0, 64-bit
SERVER 2027-01-01 16:08:43.395 IST [36] LOG:  listening on IPv4 address "127.0.0.1", port 35609
SERVER 2027-01-01 16:08:43.401 IST [36] LOG:  database system is ready to accept connections
ENGINE: PostgreSQL 17.12 on x86_64-pc-linux-gnu, compiled by gcc (Ubuntu 7.5.0-3ubuntu1~18.04) 7.5.0, 64-bit
INDEPENDENT SESSION PIDs [observer,A,B,C]: 43,44,45,46
PASS 1: native PostgreSQL 17.12, four distinct concurrent network connections
PASS 2: ordinary role denied RPC; service role denied direct table access
OBSERVED native lock wait: pid=45, blocker=44, event=Lock/transactionid
PASS 3: invite B admits same visitor while invite A row remains locked (independent scope)
PASS 4: cap=1 simultaneous distinct visitors: exactly one admitted, one row, no phantom
PASS 5: same visitor replay at cap does not increment; same visitor across invitations isolated
PASS 6: expired and revoked invitations deny new and known visitors; other invite unaffected
PASS 7: expiry rejects existing replay and new visitors without changing history
OBSERVED native lock wait: pid=45, blocker=44, event=Lock/transactionid
PASS 8: independent scope can reserve same key while first scope unique claim is locked
PASS 9: two genuine concurrent same-scope claims: one winner and exactly one simulated provider attempt
PASS 10: payload conflict and wrong lease/hash completion rejected
PASS 11: completed result replay exact; terminal state immutable; no extra attempt
PASS 12: ambiguous UNKNOWN result never reclaims or retries
PASS 13: expired RESERVED uncertain state becomes UNKNOWN without reclaim or stale completion
PASS 14: terminal final failure replay cannot create another claim
SERVER 2027-01-01 16:08:43.676 IST [50] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-gnu, compiled by gcc (Ubuntu 7.5.0-3ubuntu1~18.04) 7.5.0, 64-bit
SERVER 2027-01-01 16:08:43.676 IST [50] LOG:  listening on IPv4 address "127.0.0.1", port 35609
SERVER 2027-01-01 16:08:43.679 IST [50] LOG:  database system is ready to accept connections
RESTART native postmaster start timestamps differ; new PIDs [observer,A,B]: 57,58,59
PASS 15: native server stop/restart from same on-disk cluster persists every invite and reservation
PASS 16: post-restart replay: completed, unknown, outstanding reserved and conflict all preserve records; zero reclaims
TOTAL 16/16 native PostgreSQL sanitized-equivalent checks PASS; one mock attempt for concurrent same-scope request, no provider or live DB. This is NOT the deployed live RPC or hosted durable store.
Disposable on-disk database and synthetic credentials removed.

INDEPENDENT CLEAN INSTALL AND RERUN
SERVER 2027-01-01 16:09:37.976 IST [49] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-gnu, compiled by gcc (Ubuntu 7.5.0-3ubuntu1~18.04) 7.5.0, 64-bit
SERVER 2027-01-01 16:09:37.976 IST [49] LOG:  listening on IPv4 address "127.0.0.1", port 43057
SERVER 2027-01-01 16:09:37.980 IST [49] LOG:  database system is ready to accept connections
ENGINE: PostgreSQL 17.12 on x86_64-pc-linux-gnu, compiled by gcc (Ubuntu 7.5.0-3ubuntu1~18.04) 7.5.0, 64-bit
INDEPENDENT SESSION PIDs [observer,A,B,C]: 56,57,58,59
PASS 1: native PostgreSQL 17.12, four distinct concurrent network connections
PASS 2: ordinary role denied RPC; service role denied direct table access
OBSERVED native lock wait: pid=58, blocker=57, event=Lock/transactionid
PASS 3: invite B admits same visitor while invite A row remains locked (independent scope)
PASS 4: cap=1 simultaneous distinct visitors: exactly one admitted, one row, no phantom
PASS 5: same visitor replay at cap does not increment; same visitor across invitations isolated
PASS 6: expired and revoked invitations deny new and known visitors; other invite unaffected
PASS 7: expiry rejects existing replay and new visitors without changing history
OBSERVED native lock wait: pid=58, blocker=57, event=Lock/transactionid
PASS 8: independent scope can reserve same key while first scope unique claim is locked
PASS 9: two genuine concurrent same-scope claims: one winner and exactly one simulated provider attempt
PASS 10: payload conflict and wrong lease/hash completion rejected
PASS 11: completed result replay exact; terminal state immutable; no extra attempt
PASS 12: ambiguous UNKNOWN result never reclaims or retries
PASS 13: expired RESERVED uncertain state becomes UNKNOWN without reclaim or stale completion
PASS 14: terminal final failure replay cannot create another claim
SERVER 2027-01-01 16:09:38.179 IST [63] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-gnu, compiled by gcc (Ubuntu 7.5.0-3ubuntu1~18.04) 7.5.0, 64-bit
SERVER 2027-01-01 16:09:38.179 IST [63] LOG:  listening on IPv4 address "127.0.0.1", port 43057
SERVER 2027-01-01 16:09:38.183 IST [63] LOG:  database system is ready to accept connections
RESTART native postmaster start timestamps differ; new PIDs [observer,A,B]: 70,71,72
PASS 15: native server stop/restart from same on-disk cluster persists every invite and reservation
PASS 16: post-restart replay: completed, unknown, outstanding reserved and conflict all preserve records; zero reclaims
TOTAL 16/16 native PostgreSQL sanitized-equivalent checks PASS; one mock attempt for concurrent same-scope request, no provider or live DB. This is NOT the deployed live RPC or hosted durable store.
Disposable on-disk database and synthetic credentials removed.
352d9511346dba94f945814c89a23c11ca11784b573437a944629ccde1e0df26  pms-native-pg17/native-concurrency-test.mjs
65a20f63c9542ad8639ee5851e22f416a2794942452a67541fd72e973da49387  pms-native-pg17/package-lock.json
46272eed509454866b25fe04d9cdfad8d373a3901369def74ca8982193750935  pms-native-pg17/native-concurrency-evidence.txt
a2f0430a5eea9a880619c9de605215aa3cef707cc45fe9a7f1439a8574fd7f65  /tmp/pms-native-pg17-independent.txt

```
