/* =====================================================================
   PIVOT CONTROLS PANE — field list, areas, chips
   ===================================================================== */
import { $ } from "../utils.js";
import { pivotState } from "../state.js";
import { PIVOT_AREAS, FILTER_SELECT_IDS } from "../config.js";
import { populateFilterSelects } from "./selects.js";

export function renderPivotControls(filterText = "") {
  const fieldList = $("fieldList");
  if (!fieldList) return;
  
  const areaEls = {
    filters: $("area-filters"),
    columns: $("area-columns"),
    rows: $("area-rows"),
    values: $("area-values"),
    groups: $("area-groups")
  };
  Object.values(areaEls).forEach((el) => { if (el) el.innerHTML = ""; });
  
  const q = filterText.toLowerCase();
  fieldList.innerHTML = pivotState.fields
    .filter((f) => f.name.toLowerCase().includes(q))
    .map((f) => `
      <div class="field-item">
        <label class="field-item-left">
          <input type="checkbox" ${f.checked ? "checked" : ""} data-field-id="${f.id}" />
          <span>${f.name}</span>
        </label>
        <select class="field-item-move" data-move-field="${f.id}" aria-label="Move ${f.name} to area">
          ${PIVOT_AREAS.map((a) => `<option value="${a}" ${f.area === a ? "selected" : ""}>${a}</option>`).join("")}
        </select>
      </div>`).join("");
  
  pivotState.fields.forEach((f) => {
    if (!f.checked || !f.area || !areaEls[f.area]) return;
    
    if (f.area === "filters" && FILTER_SELECT_IDS[f.id]) {
      areaEls[f.area].innerHTML += `
        <div class="pivot-chip">
          <select id="${FILTER_SELECT_IDS[f.id]}" data-filter-select="${f.id}"></select>
          <button data-remove-field="${f.id}" title="Uncheck / Remove"><i data-lucide="x"></i></button>
        </div>`;
    } else {
      areaEls[f.area].innerHTML += `
        <div class="pivot-chip">
          <span>${f.name}</span>
          <button data-remove-field="${f.id}" title="Uncheck / Remove"><i data-lucide="x"></i></button>
        </div>`;
    }
  });
  
  populateFilterSelects();
  lucide.createIcons();
}