// Tiny obs-websocket v5 client (no dependencies). Auto-reconnects.
(function () {
  // ---- SHA-256 fallback (used if crypto.subtle is unavailable) ----
  function sha256Fallback(bytes) {
    const K = [], H = [];
    let n = 2, found = 0;
    const isPrime = (x) => { for (let f = 2; f * f <= x; f++) if (x % f === 0) return false; return true; };
    const frac = (x) => ((x - Math.floor(x)) * 4294967296) >>> 0;
    while (found < 64) {
      if (isPrime(n)) {
        if (found < 8) H[found] = frac(Math.pow(n, 1 / 2));
        K[found] = frac(Math.cbrt(n));
        found++;
      }
      n++;
    }
    const l = bytes.length;
    const withPad = new Uint8Array(((l + 9 + 63) >> 6) << 6);
    withPad.set(bytes);
    withPad[l] = 0x80;
    const bitLen = l * 8;
    const dv = new DataView(withPad.buffer);
    dv.setUint32(withPad.length - 4, bitLen >>> 0);
    dv.setUint32(withPad.length - 8, Math.floor(bitLen / 4294967296));
    const W = new Uint32Array(64);
    const rotr = (x, r) => (x >>> r) | (x << (32 - r));
    for (let off = 0; off < withPad.length; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
        const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const mj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + mj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    const out = new Uint8Array(32);
    const odv = new DataView(out.buffer);
    H.forEach((v, i) => odv.setUint32(i * 4, v));
    return out;
  }

  async function sha256B64(str) {
    const bytes = new TextEncoder().encode(str);
    let digest;
    if (window.crypto && crypto.subtle && window.isSecureContext !== false) {
      try { digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)); } catch (e) { /* fall through */ }
    }
    if (!digest) digest = sha256Fallback(bytes);
    let bin = "";
    digest.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin);
  }

  class OBSWS {
    constructor({ host, port, password, events = 0, onEvent, onStatus }) {
      Object.assign(this, { host, port, password, events, onEvent, onStatus });
      this.pending = new Map();
      this.seq = 0;
      this.ready = false;
      this.connect();
    }
    status(s) { this.onStatus && this.onStatus(s); }
    connect() {
      this.status("connecting");
      let ws;
      try { ws = new WebSocket(`ws://${this.host}:${this.port}`); } catch (e) { return this.retry(); }
      this.ws = ws;
      ws.onmessage = async (m) => {
        const msg = JSON.parse(m.data);
        if (msg.op === 0) {
          const ident = { rpcVersion: 1, eventSubscriptions: this.events };
          const a = msg.d.authentication;
          if (a) {
            const secret = await sha256B64(this.password + a.salt);
            ident.authentication = await sha256B64(secret + a.challenge);
          }
          ws.send(JSON.stringify({ op: 1, d: ident }));
        } else if (msg.op === 2) {
          this.ready = true;
          this.status("connected");
        } else if (msg.op === 5) {
          this.onEvent && this.onEvent(msg.d.eventType, msg.d.eventData || {});
        } else if (msg.op === 7) {
          const p = this.pending.get(msg.d.requestId);
          if (p) {
            this.pending.delete(msg.d.requestId);
            msg.d.requestStatus.result ? p.resolve(msg.d.responseData || {}) : p.reject(msg.d.requestStatus);
          }
        }
      };
      ws.onclose = (e) => {
        this.ready = false;
        this.status(e.code === 4009 ? "bad password" : "offline");
        this.retry();
      };
      ws.onerror = () => {};
    }
    retry() { clearTimeout(this.rt); this.rt = setTimeout(() => this.connect(), 4000); }
    call(requestType, requestData = {}) {
      if (!this.ready) return Promise.reject(new Error("not connected"));
      const requestId = "r" + ++this.seq;
      return new Promise((resolve, reject) => {
        this.pending.set(requestId, { resolve, reject });
        this.ws.send(JSON.stringify({ op: 6, d: { requestType, requestId, requestData } }));
      });
    }
  }

  OBSWS.EVENTS = { General: 1, SceneItems: 1 << 7 };
  OBSWS._sha256Fallback = sha256Fallback; // exposed for testing
  window.OBSWS = OBSWS;
})();
