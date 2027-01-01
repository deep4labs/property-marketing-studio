# Hosted private bilingual voice review — 2027-01-01

Owner completed existing staging authentication and expressly allowed private upload. In existing Free Render fixture only, verified deployed runtime `35617ccccda55e935b6665760009ccb16773e281`, deploy `dep-dcrmks7b9u1s73b3bk2g`, status live (11:49 UTC check). Public demo/production untouched. No secret exposed/rotated, no provider or customer data.

## Actual authenticated browser
- Existing owner-gated fixture homepage rendered authenticated. Followed owner-only preview link. Native setup confirmed no preview files loaded, then selected 4 interface files + 13 asset files in actual file choosers; clicked Verify and Load. Result rendered actual **Private review** title and full bilingual fictional Sapphire Grove interface on hosted URL. Exact hash/length manifest acceptance by server means all 17 files matched. No media copied to Git/public. No fake response, intercept, or mocked uploads.
- 1363px browser viewport, scroll width 1348; EN and HI switches localized copy, poster and media paths; five copy-format tabs, three posters actual 1080x1350,1080x1080,1080x1920 (Hindi checked). Both languages display truthful verified voiced sample and fictional disclaimer.
- English actual video readyState 4, 15.000s; clicked actual native play, unmuted, currentTime 5.946690s. Actual WAV unmuted advanced to 4.214025s, duration 12.95s.
- Hindi actual video readyState 4, 15.000s; clicked native play, unmuted, advanced to 3.439876s; WAV duration 11.19s, unmuted, advancing at 0.232732s.
- Four actual native hosted downloads completed and each checksum matched the owner-provided/rendered originals below; independent ffprobe verifies codec/dimensions/durations. No audio truncation/false silent labeling. Existing 28/28 private local browser tests desktop 1440 and mobile 390 remain valid with same assets; **fresh actual hosted mobile viewport not observed** (browser tool has no viewport-resize capability). Prior hosted fixture responsive proof remains separate. This is actual authenticated hosted pre-rendered voice preview, not live Gemini/n8n generation.

| File | bytes | format/duration | SHA256 |
|---|---:|---|---|
| English MP4 | 287809 | H264/AAC 720x1280 15fps, 15s | 37db79f81d72c282ecdea00b155f1e8fb70f25c6719c4ec78f9a4ea2737728f0 |
| Hindi MP4 | 258425 | H264/AAC 720x1280 15fps, 15s | 8972960c315a5573fea751250f2c2b010229a25ad2ea366f977cf2ae78d5ae5c |
| English WAV | 621644 | PCM mono 24kHz, 12.95s | d16647b79b4e422a0d53b964a9f5d4d0c9429041a034c490c91d76eb8984dbed |
| Hindi WAV | 537164 | PCM mono 24kHz, 11.19s | ac54d27af2eff23ec348c31488df395018515101bdd9b6c517ed2da2f03ccbe3 |

## Unauthenticated checks AFTER actual asset upload
- /health -> 200
- /voice-preview/ -> 302 to /login
- both private MP4, both private WAV and /voice-preview/index.html -> 401
- /api/health -> 401
- all preview responses no-store/private; no public/invalid share exposure. Render error/warn query 11:47–11:49:55 UTC returned no entries (not proof no errors elsewhere).
- No provider calls, production/public publishing, customer communications or paid service.

**PASS:** deployed owner-only private review, loaded exact 17 assets, desktop actual bilingual voiced media playback and 4/4 exact downloads and post-upload access denial. **PASS local:** 28/28 desktop/mobile. **PENDING:** fresh hosted mobile viewport if a supported owner-authenticated mobile browser is available; durable private asset storage (Free service is memory-only and may clear on restart/spin-down; durable authorized private ZIP backup retained). **BLOCKED:** authentic live n8n inventory/credential binding and hosted durable replay + Supabase customer isolation; original account access not yet restored. Native isolated PostgreSQL 17.12 sanitized equivalent 16/16 twice is separate. Do not confuse this verified private media preview with provider or commercial production activation.
