/* =====================================================================
   RENDER ORCHESTRATOR
   ===================================================================== */
import { $ } from "./utils.js";
import { renderActiveSheet } from "./render/sheet.js";
import { renderPivotControls } from "./render/controls.js";

export function renderAll() {
  renderActiveSheet();
  const fieldSearch = $("fieldSearch");
  renderPivotControls(fieldSearch ? fieldSearch.value : "");
}