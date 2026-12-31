/* =====================================================================
   FACILITY DATA TABLE SHEET — PAGINATED
   ===================================================================== */
import { $, escapeHtml, fmtInt } from "../utils.js";
import { pivotState } from "../state.js";
import { TABLE_MIN_ROWS } from "../config.js";
import { getFilteredRows } from "../queries.js";
import { setSheetBodyClass } from "../ui.js";
import { cellHtml, makeRowHtml } from "./cells.js";

export function renderDataTableSheet(viewport, config) {
  const allRows = getFilteredRows(config.activeFilters);

  let totalTested = 0, totalPositive = 0;
  for (const row of allRows) {
    totalTested += row.tested;
    totalPositive += row.positive;
  }

  const pageSize = Math.max(1, pivotState.pageSize);
  const pageCount = Math.max(1, Math.ceil(allRows.length / pageSize));
  if (pivotState.pageIndex >= pageCount) pivotState.pageIndex = 0;
  if (pivotState.pageIndex < 0) pivotState.pageIndex = 0;

  const startIdx = pivotState.pageIndex * pageSize;
  const endIdx = Math.min(allRows.length, startIdx + pageSize);
  const pageRows = allRows.slice(startIdx, endIdx);

  let pageTested = 0, pagePositive = 0;
  for (const row of pageRows) {
    pageTested += row.tested;
    pagePositive += row.positive;
  }

  let tbodyHtml = "", r = 1;

  tbodyHtml += makeRowHtml(
    cellHtml("A", r, "zone", "tbl-hdr-cell col-zone", "zone") +
    cellHtml("B", r, "woreda", "tbl-hdr-cell col-woreda", "woreda") +
    cellHtml("C", r, "facility", "tbl-hdr-cell col-facility", "facility") +
    cellHtml("D", r, "type", "tbl-hdr-cell col-type", "type") +
    cellHtml("E", r, "ownership", "tbl-hdr-cell col-ownership", "ownership") +
    cellHtml("F", r, "period", "tbl-hdr-cell col-period", "period") +
    cellHtml("G", r, "tested", "tbl-hdr-cell num", "tested") +
    cellHtml("H", r, "positive", "tbl-hdr-cell num", "positive"),
    r++
  );

  pageRows.forEach((row, idx) => {
    const cls = idx % 2 === 1 ? "tbl-band-cell" : "tbl-plain-cell";
    tbodyHtml += makeRowHtml(
      cellHtml("A", r, escapeHtml(row.zone), cls, row.zone) +
      cellHtml("B", r, escapeHtml(row.woreda), cls, row.woreda) +
      cellHtml("C", r, escapeHtml(row.facility), cls, row.facility) +
      cellHtml("D", r, escapeHtml(row.type), cls, row.type) +
      cellHtml("E", r, escapeHtml(row.ownership), cls, row.ownership) +
      cellHtml("F", r, escapeHtml(row.period), cls, row.period) +
      cellHtml("G", r, fmtInt(row.tested), `${cls} num`, row.tested) +
      cellHtml("H", r, fmtInt(row.positive), `${cls} num`, row.positive),
      r++
    );
  });

  if (pageCount > 1) {
    tbodyHtml += makeRowHtml(
      cellHtml("A", r, "Page Total", "tbl-subtotal-cell", "Page Total") +
      cellHtml("B", r, `${fmtInt(pageRows.length)} rows`, "tbl-subtotal-cell", `${fmtInt(pageRows.length)} rows`) +
      cellHtml("C", r, "", "tbl-subtotal-cell") + cellHtml("D", r, "", "tbl-subtotal-cell") +
      cellHtml("E", r, "", "tbl-subtotal-cell") + cellHtml("F", r, "", "tbl-subtotal-cell") +
      cellHtml("G", r, fmtInt(pageTested), "tbl-subtotal-cell num", pageTested) +
      cellHtml("H", r, fmtInt(pagePositive), "tbl-subtotal-cell num", pagePositive),
      r++
    );
  }

  tbodyHtml += makeRowHtml(
    cellHtml("A", r, "Grand Total", "tbl-total-cell", "Grand Total") +
    cellHtml("B", r, `${fmtInt(allRows.length)} rows`, "tbl-total-cell", `${fmtInt(allRows.length)} rows`) +
    cellHtml("C", r, "", "tbl-total-cell") + cellHtml("D", r, "", "tbl-total-cell") +
    cellHtml("E", r, "", "tbl-total-cell") + cellHtml("F", r, "", "tbl-total-cell") +
    cellHtml("G", r, fmtInt(totalTested), "tbl-total-cell num", totalTested) +
    cellHtml("H", r, fmtInt(totalPositive), "tbl-total-cell num", totalPositive),
    r++
  );

  while (r <= TABLE_MIN_ROWS) {
    tbodyHtml += makeRowHtml(
      cellHtml("A", r, "") + cellHtml("B", r, "") + cellHtml("C", r, "") + cellHtml("D", r, "") +
      cellHtml("E", r, "") + cellHtml("F", r, "") + cellHtml("G", r, "") + cellHtml("H", r, ""),
      r++
    );
  }

  const showPager = pageCount > 1;
  const pagerHtml = showPager ? `
  <div class="pager" role="navigation" aria-label="Data table pagination">
    <button type="button" data-page="first" aria-label="First page" ${pivotState.pageIndex === 0 ? "disabled" : ""}>
      <i data-lucide="chevrons-left"></i><span>First</span>
    </button>
    <button type="button" data-page="prev" aria-label="Previous page" ${pivotState.pageIndex === 0 ? "disabled" : ""}>
      <i data-lucide="chevron-left"></i><span>Prev</span>
    </button>
    <span class="pager-info">
      Page ${pivotState.pageIndex + 1} / ${pageCount}
    </span>
    <button type="button" data-page="next" aria-label="Next page" ${pivotState.pageIndex >= pageCount - 1 ? "disabled" : ""}>
      <span>Next</span><i data-lucide="chevron-right"></i>
    </button>
    <button type="button" data-page="last" aria-label="Last page" ${pivotState.pageIndex >= pageCount - 1 ? "disabled" : ""}>
      <span>Last</span><i data-lucide="chevrons-right"></i>
    </button>
  </div>` : "";

  viewport.innerHTML = `
    <table class="excel-grid tbl-table" id="gridTable">
      <colgroup>
        <col class="c-idx" /><col class="t-zone" /><col class="t-woreda" /><col class="t-facility" />
        <col class="t-type" /><col class="t-ownership" /><col class="t-period" /><col class="t-tested" /><col class="t-positive" />
      </colgroup>
      <thead>
        <tr>
          <th class="corner col-locked-idx"><div class="corner-triangle"></div></th>
          <th class="col-hdr col-locked-zone col-zone" data-col="A">A</th>
          <th class="col-hdr col-locked-woreda col-woreda" data-col="B">B</th>
          <th class="col-hdr col-locked-facility col-facility" data-col="C">C</th>
          <th class="col-hdr col-locked-type col-type" data-col="D">D</th>
          <th class="col-hdr col-locked-ownership col-ownership" data-col="E">E</th>
          <th class="col-hdr col-locked-period col-period" data-col="F">F</th>
          <th class="col-hdr col-locked-tested" data-col="G">G</th>
          <th class="col-hdr col-locked-positive" data-col="H">H</th>
        </tr>
      </thead>
      <tbody id="gridBody">${tbodyHtml}</tbody>
    </table>
    ${pagerHtml}`;

  if (window.lucide) {
    lucide.createIcons({ nameAttr: "data-lucide" });
  }

  const statusSummary = $("statusSummary");
  if (statusSummary) {
    statusSummary.innerHTML =
      `<span>Rows: <strong>${allRows.length}</strong></span><span>Tested: <strong>${fmtInt(totalTested)}</strong></span>`;
  }

  setSheetBodyClass("sht-table");
}