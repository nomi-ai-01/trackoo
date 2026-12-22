// Owner-only unlock. The code is typed on the owner's own phone; only its SHA-256 is stored here, so nobody can read the code from the app.
const OWNER_HASH = '5afef36284e01a129af8c2211cedd9c9d7dd4980d9459044295166c109a5f089';
const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
function sha256(str: string): string {
  const m = new TextEncoder().encode(str);
  const l = m.length, n = (((l + 9) >> 6) + 1) << 4;
  const w = new Uint32Array(n);
  for (let i = 0; i < l; i++) w[i >> 2] |= m[i] << (24 - 8 * (i & 3));
  w[l >> 2] |= 0x80 << (24 - 8 * (l & 3));
  w[n - 1] = l * 8;
  const h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const r = (x: number, k: number) => (x >>> k) | (x << (32 - k));
  const t = new Uint32Array(64);
  for (let o = 0; o < n; o += 16) {
    for (let i = 0; i < 64; i++) {
      if (i < 16) t[i] = w[o + i];
      else t[i] = (t[i - 16] + (r(t[i - 15], 7) ^ r(t[i - 15], 18) ^ (t[i - 15] >>> 3)) + t[i - 7] + (r(t[i - 2], 17) ^ r(t[i - 2], 19) ^ (t[i - 2] >>> 10))) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + t[i]) | 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
    h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
  }
  return h.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
let cached: boolean | undefined;
export function isOwner(): boolean {
  if (cached !== undefined) return cached;
  try {
    const c = localStorage.getItem('trackoo_owner');
    cached = !!c && sha256(c) === OWNER_HASH;
  } catch { cached = false; }
  return cached;
}
/** Tap the coin counter 7 times, type the code: everything is unlocked on this phone only. */
export function installOwnerTap() {
  let taps = 0, last = 0;
  document.addEventListener('click', (e) => {
    // the coin counter or the version label: found by position, so it works even if an overlay sits on top of them
    const me = e as MouseEvent;
    const hit = ['.coinchip', '#build-ver'].some((q) => {
      const r = document.querySelector(q)?.getBoundingClientRect();
      return !!r && r.width > 0 && me.clientX >= r.left - 8 && me.clientX <= r.right + 8 && me.clientY >= r.top - 8 && me.clientY <= r.bottom + 8;
    });
    if (!hit) return;
    const now = Date.now();
    taps = now - last < 1500 ? taps + 1 : 1; last = now;
    if (taps < 7) return;
    taps = 0;
    const code = window.prompt('Code');
    if (!code) return;
    try { localStorage.setItem('trackoo_owner', code.trim()); } catch { /* ignore */ }
    if (sha256(code.trim()) === OWNER_HASH) location.reload();
    else try { localStorage.removeItem('trackoo_owner'); } catch { /* ignore */ }
  });
}
