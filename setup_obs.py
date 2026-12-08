"""
OBS PB HACKZ Studio — one-click OBS setup.

    python setup_obs.py                 # adds everything to the scene that is LIVE in OBS now
    python setup_obs.py --scene "Game"  # adds to a specific scene

What it creates (safe to run again — it updates instead of duplicating):
    Studio • Chat Box          a small scene holding the chat frame + YouTube chat
      ├─ Studio Chat Frame     overlays/chat-frame.html
      └─ Studio YouTube Chat   YouTube popout chat with the chat.css skin
    Studio QR - <name>         one QR card per entry in config.js "qrCodes"

Needs: Python 3.9+, `pip install -r requirements.txt` (inside .venv), OBS 28+ with WebSocket server enabled.
"""
import argparse, asyncio, base64, getpass, hashlib, json, os, re, sys
from pathlib import Path

try:
    import websockets
except ImportError:
    sys.exit("websockets module is not installed. Activate the venv (.venv\\Scripts\\activate) and run:  pip install -r requirements.txt")

ROOT = Path(__file__).resolve().parent
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
CHAT_BOX = "Studio • Chat Box"
FRAME = "Studio Chat Frame"
CHAT = "Studio YouTube Chat"
QR_NAME = lambda q: "Studio QR - " + (q.get("name") or q["id"])  # must match overlays/control.html

FRAME_W, FRAME_H = 360, 684
CHAT_X, CHAT_Y, CHAT_W, CHAT_H = 12, 86, 336, 586
QR_W, QR_H = 360, 380
TRANSPARENT_CSS = "body { background-color: rgba(0, 0, 0, 0); margin: 0px auto; overflow: hidden; }"


def read_js_object(path: Path, var: str) -> dict:
    """Read `window.<var> = { ...json... };` from a .js file (full-line // comments allowed)."""
    text = path.read_text(encoding="utf-8")
    lines = [l for l in text.splitlines() if not l.strip().startswith("//")]
    body = "\n".join(lines)
    m = re.search(r"window\." + var + r"\s*=\s*(\{.*\})\s*;?\s*$", body, re.S)
    if not m:
        sys.exit(f"{path.name}: could not find 'window.{var} = {{ ... }}'")
    try:
        return json.loads(m.group(1))
    except json.JSONDecodeError as e:
        bad = m.group(1).splitlines()[e.lineno - 1] if e.lineno - 1 < len(m.group(1).splitlines()) else ""
        sys.exit(f"Mistake in {path.name} (line ~{e.lineno}): {e.msg}\n   -> {bad.strip()}\n"
                 "   Check: is all text in double quotes \"\"? Is there a comma after the last item?")


def file_url(p: Path) -> str:
    return "file:///" + str(p).replace("\\", "/")


class OBS:
    def __init__(self, ws):
        self.ws, self.n = ws, 0

    async def call(self, rtype, data=None):
        self.n += 1
        rid = f"s{self.n}"
        await self.ws.send(json.dumps({"op": 6, "d": {"requestType": rtype, "requestId": rid, "requestData": data or {}}}))
        while True:
            m = json.loads(await self.ws.recv())
            if m["op"] == 7 and m["d"]["requestId"] == rid:
                st = m["d"]["requestStatus"]
                if not st["result"]:
                    raise RuntimeError(f"{rtype}: {st.get('comment', st['code'])}")
                return m["d"].get("responseData", {})


def b64sha(s: str) -> str:
    return base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()


async def connect(local):
    url = f"ws://{local.get('obsHost', '127.0.0.1')}:{local.get('obsPort', 4455)}"
    try:
        ws = await websockets.connect(url, max_size=None)
    except OSError:
        sys.exit("Could not connect to OBS.\n  1) Is OBS open?\n  2) OBS -> Tools -> WebSocket Server Settings -> tick 'Enable WebSocket server'")
    hello = json.loads(await ws.recv())["d"]
    ident = {"rpcVersion": 1, "eventSubscriptions": 0}
    if "authentication" in hello:
        a = hello["authentication"]
        ident["authentication"] = b64sha(b64sha(local.get("obsPassword", "") + a["salt"]) + a["challenge"])
    await ws.send(json.dumps({"op": 1, "d": ident}))
    try:
        reply = json.loads(await ws.recv())
    except websockets.ConnectionClosed:
        sys.exit("Wrong OBS password. Check obsPassword in local.config.js.")
    if reply["op"] != 2:
        sys.exit("OBS login failed.")
    return ws


def load_local():
    p = ROOT / "local.config.js"
    if p.exists():
        return read_js_object(p, "STUDIO_LOCAL")
    print("local.config.js not found. OBS -> Tools -> WebSocket Server Settings -> Show Connect Info -> Server Password")
    pw = getpass.getpass("Paste your OBS WebSocket password (it won't show on screen): ").strip()
    local = {"obsHost": "127.0.0.1", "obsPort": 4455, "obsPassword": pw}
    p.write_text("// Your private OBS WebSocket settings (NOT committed to git)\nwindow.STUDIO_LOCAL = "
                 + json.dumps(local, indent=2) + ";\n", encoding="utf-8")
    print("  -> saved local.config.js")
    return local


async def main():
    ap = argparse.ArgumentParser(description="Add the Studio overlay to OBS")
    ap.add_argument("--scene", help="scene name (default: the scene currently live in OBS)")
    args = ap.parse_args()

    cfg = read_js_object(ROOT / "config.js", "STUDIO_CONFIG")
    if (ROOT / "config.local.js").exists():                 # private overrides (gitignored)
        cfg.update(read_js_object(ROOT / "config.local.js", "STUDIO_CONFIG_LOCAL"))
    local = load_local()
    qrs = cfg.get("qrCodes") or []
    ids = [q.get("id", "") for q in qrs]
    for q in qrs:
        if not re.fullmatch(r"[A-Za-z0-9_-]+", q.get("id", "")):
            sys.exit(f'config.js: qr id "{q.get("id")}" — use English letters/numbers only, no spaces')
        if not (ROOT / q["image"]).exists():
            sys.exit(f'config.js: QR image not found -> {q["image"]}')
    if len(set(ids)) != len(ids):
        sys.exit("config.js: two QR codes have the same id")

    colors = cfg.get("colors", {})
    chat_css = (ROOT / "overlays" / "chat.css").read_text(encoding="utf-8")
    chat_css += "\n:root { --pb-primary: %s; --pb-accent: %s; --pb-gold: %s; }\n" % (
        colors.get("primary", "#ff9a00"), colors.get("accent", "#00ff9c"), colors.get("gold", "#ffd04d"))

    ws = await connect(local)
    async with ws:
        obs = OBS(ws)
        scene = args.scene or (await obs.call("GetCurrentProgramScene"))["currentProgramSceneName"]
        scenes = {s["sceneName"] for s in (await obs.call("GetSceneList"))["scenes"]}
        if scene not in scenes:
            sys.exit(f'Scene "{scene}" not found in OBS. Available: {", ".join(sorted(scenes))}')
        inputs = {i["inputName"] for i in (await obs.call("GetInputList"))["inputs"]}
        print(f'Scene: "{scene}"')

        async def item_id(in_scene, source):
            try:
                return (await obs.call("GetSceneItemId", {"sceneName": in_scene, "sourceName": source}))["sceneItemId"]
            except RuntimeError:
                return (await obs.call("CreateSceneItem", {"sceneName": in_scene, "sourceName": source}))["sceneItemId"]

        async def ensure_input(in_scene, name, kind, settings, new_only=None):
            if name in inputs:
                await obs.call("SetInputSettings", {"inputName": name, "inputSettings": settings})
                if kind == "browser_source":  # same settings -> OBS keeps the old page; reload so config.js changes show
                    try:
                        await obs.call("PressInputPropertiesButton", {"inputName": name, "propertyName": "refreshnocache"})
                    except RuntimeError:
                        pass
                sid = await item_id(in_scene, name)
                print("  updated", name)
            else:
                s = dict(settings, **(new_only or {}))
                sid = (await obs.call("CreateInput", {"sceneName": in_scene, "inputName": name, "inputKind": kind,
                                                      "inputSettings": s}))["sceneItemId"]
                inputs.add(name)
                print("  created", name)
            return sid

        async def place(in_scene, sid, x, y, **extra):
            t = {"positionX": float(x), "positionY": float(y), "scaleX": 1.0, "scaleY": 1.0, "rotation": 0.0}
            t.update(extra)
            await obs.call("SetSceneItemTransform", {"sceneName": in_scene, "sceneItemId": sid, "sceneItemTransform": t})

        async def bring_to_top(in_scene, sid):
            items = (await obs.call("GetSceneItemList", {"sceneName": in_scene}))["sceneItems"]
            await obs.call("SetSceneItemIndex", {"sceneName": in_scene, "sceneItemId": sid, "sceneItemIndex": len(items) - 1})

        # ---------- chat box (its own small scene, so it can be dragged as one piece) ----------
        if CHAT_BOX not in scenes:
            await obs.call("CreateScene", {"sceneName": CHAT_BOX})
            print("  created scene", CHAT_BOX)
        sid = await ensure_input(CHAT_BOX, FRAME, "browser_source", {
            "is_local_file": True, "local_file": str(ROOT / "overlays" / "chat-frame.html").replace("\\", "/"),
            "width": FRAME_W, "height": FRAME_H, "fps": 30, "css": TRANSPARENT_CSS,
            "shutdown": False, "restart_when_active": False})
        await place(CHAT_BOX, sid, 0, 0)
        sid = await ensure_input(CHAT_BOX, CHAT, "browser_source", {
            "is_local_file": False, "width": CHAT_W, "height": CHAT_H, "fps": 30, "css": chat_css,
            "shutdown": False, "restart_when_active": False}, new_only={"url": "about:blank"})
        await place(CHAT_BOX, sid, CHAT_X, CHAT_Y)
        await bring_to_top(CHAT_BOX, sid)

        canvas = await obs.call("GetVideoSettings")
        cw, ch = canvas["baseWidth"], canvas["baseHeight"]
        box_new = CHAT_BOX not in [i["sourceName"] for i in (await obs.call("GetSceneItemList", {"sceneName": scene}))["sceneItems"]]
        sid = await item_id(scene, CHAT_BOX)
        if box_new:  # first time only — keep the user's own position on re-runs
            p = cfg.get("chatBoxPosition", {"x": cw - FRAME_W - 20, "y": 20})
            await place(scene, sid, p["x"], p["y"], cropRight=max(0, cw - FRAME_W), cropBottom=max(0, ch - FRAME_H),
                        cropLeft=0, cropTop=0)
        await bring_to_top(scene, sid)

        # ---------- QR cards ----------
        qp = cfg.get("qrPosition", {"x": cw - QR_W - 20, "y": ch - QR_H})
        page = ROOT / "overlays" / "qr.html"
        for n, q in enumerate(qrs):
            name = QR_NAME(q)
            existed = name in inputs
            sid = await ensure_input(scene, name, "browser_source", {
                "is_local_file": False, "url": f"{file_url(page)}?id={q['id']}",
                "width": QR_W, "height": QR_H, "fps": 30, "css": TRANSPARENT_CSS,
                # reload when shown -> the entrance animation plays every time you turn it ON
                "shutdown": True, "restart_when_active": True})
            if not existed:
                await place(scene, sid, qp["x"], qp["y"])
                await obs.call("SetSceneItemEnabled", {"sceneName": scene, "sceneItemId": sid, "sceneItemEnabled": n == 0})
            await bring_to_top(scene, sid)

        print("\nDone ✔  Check OBS. QR on/off: the source's eye icon, or the Studio Control dock.")
        print("\nStudio Control dock URL (OBS -> Docks -> Custom Browser Docks...):")
        print("   " + file_url(ROOT / "overlays" / "control.html"))


if __name__ == "__main__":
    asyncio.run(main())
