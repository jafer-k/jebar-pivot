/* =====================================================================
   ACTIVE SHEET DISPATCHER
   ===================================================================== */
import { $ } from "../utils.js";
import { pivotState } from "../state.js";
import { getActivePivotConfig } from "../queries.js";
import { renderPivotSheet } from "./pivot-sheet.js";
import { renderDataTableSheet } from "./table-sheet.js";
import { renderPlaceholderSheet } from "./placeholder.js";
import { renderDebugSheet } from "./debug.js";
import { populateFilterSelects, updateSelectionUI } from "./selects.js";

export function renderActiveSheet() {
  const config = getActivePivotConfig();
  const viewportEl = $("gridViewport");
  const contextTab = $("contextTab");
  if (!viewportEl) return;
  
  if (pivotState.activeSheet === "Malaria_Pivot") {
    if (contextTab) contextTab.textContent = "PivotTable Analyze";
    renderPivotSheet(viewportEl, config);
  } else if (pivotState.activeSheet === "Facility_Data") {
    if (contextTab) contextTab.textContent = "Table Design";
    renderDataTableSheet(viewportEl, config);
  } else if (pivotState.activeSheet === "Zones_Ref") {
    if (contextTab) contextTab.textContent = "Sheet Options";
    renderPlaceholderSheet(viewportEl);
  } else {
    if (contextTab) contextTab.textContent = "Data Audit";
    renderDebugSheet(viewportEl);
  }
  
  populateFilterSelects(config.activeFilters);
  updateSelectionUI();
}