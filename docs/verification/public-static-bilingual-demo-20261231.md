# Bilingual public client demo — 31 December 2026

- Owner approved Hindi/English language selector and provided two voice references. Public static demo commit `efbf80ba933d8a2cc163e062daae611d36d76a9d`, tree `27d2b260ed6b268b482d2937c13e969e35d9d649`; previous public demo `39056436b824fe57e25f898b30b8dc34e9531a31` is rollback. Branch `public-synthetic-demo` only, no merge.
- [Live demo](https://deep4labs.github.io/property-marketing-studio/?v=efbf80b) and [Pages run 52928979577](https://github.com/deep4labs/property-marketing-studio/actions/runs/52928979577): build 163866902238, deploy 163866987686, report 163866987821 all successful. UI, copy panel, 5 different marketing formats, TXT, 3 PNG posters and 15-second vertical MP4 now switch together between Hindi and English, retaining fictional-only notices. Both videos intentionally silent, no AI speech claim.
- 61/61 local bilingual tests passed; 61/61 actual hosted browser assertions passed at 320/360/390/1440. 16/16 public files fetched and SHA matched. Seven independent public boundary requests returned 404, including app backend, config and the two supplied voice-reference paths. Zero off-origin page requests, no real inputs, analytics script, payments, credentials, or customer data.
- Two provided WAV files are technically valid PCM mono 24 kHz, durations 28.57s and 11.96s, kept as PRIVATE voice-style references, not property narration. Local audio content/voice match not independently verified; raw recordings not copied to GitHub or published or sent to external AI. Existing sample silent WAV preserved. Need owner authorization for scoped free provider narration and verification of new Hindi/English property scripts/voice before publishing true narration. No paid or cross-project key use.
- Production main and existing Render staging deployment not touched. n8n remains inactive, provider gate remains separate. Roll back only public-synthetic-demo by new commit restoring prior tree if specifically requested.

## Actual hosted tests
```text
PASS 1 320 default English, HTTP200
PASS 2 320 hi translated UI + no overflow or real-input controls
PASS 3 320 hi all five localized copy formats
PASS 4 320 hi accessible navigation
PASS 5 320 hi working copy text or visible selection fallback
PASS 6 320 hi three localized 1080px PNGs
PASS 7 320 hi actual matching video and playback
PASS 8 320 en translated UI + no overflow or real-input controls
PASS 9 320 en all five localized copy formats
PASS 10 320 en accessible navigation
PASS 11 320 en working copy text or visible selection fallback
PASS 12 320 en three localized 1080px PNGs
PASS 13 320 en actual matching video and playback
PASS 14 320 zero JS errors
PASS 15 360 default English, HTTP200
PASS 16 360 hi translated UI + no overflow or real-input controls
PASS 17 360 hi all five localized copy formats
PASS 18 360 hi accessible navigation
PASS 19 360 hi working copy text or visible selection fallback
PASS 20 360 hi three localized 1080px PNGs
PASS 21 360 hi actual matching video and playback
PASS 22 360 hi six actual byte-identical localized downloads
PASS 23 360 en translated UI + no overflow or real-input controls
PASS 24 360 en all five localized copy formats
PASS 25 360 en accessible navigation
PASS 26 360 en working copy text or visible selection fallback
PASS 27 360 en three localized 1080px PNGs
PASS 28 360 en actual matching video and playback
PASS 29 360 en six actual byte-identical localized downloads
PASS 30 360 zero JS errors
PASS 31 390 default English, HTTP200
PASS 32 390 hi translated UI + no overflow or real-input controls
PASS 33 390 hi all five localized copy formats
PASS 34 390 hi accessible navigation
PASS 35 390 hi working copy text or visible selection fallback
PASS 36 390 hi three localized 1080px PNGs
PASS 37 390 hi actual matching video and playback
PASS 38 390 en translated UI + no overflow or real-input controls
PASS 39 390 en all five localized copy formats
PASS 40 390 en accessible navigation
PASS 41 390 en working copy text or visible selection fallback
PASS 42 390 en three localized 1080px PNGs
PASS 43 390 en actual matching video and playback
PASS 44 390 zero JS errors
PASS 45 1440 default English, HTTP200
PASS 46 1440 hi translated UI + no overflow or real-input controls
PASS 47 1440 hi all five localized copy formats
PASS 48 1440 hi accessible navigation
PASS 49 1440 hi working copy text or visible selection fallback
PASS 50 1440 hi three localized 1080px PNGs
PASS 51 1440 hi actual matching video and playback
PASS 52 1440 hi six actual byte-identical localized downloads
PASS 53 1440 en translated UI + no overflow or real-input controls
PASS 54 1440 en all five localized copy formats
PASS 55 1440 en accessible navigation
PASS 56 1440 en working copy text or visible selection fallback
PASS 57 1440 en three localized 1080px PNGs
PASS 58 1440 en actual matching video and playback
PASS 59 1440 en six actual byte-identical localized downloads
PASS 60 1440 zero JS errors
PASS 61 zero external-origin page requests
TOTAL 61 PASS
stream|codec_name=h264|width=720|height=1280|r_frame_rate=15/1
stream|codec_name=aac|r_frame_rate=0/0
format|duration=15.000000
```
