"""
QR crop tool — cuts just the QR out of a GPay / PhonePe / Paytm QR screenshot
and makes it ready for the overlay.

    python crop_qr.py "C:/Downloads/my_gpay_qr.png" assets/qr_myname.png

Needs: pip install -r requirements.txt  (inside .venv; pillow, plus opencv-python for the scan test)
"""
import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow is not installed. Activate the venv (.venv\\Scripts\\activate) and run:  pip install -r requirements.txt")


def find_qr_box(img):
    """Try OpenCV's QR detector first; fall back to the biggest dark square region."""
    try:
        import cv2, numpy as np
        arr = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)
        ok, pts = cv2.QRCodeDetector().detect(arr)
        if ok and pts is not None:
            xs, ys = pts[0][:, 0], pts[0][:, 1]
            return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())
    except ImportError:
        pass
    # fallback: bounding box of dark pixels in the middle band (skips headers/footers text poorly — check result!)
    g = img.convert("L").point(lambda v: 255 if v < 90 else 0)
    return g.getbbox()


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    img = Image.open(src).convert("RGB")
    box = find_qr_box(img)
    if not box:
        sys.exit("Could not find a QR code — is the QR clearly visible in the image?")
    q = img.crop(box)
    side = max(q.size)
    pad = int(side * 0.06)  # white "quiet zone" so phones can scan it
    out = Image.new("RGB", (side + 2 * pad, side + 2 * pad), "white")
    out.paste(q, (pad + (side - q.size[0]) // 2, pad + (side - q.size[1]) // 2))
    out = out.resize((640, 640), Image.LANCZOS)
    dst.parent.mkdir(parents=True, exist_ok=True)
    out.save(dst)
    print(f"Saved {dst}  — open it and check: only the QR, with a white border around it.")

    try:  # verify it still scans
        import cv2, numpy as np
        txt, _, _ = cv2.QRCodeDetector().detectAndDecode(cv2.cvtColor(np.array(out.resize((200, 200))), cv2.COLOR_RGB2BGR))
        print("Scan test (200px):", "OK ✔" if txt else "FAILED ✖ — try a better quality screenshot")
    except ImportError:
        print("(install opencv-python to also run the scan test)")


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
