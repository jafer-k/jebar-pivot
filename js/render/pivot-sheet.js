/* =====================================================================
   PIVOT SHEET RENDERER
   ===================================================================== */
import { $, escapeAttr, escapeHtml, fmtInt } from "../utils.js";
import { pivotState } from "../state.js";
import { PIVOT_MIN_ROWS, PIVOT_DEFAULT_EXPAND_DEPTH } from "../config.js";
import { getFilteredRows, getActiveFilterSummary, buildDynamicTree } from "../queries.js";
import { setSheetBodyClass } from "../ui.js";
import { cellHtml, makeRowHtml } from "./cells.js";

export function renderPivotSheet(viewport, config) {
  const filtered = getFilteredRows(config.activeFilters);
  const { nodes, totals } = buildDynamicTree(filtered, config.rowDims);
  
  const metricCols = config.values.length ? config.values : ["count"];
  const totalGridCols = 1 + metricCols.length;
  const colGroupHtml = `<col class="c-idx" /><col class="c-a" />` + metricCols.map(() => `<col class="c-num" />`).join("");
  const hdrCellsHtml =
    `<th class="corner col-locked-idx"><div class="corner-triangle"></div></th>` +
    `<th class="col-hdr col-locked-a" data-col="A">A</th>` +
    metricCols.map((_, i) => {
      const c = String.fromCharCode(66 + i);
      return `<th class="col-hdr col-locked-num" data-col="${c}">${c}</th>`;
    }).join("");
  
  const emptyTail = (r) => metricCols.map((_, i) => cellHtml(String.fromCharCode(66 + i), r, "")).join("");
  const metricCells = (obj, rowClass = "") =>
    metricCols.map((m, i) => {
      const col = String.fromCharCode(66 + i);
      const val = m === "count" ? obj.count : obj[m];
      return cellHtml(col, currentRow, fmtInt(val), `${rowClass} num`, val);
    }).join("");
  
  let tbodyHtml = "";
  let currentRow = 1;
  
  const titleText = "SW Ethiopia Malaria Pivot";
  const subText = getActiveFilterSummary(config.activeFilters);
  const isTitleActive = pivotState.activeCell.row === 1 && pivotState.activeCell.col === "A";
  tbodyHtml += `
    <tr>
      <th class="row-hdr ${pivotState.activeCell.row === 1 ? "selected" : ""}">1</th>
      <td colspan="${totalGridCols}" rowspan="2" data-col="A" data-row="1" data-val="${escapeAttr(titleText)}" class="pivot-merged-title ${isTitleActive ? "active-cell" : ""}">
        <div class="pivot-title-inner">
          <div class="pivot-title-main">${escapeHtml(titleText)}</div>
          <div class="pivot-title-sub">${escapeHtml(subText)}</div>
        </div>
      </td>
    </tr>
    <tr>
      <th class="row-hdr ${pivotState.activeCell.row === 2 ? "selected" : ""}">2</th>
    </tr>`;
  currentRow = 3;
  
  const rowHdrLabel = config.rowDims.length ? config.rowDims.join(" / ") : "Row Labels";
  const menuOpenClass = pivotState.menuOpen ? "active" : "";
  const rowHdrInner = `
    <div class="filter-dropdown-inline">
      <span>${escapeHtml(rowHdrLabel)}</span>
      <span class="filter-arrow-box ${menuOpenClass}" data-open-pivot-menu title="Sort & Collapse Options">
        <i data-lucide="chevron-down"></i>
      </span>
    </div>`;
  
  tbodyHtml += makeRowHtml(
    cellHtml("A", currentRow, rowHdrInner, "pivot-col-header", rowHdrLabel) +
    metricCols.map((m, i) => cellHtml(String.fromCharCode(66 + i), currentRow, m, "pivot-col-header num", m)).join(""),
    currentRow
  );
  currentRow++;
  
  function emitNodes(list) {
    for (const node of list) {
      const hasChildren = node.children.length > 0;
      const isOpen = pivotState.expanded[node.keyPath] !== undefined ? pivotState.expanded[node.keyPath] : node.depth < PIVOT_DEFAULT_EXPAND_DEPTH;
      
      const iconName = isOpen ? "minus" : "plus";
      const btnHtml = hasChildren ? `<button type="button" class="pivot-group-btn" data-toggle-node="${escapeAttr(node.keyPath)}" aria-expanded="${isOpen}" aria-label="${isOpen ? "Collapse" : "Expand"} ${escapeAttr(node.label)}"><i data-lucide="${iconName}"></i></button>` : "";
      const indentClass = node.depth === 1 ? "pivot-indent-1" : (node.depth >= 2 ? "pivot-indent-2" : "");
      const rowClass = node.depth === 0 ? "pivot-lvl-0" : (node.depth === 1 ? "pivot-lvl-1" : "pivot-lvl-2");
      tbodyHtml += makeRowHtml(
        cellHtml("A", currentRow, `${btnHtml}<span>${escapeHtml(node.label)}</span>`, `${rowClass} ${indentClass}`, node.label) +
        metricCells(node, rowClass),
        currentRow
      );
      currentRow++;
      if (hasChildren && isOpen) emitNodes(node.children);
    }
  }
  
  if (nodes.length) {
    emitNodes(nodes);
  } else {
    tbodyHtml += makeRowHtml(
      cellHtml("A", currentRow, "All Records", "pivot-lvl-0", "All Records") +
      metricCells(totals, "pivot-lvl-0"),
      currentRow
    );
    currentRow++;
  }
  
  tbodyHtml += makeRowHtml(
    cellHtml("A", currentRow, "Grand Total", "pivot-grand-total", "Grand Total") +
    metricCells(totals, "pivot-grand-total"),
    currentRow
  );
  currentRow++;
  
  while (currentRow <= PIVOT_MIN_ROWS) {
    tbodyHtml += makeRowHtml(cellHtml("A", currentRow, "") + emptyTail(currentRow), currentRow);
    currentRow++;
  }
  
  viewport.innerHTML = `
    <table class="excel-grid tbl-pivot" id="gridTable">
      <colgroup>${colGroupHtml}</colgroup>
      <thead><tr>${hdrCellsHtml}</tr></thead>
      <tbody id="gridBody">${tbodyHtml}</tbody>
    </table>`;
  
  const statusSummary = $("statusSummary");
  if (statusSummary) {
    statusSummary.innerHTML =
      `<span>Tested: <strong>${fmtInt(totals.tested)}</strong></span><span>Positive: <strong>${fmtInt(totals.positive)}</strong></span>`;
  }
  
  lucide.createIcons({ root: viewport });
  setSheetBodyClass("sht-pivot");
}