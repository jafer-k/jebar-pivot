/* =====================================================================
   ZONES_REF PLACEHOLDER SHEET
   ===================================================================== */
import { escapeHtml } from "../utils.js";
import { setSheetBodyClass } from "../ui.js";
import { MalariaDataSource } from "../data.js";

export function renderPlaceholderSheet(viewport) {
  viewport.innerHTML = `
    <div class="placeholder-banner">
      <h3><i data-lucide="layers" style="width:15px;height:15px;"></i> Zones_Ref (Placeholder Sheet)</h3>
      <p>Reserved for administrative reference tables (zone/woreda codes, population denominators, or SQLite / API sync metadata).</p>
      <p>Source: <strong>${escapeHtml(MalariaDataSource.getSource())}</strong> (${MalariaDataSource.getRows().length} rows).</p>
    </div>`;
  lucide.createIcons({ root: viewport });
  setSheetBodyClass("sht-chart");
}