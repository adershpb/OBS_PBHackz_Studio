// Applies config.js branding (colours, logos, text) to any overlay page.
// config.local.js (optional, gitignored) overrides keys of config.js.
(function () {
  const C = (window.STUDIO_CONFIG = window.STUDIO_CONFIG || {});
  if (window.STUDIO_CONFIG_LOCAL) Object.assign(C, window.STUDIO_CONFIG_LOCAL);
  const root = document.documentElement.style;
  const col = C.colors || {};
  if (col.primary) root.setProperty("--primary", col.primary);
  if (col.accent) root.setProperty("--accent", col.accent);
  if (col.gold) root.setProperty("--gold", col.gold);

  // assets in config are relative to the project root; pages live in /overlays
  window.studioAsset = (p) => (!p ? "" : /^(https?:|file:|data:|\/|[A-Za-z]:)/.test(p) ? p : "../" + p);

  document.querySelectorAll("[data-cfg-text]").forEach((el) => {
    const v = C[el.dataset.cfgText];
    if (v != null) el.textContent = v;
  });
  document.querySelectorAll("[data-cfg-src]").forEach((el) => {
    const v = C[el.dataset.cfgSrc];
    if (v) el.src = studioAsset(v); else el.remove();
  });
})();
