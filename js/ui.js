/* =====================================================================
   UI STATE HELPERS — loading overlay, spinner, sheet body class, theme
   ===================================================================== */
import { $, nextPaint } from "./utils.js";
import { SHEET_BODY_CLASSES } from "./config.js";
import { pivotState } from "./state.js";

const loadingOverlay = $("gridLoadingOverlay");
const loadingLabel = $("gridLoadingLabel");

export function setLoading(isLoading, message = "Loading data...") {
  if (loadingLabel) loadingLabel.textContent = message;
  if (loadingOverlay) loadingOverlay.classList.toggle("open", !!isLoading);
}

let __renderBusy = false;

export async function withSpinner(fn, message = "Updating pivot…") {
  if (__renderBusy) return;
  __renderBusy = true;
  const start = performance.now();
  setLoading(true, message);
  await nextPaint();
  try {
    fn();
  } finally {
    const elapsed = performance.now() - start;
    const minVisible = 120;
    if (elapsed < minVisible) {
      await new Promise((r) => setTimeout(r, minVisible - elapsed));
    }
    setLoading(false);
    __renderBusy = false;
  }
}

export function setSheetBodyClass(cls) {
  const body = document.body;
  if (!body) return;
  body.classList.remove(...SHEET_BODY_CLASSES);
  body.classList.add(cls);
}

export function applyTheme(theme) {
  pivotState.theme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  const icon = $("themeIcon");
  if (icon) {
    icon.setAttribute("data-lucide", theme === "dark" ? "sun" : "moon");
    lucide.createIcons();
  }
}