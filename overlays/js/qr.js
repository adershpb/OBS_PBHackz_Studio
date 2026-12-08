// QR card. Which QR: ?id=<id> (from config.js "qrCodes"). Default = first QR.
// Effect: config "qrEffect" (drip / orbit / cyber / fire), title font: config "qrFont".
// Both can be overridden in the URL for previews: &fx=orbit&font=russo
// Preview keys: F = flare, R = replay entrance.
(function () {
  const C = window.STUDIO_CONFIG || {};
  const params = new URLSearchParams(location.search);
  const list = C.qrCodes || [];
  const qr = list.find((q) => q.id === params.get("id")) || list[0];
  const stage = document.getElementById("stage");
  if (params.has("demo")) document.body.classList.add("demo");

  // ---- title font (fonts are loaded in qr.html) ----
  const FONTS = {
    pixel:    { family: '"Press Start 2P", monospace', size: "19px", track: "1px" },
    anton:    { family: '"Anton", Impact, sans-serif', size: "34px", track: "2px" },
    orbitron: { family: '"Orbitron", "Arial Black", sans-serif', size: "23px", weight: 900, track: "1px" },
    russo:    { family: '"Russo One", "Arial Black", sans-serif', size: "28px", track: "1px" },
    bungee:   { family: '"Bungee", Impact, sans-serif', size: "29px", track: "0px" },
  };
  const font = FONTS[String(params.get("font") || C.qrFont || "anton").toLowerCase()] || FONTS.anton;
  const rs = document.documentElement.style;
  rs.setProperty("--head", font.family);
  rs.setProperty("--head-size", font.size);
  rs.setProperty("--head-track", font.track);
  rs.setProperty("--head-weight", font.weight || 400);

  if (qr) {
    const img = document.getElementById("qrimg");
    img.src = studioAsset(qr.image);
    img.alt = (qr.name || qr.id) + " QR";
    document.title = "QR - " + (qr.name || qr.id);
  }
  if (!C.mascot) document.body.classList.add("no-mascot");
  const MASCOT_FX = C.mascotFx !== false;                    // false: plain mascot, no animation or effects
  if (!MASCOT_FX) document.body.classList.add("mascot-still");

  // ---- caption: "·" separators get the accent colour ----
  const cap = document.getElementById("caption");
  (C.qrCaption || "").split("·").forEach((part, k, arr) => {
    cap.appendChild(document.createTextNode(part.trim()));
    if (k < arr.length - 1) {
      const b = document.createElement("b");
      b.textContent = " · ";
      cap.appendChild(b);
    }
  });

  // ---- title letters (first part = orange neon, second = white neon that flickers) ----
  const title = document.getElementById("title3d");
  const parts = Array.isArray(C.qrTitle) ? C.qrTitle : [String(C.qrTitle || "HELP US"), ""];
  title.setAttribute("aria-label", parts.join(" "));
  let i = 0;
  parts.forEach((part, pi) => {
    part.split(" ").filter(Boolean).forEach((word, wi) => {
      if (i > 0) { const sp = document.createElement("span"); sp.className = "sp"; title.appendChild(sp); i++; }
      [...word].forEach((ch) => {
        const s = document.createElement("span");
        s.className = "l" + (pi === 1 ? " g" : "");
        s.style.setProperty("--i", i++);
        s.textContent = ch;
        title.appendChild(s);
      });
    });
  });

  // ---- which effect: config "qrEffect", or ?fx= in the URL (for previews) ----
  const FX_LIST = ["drip", "orbit", "cyber", "fire"];
  let fx = String(params.get("fx") || C.qrEffect || "drip").toLowerCase();
  if (!FX_LIST.includes(fx)) fx = "drip";
  document.body.classList.add("fx-" + fx);

  // ---- particle canvas (sits BEHIND the card so the QR always stays scannable) ----
  const cv = document.getElementById("fx");
  const W = (cv.width = 360), H = (cv.height = 380);
  const ctx = cv.getContext("2d");
  const CARD = { x: 77, y: 74, w: 206, h: 206 };
  const css = getComputedStyle(document.documentElement);
  const colour = (v, d) => css.getPropertyValue(v).trim() || d;
  const accent = colour("--accent", "#00ff9c"), primary = colour("--primary", "#ff9a00"), gold = colour("--gold", "#ffd04d");

  function hexA(hex, a) {
    const m = hex.replace("#", "");
    const n = parseInt(m.length === 3 ? m.replace(/./g, "$&$&") : m, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  function sprite(stops) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    stops.forEach(([o, col]) => grd.addColorStop(o, col));
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    return c;
  }
  const glow = (hex) => sprite([[0, "rgba(255,255,255,.95)"], [0.25, hexA(hex, 0.85)], [1, hexA(hex, 0)]]);
  const S = {
    core:  sprite([[0, "rgba(255,255,230,1)"], [0.3, "rgba(255,220,90,.9)"], [1, "rgba(255,150,0,0)"]]),
    flame: sprite([[0, "rgba(255,190,40,.95)"], [0.4, "rgba(255,110,0,.7)"], [1, "rgba(255,60,0,0)"]]),
    ember: sprite([[0, "rgba(200,30,0,.7)"], [0.5, "rgba(120,10,0,.35)"], [1, "rgba(60,0,0,0)"]]),
    spark: glow(accent),
    motes: [glow(accent), glow(primary), glow(gold)],
    ember: glow("#ff5a00"),
  };
  const BIT_COLOURS = [accent, accent, primary, "#ffffff"];

  const P = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function edgePoint() {
    const r = Math.random(), { x, y, w, h } = CARD;
    if (r < 0.22) return { x: x + Math.random() * w, y: y + 2, nx: 0, ny: -1 };
    if (r < 0.58) return { x: x + 2, y: y + Math.random() * h, nx: -1, ny: 0 };
    if (r < 0.94) return { x: x + w - 2, y: y + Math.random() * h, nx: 1, ny: 0 };
    return { x: x + Math.random() * w, y: y + h - 2, nx: 0, ny: 1 };
  }
  // f = flame, s = spark (fire) · m = glowing mote (orbit/drip) · b = pixel bit (cyber)
  function spawn(type, power) {
    const p = edgePoint();
    if (type === "f") {
      P.push({ t: "f", x: p.x + p.nx * rnd(0, 6), y: p.y + p.ny * rnd(0, 6),
        vx: p.nx * rnd(0.2, 0.9) + rnd(-0.25, 0.25), vy: -rnd(0.9, 2.2) * power + p.ny * 0.6,
        life: 0, max: rnd(0.45, 0.95), size: rnd(9, 20) * (0.8 + power * 0.25), seed: Math.random() * 6.28 });
    } else if (type === "s") {
      P.push({ t: "s", x: p.x, y: p.y,
        vx: p.nx * rnd(0.3, 1.4) + rnd(-0.6, 0.6), vy: -rnd(1.2, 3.2) * power,
        life: 0, max: rnd(0.9, 2.0), size: rnd(2.5, 5), seed: Math.random() * 6.28 });
    } else if (type === "m") {
      const out = rnd(6, 34);
      P.push({ t: "m", x: p.x + p.nx * out, y: p.y + p.ny * out,
        vx: p.nx * rnd(0.05, 0.35) * power, vy: -rnd(0.15, 0.55) * power,
        life: 0, max: rnd(2.2, 4.2), size: rnd(2.5, 6.5), seed: Math.random() * 6.28,
        spr: fx === "drip" ? S.ember : pick(S.motes) });
    } else {
      const out = rnd(6, 44);
      P.push({ t: "b", x: Math.round(p.x + p.nx * out), y: p.y + p.ny * out,
        vx: 0, vy: -rnd(0.3, 1.3) * power,
        life: 0, max: rnd(0.9, 2.4), size: Math.round(rnd(2, 4.5)), seed: Math.random() * 6.28, col: pick(BIT_COLOURS) });
    }
  }
  function emit(type, n, power) {
    for (let k = 0; k < Math.floor(n); k++) spawn(type, power);
    if (Math.random() < n % 1) spawn(type, power);
  }

  const FLAMES = C.fireEffect !== false;                      // false: no flames in "fire", no embers in "drip"
  let running = false, boost = 0, last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const f = dt * 60;
    if (running) {
      const power = 1 + boost;
      if (fx === "fire") {
        if (FLAMES) emit("f", (5 + boost * 22) * f, power);
        emit("s", (0.35 + boost * 4) * f, power);
      } else if (fx === "orbit") emit("m", (0.14 + boost * 2.6) * f, power);
      else if (fx === "drip") { if (FLAMES) emit("m", (0.09 + boost * 1.8) * f, power); }
      else emit("b", (0.22 + boost * 3.2) * f, power);
      boost = Math.max(0, boost - dt * 1.6);
    }
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    for (let k = P.length - 1; k >= 0; k--) {
      const p = P[k];
      p.life += dt;
      const a = p.life / p.max;
      if (a >= 1 || p.y < -20) { P.splice(k, 1); continue; }
      if (p.t !== "b") p.vx += Math.sin(p.life * (p.t === "m" ? 2 : 9) + p.seed) * (p.t === "m" ? 0.01 : 0.04) * f;
      p.x += p.vx * f; p.y += p.vy * f;
      if (p.t === "f") {
        p.vy -= 0.02 * f;
        const r = p.size * (1 - a * 0.65);
        ctx.globalAlpha = Math.min(1, (1 - a) * 1.3);
        ctx.drawImage(a < 0.22 ? S.core : a < 0.62 ? S.flame : S.ember, p.x - r, p.y - r * 1.3, r * 2, r * 2.6);
      } else if (p.t === "s") {
        const r = p.size * (1 - a * 0.5);
        ctx.globalAlpha = (1 - a) * (0.7 + 0.3 * Math.sin(p.life * 30));
        ctx.drawImage(S.spark, p.x - r * 2, p.y - r * 2, r * 4, r * 4);
      } else if (p.t === "m") {
        const r = p.size;
        ctx.globalAlpha = Math.sin(Math.PI * a) * (0.65 + 0.35 * Math.sin(p.life * 5 + p.seed));
        ctx.drawImage(p.spr, p.x - r * 2, p.y - r * 2, r * 4, r * 4);
      } else {
        if (Math.random() < 0.12) continue;           // digital flicker
        ctx.globalAlpha = (1 - a) * 0.9;
        ctx.fillStyle = p.col;
        ctx.fillRect(p.x, Math.round(p.y), p.size, p.size);
      }
    }
    if (P.length > 900) P.splice(0, P.length - 900);
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---- drip: liquid blobs under the "goo" filter ----
  const goo = document.getElementById("liquid");
  const LIP = { x: 19, y: 16, w: 222, h: 230 };          // same box as .lip in qr.css
  function blob(cls, x, y, w, vars) {
    const d = document.createElement("i");
    d.className = cls;
    d.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${w.toFixed(1)}px;` + vars;
    goo.appendChild(d);
    return d;
  }
  function drop(once, big) {
    const w = rnd(13, 20) * (big ? 1.3 : 1);
    const side = !once && Math.random() < 0.25;          // some run down a side first, then fall
    let x, y, fall;
    if (side) {
      x = Math.random() < 0.5 ? LIP.x - w * 0.35 : LIP.x + LIP.w - w * 0.65;
      y = LIP.y + rnd(LIP.h * 0.45, LIP.h * 0.7);
      fall = rnd(110, 140);
    } else {
      x = rnd(LIP.x + 18, LIP.x + LIP.w - 18 - w);
      y = LIP.y + LIP.h - w * 0.75;
      fall = rnd(70, 105);
    }
    const d = blob("drop" + (once ? " once" : ""), x, y, w,
      `--dur:${rnd(2.4, 4.2).toFixed(2)}s;--delay:${once ? 0 : rnd(0, 4).toFixed(2)}s;--fall:${fall.toFixed(0)}px`);
    if (once) d.addEventListener("animationend", () => d.remove());
  }
  if (fx === "drip" && goo) {
    for (let k = 0; k < 4; k++) {
      const w = rnd(24, 34);
      blob("bulge", LIP.x + 24 + k * ((LIP.w - 48 - w) / 3) + rnd(-8, 8), LIP.y + LIP.h - w * 0.6, w,
        `--dur:${rnd(1.6, 2.6).toFixed(2)}s`);
    }
    for (let k = 0; k < 10; k++) drop(false);
  }

  function retrigger(cls, ms) {
    stage.classList.remove(cls); void stage.offsetWidth; stage.classList.add(cls);
    setTimeout(() => stage.classList.remove(cls), ms);
  }
  function blast(amount, bearJump = true) {
    boost = amount;
    retrigger("impact", 1200); retrigger("flare", 700);
    if (fx === "cyber") retrigger("glitch", 450);
    if (fx === "drip" && goo) for (let k = 0; k < 5; k++) setTimeout(() => drop(true, true), k * 90);
    if (bearJump && C.mascot && MASCOT_FX) {
      retrigger("bearjump", 1050);
      setTimeout(() => retrigger("bearshock", 750), 720);       // lands at 72% of the 1s jump
      setTimeout(() => bear.sparkle(), 900);
    }
  }

  // ---- mascot canvas: logo + light sweep + lens sparkles + cigarette smoke & ember ----
  const bear = (function () {
    const img = document.getElementById("bearimg");
    const cvs = document.getElementById("bearcv");
    if (!img || !cvs) return { sparkle() {} };
    const BW = 150, BH = 136, SC = 2;                         // css size, pixel ratio
    const IM = { x: 0, y: 46, w: 104, h: 90 };               // where the logo sits (same as qr.css)
    // spots on assets/logo3d.png as fractions of the image (lenses, cigarette tip). Custom mascot? set "mascotFx": false
    const LENS = [[0.31, 0.25], [0.57, 0.26]], TIP = [0.603, 0.593];
    const extras = MASCOT_FX;
    cvs.width = BW * SC; cvs.height = BH * SC;
    const g = cvs.getContext("2d");
    const off = document.createElement("canvas");
    off.width = IM.w * SC; off.height = IM.h * SC;
    const og = off.getContext("2d");
    const smoke = [];
    let sweepT = -1, sparkT = -1, nextSweep = 2.6, nextPuff = 0, t0 = performance.now();

    function star(x, y, r, rot, a) {                         // 4-point twinkle
      g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = a;
      g.shadowColor = "#fff"; g.shadowBlur = 8; g.fillStyle = "#fff";
      g.beginPath();
      for (let k = 0; k < 4; k++) {
        g.rotate(Math.PI / 2);
        g.moveTo(0, -r); g.quadraticCurveTo(r * 0.12, -r * 0.12, r * 0.26, 0); g.quadraticCurveTo(r * 0.12, r * 0.12, 0, r);
      }
      g.fill(); g.restore();
    }
    function draw(now) {
      const t = (now - t0) / 1000;
      g.setTransform(SC, 0, 0, SC, 0, 0);
      g.clearRect(0, 0, BW, BH);
      if (!img.complete || !img.naturalWidth) return requestAnimationFrame(draw);

      // logo with a diagonal light sweep clipped to its shape
      og.setTransform(1, 0, 0, 1, 0, 0);
      og.globalCompositeOperation = "source-over";
      og.clearRect(0, 0, off.width, off.height);
      og.drawImage(img, 0, 0, off.width, off.height);
      if (extras && t > nextSweep) { sweepT = 0; nextSweep = t + 4.2; }
      if (sweepT >= 0) {
        sweepT += 1 / 60;
        const p = sweepT / 0.75;
        if (p >= 1) { sweepT = -1; sparkT = 0; }
        else {
          const x = (-0.4 + p * 1.8) * off.width;
          const grd = og.createLinearGradient(x - 60, 0, x + 60, off.height * 0.4);
          grd.addColorStop(0, "rgba(255,255,255,0)"); grd.addColorStop(0.5, "rgba(255,255,240,.75)"); grd.addColorStop(1, "rgba(255,255,255,0)");
          og.globalCompositeOperation = "source-atop";
          og.fillStyle = grd; og.fillRect(0, 0, off.width, off.height);
        }
      }
      g.drawImage(off, IM.x, IM.y, IM.w, IM.h);

      if (extras) {
        const tx = IM.x + TIP[0] * IM.w, ty = IM.y + TIP[1] * IM.h;
        // ember glow at the cigarette tip
        const pulse = 0.55 + 0.45 * Math.sin(t * 2.4) * Math.sin(t * 0.7 + 1);
        const eg = g.createRadialGradient(tx, ty, 0, tx, ty, 6);
        eg.addColorStop(0, `rgba(255,220,120,${0.9 * pulse})`); eg.addColorStop(0.4, `rgba(255,80,0,${0.6 * pulse})`); eg.addColorStop(1, "rgba(255,40,0,0)");
        g.globalCompositeOperation = "lighter"; g.fillStyle = eg; g.fillRect(tx - 6, ty - 6, 12, 12);
        g.globalCompositeOperation = "source-over";
        // smoke wisps drifting up and to the left (away from the QR)
        if (t > nextPuff) { nextPuff = t + 0.16 + Math.random() * 0.12;
          smoke.push({ x: tx + 1, y: ty - 2, vx: -0.12 - Math.random() * 0.22, vy: -0.32 - Math.random() * 0.22, r: 1.5, life: 0, max: 2.4 + Math.random(), s: Math.random() * 6 }); }
        for (let k = smoke.length - 1; k >= 0; k--) {
          const m = smoke[k]; m.life += 1 / 60;
          const a = m.life / m.max;
          if (a >= 1) { smoke.splice(k, 1); continue; }
          m.x += m.vx + Math.sin(m.life * 2.2 + m.s) * 0.18; m.y += m.vy; m.r += 0.09;
          const sg = g.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
          sg.addColorStop(0, `rgba(225,225,225,${0.3 * (1 - a)})`); sg.addColorStop(1, "rgba(225,225,225,0)");
          g.fillStyle = sg; g.fillRect(m.x - m.r, m.y - m.r, m.r * 2, m.r * 2);
        }
        // twinkles on the sunglasses after each sweep
        if (sparkT >= 0) {
          sparkT += 1 / 60;
          LENS.forEach(([lx, ly], k) => {
            const p = (sparkT - k * 0.12) / 0.55;
            if (p > 0 && p < 1) star(IM.x + lx * IM.w, IM.y + ly * IM.h, 7 * Math.sin(Math.PI * p), p * 1.6, 1);
          });
          if (sparkT > 0.8) sparkT = -1;
        }
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
    return { sparkle() { sparkT = 0; } };
  })();

  // entrance: card lands -> rings + effect kicks in
  setTimeout(() => {
    running = true;
    blast(fx === "fire" ? 1.6 : 1.2, false);
    if (fx === "fire") retrigger("shake", 500);
  }, fx === "fire" ? 520 : 700);
  if (C.mascot && MASCOT_FX) {                                // bear drop lands at 42% of 1.25s after .85s
    setTimeout(() => retrigger("bearshock", 750), 1375);
    setTimeout(() => bear.sparkle(), 1500);
  }

  const every = Number(C.flareEverySeconds);
  if (every > 0) setInterval(() => blast(1.1), every * 1000);

  addEventListener("keydown", (e) => {
    if (e.key === "f" || e.key === "F") blast(1.6);
    if (e.key === "r" || e.key === "R") location.reload();
  });
})();
