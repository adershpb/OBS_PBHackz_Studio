# 🔥 OBS PB HACKZ Studio

A **free OBS overlay pack** for YouTube live streams:

- 💬 **"Ember Glass" chat box**: a dark glass panel with an orange light shimmering along the top edge, LED-dot flames (red / orange / yellow) swaying at the bottom and embers drifting up. Your YouTube live chat sits inside it, and each new message arrives with an orange glow.
- 🌋 **Lava-drip QR card**: a "HELP US GROW" neon sign in a pixel font, lava dripping down from the top of the card, an animated 3D mascot (glasses sparkle + cigarette smoke), and your UPI / donation QR.
- 🎛️ **Control panel**: an OBS dock to turn the QR on/off and set the chat link without leaving OBS.
- 🎨 **Fully customizable**: name, logo, colours, QR codes and animation styles all live in one file (`config.js`).

![Preview](docs/images/preview_full.png)

| Chat box | QR card |
|---|---|
| ![chat](docs/images/chat_box.png) | ![qr](docs/images/qr_card.png) |

---

## 📋 What you need

| Software | Used for | Download |
|---|---|---|
| **OBS Studio 28 or newer** | Streaming | https://obsproject.com |
| **Python 3.9+** | One-click setup script | https://www.python.org/downloads/ (tick ✅ **"Add Python to PATH"** while installing) |
| **Chrome / Edge** | Previewing the overlay | Probably already installed |
| Git *(optional)* | Cloning the repo | https://git-scm.com |

---

## 🚀 Step 1: Download

**With Git:**
```bash
git clone https://github.com/adershpb/OBS_PBHackz_Studio.git
cd OBS_PBHackz_Studio
```

**Without Git:** on the GitHub page click the green **Code → Download ZIP** button, then **extract** the ZIP
(for example to `D:\OBS_PBHackz_Studio`).

> ⚠️ **Don't move this folder afterwards.** OBS loads the overlay files from this path. If you move it, redo Step 5 and Step 6.

Install the Python libraries into a virtual environment (`.venv`) inside the project. Right-click inside the folder → **"Open in Terminal"**, then run:
```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```
(`websockets` is for `setup_obs.py`. `pillow` + `opencv-python` are only needed for `crop_qr.py`.)

> ⚠️ **PowerShell says "running scripts is disabled on this system"** when you run the activate line? That's Windows'
> default setting. Run this once (if it asks, press **Y**), then run `.venv\Scripts\activate` again:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```

> 💡 Every time you open a new terminal, run `.venv\Scripts\activate` first, before `python setup_obs.py` / `python crop_qr.py`.
> VS Code picks up `.venv` automatically (`.vscode/settings.json`).
> On macOS / Linux the activate command is `source .venv/bin/activate`.

---

## 👀 Step 2: Preview (no OBS needed)

Double-click `preview.html`. Your browser shows a full 1920×1080 screen with the chat box (filled with fake messages) and the QR card.

| Key | What it does |
|---|---|
| `1`, `2`, … | Show QR card 1, 2, … |
| `0` | QR off |
| `F` | QR flare ✨ |

Open **`qr-styles.html`** to see every QR effect and every title font side by side. Put the one you like in `config.js` (Step 3).

You can also add these to the URL while previewing:

| URL | What it does |
|---|---|
| `overlays/chat-frame.html?demo=1` | Chat box with fake messages |
| `overlays/qr.html?id=main&fx=orbit` | Try a different QR effect without editing the config. `main` = your QR's `"id"` |
| `overlays/qr.html?id=main&font=anton` | Try a different title font |
| `overlays/chat-frame.html?skullAngle=40` | In `"skull"` mode, freeze the skull at an angle (degrees) |

---

## 🎨 Step 3: Customize it for your channel

Open `config.js` in Notepad or VS Code:

```js
"channelName": "MY CHANNEL",          // name shown in the chat header
"chatLabel": "LIVE CHAT",
"logo": "assets/my_logo.png",         // transparent PNG
"mascot": "assets/my_mascot.png",     // image beside the QR card ("" = none)
"colors": { "primary": "#ff9a00", "accent": "#00ff9c", "gold": "#ffd04d" },
"qrTitle": ["HELP US", "GROW"],       // 1st part = orange neon, 2nd part = white neon (flickers)
"qrCaption": "SCAN · UPI · SUPPORT",
"qrCodes": [
  { "id": "main", "name": "Main", "image": "assets/qr_example.png" }   // sample QR, replace with yours
]
```

### ✨ Look + animation options

| Option | Values | What it does |
|---|---|---|
| `chatBgOpacity` | `0` – `1` (default `0.72`) | Darkness of the chat box glass. `0` = fully transparent, `1` = solid black |
| `chatEffect` | `"embers"` / `"skull"` / `"flames"` / `"none"` | Chat background animation: rising embers / slowly turning 3D pixel skull / pixel-art flames / nothing |
| `chatEmbers` | `1` (`0.5` = fewer, `2` = more) | How many embers |
| `chatDotFlames`, `chatDotFlamesHeight`, `chatDotFlamesOpacity` | `true/false`, `0.1` – `1`, `0` – `1` | LED-dot flames at the bottom of the chat (drawn on top of the embers): on/off, how far up the chat they reach, opacity |
| `chatSkullOpacity` | `0` – `1` | Skull brightness in `"skull"` mode |
| `chatFire`, `chatFireHeight`, `chatFireOpacity` | `true/false`, `0.1` – `1`, `0` – `1` | `"flames"` mode: on/off, how far up the chat they reach, opacity |
| `showLiveBadge` | `true` / `false` | Red **LIVE** pill in the header |
| `qrEffect` | `"drip"` / `"orbit"` / `"cyber"` / `"fire"` | QR card animation: lava drip / light ring / HUD + glitch / fire |
| `qrFont` | `"pixel"` / `"anton"` / `"orbitron"` / `"russo"` / `"bungee"` | Font of the "HELP US GROW" title |
| `fireEffect` | `true` / `false` | Fire particles around the QR card: flames in `"fire"`, floating embers in `"drip"` |
| `flareEverySeconds` | number (`15`) | How often the QR card flares (`0` = never) |
| `mascotFx` | `true` / `false` | Mascot animations + effects (3D spin-in, flip jumps, light sweep, glasses sparkle, cigarette smoke). `false` = plain still mascot. The sparkle/smoke positions are tuned for the bundled `logo3d.png`, so use `false` for your own mascot. To hide the mascot completely, set `"mascot": ""` |
| `chatBoxPosition`, `qrPosition` | `{ "x": …, "y": … }` | Where they land on first setup (1920×1080 canvas). You can drag them in OBS later |

**Colours:** `primary` is the main colour (orange). `gold` is used for the channel owner's chat messages and a QR ring. `accent` is only used by the `"orbit"` / `"cyber"` QR effects and the dock's ON button.

**Rules** (if you break one, the setup script tells you which line):
- Put all text in `"double quotes"`
- **No comma (,)** after the last item in a list
- `"id"` uses English letters/numbers only, no spaces

### 🧾 Prepare your QR
Take a screenshot of **"Your QR code"** in GPay / PhonePe / Paytm, then run:
```bash
python crop_qr.py "C:/Users/you/Downloads/gpay_qr.png" assets/qr_main.png
```
The tool cuts out just the QR, adds a white border and checks that it still scans (`Scan test: OK ✔`).

### 🔒 Keep your real QR off GitHub (optional)
Your UPI QR contains your UPI ID and name. If you push your copy of this project to GitHub, keep your QR settings private:
1. Copy `config.local.example.js` and name the copy **`config.local.js`**.
2. Put your `"qrCodes"` in it (same format as in `config.js`). Any key in `config.local.js` replaces the same key in `config.js`.

`config.local.js` and every `assets/qr_*.png` (except the sample `qr_example.png`) are in `.gitignore`, so they never get committed.

> 💡 Colour codes: https://htmlcolorcodes.com
> 💡 Remove a logo's background: https://www.remove.bg

After any change, refresh `preview.html` to check it.

---

## 🔌 Step 4: Turn on OBS WebSocket (one time only)

1. Open OBS → **Tools → WebSocket Server Settings**
2. Tick ✅ **Enable WebSocket server** (keep **Enable Authentication** ticked) → **Apply**
3. In the project folder, copy `local.config.example.js` and name the copy **`local.config.js`**
4. Back in OBS: **Show Connect Info** → click **Copy** next to **Server Password**
   (do this *after* step 3: copying a file replaces what's in your clipboard)
5. Open `local.config.js` and replace `PASTE_YOUR_OBS_WEBSOCKET_PASSWORD_HERE` with your password (**Ctrl + V**) → save

> 🛡️ If Windows Firewall asks whether OBS may use public and private networks, you can click **Cancel**: the overlay
> only talks to OBS on this same PC.

> 🔒 `local.config.js` never goes to GitHub (it's in `.gitignore`), so your password stays private.
> (If you skip this step, the script in Step 5 asks for the password and creates the file for you.)

---

## ⚡ Step 5: Add it to OBS (one click)

In OBS, **select the scene** you want the overlay in. Then run this in the terminal:

```bash
python setup_obs.py
```

It creates these sources in OBS:

| Source | What it is |
|---|---|
| `Studio • Chat Box` | Chat frame (`Studio Chat Frame`) + YouTube chat (`Studio YouTube Chat`). **Drag it around as one piece** |
| `Studio QR - <name>` | One card per QR in `config.js`. Only the first QR starts switched on; the rest start off |

For another scene: `python setup_obs.py --scene "Scene Name"`
After editing the config, **just run the script again**. It updates the existing sources instead of making duplicates.

---

## 🎛️ Step 6: Control panel (OBS dock)

1. OBS → **Docks → Custom Browser Docks…**
2. **Dock Name:** `Studio Control`
3. **URL:** copy the exact URL that `python setup_obs.py` prints at the end (Step 5). It looks like
   `file:///D:/OBS_PBHackz_Studio/overlays/control.html`, but with **your** folder path. A wrong path gives "File not found".
4. Click **Apply**. You can drag the dock anywhere in OBS.

The dock has:
- **QR buttons**: click the QR you want to show, or **QR OFF**
- **YouTube link box**: sets the chat (Step 7)
- A status label at the top that should say **CONNECTED** in green

---

## 📺 Step 7: Try it on YouTube (test stream)

### First time: connect OBS to YouTube
1. OBS → **Settings → Stream**
2. **Service:** YouTube - RTMPS → **Connect Account (recommended)** → pick your channel's Google account in the browser
   → **Continue** → OK
   *(or: YouTube Studio → Create → Go live → copy the stream key and paste it into OBS)*
3. OBS then adds its own **Chat** and **YouTube Live Control Panel** docks. You can close them (the **Docks** menu
   brings them back); if the floating Chat dock covers **Studio Control**, drag it away first.

### Every stream
1. Create a **new** broadcast. **For testing, set it to "Unlisted"** so nobody else sees it.
   - Easiest (account connected): OBS → **Manage Broadcast** → Title → **Privacy: Unlisted** →
     **No, it's not made for kids** → **Create broadcast**.
   - Or in YouTube Studio: **Create → Go live → Manage → Schedule stream**.
   > ⚠️ **Don't** mark it **"Made for kids"**. Live chat is disabled on those streams.
   > ⚠️ YouTube Studio's **Stream** tab reuses your *last* stream's title and privacy, which may be **Public**. For a test,
   > make a new Unlisted broadcast as above instead of streaming to that one.
2. Copy the stream link: YouTube Studio → **Create → Go live → Manage** → open the stream → **Share** (arrow icon) → copy.
   It looks like `https://youtube.com/live/AbCdEfGhIjK`
3. Paste it into the OBS **Studio Control** dock and press **SET CHAT** ✔
   - The full link or just the 11-character ID both work (`/live/…`, `watch?v=…` and `youtu.be/…` links too).
   - It **replaces** the previous stream's chat. Only the URL changes; the chat's look, size and position stay the same.
4. **Start Streaming**. Open your stream on your phone, type "hi" in the chat and check it appears in the overlay 🎉
5. Scan the on-screen QR with your phone camera. It should open a UPI app ✔

> 💡 You can set the chat before going live. A scheduled stream's link works too.

---

## 🔥 QR on / off: 3 ways

1. **Studio Control dock**: click a button (easiest; only one QR is on at a time)
2. **Eye icon 👁**: click the eye next to `Studio QR - <name>` in the Sources list
3. **Hotkey**: OBS → Settings → Hotkeys → search "Studio QR" → set keys for **Show / Hide** (e.g. F9 / F10)

Every time the QR turns on, its entrance animation plays: the card drops in from above, the neon title lights up, the mascot spins in 3D and lands with a shockwave, then the lava starts dripping 🌋
After that, every `flareEverySeconds` there's a flare (lava burst) and the mascot does a 3D flip jump.

---

## 🛠️ Manual setup (without Python)

This builds exactly what `setup_obs.py` builds.

> ⚠️ If you already ran `setup_obs.py`, these sources already exist. You don't need to do this, and OBS won't allow a second source with the same name.

**Before you start**
- **Use the source names shown here** (copy them from this page: `Studio • Chat Box` has a special dot). The Studio Control
  dock finds the sources by name.
- **Adding a source (OBS 33):** **Sources → +** opens the **Add Source** window → click the type (e.g. **Browser**) →
  **Add a new Browser**. OBS names it `Browser` and opens its settings: fill them in → **OK**, then right-click the source →
  **Rename** and type the right name. (Older OBS asks for the name first, under **Create new**: type it there.)
- In the examples the project folder is `D:\OBS_PBHackz_Studio`. Use your own path.
- To set a source's position/crop: right-click it → **Transform → Edit Transform…**

### What to change in the Browser source window
A new Browser source opens with OBS's defaults: URL `https://obsproject.com/browser-source`, Width 800, Height 600 and one line of Custom CSS.
Change only these fields and leave everything else (*Control audio via OBS*, *Use custom frame rate*, …) as it is:

| Field | `Studio Chat Frame` | `Studio YouTube Chat` | `Studio QR - <name>` |
|---|---|---|---|
| **Local file** | ✅ ticked | ☐ unticked | ☐ unticked (the `?id=` part only works as a URL) |
| **Local file / URL** | Browse → `overlays\chat-frame.html` | `about:blank` *(see Note 1 below)* | `file:///D:/OBS_PBHackz_Studio/overlays/qr.html?id=main` *(your path + the QR's `"id"`)* |
| **Width × Height** | **360 × 684** | **336 × 586** | **360 × 380** |
| **Custom CSS** | keep the default | replace with `overlays/chat.css` *(see Note 2 below)* | keep the default |
| **Shutdown source when not visible** | ☐ | ☐ | ✅ |
| **Refresh browser when scene becomes active** | ☐ | ☐ | ✅ *(replays the entrance animation every time it's turned on)* |
| **Position** (Edit Transform) | **0, 0** | **12, 86** | **1540, 700** |

**Note 1, the chat URL.** Start with `about:blank`. For each stream, the dock's **SET CHAT** puts the real chat URL in (Step 7).
That URL is YouTube's **popout chat**, a page with only the live chat: `https://www.youtube.com/live_chat?is_popout=1&v=VIDEO_ID`.
`VIDEO_ID` is a placeholder. Replace it with the 11-character ID from your stream link: for `https://youtube.com/live/AbCdEfGhIjK`
the URL is `https://www.youtube.com/live_chat?is_popout=1&v=AbCdEfGhIjK`. You only type this by hand if you're not using the dock.

**Note 2, pasting `chat.css` into Custom CSS.** YouTube chat normally has a white background and YouTube's own look.
`overlays/chat.css` restyles it to match the chat box (transparent background, message cards with an orange bar):
1. Open `overlays\chat.css` in VS Code, or right-click it in File Explorer → **Open with → Notepad**.
2. Click inside the file → **Ctrl + A** (select all) → **Ctrl + C** (copy).
3. In OBS, click the **`Studio • Chat Box`** scene in the **Scenes** panel (the chat source lives inside that scene, not in your main scene),
   then **double-click** `Studio YouTube Chat` in the Sources list, or right-click it → **Properties**.
4. Scroll down to the big text box called **Custom CSS**. It already has one line in it:
   ```css
   body { background-color: rgba(0, 0, 0, 0); margin: 0px auto; overflow: hidden; }
   ```
5. Click inside that box → **Ctrl + A** → **Delete**, so the box is empty.
6. **Ctrl + V** to paste the whole of `chat.css` → click **OK**.

> 💡 `setup_obs.py` does this for you (and adds your `config.js` colours). Do it by hand only for a manual setup,
> or after editing `chat.css` if you don't want to run the script again.

### Steps

**A. Chat box** (its own little scene, so it moves as one piece)
1. **Scenes → +** → name it `Studio • Chat Box`.
2. With that scene selected: **Sources → + → Browser** → fill in as in the table → **OK** → rename it `Studio Chat Frame`.
3. **Sources → + → Browser** → fill in as in the table → **OK** → rename it `Studio YouTube Chat`.
   It must be **above** `Studio Chat Frame` in the Sources list.

**B. Put the chat box in your main scene**

4. Select your main scene → **Sources → + → Scene → Add existing** → `Studio • Chat Box` → **OK**.
5. Edit Transform → Position **1540, 20** · Crop Right **1560** · Crop Bottom **396**.
   (For a 1920×1080 canvas: Crop Right = 1920 − 360, Crop Bottom = 1080 − 684. Without the crop, its box is as big as the whole screen.)

**C. QR cards** (one per QR in `config.js`)

6. **Sources → + → Browser** → fill in as in the table → **OK** → rename it `Studio QR - <name>`, using the QR's `"name"` from `config.js` (e.g. `Studio QR - Main`).
7. Repeat step 6 for every other QR (change the `?id=`). Leave only one of them visible (eye icon).

### Using it in more scenes
You don't need to build it again. In the other scene: **Sources → + → Scene → Add existing → `Studio • Chat Box`** (then do the crop from step 5),
and **Sources → + → Browser → Add existing → `Studio QR - …`**. Or run `python setup_obs.py --scene "Scene 2"`.

---

## ❓ Troubleshooting

| Message / problem | Fix |
|---|---|
| `websockets module is not installed` / `Pillow is not installed` | Activate the venv first (`.venv\Scripts\activate`), or do the install in Step 1 |
| `running scripts is disabled on this system` (PowerShell, on `activate`) | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once (press **Y** if it asks), then activate again (Step 1) |
| `Could not connect to OBS` | Is OBS open? Is the WebSocket server on (Step 4)? |
| `Wrong OBS password` | Copy-paste the password into `local.config.js` again |
| `Mistake in config.js (line ~12)` | Check the quotes and commas on that line |
| Chat box is empty | Did you press SET CHAT (Step 7)? Is the stream "Made for kids"? Right-click the chat source → **Refresh** |
| Chat box was white after reopening OBS | It still had the last (ended) stream's link. Paste the new stream's link in the dock and press **SET CHAT**. Get the newest `overlays/chat.css` (`git pull`, then `python setup_obs.py`): it hides that old-stream message |
| Can't find `Studio YouTube Chat` / `Studio Chat Frame` in Sources | They're inside the `Studio • Chat Box` scene. Click that scene in the **Scenes** panel first |
| Dock shows "Couldn't load that page! File not found" | The dock URL points to the wrong folder. Use the URL `setup_obs.py` prints at the end (Step 6) |
| Dock says "NO PASSWORD" | `local.config.js` hasn't been created yet (Step 4) |
| Logo doesn't show | Is the path in `config.js` right? Do the capital/small letters in the file name match? |
| Fonts look different | Needs internet (Google Fonts). Offline, the system's default font is used |
| Chat box animation lags | Set `"chatDotFlames": false` or `"chatEmbers": 0.5` in `config.js` |
| Changed the config but OBS looks the same | Right-click the source → **Properties → Refresh cache of current page**, or run `python setup_obs.py` again |
| QR doesn't scan | Crop it again with `crop_qr.py`. Don't scale the QR source down in OBS |

---

## 📁 Files

```
OBS_PBHackz_Studio/
├── config.js               ← ⭐ EDIT THIS (name, logo, colours, QR, animations)
├── local.config.example.js ← copy → local.config.js (OBS password)
├── config.local.example.js ← copy → config.local.js (private settings, e.g. your real QR codes)
├── setup_obs.py            ← one-click OBS setup
├── crop_qr.py              ← QR screenshot crop tool
├── requirements.txt        ← Python libraries (pip install -r requirements.txt)
├── preview.html            ← browser preview
├── qr-styles.html          ← compare all QR effects + fonts
├── docs/images/            ← README screenshots
├── assets/                 ← logos, QR images (put yours here; qr_example.png = sample)
└── overlays/
    ├── chat-frame.html     ← chat box frame (360×684)
    ├── qr.html             ← animated QR card (360×380), style set by "qrEffect" in config.js
    ├── control.html        ← OBS dock control panel
    ├── chat.css            ← YouTube chat skin (setup_obs.py puts it into the chat source)
    └── css/  js/           ← styles + scripts
```

---

## ❤️ Credits

Made by **PB HACKZ**. Clone it and customize it for your own channel.
If you use it, please drop a ⭐ star and give the channel a shout-out 🙌
