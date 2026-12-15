# Property Marketing Studio — Gemini MVP

A small Node.js + Express app. The browser sends property facts to your own backend; the backend calls Gemini. The API key is never placed in browser JavaScript.

## Requirements
- Node.js 20 or newer
- A Gemini API key from https://aistudio.google.com/apikey

## Run locally
1. Extract this folder.
2. Open a terminal in this folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Open `.env` and replace `PASTE_YOUR_PRIVATE_KEY_HERE` with your key. Do not share this file or commit it to GitHub.
6. Run `npm start`.
7. Open `http://localhost:3000` in your browser.

## Model
The default is `gemini-3.5-flash-lite`. If your AI Studio account does not allow this model, check the Rate Limits page in AI Studio and set `GEMINI_MODEL` in `.env` to a model shown as available to your project.

## Security notes
- Keep `.env` private. `.gitignore` excludes it from Git.
- This starter has no user login, rate limiting, database, or production abuse protection. Add those before making it public or selling access.
- Do not collect sensitive personal information. Review all AI-generated claims before publishing.
- Uploaded photos are only previewed in the browser and are not sent to Gemini in this version.
