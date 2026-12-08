// Chat frame. Add ?demo=1 to the URL to see fake chat messages (preview only).
(function () {
  const C = window.STUDIO_CONFIG || {};
  if (C.showLiveBadge === false) document.getElementById("live").remove();
  if (C.chatBgOpacity != null) document.documentElement.style.setProperty("--glass", `rgba(0, 0, 0, ${Number(C.chatBgOpacity)})`);

  // ---- pixel-art flames (owner's reference): square cells, red outside / orange / yellow core,
  //      each tongue rises from a thick base and curls into a thin hooked tip; dark cell grid behind ----
  const chatFx = String(C.chatEffect || "embers").toLowerCase();  // "embers" / "skull" / "flames" / "none"
  const cv = document.getElementById("pixfire");
  // ---- embers (default): glowing sparks drifting up from the soft heat glow at the bottom ----
  if (cv && chatFx === "embers") {
    const W = (cv.width = 360), H = (cv.height = 610);
    const ctx = cv.getContext("2d");
    const density = Math.max(0, Number(C.chatEmbers ?? 1));
    const sprite = (r, g, b) => {
      const c = document.createElement("canvas"); c.width = c.height = 32;
      const x = c.getContext("2d"), grd = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      grd.addColorStop(0, "rgba(255,255,235,1)"); grd.addColorStop(0.22, `rgba(${r},${g},${b},.9)`); grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
      x.fillStyle = grd; x.fillRect(0, 0, 32, 32); return c;
    };
    const SPR = [sprite(255, 150, 20), sprite(255, 100, 0), sprite(255, 200, 90)];
    const P = [];
    const rnd = (a, b) => a + Math.random() * (b - a);
    const spawn = (y) => P.push({ x: rnd(8, W - 8), y: y ?? H + 6, vy: -rnd(18, 52), vx: rnd(-6, 6), r: rnd(1.2, 3.4),
                                   life: 0, max: rnd(4.5, 9), ph: rnd(0, 6.28), spr: SPR[(Math.random() * 3) | 0] });
    for (let k = 0; k < 26 * density; k++) spawn(rnd(H * 0.35, H));            // start mid-flight
    let last = performance.now(), acc = 0;
    const loop = (now) => {
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      acc += dt * 5 * density;
      while (acc > 1) { spawn(); acc--; }
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      for (let k = P.length - 1; k >= 0; k--) {
        const p = P[k];
        p.life += dt;
        if (p.life > p.max || p.y < -10) { P.splice(k, 1); continue; }
        p.x += (p.vx + Math.sin(p.life * 1.7 + p.ph) * 9) * dt; p.y += p.vy * dt;
        const a = p.life / p.max, h = 1 - p.y / H;                               // fade with age and height
        const alpha = Math.sin(Math.PI * Math.min(1, a * 1.2)) * (1 - h * 0.85) * (0.65 + 0.35 * Math.sin(p.life * 9 + p.ph));
        if (alpha <= 0) continue;
        ctx.globalAlpha = alpha;
        const s = p.r * 4;
        ctx.drawImage(p.spr, p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    };
    requestAnimationFrame(loop);
    setTimeout(() => cv.classList.add("on"), 400);
  }

  // ---- LED-dot flames (config "chatDotFlames"): flame licks sampled onto a 4px dot grid, drawn on their own
  //      canvas on top of the embers. body = red dots, hot core = orange, edges = yellow-hot, dark gap where tongues overlap ----
  const lv = document.getElementById("ledfire");
  if (lv && C.chatDotFlames !== false && chatFx !== "flames") {
    const cv = lv;
    const CELL = 4, R = 1.45, W = (cv.width = 336), H = (cv.height = 598);    // same as #ledfire in chat-frame.css
    const cols = Math.floor(W / CELL), rows = Math.floor(H / CELL);
    const height = Math.min(1, Math.max(0.1, Number(C.chatDotFlamesHeight) || 0.4));   // share of the chat the flames reach
    const maxH = rows * height;
    const ctx = cv.getContext("2d");
    if (C.chatDotFlamesOpacity != null) cv.style.setProperty("--led-opacity", C.chatDotFlamesOpacity);

    // each tongue = a centre line that snakes upwards (S-curve, wave travelling up) with a width that
    // bulges low and tapers into a long thin hooked tip -> classic flame lick
    const tongues = [];
    for (let x = -3; x < cols + 6; x += 9 + Math.random() * 6) {
      tongues.push({ x, h: 0.45 + Math.random() * 0.55, bw: 7 + Math.random() * 4, ph: Math.random() * 6.28,
                     sp: 1 + Math.random() * 0.7, dir: Math.random() < 0.5 ? -1 : 1, amp: 0.12 + Math.random() * 0.08 });
    }
    tongues.sort((a, b) => b.h - a.h);                                 // tall ones at the back
    const sparks = [];
    const SS = 2, off = document.createElement("canvas");
    off.width = cols * SS; off.height = rows * SS;
    const og = off.getContext("2d", { willReadFrequently: true });
    const STEPS = 28;
    const blobs = [];                                                  // flame pieces breaking off the tips
    function lick(T, t, ws = 1, hs = 1) {
      const flick = 0.82 + 0.1 * Math.sin(t * T.sp * 2.7 + T.ph) + 0.08 * Math.sin(t * T.sp * 6.1 + T.ph * 3);
      const h = T.h * maxH * flick * hs;
      T.tip = [T.x + T.dir * h * 0.1, rows + 1 - h];
      const by = rows + 1, left = [], right = [];
      for (let k = 0; k <= STEPS; k++) {
        const u = k / STEPS;
        const cx = T.x + T.dir * h * (T.amp * Math.sin(Math.PI * u * 1.3 - t * T.sp * 2.6 + T.ph) * u + 0.1 * u * u);
        const w = T.bw * ws * Math.pow(1 - u, 1.05) * (1 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 2)));
        left.push([cx - w, by - h * u]); right.push([cx + w, by - h * u]);
      }
      const p = new Path2D();
      p.moveTo(left[0][0], left[0][1]);
      for (let k = 1; k <= STEPS; k++) p.lineTo(left[k][0], left[k][1]);
      for (let k = STEPS; k >= 0; k--) p.lineTo(right[k][0], right[k][1]);
      p.closePath();
      return p;
    }
    let last = 0;
    function loop(now) {
      requestAnimationFrame(loop);
      if (now - last < 40) return;                                     // ~25 fps
      last = now;
      const t = now / 1000;
      og.setTransform(1, 0, 0, 1, 0, 0);
      og.fillStyle = "#000"; og.fillRect(0, 0, off.width, off.height);
      og.setTransform(SS, 0, 0, SS, 0, 0);
      og.lineJoin = "round";
      // colour code: red = body, blue = hot core, green = bright edge, black = nothing / gap
      for (const T of tongues) {
        const p = lick(T, t);
        og.lineWidth = 2.2; og.strokeStyle = "#000"; og.stroke(p);    // gap ring cuts into the tongue behind
        og.fillStyle = "#f00"; og.fill(p);
        og.fillStyle = "#00f"; og.fill(lick(T, t, 0.42, 0.62));       // inner flame
        og.save(); og.clip(p); og.lineWidth = 1.5; og.strokeStyle = "#0f0"; og.stroke(p); og.restore();   // inner edge
      }
      // pieces breaking off the tips and rising
      if (Math.random() < 0.18) {
        const T = tongues[(Math.random() * tongues.length) | 0];
        if (T.tip) blobs.push({ x: T.tip[0], y: T.tip[1] + 1, s: 1.6 + Math.random() * 1.4, life: 0 });
      }
      for (let k = blobs.length - 1; k >= 0; k--) {
        const b = blobs[k]; b.life += 0.04; b.y -= 0.55; b.s *= 0.965;
        if (b.life > 1.3 || b.s < 0.6) { blobs.splice(k, 1); continue; }
        const p = new Path2D(); p.ellipse(b.x, b.y, b.s, b.s * 1.7, 0, 0, 6.283);
        og.fillStyle = "#f00"; og.fill(p);
        og.save(); og.clip(p); og.lineWidth = 1.2; og.strokeStyle = "#0f0"; og.stroke(p); og.restore();
      }
      og.setTransform(1, 0, 0, 1, 0, 0);
      og.fillStyle = "#f00"; og.fillRect(0, off.height - 2 * SS, off.width, 2 * SS);                         // solid base
      const px = og.getImageData(0, 0, off.width, off.height).data;

      ctx.clearRect(0, 0, W, H);
      const body = new Path2D(), core = new Path2D(), edge = new Path2D();
      const dot = (P, c, r) => { const x = c * CELL + CELL / 2, y = r * CELL + CELL / 2; P.moveTo(x + R, y); P.arc(x, y, R, 0, 6.283); };
      const top = Math.max(0, Math.floor(rows - maxH - 2));
      for (let r = top; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = ((r * SS + 1) * off.width + c * SS + 1) * 4;
          if (px[i + 1] > 110) dot(edge, c, r);
          else if (px[i + 2] > 110) dot(core, c, r);
          else if (px[i] > 110) dot(Math.random() < 0.04 ? edge : body, c, r);   // body with a few white speckles
        }
      }
      // a few loose dots drifting up off the tips
      if (Math.random() < 0.25) sparks.push({ c: Math.random() * cols, r: rows - maxH * (0.55 + Math.random() * 0.4), life: 0 });
      for (let k = sparks.length - 1; k >= 0; k--) {
        const s = sparks[k]; s.life += 0.04; s.r -= 0.35; s.c += Math.sin(s.life * 4) * 0.15;
        if (s.life > 1.6) { sparks.splice(k, 1); continue; }
        if (s.life > 1.1 && Math.random() < 0.5) continue;
        dot(edge, Math.round(s.c), Math.round(s.r));
      }
      ctx.fillStyle = "rgba(255, 58, 10, .55)"; ctx.fill(body);      // red body
      ctx.fillStyle = "rgba(255, 140, 0, .95)"; ctx.fill(core);      // orange hot core
      ctx.fillStyle = "#ffd24a"; ctx.fill(edge);                     // yellow-hot edges + sparks
    }
    requestAnimationFrame(loop);
    setTimeout(() => cv.classList.add("on"), 600);
  }

  if (cv && chatFx === "flames" && C.chatFire !== false) {
    cv.classList.add("inset");
    const CELL = 6, W = (cv.width = 336), H = (cv.height = 598);    // same as #pixfire.inset in chat-frame.css
    const cols = Math.floor(W / CELL), rows = Math.floor(H / CELL);
    const height = Math.min(1, Math.max(0.1, Number(C.chatFireHeight) || 0.3));   // share of the chat the flames reach
    const maxH = rows * height;
    const ctx = cv.getContext("2d");
    if (C.chatFireOpacity != null) cv.style.setProperty("--fire-opacity", C.chatFireOpacity);
    const rnd = (a, b) => a + Math.random() * (b - a);
    const COL = { red: "#ff3b0a", orange: "#ff8a00", yellow: "#ffb81c" };

    const tongues = [];
    for (let x = rnd(1, 4); x < cols - 1; x += rnd(6, 9)) {
      tongues.push({ x, h: rnd(0.5, 1), bw: rnd(2.8, 3.8), dir: Math.random() < 0.5 ? -1 : 1,
                     curl: rnd(1.3, 1.8), ph: rnd(0, 6.28), sp: rnd(0.8, 1.3) });
      // short, wide filler between tall tongues -> more body at the base
      tongues.push({ x: x + rnd(3, 4.5), h: rnd(0.22, 0.38), bw: rnd(3.2, 4.2), dir: Math.random() < 0.5 ? -1 : 1,
                     curl: rnd(0.8, 1.2), ph: rnd(0, 6.28), sp: rnd(0.8, 1.3) });
    }
    // offscreen map at 2 px per cell. colour code: red channel = red layer, green = orange layer, blue = yellow layer
    const SS = 2, off = document.createElement("canvas");
    off.width = cols * SS; off.height = rows * SS;
    const og = off.getContext("2d", { willReadFrequently: true });
    const STEPS = 40;
    // walk up the tongue like a turtle: heading starts straight up, then turns harder and harder -> hook at the tip
    function spine(T, t) {
      const h = T.h * maxH * (0.88 + 0.08 * Math.sin(t * T.sp * 2.1 + T.ph) + 0.04 * Math.sin(t * T.sp * 5 + T.ph * 2));
      const pts = [], ds = h / STEPS;
      let x = T.x, y = rows + 0.5;
      for (let k = 0; k <= STEPS; k++) {
        const u = k / STEPS;
        pts.push([x, y, u]);
        const th = Math.PI / 2 + 0.35 * Math.sin(Math.PI * 2 * u - t * T.sp * 2.2 + T.ph) * (1 - u)
                 - T.dir * T.curl * Math.pow(u, 5) * (0.85 + 0.15 * Math.sin(t * T.sp * 1.6 + T.ph));
        x += Math.cos(th) * ds; y -= Math.sin(th) * ds;
      }
      return pts;
    }
    function layer(pts, colour, wScale, uMax) {
      og.fillStyle = colour;
      for (const [x, y, u] of pts) {
        if (u > uMax) break;
        const w = Math.max(0.55, pts.bw * wScale * Math.pow(1 - u / uMax, 1.3));
        og.beginPath(); og.arc(x, y, w, 0, 6.283); og.fill();
      }
    }
    let last = 0;
    function loop(now) {
      requestAnimationFrame(loop);
      if (now - last < 70) return;                                     // ~14 fps: chunky pixel-art motion
      last = now;
      const t = now / 1000;
      og.setTransform(1, 0, 0, 1, 0, 0);
      og.clearRect(0, 0, off.width, off.height);
      og.setTransform(SS, 0, 0, SS, 0, 0);
      og.globalCompositeOperation = "lighter";                         // layers add up per channel
      const all = tongues.map((T) => { const p = spine(T, t); p.bw = T.bw; return p; });
      for (const p of all) layer(p, "#f00", 1, 1);
      for (const p of all) layer(p, "#0f0", 0.62, 0.62);
      for (const p of all) layer(p, "#00f", 0.38, 0.36);
      og.globalCompositeOperation = "source-over";
      // solid glowing base rows
      og.fillStyle = "#f00"; og.fillRect(0, rows - 3, cols, 3);
      og.globalCompositeOperation = "lighter";
      og.fillStyle = "#0f0"; og.fillRect(0, rows - 2, cols, 2);
      og.fillStyle = "#00f"; og.fillRect(0, rows - 1, cols, 1);
      og.globalCompositeOperation = "source-over";
      const px = og.getImageData(0, 0, off.width, off.height).data;

      ctx.clearRect(0, 0, W, H);
      const zone = maxH * 1.3, top = Math.max(0, Math.floor(rows - zone));
      for (let r = top; r < rows; r++) {
        const fade = Math.max(0, 1 - (rows - r) / zone);
        for (let c = 0; c < cols; c++) {
          const i = ((r * SS + 1) * off.width + c * SS + 1) * 4;
          let col = null;
          if (px[i + 2] > 110) col = COL.yellow;
          else if (px[i + 1] > 110) col = COL.orange;
          else if (px[i] > 110) col = COL.red;
          if (col) { ctx.fillStyle = col; ctx.fillRect(c * CELL, r * CELL, CELL - 1, CELL - 1); }
          else { ctx.fillStyle = `rgba(255,255,255,${(0.07 * fade).toFixed(3)})`; ctx.fillRect(c * CELL, r * CELL, CELL - 1, CELL - 1); }
        }
      }
    }
    requestAnimationFrame(loop);
    setTimeout(() => cv.classList.add("on"), 600);
  }

  // ---- 3D dot-matrix skull: a real 3D skull built from signed-distance shapes, ray-marched on the GPU (WebGL) at
  //      dot-grid resolution, then drawn as halftone dots. Turns slowly; the floating jaw chatters now and then. ----
  let skull3dFailed = false;
  if (cv && chatFx === "skull") {
    cv.classList.add("inset");
    const CELL = 4, W = (cv.width = 336), H = (cv.height = 598);
    const cols = Math.floor(W / CELL), rows = Math.floor(H / CELL);
    const glc = document.createElement("canvas");
    glc.width = cols; glc.height = rows;
    const gl = glc.getContext("webgl", { preserveDrawingBuffer: true, antialias: false });
    if (!gl) skull3dFailed = true;
    else {
      if (C.chatSkullOpacity != null) cv.style.setProperty("--fire-opacity", C.chatSkullOpacity);
      const VS = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
      const FS = `
precision highp float;
uniform vec2 uRes; uniform float uA, uJaw, uBob;
float sdE(vec3 p, vec3 r){ float k0 = length(p / r); float k1 = length(p / (r * r)); return k0 * (k0 - 1.0) / k1; }
float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
float slots(float x, float n){ float c = abs(fract(x * n) - 0.5) / n; return (0.5 / n) - c - 0.006; }   // < 0 inside a gap between teeth
float skull(vec3 p){
  vec3 q = vec3(abs(p.x), p.y, p.z);
  float d = sdE(p - vec3(0.0, 0.24, -0.07), vec3(0.38, 0.39, 0.47));                 // cranium
  d = smin(d, sdE(p - vec3(0.0, -0.08, 0.15), vec3(0.29, 0.28, 0.26)), 0.12);         // face
  d = smin(d, sdE(q - vec3(0.27, -0.05, 0.10), vec3(0.09, 0.07, 0.15)), 0.06);        // cheekbones
  d = smin(d, sdE(p - vec3(0.0, 0.12, 0.30), vec3(0.30, 0.07, 0.10)), 0.05);          // brow ridge
  d = max(d, -sdE(q - vec3(0.135, 0.01, 0.34), vec3(0.115, 0.105, 0.18)));           // eye sockets
  d = max(d, -sdE(p - vec3(0.0, -0.16, 0.38), vec3(0.045, 0.085, 0.12)));            // nose
  d = max(d, -sdE(q - vec3(0.43, 0.06, 0.02), vec3(0.06, 0.16, 0.2)));               // temples
  d = max(d, -(p.y + 0.31));                                                           // nothing below the upper jaw line
  float t = sdE(p - vec3(0.0, -0.31, 0.25), vec3(0.15, 0.055, 0.075));                // upper teeth
  t = max(t, -slots(p.x, 15.0));
  return smin(d, t, 0.015);
}
float jaw(vec3 p){
  p.y += uJaw;
  vec3 q = vec3(abs(p.x), p.y, p.z);
  float d = sdCap(q, vec3(0.0, -0.50, 0.21), vec3(0.15, -0.48, 0.16), 0.06);         // chin / front
  d = smin(d, sdCap(q, vec3(0.15, -0.48, 0.16), vec3(0.25, -0.44, -0.03), 0.05), 0.04);
  d = smin(d, sdCap(q, vec3(0.25, -0.44, -0.03), vec3(0.27, -0.24, -0.09), 0.04), 0.04);   // up to the hinge
  float t = sdE(p - vec3(0.0, -0.405, 0.22), vec3(0.14, 0.05, 0.07));                 // lower teeth
  t = max(t, -slots(p.x + 0.03, 15.0));
  return smin(d, t, 0.015);
}
float map(vec3 p){ p.y -= uBob; return min(skull(p), jaw(p)); }
vec3 nrm(vec3 p){ vec2 e = vec2(0.002, -0.002);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)); }
void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y * 2.0;
  float c = cos(uA), s = sin(uA);
  mat3 R = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
  vec3 ro = R * vec3(0.0, 0.0, 3.2), rd = R * normalize(vec3(uv * 1.05, -3.0));
  float t = 0.0, hit = 0.0;
  for (int i = 0; i < 80; i++){ float d = map(ro + rd * t); if (d < 0.0015){ hit = 1.0; break; } t += d * 0.9; if (t > 6.0) break; }
  if (hit < 0.5){ gl_FragColor = vec4(0.0); return; }
  vec3 p = ro + rd * t, n = nrm(p);
  vec3 L = R * normalize(vec3(-0.45, 0.55, 0.75));
  float dif = max(dot(n, L), 0.0);
  float ao = 0.0, w = 1.0;
  for (int k = 1; k <= 5; k++){ float h = 0.025 * float(k); ao += w * (h - map(p + n * h)); w *= 0.6; }
  ao = clamp(1.0 - 4.0 * ao, 0.0, 1.0);
  float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
  float fill = max(dot(n, R * normalize(vec3(0.7, -0.1, 0.6))), 0.0);
  float lum = clamp(0.08 + 1.1 * dif * (0.5 + 0.5 * ao) + 0.22 * fill * ao + 0.3 * rim, 0.0, 1.0);
  vec3 pl = p - vec3(0.0, uBob, 0.0); vec3 q = vec3(abs(pl.x), pl.y, pl.z);
  // inside the eye sockets / nose = dark holes; a small ember glows deep in each socket
  float es = sdE(q - vec3(0.135, 0.01, 0.34), vec3(0.115, 0.105, 0.18));
  float ns = sdE(pl - vec3(0.0, -0.16, 0.38), vec3(0.045, 0.085, 0.12));
  float hole = max(1.0 - smoothstep(0.0, 0.01, abs(es)), 1.0 - smoothstep(0.0, 0.01, abs(ns))) * step(0.08, pl.z);
  lum *= 1.0 - 0.92 * hole;
  float eye = (1.0 - smoothstep(0.0, 0.01, abs(es))) * step(0.08, pl.z) * (1.0 - smoothstep(0.03, 0.05, length(q.xy - vec2(0.135, 0.0))));
  gl_FragColor = vec4(lum, eye, 0.0, 1.0);
}`;
      const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      try {
        const prog = gl.createProgram();
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
        gl.linkProgram(prog); gl.useProgram(prog);
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        const U = (n) => gl.getUniformLocation(prog, n);
        const uRes = U("uRes"), uA = U("uA"), uJaw = U("uJaw"), uBob = U("uBob");
        gl.uniform2f(uRes, cols, rows); gl.viewport(0, 0, cols, rows);
        const ctx = cv.getContext("2d");
        const px = new Uint8Array(cols * rows * 4);
        const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
        const TURN = 16;                                              // seconds per full turn (slow motion)
        const qa = new URLSearchParams(location.search).get("skullAngle");   // preview: freeze at an angle (degrees)
        const fixedA = qa != null ? (Number(qa) * Math.PI) / 180 : null;
        let last = 0;
        const loop = (now) => {
          requestAnimationFrame(loop);
          if (now - last < 40) return;
          last = now;
          const t = now / 1000, ph = t % 8;
          const laugh = ph > 5.5 && ph < 7.3;
          gl.uniform1f(uA, fixedA != null ? fixedA : (t / TURN) * Math.PI * 2);
          gl.uniform1f(uJaw, 0.07 + (laugh ? 0.07 * Math.abs(Math.sin(t * 13)) : 0.008 * Math.sin(t * 2)));
          gl.uniform1f(uBob, Math.sin(t * 1.1) * 0.025 + (laugh ? Math.sin(t * 26) * 0.006 : 0));
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.readPixels(0, 0, cols, rows, gl.RGBA, gl.UNSIGNED_BYTE, px);
          ctx.clearRect(0, 0, W, H);
          const lv = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], eyes = new Path2D();
          for (let r = 0; r < rows; r++) {
            const y = (rows - 1 - r) * CELL;                          // GL rows are bottom-up
            for (let c = 0; c < cols; c++) {
              const i = (r * cols + c) * 4;
              if (!px[i + 3]) continue;
              const L = px[i] / 255;
              if (px[i + 1] > 90) { eyes.rect(c * CELL, y, CELL - 1, CELL - 1); continue; }
              let k = L > 0.72 ? 0 : L > 0.48 ? 1 : L > 0.28 ? 2 : -1;
              if (k < 0 && L > 0.1 && L * 16 > BAYER[(r & 3) * 4 + (c & 3)] * 0.33 + 0.6) k = 3;   // dithered shadows
              if (k >= 0) lv[k].rect(c * CELL, y, CELL - 1, CELL - 1);
            }
          }
          ["#ffffff", "#c8c8c8", "#8c8c8c", "#5a5a5a"].forEach((col, k) => { ctx.fillStyle = col; ctx.fill(lv[k]); });
          const fl = 0.6 + 0.4 * Math.sin(t * 7) * Math.sin(t * 2.3);
          ctx.fillStyle = `rgba(255,${Math.round(120 + 40 * fl)},0,${(0.55 + 0.45 * fl).toFixed(2)})`; ctx.fill(eyes);
        };
        requestAnimationFrame(loop);
        setTimeout(() => cv.classList.add("on"), 600);
      } catch (e) { console.warn("3D skull failed, using pixel skull", e); skull3dFailed = true; }
    }
  }

  // ---- fallback / "skull2d": flat pixel skull that spins like a sprite and laughs (jaw chatters) ----
  if (cv && (chatFx === "skull2d" || (chatFx === "skull" && skull3dFailed))) {
    cv.classList.add("inset");
    const CELL = 6, W = (cv.width = 336), H = (cv.height = 598);
    const cols = Math.floor(W / CELL), rows = Math.floor(H / CELL);
    const ctx = cv.getContext("2d");
    if (C.chatSkullOpacity != null) cv.style.setProperty("--fire-opacity", C.chatSkullOpacity);
    // 16 x 14 cranium + 3 jaw rows.  W bone, K dark (sockets, nose, teeth gaps), O glowing eye, . empty
    const SKULL = [
      "....WWWWWWWW....",
      "..WWWWWWWWWWWW..",
      ".WWWWWWWWWWWWWW.",
      ".WWWWWWWWWWWWWW.",
      "WWWWWWWWWWWWWWWW",
      "WWKKKKWWWWKKKKWW",
      "WKKKKKKWWKKKKKKW",
      "WKKOOKKWWKKOOKKW",
      "WKKOOKKWWKKOOKKW",
      "WWKKKKWWWWKKKKWW",
      ".WWWWWWKKWWWWWW.",
      "..WWWWKKKKWWWW..",
      "...WWWWWWWWWW...",
      "...WKWKWWKWKW...",
    ];
    const JAW = [
      "...WKWKWWKWKW...",
      "...WWWWWWWWWW...",
      "....WWWWWWWW....",
    ];
    const back = (rowsArr) => rowsArr.map((r) => r.replace(/[KO]/g, "W"));     // back of the head: plain bone
    const SKULL_B = back(SKULL), JAW_B = back(JAW);
    const PX = 2;                                                     // cells per sprite pixel
    const SW = 16, cx = cols / 2;
    const CYCLE = 7.5;                                                // rest -> spin + laugh -> laugh facing you
    const bone = (shade) => `rgb(${Math.round(242 * shade)},${Math.round(238 * shade)},${Math.round(228 * shade)})`;
    let last = 0;
    function loop(now) {
      requestAnimationFrame(loop);
      if (now - last < 40) return;
      last = now;
      const t = now / 1000, ph = t % CYCLE;
      let theta = 0, jaw = 0;
      if (ph > 3.8 && ph < 5.6) {                                     // spin two full turns, easing in and out
        const p = (ph - 3.8) / 1.8, e = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p);
        theta = e * Math.PI * 4;
        jaw = Math.round(1 + Math.abs(Math.sin(t * 16)) * 2);
      } else if (ph >= 5.6 && ph < 7.2) {                              // "ha ha ha" facing the viewer
        jaw = Math.round(Math.abs(Math.sin(t * 14)) * 3);
      }
      const sx = Math.cos(theta), face = sx >= 0;
      const wc = Math.max(2, SW * PX * Math.abs(sx));                 // squashed width while spinning
      const bob = Math.sin(t * 1.4) * 2 + (jaw ? Math.sin(t * 28) * 0.6 : 0);
      const top = Math.round(rows * 0.3 + bob - (jaw ? 1 : 0));
      const left = cx - wc / 2;
      const S = face ? SKULL : SKULL_B, J = face ? JAW : JAW_B;
      ctx.clearRect(0, 0, W, H);
      const light = 0.62 + 0.38 * Math.abs(sx);
      const eyes = [];
      function rowAt(str, y0) {
        for (let c = Math.floor(left); c < Math.ceil(left + wc); c++) {
          let sc = Math.floor(((c + 0.5 - left) / wc) * SW);
          if (sc < 0 || sc >= SW) continue;
          if (!face) sc = SW - 1 - sc;
          const ch = str[sc];
          if (ch === ".") continue;
          const shade = light * (0.78 + 0.22 * (1 - sc / (SW - 1)));   // lit from the left
          ctx.fillStyle = ch === "W" ? bone(shade) : ch === "O" ? "#ff8a00" : "#050505";
          for (let k = 0; k < PX; k++) ctx.fillRect(c * CELL, (y0 + k) * CELL, CELL - 1, CELL - 1);
          if (ch === "O") eyes.push([c * CELL + CELL / 2, (y0 + 1) * CELL]);
        }
      }
      S.forEach((str, r) => rowAt(str, top + r * PX));
      const jawTop = top + S.length * PX + jaw;
      if (jaw) for (let g = 0; g < jaw; g++) rowAt("...KKKKKKKKKK...", top + S.length * PX + g);   // open mouth
      J.forEach((str, r) => rowAt(str, jawTop + r * PX));
      // glowing eyes
      if (face && eyes.length) {
        const flick = 0.75 + 0.25 * Math.sin(t * 9) * Math.sin(t * 3.3);
        ctx.globalCompositeOperation = "lighter";
        for (const [x, y] of eyes) {
          const g = ctx.createRadialGradient(x, y, 0, x, y, 16);
          g.addColorStop(0, `rgba(255,150,0,${0.22 * flick})`); g.addColorStop(1, "rgba(255,80,0,0)");
          ctx.fillStyle = g; ctx.fillRect(x - 16, y - 16, 32, 32);
        }
        ctx.globalCompositeOperation = "source-over";
      }
    }
    requestAnimationFrame(loop);
    setTimeout(() => cv.classList.add("on"), 600);
  }

  if (!new URLSearchParams(location.search).has("demo")) return;
  document.body.classList.add("demo");
  const slot = document.getElementById("chat-slot");
  const me = C.channelName || "Me";
  const lines = [
    ["Rahul_007", "bro intro kidilan 🔥🔥"],
    ["Anju", me + " uyir ❤️"],
    ["techie_kl", "aa tool ethaa? link tharumo?"],
    [me, "description-il und bro 👇", true],
    ["Nikhil", "QR kandu, support cheythu 💸"],
    ["Sreeraj", "next video eppo?"],
    ["meenu_m", "audio super clear 👌"],
    ["Arjun", "Malayalam tech channel 🙌"],
  ];
  let n = 0;
  const add = () => {
    const [name, text, owner] = lines[n++ % lines.length];
    const el = document.createElement("div");
    el.className = "msg" + (owner ? " owner" : "");
    el.innerHTML = `<div class="av" style="background:hsl(${(name.length * 47) % 360} 60% 45%)"></div><div><span class="nm"></span><span class="tx"></span></div>`;
    el.querySelector(".nm").textContent = name;
    el.querySelector(".tx").textContent = text;
    slot.appendChild(el);
    while (slot.children.length > 9) slot.removeChild(slot.firstChild);
  };
  for (let k = 0; k < 7; k++) add();
  setInterval(add, 2500);
})();
