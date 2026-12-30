import { createHmac } from 'node:crypto';

export const ASSET_KEYS = ['description', 'socialCaption', 'whatsappMessage', 'adCopy', 'highlights'];
const PROPERTY_FIELDS = ['name', 'type', 'price', 'bhk', 'area', 'location', 'status', 'possession', 'amenities', 'description', 'broker', 'phone', 'language'];
export class GatewayError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function validateProperty(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new GatewayError(400, 'Property details must be an object.');
  const property = {};
  for (const key of PROPERTY_FIELDS) {
    const value = input[key] ?? '';
    if (typeof value !== 'string' || value.length > 3000 || /\0/.test(value)) throw new GatewayError(400, `Invalid ${key}. Use text up to 3000 characters.`);
    property[key] = value.trim();
  }
  if (!property.name || !property.price || !property.location) throw new GatewayError(400, 'Property name, price and location are required.');
  property.language ||= 'both';
  if (!['both', 'en', 'hi'].includes(property.language)) throw new GatewayError(400, 'Language must be both, en or hi.');
  return property;
}
export function validateAssets(result) {
  if (!result || typeof result !== 'object' || Array.isArray(result) || !ASSET_KEYS.every(k => typeof result[k] === 'string' && result[k].trim() && result[k].length <= 30000)) {
    throw new GatewayError(502, 'The marketing service returned an incomplete kit.');
  }
  return Object.fromEntries(ASSET_KEYS.map(key => [key, result[key].trim()]));
}
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const RETRYABLE = new Set([408, 429, 500, 502, 503, 504]);

// Contract is a disabled staging candidate. Map it to the existing inactive workflow
// after recovering its original export; do not create a duplicate workflow or activate it.
export function createMarketingGateway(env, { fetchImpl = fetch, sleep = wait, now = Date.now, ttlMs = 600000, maxEntries = 256 } = {}) {
  const enabled = env.N8N_MARKETING_ENABLED === 'true';
  const verifiedRetry = env.N8N_MARKETING_IDEMPOTENCY_VERIFIED === 'true';
  const entries = new Map();
  const url = env.N8N_MARKETING_WEBHOOK_URL;
  const token = env.N8N_MARKETING_WEBHOOK_TOKEN;
  const idSecret = env.N8N_MARKETING_IDEMPOTENCY_SECRET;
  let valid = false;
  try {
    const parsed = new URL(url);
    const testLoopback = env.NODE_ENV === 'test' && parsed.protocol === 'http:' && parsed.hostname === '127.0.0.1';
    valid = (parsed.protocol === 'https:' || testLoopback) && !parsed.username && !parsed.password && !parsed.hash && !parsed.search && token?.length >= 24 && idSecret?.length >= 32 && token !== idSecret;
  } catch { /* configuration stays fail-closed */ }
  async function invoke(property, key) {
    const attempts = verifiedRetry ? 2 : 1;
    for (let i = 0; i < attempts; i++) {
      try {
        const response = await fetchImpl(url, {
          method: 'POST', redirect: 'error', signal: AbortSignal.timeout(30000),
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, 'Idempotency-Key': key },
          body: JSON.stringify({ property, idempotencyKey: key })
        });
        if (!response.ok) {
          if (verifiedRetry && RETRYABLE.has(response.status) && i + 1 < attempts) { await sleep(350); continue; }
          throw new GatewayError(response.status === 429 ? 429 : 502, 'Marketing workflow temporarily unavailable.');
        }
        if (!response.headers.get('content-type')?.includes('application/json')) throw new GatewayError(502, 'Invalid marketing workflow response.');
        const length = Number(response.headers.get('content-length') || 0);
        if (length > 200000) throw new GatewayError(502, 'Marketing workflow response too large.');
        // Enforce size even on chunked responses before parsing.
        const reader = response.body?.getReader();
        if (!reader) throw new GatewayError(502, 'Empty marketing workflow response.');
        const chunks = []; let total = 0;
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            total += value.byteLength;
            if (total > 200000) { await reader.cancel(); throw new GatewayError(502, 'Marketing workflow response too large.'); }
            chunks.push(value);
          }
        } finally { reader.releaseLock(); }
        let result;
        try { result = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
        catch { throw new GatewayError(502, 'Invalid marketing workflow response.'); }
        return validateAssets(result);
      } catch (error) {
        if (error instanceof GatewayError) throw error;
        if (verifiedRetry && i + 1 < attempts) { await sleep(350); continue; }
        throw new GatewayError(502, 'Marketing workflow connection failed.');
      }
    }
    throw new GatewayError(502, 'Marketing workflow temporarily unavailable.');
  }
  async function generate(property, scope) {
    if (!enabled || !valid || typeof scope !== 'string' || !scope) throw new GatewayError(503, 'Marketing workflow is not configured.');
    const key = createHmac('sha256', idSecret).update(JSON.stringify([scope, property])).digest('hex');
    const time = now();
    for (const [k, entry] of entries) if (!entry.pending && entry.expires <= time) entries.delete(k);
    if (entries.has(key)) return entries.get(key).promise;
    if (entries.size >= maxEntries) throw new GatewayError(503, 'Marketing workflow capacity reached. Please try later.');
    const entry = { pending: true, expires: Infinity };
    entry.promise = invoke(property, key).finally(() => { entry.pending = false; entry.expires = now() + ttlMs; });
    // Cache failures too, until the dedupe window ends. Unknown upstream outcome must
    // not automatically trigger another execution or direct Gemini call.
    entries.set(key, entry);
    return entry.promise;
  }
  return { enabled, generate };
}
