# अGyan360 Property Marketing Studio

An existing private Express workspace for property marketing copy (five bilingual assets), three browser-generated PNG posters, and a server-rendered 15-second H.264/AAC MP4. The owner sign-in and expiring customer link routes remain in place. This is not a public demo.

## Local development and verification
- Node 20+ (verification run on Node 24), npm, FFmpeg and ffprobe installed on the isolated test host.
- `npm ci --ignore-scripts` for offline-safe dependency installation when the system FFmpeg is available.
- Copy `.env.example` privately; provide only authorised credentials. `FFMPEG_PATH` can select an installed executable. `npm start` starts the app; `/health` returns a side-effect-free 200. Owner login uses the existing `ADMIN_TOKEN`.
- Run `npm test` for synthetic tests. They start loopback stub servers, use synthetic-only credentials and data, and generate real local MP4 files without any Gemini, n8n, Supabase or production calls.
- No database migrations are applied by these tests.

## Staging-only n8n candidate
The original inactive workflow and adapter handoff files were unavailable in this staging pass. `marketing-gateway.js` is a disabled-by-default local compatibility candidate, not a verified integration with the existing workflow. Recover and inspect the original workflow first; do not generate/import a duplicate. See `docs/HANDOVER.md` for the precise proposed contract and activation gates.

## Access and privacy
- Keep `.env` private. The app authenticates owner sessions and validates customer shared links in Supabase using the existing visitor registration RPC. Exact hosted DB RLS and RPC audit remains blocked until the correct project is connected.
- No repository source, handover, tests or integration exports are exposed from the app's static server. Only the existing UI and known media asset routes are allowed.
- Review AI-generated claims before publishing. Do not enter sensitive personal information. Private staging credentials, customer data and private generation endpoints must never be deployed to GitHub Pages.
