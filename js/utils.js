/* =====================================================================
   DOM & FORMAT HELPERS
   ===================================================================== */
export const $ = (id) => document.getElementById(id);

export const on = (el, event, handler, options) => {
  if (el && typeof el.addEventListener === "function") {
    el.addEventListener(event, handler, options);
  }
  return el;
};

export const escapeAttr = (v) =>
  String(v ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").trim();

export const escapeHtml = (v) =>
  String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const fmtInt = (n) => Number(n || 0).toLocaleString("en-US");

export const nextPaint = () =>
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));