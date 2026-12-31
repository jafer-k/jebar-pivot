/* =====================================================================
   PIVOT HEADER POPUP MENU
   ===================================================================== */
import { $, on } from "./utils.js";
import { pivotState } from "./state.js";
import { getActivePivotConfig, getFilteredRows, collectExpandableKeyPaths } from "./queries.js";
import { withSpinner } from "./ui.js";
import { renderActiveSheet } from "./render/sheet.js";
import { renderAll } from "./render-all.js";

const pivotMenu = $("pivotHeaderMenu");

function syncPivotMenuState() {
  if (!pivotMenu) return;
  pivotMenu.querySelectorAll("[data-pivot-action]").forEach((btn) => {
    const act = btn.dataset.pivotAction;
    btn.classList.toggle("active",
      (act === "sort-asc" && pivotState.sortDir === "asc") ||
      (act === "sort-desc" && pivotState.sortDir === "desc"));
  });
  const ascChk = pivotMenu.querySelector('[data-check="asc"]');
  const descChk = pivotMenu.querySelector('[data-check="desc"]');
  if (ascChk) ascChk.textContent = pivotState.sortDir === "asc" ? "✓" : "";
  if (descChk) descChk.textContent = pivotState.sortDir === "desc" ? "✓" : "";
}

export function openPivotMenu(anchorEl) {
  if (!pivotMenu || !anchorEl) return;
  syncPivotMenuState();
  const rect = anchorEl.getBoundingClientRect();
  pivotState.menuOpen = true;
  pivotMenu.classList.add("open");
  
  const menuRect = pivotMenu.getBoundingClientRect();
  const pad = 8;
  let left = rect.left;
  if (left + menuRect.width > window.innerWidth - pad) {
    left = Math.max(pad, window.innerWidth - menuRect.width - pad);
  }
  let top = rect.bottom + 4;
  if (top + menuRect.height > window.innerHeight - pad) {
    top = Math.max(pad, rect.top - menuRect.height - 4);
  }
  pivotMenu.style.left = `${left}px`;
  pivotMenu.style.top = `${top}px`;
  renderActiveSheet();
}

export function closePivotMenu(skipRender = false) {
  if (!pivotMenu || !pivotState.menuOpen) return;
  pivotState.menuOpen = false;
  pivotMenu.classList.remove("open");
  if (!skipRender) renderActiveSheet();
}

on(pivotMenu, "click", (e) => {
  const btn = e.target.closest("[data-pivot-action]");
  if (!btn) return;
  const action = btn.dataset.pivotAction;
  const config = getActivePivotConfig();
  const filtered = getFilteredRows(config.activeFilters);
  
  if (action === "sort-asc") {
    pivotState.sortDir = "asc";
  } else if (action === "sort-desc") {
    pivotState.sortDir = "desc";
  } else if (action === "expand-all") {
    const keys = collectExpandableKeyPaths(filtered, config.rowDims);
    keys.forEach((k) => { pivotState.expanded[k] = true; });
  } else if (action === "collapse-all") {
    const keys = collectExpandableKeyPaths(filtered, config.rowDims);
    pivotState.expanded = {};
    keys.forEach((k) => { pivotState.expanded[k] = false; });
  }
  
  pivotState.menuOpen = false;
  if (pivotMenu) pivotMenu.classList.remove("open");
  withSpinner(() => renderAll(), "Updating pivot…");
});

document.addEventListener("click", (e) => {
  if (!pivotState.menuOpen) return;
  if (e.target.closest("#pivotHeaderMenu") || e.target.closest("[data-open-pivot-menu]")) return;
  closePivotMenu();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePivotMenu();
});