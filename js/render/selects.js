/* =====================================================================
   FILTER SELECT POPULATION + SELECTION UI SYNC
   ===================================================================== */
import { $, escapeAttr, escapeHtml } from "../utils.js";
import { pivotState } from "../state.js";
import { getActivePivotConfig, getFilterOptions, clampFiltersToRows } from "../queries.js";

export function populateFilterSelects(activeFilters = getActivePivotConfig().activeFilters) {
  const opts = getFilterOptions();
  clampFiltersToRows();
  
  const fill = (id, values, current, enabled = true, fieldLabel = "") => {
    const el = $(id);
    if (!el) return;
    const allLabel = fieldLabel ? `All (${fieldLabel})` : "All";
    el.innerHTML = values
      .map((v) => `<option value="${escapeAttr(v)}" ${v === current ? "selected" : ""}>${v === "ALL" ? escapeHtml(allLabel) : escapeHtml(v)}</option>`)
      .join("");
    el.disabled = !enabled;
  };
  
  fill("paneFilterPeriod", opts.periods, pivotState.filters.period, activeFilters.period, "Period");
  fill("paneFilterOwnership", opts.ownerships, pivotState.filters.ownership, activeFilters.ownership, "Ownership");
  fill("paneFilterType", opts.types, pivotState.filters.type, activeFilters.type, "Type");
}

export function updateSelectionUI() {
  document.querySelectorAll("thead th.col-hdr").forEach((th) => {
    th.classList.toggle("selected", th.dataset.col === pivotState.activeCell.col);
  });
  const ref = $("activeCellRef");
  if (ref) ref.textContent = `${pivotState.activeCell.col}${pivotState.activeCell.row}`;
  const input = $("formulaInput");
  if (input) input.value = pivotState.activeCell.val;
}