// Pure logic: draw + sealed links. No DOM access, so it runs in browsers and in Node (tests).
//
// A "link" is a URL fragment:  base64url( 0x01 | key(16) | iv(12) | AES-GCM(ciphertext) )
// The key travels inside the link on purpose: the link itself is the secret, nothing is stored
// anywhere, and the fragment is never sent to a server. AES-GCM gives an opaque link and
// tamper detection; it does NOT hide the match from whoever holds that person's link.

const enc = new TextEncoder();
const dec = new TextDecoder();

export const MIN_PEOPLE = 3;
export const MAX_PEOPLE = 100;
export const MAX_NAME = 60;
export const MAX_TEXT = 200;
export const OCCASIONS = ['christmas', 'birthday', 'valentine', 'newyear', 'custom'];
export const LANGS = ['es', 'en'];

/* ---------- base64url ---------- */

export function b64urlEncode(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64urlDecode(str) {
  if (!/^[A-Za-z0-9_-]*$/.test(str)) throw new Error('bad base64url');
  const p = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(p + '='.repeat((4 - (p.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/* ---------- randomness ---------- */

// Unbiased integer in [0, n) from the browser CSPRNG.
export function randInt(n) {
  const limit = Math.floor(0x100000000 / n) * n;
  const a = new Uint32Array(1);
  do {
    crypto.getRandomValues(a);
  } while (a[0] >= limit);
  return a[0] % n;
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------- names ---------- */

const key = (s) => s.normalize('NFC').toLocaleLowerCase();

// Accepts a string (one name per line, or comma separated) or an array.
export function parseNames(input) {
  const raw = Array.isArray(input) ? input : String(input).split(/[\n,;]+/);
  const names = [];
  const seen = new Set();
  const duplicates = [];
  for (const r of raw) {
    const n = r.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    if (!n) continue;
    const k = key(n);
    if (seen.has(k)) {
      duplicates.push(n);
      continue;
    }
    seen.add(k);
    names.push(n);
  }
  return { names, duplicates };
}

/* ---------- the draw ---------- */

function pairKey(a, b) {
  return key(a) + '\u0000' + key(b);
}

// Returns [{giver, receiver}] or null when the constraints cannot be met.
//   exclusions: [[a, b], ...]  a and b must never be matched (either direction)
//   noMutual:   forbid A->B together with B->A
export function draw(names, { exclusions = [], noMutual = false } = {}) {
  const n = names.length;
  if (n < MIN_PEOPLE) return null;
  const bad = new Set();
  for (const [a, b] of exclusions) {
    bad.add(pairKey(a, b));
    bad.add(pairKey(b, a));
  }
  const allowed = (g, r) => key(g) !== key(r) && !bad.has(pairKey(g, r));
  const valid = (perm) => {
    for (let i = 0; i < n; i++) if (!allowed(names[i], perm[i])) return false;
    if (noMutual) {
      const to = new Map(names.map((g, i) => [key(g), key(perm[i])]));
      for (let i = 0; i < n; i++) {
        if (to.get(key(perm[i])) === key(names[i])) return false;
      }
    }
    return true;
  };

  // 1) rejection sampling: uniform over all valid draws, fast for ordinary inputs
  for (let t = 0; t < 20000; t++) {
    const perm = shuffle(names);
    if (valid(perm)) return names.map((g, i) => ({ giver: g, receiver: perm[i] }));
  }

  // 2) randomised augmenting-path matching for heavily constrained groups
  for (let t = 0; t < 400; t++) {
    const order = shuffle(names.map((_, i) => i));
    const adj = names.map((g) => shuffle(names.map((_, i) => i)).filter((i) => allowed(g, names[i])));
    const matchOf = new Array(n).fill(-1); // receiver index -> giver index
    const tryGiver = (g, seen) => {
      for (const r of adj[g]) {
        if (seen[r]) continue;
        seen[r] = true;
        if (matchOf[r] === -1 || tryGiver(matchOf[r], seen)) {
          matchOf[r] = g;
          return true;
        }
      }
      return false;
    };
    let ok = true;
    for (const g of order) {
      if (!tryGiver(g, new Array(n).fill(false))) {
        ok = false;
        break;
      }
    }
    if (!ok) return null; // no perfect matching exists at all
    const perm = new Array(n);
    matchOf.forEach((g, r) => (perm[g] = names[r]));
    if (valid(perm)) return names.map((g, i) => ({ giver: g, receiver: perm[i] }));
  }
  return null;
}

/* ---------- sealed links ---------- */

const clip = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// payload: { g: giver, r: receiver, l: 'es'|'en', o: occasion, t?: custom title, b?: budget, d?: date, m?: message }
export function normalizePayload(p) {
  if (!p || typeof p !== 'object') return null;
  const g = clip(p.g, MAX_NAME);
  const r = clip(p.r, MAX_NAME);
  if (!g || !r) return null;
  const out = {
    g,
    r,
    l: LANGS.includes(p.l) ? p.l : 'es',
    o: OCCASIONS.includes(p.o) ? p.o : 'christmas',
  };
  for (const k of ['t', 'b', 'd', 'm']) {
    const v = clip(p[k], MAX_TEXT);
    if (v) out[k] = v;
  }
  return out;
}

export async function seal(payload) {
  const clean = normalizePayload(payload);
  if (!clean) throw new Error('invalid payload');
  const k = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ck = await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, ck, enc.encode(JSON.stringify(clean))),
  );
  const out = new Uint8Array(1 + 16 + 12 + ct.length);
  out[0] = 1;
  out.set(k, 1);
  out.set(iv, 17);
  out.set(ct, 29);
  return b64urlEncode(out);
}

// Returns the payload, or null for anything that is not a valid link (never throws).
export async function open(fragment) {
  try {
    const raw = b64urlDecode(String(fragment || '').replace(/^#/, ''));
    if (raw.length < 29 + 16 || raw[0] !== 1) return null;
    const ck = await crypto.subtle.importKey('raw', raw.slice(1, 17), 'AES-GCM', false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(17, 29) }, ck, raw.slice(29));
    return normalizePayload(JSON.parse(dec.decode(pt)));
  } catch {
    return null;
  }
}
