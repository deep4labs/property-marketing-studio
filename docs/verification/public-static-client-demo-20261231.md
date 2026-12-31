# Public static client demo — 31 December 2026

**Authorized boundary:** owner approved separate public static demonstration. This does not release the real property application, enable providers, connect databases or change any production service.

- Live: https://deep4labs.github.io/property-marketing-studio/
- Exact static branch: `public-synthetic-demo`; commit `39056436b824fe57e25f898b30b8dc34e9531a31`; fresh tree `cfc1ea960181db3a06143bce69cef9d7dd3f711b` contains exactly 11 allowed files (10 public assets plus .nojekyll), no app backend or credentials.
- GitHub Pages source was previously disabled; now branch-only root, HTTPS enforced. [Build/deploy/report run 52926278631](https://github.com/deep4labs/property-marketing-studio/actions/runs/52926278631) all three jobs successful: build 163858075418, deploy 163858177445, report 163858177533.
- Original illustration and three poster PNGs (1080×1350,1080×1080,1080×1920). Fictional Sapphire Grove, Sample City, 2 BHK, 1,050 sq ft, INR 65 lakh. Five prewritten outputs, functional individual copy and TXT download; actual 15.000-second 720×1280 15fps H.264/AAC MP4 with intentionally silent audio, plus explicitly labeled 1-second silence WAV. No real data input, auth, live AI, collection, message sending, external network request, or music. Client demo clearly distinguishes sample assets from live generation.
- Local: 58 checks passed. Hosted: 51 browser assertions passed at 320/360/390/1440, including actual MP4 playback/pause, WAV playback, keyboard/tab navigation, copy behavior, mobile overflow, 44px buttons, and six exact file downloads on 360/1440; zero off-origin page requests and zero page JS errors. The first direct Chromium navigation failed ERR_EMPTY_RESPONSE; configured execution-browser HTTPS transport succeeded. Browser HTTP request-context check separately hit socket hang up; independently executed seven public HTTPS request checks with curl, all HTTP404. Total hosted verification: 51 browser + 7 separate boundary checks, not one monolithic run. Ten public assets independently fetched over HTTPS and matched SHA256 exactly.
- Private synthetic Render staging code still `9614787694c9303ec2ea3d271b7f3f403d6baec1`, deploy `dep-dcqvg608v5cc73ahvkh0` live. Production remains `df5e0c24e8a97922ca9cdcbf89b75d4353e68bd1`, deploy `dep-dchq4u7f3r2c73b36o50` live. No main push, no service restart/deploy, no n8n activation, provider calls, or customer records. The public demo does not establish full app provider readiness.

## Actual hosted observations
```text
PASS 1 320 HTTP200
PASS 2 320 clear demo branding
PASS 3 320 no personal-input or live claims
PASS 4 320 no horizontal overflow
PASS 5 320 all five copy variants
PASS 6 320 keyboard tabs
PASS 7 320 copy or visible native-selection fallback
PASS 8 320 44px tap targets
PASS 9 320 six downloads and three exact poster dimensions
PASS 10 320 actual 15s video playback, pause
PASS 11 320 actual one-second silent WAV
PASS 12 320 zero JavaScript errors
PASS 13 360 HTTP200
PASS 14 360 clear demo branding
PASS 15 360 no personal-input or live claims
PASS 16 360 no horizontal overflow
PASS 17 360 all five copy variants
PASS 18 360 keyboard tabs
PASS 19 360 copy or visible native-selection fallback
PASS 20 360 44px tap targets
PASS 21 360 six downloads and three exact poster dimensions
PASS 22 360 actual 15s video playback, pause
PASS 23 360 actual one-second silent WAV
PASS 24 360 zero JavaScript errors
PASS 25 360 six actual downloaded files match SHA256
PASS 26 390 HTTP200
PASS 27 390 clear demo branding
PASS 28 390 no personal-input or live claims
PASS 29 390 no horizontal overflow
PASS 30 390 all five copy variants
PASS 31 390 keyboard tabs
PASS 32 390 copy or visible native-selection fallback
PASS 33 390 44px tap targets
PASS 34 390 six downloads and three exact poster dimensions
PASS 35 390 actual 15s video playback, pause
PASS 36 390 actual one-second silent WAV
PASS 37 390 zero JavaScript errors
PASS 38 1440 HTTP200
PASS 39 1440 clear demo branding
PASS 40 1440 no personal-input or live claims
PASS 41 1440 no horizontal overflow
PASS 42 1440 all five copy variants
PASS 43 1440 keyboard tabs
PASS 44 1440 copy or visible native-selection fallback
PASS 45 1440 44px tap targets
PASS 46 1440 six downloads and three exact poster dimensions
PASS 47 1440 actual 15s video playback, pause
PASS 48 1440 actual one-second silent WAV
PASS 49 1440 zero JavaScript errors
PASS 50 1440 six actual downloaded files match SHA256
PASS 51 zero off-origin network requests
PASS HTTP404 server.js
PASS HTTP404 package.json
PASS HTTP404 .env
PASS HTTP404 docs/HANDOVER.md
PASS HTTP404 api/generate
PASS HTTP404 make_art.py
PASS HTTP404 qa.mjs
```

## SHA256 of exact public assets
```text
61c53a0c9a07fa173d55afe9aa6a7985bead99ec24e5f9cfdc3924deb6abc957  index.html
f05fc679c91f0e9d31e330c5a21b4890a4e559da446e41e83ce29a90034dcb66  styles.css
dea104308df31324d6deb3c0dfddb75c159a04fa3023ca34b443741dedbd32cd  demo.js
c619ca014b62a33552549b2687cc9cc33851458d327ab19233899d801b1f2719  assets/feed.png
48e14f7ea2d775264c24cd185da28840e9db81b4ebe4d6f03cc12022bd6c2122  assets/residence.webp
492a0e9be3c747bddf8dcb6e7b6e691949466305c251f097dbdc006311b315c2  assets/sample-kit.txt
643f8a8dc8bd9c19225afffad2becfec5426180b3749cb208abdf1a6c8354efc  assets/sample-silence.wav
28d8a4a803c0e2d5ef3670320bc45ad1328276fa863c1a03247fff4e10e3c21c  assets/sample-video.mp4
8418f4ed57978f964f9f6dc0908d3c7c9d5a7102c3018092559c446abea64c13  assets/square.png
9e3ca7a31406d29277d5c00fd2949916a6fea98160299a06fca7718a1107a24d  assets/story.png
```

## Rollback and remaining decisions
If the separate demo must be withdrawn, owner may request GitHub Pages source set back to None; do not change main, staging or Render. The previous state was disabled. To restore demo, select only the public-synthetic-demo root and re-verify exact live asset hashes. Do not merge this static-only branch to main or staging. Real provider quota, original inactive n8n adapter and durable isolated database authorization remain separate gates as in the existing handover. No production permission inferred.
