# Private bilingual voice export — 1 January 2027

## Scope and verified inputs
Owner supplied two corrected Sapphire Grove narration WAVs (not the previous unrelated voice-style reference recordings). Both obtained through the owner's native export; no generation/provider call in this turn. Independently decoded PCM s16le, 24 kHz, mono:
- Hindi 11.190000s, 537,164 bytes, SHA256 ac54d27af2eff23ec348c31488df395018515101bdd9b6c517ed2da2f03ccbe3.
- English 12.950000s, 621,644 bytes, SHA256 d16647b79b4e422a0d53b964a9f5d4d0c9429041a034c490c91d76eb8984dbed.

Local multilingual Whisper tiny and small offline ASR recovered Sapphire Grove, Sample City, fictional 2 BHK, area one thousand fifty square feet, indicative 65 lakh rupees, demonstration-only disclaimers. Hindi ASR phonetic spelling is imperfect, but the two local runs corroborate the requested facts and language; English small run recovers exact figures. No recording was uploaded to a speech-analysis provider or public repo; the model was downloaded separately. No paid calls. This is content verification, not independent proof of exact voice preset or identical voice style.

## Actual render and media evidence
Original public demo commit efbf80ba933d8a2cc163e062daae611d36d76a9d used read-only as visual source. Extracted the three original localized visual stages; existing dark panel and branding preserved. Replaced burned-in silent sample footer via Sharp 0.35.6 SVG composite with readable five phrase-level captions aligned to actual ASR timestamps. Each language is 225 frames at 15fps. The illustrative disclaimer is kept at top and footer. No audio truncation, speed change, added music, or real property data. FFmpeg 7.1.6 H.264/AAC mono 24kHz, 720×1280, 15fps, faststart, both audio/video stream duration and container duration exactly 15s. Silence padded to 15s; AAC decoder reports 15.0186667s due to codec frame packing. Full decode exited successfully.

| Output | Size | SHA-256 |
| --- | ---: | --- |
| Hindi voiced MP4 | 258425 B | 8972960c315a5573fea751250f2c2b010229a25ad2ea366f977cf2ae78d5ae5c |
| English voiced MP4 | 287809 B | 37db79f81d72c282ecdea00b155f1e8fb70f25c6719c4ec78f9a4ea2737728f0 |
| Private bilingual demo ZIP | 1868068 B | b9fe77bf7111b8e2a60bc89c726177eb9da1ed18d7fc14de1d1f49d7179fffa9 |

Decoded sample correlation source vs final AAC, zero-lag alignment: HI 0.99989, EN 0.99972; silence tail RMS 0.0, peak HI .8664 / EN .9073. Source audio duration preserved. Checked decoded contact sheets and actual area-stage frames at HI 5.7 s / EN 6.6 s; no caption overlap, correct facts.

Cue boundaries (frame / 15 seconds): HI 0,33,73,106,148,225 (identity, fictional 2 BHK, area, illustrative price, disclaimer); EN 0,30,89,117,170,225. Both independent scene text and caption switch. Spoken-end hold until 15s.

## Existing demo UI adapted privately (not deployed)
Private ZIP retains existing static bilingual design, copy cards, posters, localized video controls and language switch. Added localized WAV source/download switching and truthful voiced-demo labels, noindex, private-review label. Both native MP4 files and self-contained ZIP saved and delivered to owner privately via ChatGPT Library. ZIP integrity pass. **No actual audio/media bytes, references, private identifiers, credentials, or customer records committed.** Public static branch is still original silent demo; production and owner-gated Render fixture unchanged. Private local/browser pass is not hosted n8n/Supabase or hosted voice PASS.

Local real Chromium desktop 1440×900 and mobile 390×844, two languages: **28/28** checks. Browser confirmed unmuted playback with positive media current time, correct WAV duration and selected source, six native downloads byte-identical per language. Video/audio decoding correlation independently verifies audible speech stream; no physical listening/ear-based subjective rating claimed.

```text
PASS 1 1440 local private review 200
PASS 2 1440 hi language/layout
PASS 3 1440 hi five localized copy cards
PASS 4 1440 hi 3 posters
PASS 5 1440 hi unmuted MP4 playback {"duration":15,"muted":false,"volume":1,"src":"http://127.0.0.1:8766/assets/sample-video-hi.mp4"}
PASS 6 1440 hi unmuted original WAV playback {"duration":11.19,"muted":false,"src":"http://127.0.0.1:8766/assets/sample-voice-hi.wav"}
PASS 7 1440 hi 6 native downloads exact bytes
PASS 8 1440 en language/layout
PASS 9 1440 en five localized copy cards
PASS 10 1440 en 3 posters
PASS 11 1440 en unmuted MP4 playback {"duration":15,"muted":false,"volume":1,"src":"http://127.0.0.1:8766/assets/sample-video.mp4"}
PASS 12 1440 en unmuted original WAV playback {"duration":12.95,"muted":false,"src":"http://127.0.0.1:8766/assets/sample-voice.wav"}
PASS 13 1440 en 6 native downloads exact bytes
PASS 14 1440 zero JS errors/external requests
PASS 15 390 local private review 200
PASS 16 390 hi language/layout
PASS 17 390 hi five localized copy cards
PASS 18 390 hi 3 posters
PASS 19 390 hi unmuted MP4 playback {"duration":15,"muted":false,"volume":1,"src":"http://127.0.0.1:8766/assets/sample-video-hi.mp4"}
PASS 20 390 hi unmuted original WAV playback {"duration":11.19,"muted":false,"src":"http://127.0.0.1:8766/assets/sample-voice-hi.wav"}
PASS 21 390 hi 6 native downloads exact bytes
PASS 22 390 en language/layout
PASS 23 390 en five localized copy cards
PASS 24 390 en 3 posters
PASS 25 390 en unmuted MP4 playback {"duration":15,"muted":false,"volume":1,"src":"http://127.0.0.1:8766/assets/sample-video.mp4"}
PASS 26 390 en unmuted original WAV playback {"duration":12.95,"muted":false,"src":"http://127.0.0.1:8766/assets/sample-voice.wav"}
PASS 27 390 en 6 native downloads exact bytes
PASS 28 390 zero JS errors/external requests
TOTAL 28 PASS

```

## Completion status
VOICE NARRATION INPUT PASS; REAL PRIVATE VIDEO EXPORT PASS (both languages); PRIVATE LOCAL UI PASS (28/28). Prior original hosted fixture 41/41 and fresh 61/61 regression remain unchanged. HOSTED VOICED PREVIEW PENDING (private deploy path and owner approval; public website unchanged by explicit instruction). Live n8n original inventory, credential binding, durable replay/hosted integration and Supabase isolation remain BLOCKED as detailed in final gate recheck. No paid calls, production activation, public media publication or customer outreach. Next: review private videos/ZIP; if desired approve a specific owner-gated private hosted release, then recover authorized original n8n/Supabase sessions and test durable synthetic integration only. Do not publish to public demo or expose source audio without permission.
