// Web Push (RFC 8030 + 8291 + 8292) só com WebCrypto. Roda no Deno (Supabase) e no Node 20+.
const enc = new TextEncoder();
const subtle = globalThis.crypto.subtle;

export function b64uEncode(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function b64uDecode(str) {
  const p = String(str).replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (String(str).length % 4)) % 4);
  const bin = atob(p);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function concat(...arrs) {
  const out = new Uint8Array(arrs.reduce((n, a) => n + a.length, 0));
  let o = 0;
  for (const a of arrs) { out.set(a, o); o += a.length; }
  return out;
}

// Só aceitamos os serviços de push dos navegadores (evita que alguém use o servidor para chamar qualquer endereço).
export function isAllowedPushEndpoint(endpoint) {
  let u;
  try { u = new URL(endpoint); } catch { return false; }
  if (u.protocol !== "https:" || u.port) return false;
  const h = u.hostname.toLowerCase();
  return h === "fcm.googleapis.com"
    || h === "updates.push.services.mozilla.com"
    || h.endsWith(".push.apple.com")
    || h.endsWith(".notify.windows.com");
}

export async function generateVapidKeys() {
  const kp = await subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const pub = new Uint8Array(await subtle.exportKey("raw", kp.publicKey));
  const j = await subtle.exportKey("jwk", kp.privateKey);
  return { publicKey: b64uEncode(pub), privateJwk: JSON.stringify({ kty: j.kty, crv: j.crv, x: j.x, y: j.y, d: j.d }) };
}

const keyCache = new Map();
async function signingKey(privateJwk) {
  if (!keyCache.has(privateJwk)) {
    keyCache.set(privateJwk, await subtle.importKey("jwk", JSON.parse(privateJwk), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]));
  }
  return keyCache.get(privateJwk);
}

// Cabeçalho Authorization do VAPID (RFC 8292, esquema "vapid t=...,k=...").
export async function vapidAuthHeader(endpoint, vapid, nowMs = Date.now()) {
  const aud = new URL(endpoint).origin;
  const head = b64uEncode(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64uEncode(enc.encode(JSON.stringify({ aud, exp: Math.floor(nowMs / 1000) + 12 * 3600, sub: vapid.subject })));
  const data = enc.encode(head + "." + claims);
  const sig = new Uint8Array(await subtle.sign({ name: "ECDSA", hash: "SHA-256" }, await signingKey(vapid.privateJwk), data));
  return "vapid t=" + head + "." + claims + "." + b64uEncode(sig) + ", k=" + vapid.publicKey;
}

async function hkdf(ikm, salt, info, len) {
  const k = await subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}

// Criptografia do conteúdo (RFC 8291, aes128gcm). `test` só serve para reproduzir o exemplo da RFC.
export async function encryptPayload(payload, p256dh, authSecret, test = {}) {
  const uaPublic = b64uDecode(p256dh);
  const auth = b64uDecode(authSecret);
  if (uaPublic.length !== 65 || uaPublic[0] !== 4) throw new Error("chave p256dh inválida");
  if (auth.length !== 16) throw new Error("segredo auth inválido");
  if (payload.length > 3500) throw new Error("conteúdo grande demais");
  const uaKey = await subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);

  let asPriv, asPub;
  if (test.asPrivateJwk) {
    asPriv = await subtle.importKey("jwk", test.asPrivateJwk, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
    asPub = concat(new Uint8Array([4]), b64uDecode(test.asPrivateJwk.x), b64uDecode(test.asPrivateJwk.y));
  } else {
    const kp = await subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    asPriv = kp.privateKey;
    asPub = new Uint8Array(await subtle.exportKey("raw", kp.publicKey));
  }
  const secret = new Uint8Array(await subtle.deriveBits({ name: "ECDH", public: uaKey }, asPriv, 256));
  const salt = test.salt || globalThis.crypto.getRandomValues(new Uint8Array(16));

  const ikm = await hkdf(secret, auth, concat(enc.encode("WebPush: info\0"), uaPublic, asPub), 32);
  const cek = await hkdf(ikm, salt, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(ikm, salt, enc.encode("Content-Encoding: nonce\0"), 12);

  const aes = await subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const body = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, concat(payload, new Uint8Array([2]))));
  return concat(salt, new Uint8Array([0, 0, 0x10, 0]), new Uint8Array([asPub.length]), asPub, body);
}

// Envia uma notificação. Nunca lança erro: devolve o resultado para o chamador decidir.
export async function sendWebPush(sub, payloadText, vapid, opts = {}) {
  const f = opts.fetchImpl || fetch;
  try {
    const body = await encryptPayload(enc.encode(payloadText), sub.p256dh, sub.auth);
    const res = await f(sub.endpoint, {
      method: "POST",
      headers: {
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        "TTL": String(opts.ttl ?? 86400),
        "Urgency": opts.urgency || "normal",
        "Authorization": await vapidAuthHeader(sub.endpoint, vapid, opts.nowMs),
      },
      body,
      signal: AbortSignal.timeout(opts.timeoutMs ?? 15000),
    });
    try { await res.arrayBuffer(); } catch { /* ignora */ }
    const s = res.status;
    return { status: s, ok: s >= 200 && s < 300, gone: s === 404 || s === 410, transient: s === 429 || s >= 500 };
  } catch (e) {
    return { status: 0, ok: false, gone: false, transient: true, error: String(e && e.message || e) };
  }
}
