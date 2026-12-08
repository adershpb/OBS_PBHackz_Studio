// =====================================================================
//  OBS PB HACKZ Studio — customize this file for YOUR channel.
//
//  RULES (otherwise setup_obs.py shows an error):
//   - Comments only on lines that START with "//"
//   - All text in "double quotes"
//   - No comma (,) after the last item
// =====================================================================
window.STUDIO_CONFIG = {

  // ---------- Channel branding ----------
  "channelName": "PB HACKZ",
  "chatLabel": "LIVE CHAT",
  "showLiveBadge": true,
  // Chat box background: black glass, 0 = fully transparent, 1 = solid black
  "chatBgOpacity": 0.72,
  // Chat background animation: "embers" (rising embers) / "skull" (3D skull) / "flames" (pixel-art flames) / "none"
  "chatEffect": "embers",
  // How many embers (1 = normal, 0.5 = fewer, 2 = more)
  "chatEmbers": 1,
  // LED-dot flames (red/orange/yellow) at the bottom of the chat, drawn on top of the embers.
  // Height = how far up the chat they reach (0.1 - 1), opacity = 0 - 1
  "chatDotFlames": true,
  "chatDotFlamesHeight": 0.4,
  "chatDotFlamesOpacity": 0.85,
  // Skull brightness in "skull" mode (0 - 1)
  "chatSkullOpacity": 0.8,
  // "flames" mode only: pixel-art flames. Height = how far up the chat they reach (0.1 - 1), opacity = 0 - 1
  "chatFire": true,
  "chatFireHeight": 0.3,
  "chatFireOpacity": 0.9,

  // Logo in the chat header (transparent PNG works best)
  "logo": "assets/logo_main.png",
  // Mascot shown beside the QR card (transparent PNG). "" = no mascot
  "mascot": "assets/logo3d.png",
  // Mascot animations + effects: 3D spin-in, flip jumps, light sweep, glasses sparkle, cigarette smoke (tuned for logo3d.png).
  // false = plain still mascot. To hide the mascot completely, set "mascot": ""
  "mascotFx": true,

  // ---------- Colours ----------
  "colors": {
    "primary": "#ff9a00",
    "accent": "#00ff9c",
    "gold": "#ffd04d"
  },

  // ---------- QR card ----------
  // Title has two parts: first part = orange neon, second part = white neon (flickers)
  "qrTitle": ["HELP US", "GROW"],
  "qrCaption": "SCAN · UPI · SUPPORT",
  // QR animation: "drip" (lava drip) / "orbit" (light ring) / "cyber" (HUD + glitch) / "fire"
  "qrEffect": "drip",
  // Title font: "pixel" / "anton" / "orbitron" / "russo" / "bungee"
  "qrFont": "pixel",
  // Fire particles around the QR card: flames in "fire", floating embers in "drip". false = off
  "fireEffect": false,
  // QR card flares every N seconds (0 = never)
  "flareEverySeconds": 15,

  // Your QR codes. Add as many as you like.
  // "id" = short English word, no spaces (used in the OBS source name)
  // Tip: put your real QR codes in config.local.js instead (see config.local.example.js) so they stay off GitHub.
  "qrCodes": [
    { "id": "main", "name": "Main", "image": "assets/qr_example.png" }
  ],

  // ---------- Screen position (1920x1080 canvas) ----------
  // Only used on first setup; you can drag them in OBS afterwards
  "chatBoxPosition": { "x": 1540, "y": 20 },
  "qrPosition": { "x": 1540, "y": 700 }
};
