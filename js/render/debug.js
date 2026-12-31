/* =====================================================================
   DEBUG SHEET — other-type / unknown-ownership facilities
   ===================================================================== */
import { $, escapeHtml } from "../utils.js";
import { setSheetBodyClass } from "../ui.js";
import { MalariaDataSource } from "../data.js";

function buildCompactDebugTable(title, badgeClass, rows) {
  const bodyRows = rows.length ?
    rows.map((r) => `
        <tr>
          <td>${escapeHtml(r.zone)}</td>
          <td>${escapeHtml(r.woreda)}</td>
          <td>${escapeHtml(r.facility)}</td>
          <td>${escapeHtml(r.type)}</td>
          <td>${escapeHtml(r.ownership)}</td>
        </tr>`).join("") :
    `<tr><td colspan="5" class="debug-empty">No matching records</td></tr>`;
  
  return `
    <div class="debug-card">
      <div class="debug-card-hdr ${badgeClass}">
        <span>${title}</span>
        <span class="debug-badge">${rows.length}</span>
      </div>
      <table class="debug-table">
        <thead><tr><th>zone</th><th>woreda</th><th>facility</th><th>type</th><th>ownership</th></tr></thead>
        <tbody>${bodyRows}</tbody>
      </table>
    </div>`;
}

export function renderDebugSheet(viewport) {
  const allRows = MalariaDataSource.getRows();
  
  const uniqueFacilityRows = [
    ...new Map(allRows.map((r) => [r.facility, r])).values(),
  ];
  
  const flaggedRows = uniqueFacilityRows.filter(
    (r) => r.type === "other" || r.ownership === "unknown"
  );
  
  viewport.innerHTML = `
    <div class="debug-sheet">
      ${buildCompactDebugTable("Other Type / Unknown Ownership", "warn", flaggedRows)}
    </div>`;
  
  const statusSummary = $("statusSummary");
  if (statusSummary) {
    statusSummary.innerHTML =
      `<span>Flagged: <strong>${flaggedRows.length}</strong></span>`;
  }
  setSheetBodyClass("sht-debug");
}