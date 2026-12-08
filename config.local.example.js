// Copy this file to "config.local.js" for settings you don't want on GitHub (e.g. your real UPI QR codes).
// config.local.js is in .gitignore. Any key here replaces the same key in config.js.
// Same rules as config.js: "double quotes", comments only on lines starting with //, no comma after the last item.
window.STUDIO_CONFIG_LOCAL = {
  "qrCodes": [
    { "id": "main", "name": "Main", "image": "assets/qr_main.png" }
  ]
};
