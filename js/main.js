/* =====================================================================
   ENTRY POINT — event wiring & bootstrap
   ===================================================================== */
import { $, on, nextPaint } from "./utils.js";
import { pivotState, getField } from "./state.js";
import { DEFAULT_FIELDS } from "./config.js";
import { MalariaDataSource } from "./data.js";
import { clampFiltersToRows, getFilteredRows } from "./queries.js";
import { setLoading, withSpinner, applyTheme } from "./ui.js";
import { renderActiveSheet } from "./render/sheet.js";
import { renderPivotControls } from "./render/controls.js";
import { renderAll } from "./render-all.js";
import { openPivotMenu, closePivotMenu } from "./menu.js";
import { exportWorkbook } from "./export.js";


/* Expose for debugging / external API */
window.MalariaDataSource = MalariaDataSource;
window.pivotState = pivotState;

lucide.createIcons();

/* ---- Theme toggle ---- */
on($("btnThemeToggle"), "click", () => {
  applyTheme(pivotState.theme === "light" ? "dark" : "light");
});

on($("btnExport"), "click", exportWorkbook);

/* ---- Grid viewport events ---- */
const viewport = $("gridViewport");

on(viewport, "scroll", () => {
  if (pivotState.menuOpen) {
    closePivotMenu(true);
    viewport.querySelectorAll(".filter-arrow-box.active").forEach((el) => el.classList.remove("active"));
  }
}, { passive: true });

/* Pager click */
on(viewport, "click", (e) => {
  const pagerBtn = e.target.closest("[data-page]");
  if (!pagerBtn) return;
  if (pivotState.activeSheet !== "Facility_Data") return;
  e.preventDefault();
  
  const allRows = getFilteredRows();
  const pageCount = Math.max(1, Math.ceil(allRows.length / pivotState.pageSize));
  const step = pagerBtn.dataset.page;
  if (step === "first") pivotState.pageIndex = 0;
  else if (step === "prev") pivotState.pageIndex = Math.max(0, pivotState.pageIndex - 1);
  else if (step === "next") pivotState.pageIndex = Math.min(pageCount - 1, pivotState.pageIndex + 1);
  else if (step === "last") pivotState.pageIndex = pageCount - 1;
  
  if (viewport) viewport.scrollTop = 0;
  withSpinner(() => renderActiveSheet(), "Loading page…");
});

/* Cell click, node toggle, menu trigger */
on(viewport, "click", (e) => {
  if (e.target.closest("select")) return;
  
  const menuTrigger = e.target.closest("[data-open-pivot-menu]");
  if (menuTrigger) {
    e.stopPropagation();
    if (pivotState.menuOpen) closePivotMenu();
    else openPivotMenu(menuTrigger);
    return;
  }
  
  const nodeBtn = e.target.closest("[data-toggle-node]");
  if (nodeBtn) {
    const keyPath = nodeBtn.dataset.toggleNode;
    const current = pivotState.expanded[keyPath] !== undefined ? pivotState.expanded[keyPath] : true;
    pivotState.expanded[keyPath] = !current;
    renderActiveSheet();
    return;
  }
  
  const td = e.target.closest("td");
  if (td) {
    pivotState.activeCell = { row: Number(td.dataset.row), col: td.dataset.col, val: td.dataset.val || "" };
    renderActiveSheet();
  }
});

/* ---- Data source loader ---- */
const sourceSelect = $("dataSourceSelect");
const sourceEndpoint = $("dataSourceEndpoint");
const sourceStatus = $("sourceStatus");
const sourcePill = $("sourcePill");

async function applyDataSourceLoad() {
  if (!sourceSelect) return;
  const val = sourceSelect.value;
  if (sourceEndpoint) sourceEndpoint.style.display = val === "API" ? "block" : "none";
  if (sourcePill) sourcePill.textContent = val;
  setLoading(true, `Loading ${val} data...`);
  try {
    const endpoint = sourceEndpoint ? sourceEndpoint.value.trim() : "";
    const res = await MalariaDataSource.load(val, endpoint);
    clampFiltersToRows();
    pivotState.pageIndex = 0;
    if (sourceStatus) sourceStatus.textContent = res.message;
    renderAll();
    await nextPaint();
  } finally {
    setLoading(false);
  }
}

on(sourceSelect, "change", applyDataSourceLoad);

/* ---- Filter select change ---- */
on($("pivotPane"), "change", (e) => {
  const sel = e.target.closest("[data-filter-select]");
  if (!sel) return;
  pivotState.filters[sel.dataset.filterSelect] = sel.value;
  pivotState.pageIndex = 0;
  withSpinner(() => renderActiveSheet(), "Applying filter…");
});

/* ---- Reset ---- */
const resetAll = () => {
  closePivotMenu(true);
  pivotState.filters = { period: "ALL", ownership: "ALL", type: "ALL" };
  pivotState.sortDir = "asc";
  pivotState.fields = DEFAULT_FIELDS();
  pivotState.expanded = {};
  pivotState.pageIndex = 0;
  withSpinner(() => renderAll(), "Resetting…");
};
on($("btnResetFilters"), "click", resetAll);
on($("btnResetTop"), "click", resetAll);

/* ---- Pivot pane drawer ---- */
const pivotPane = $("pivotPane");
const pivotBackdrop = $("pivotBackdrop");
const setDrawer = (open) => {
  closePivotMenu();
  if (pivotPane) pivotPane.classList.toggle("open", open);
  if (pivotBackdrop) pivotBackdrop.classList.toggle("open", open);
};

on($("btnPivotFab"), "click", () => setDrawer(true));
on($("btnOpenPivotPill"), "click", () => setDrawer(true));
on($("btnTogglePivotTop"), "click", () => {
  const isOpen = pivotPane && pivotPane.classList.contains("open");
  setDrawer(!isOpen);
});
on($("btnClosePivot"), "click", () => setDrawer(false));
on(pivotBackdrop, "click", () => setDrawer(false));
on($("btnUpdatePivot"), "click", async () => {
  if (sourceSelect && sourceSelect.value === "API" && sourceEndpoint && sourceEndpoint.value.trim()) {
    await applyDataSourceLoad();
  }
  setDrawer(false);
});

/* ---- Field list changes ---- */
on($("fieldList"), "change", (e) => {
  const moveSel = e.target.closest("[data-move-field]");
  if (moveSel) {
    const f = getField(moveSel.dataset.moveField);
    if (f) {
      f.area = moveSel.value;
      f.checked = true;
      withSpinner(() => renderAll(), "Updating fields…");
    }
    return;
  }
  if (e.target.matches("[data-field-id]")) {
    const f = getField(e.target.dataset.fieldId);
    if (f) {
      f.checked = e.target.checked;
      if (f.checked && !f.area) f.area = f.defaultArea;
      withSpinner(() => renderAll(), "Updating fields…");
    }
  }
});

/* ---- Field remove (chips) ---- */
on($("pivotPane"), "click", (e) => {
  const rem = e.target.closest("[data-remove-field]");
  if (rem) {
    const f = getField(rem.dataset.removeField);
    if (f) {
      f.checked = false;
      withSpinner(() => renderAll(), "Removing field…");
    }
  }
});

/* ---- Field search ---- */
on($("fieldSearch"), "input", (e) => renderPivotControls(e.target.value));

/* ---- Sheet tabs ---- */
on($("sheetTabs"), "click", (e) => {
  const tab = e.target.closest(".sheet-tab");
  if (tab) {
    closePivotMenu();
    document.querySelectorAll(".sheet-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    pivotState.activeSheet = tab.dataset.sheet;
    withSpinner(() => renderActiveSheet(), "Loading sheet…");
  }
});

/* ---- Bootstrap ---- */
clampFiltersToRows();

if (sourceSelect) {
  const hasServer = Array.from(sourceSelect.options).some((o) => o.value === "SERVER");
  if (hasServer) sourceSelect.value = "SERVER";
  applyDataSourceLoad();
} else {
  renderAll();
}
