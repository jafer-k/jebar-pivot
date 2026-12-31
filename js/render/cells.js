/* =====================================================================
   SHARED GRID CELL BUILDERS — used by pivot and table sheets
   ===================================================================== */
import { escapeAttr } from "../utils.js";
import { pivotState } from "../state.js";

export function cellHtml(col, rowNum, content, extraClass = "", rawVal = "") {
  const isActive = pivotState.activeCell.row === rowNum && pivotState.activeCell.col === col;
  const fallback = String(content ?? "").replace(/<[^>]*>/g, "");
  const sourceVal = rawVal !== "" && rawVal !== null && rawVal !== undefined ? rawVal : fallback;
  return `<td data-col="${col}" data-row="${rowNum}" data-val="${escapeAttr(sourceVal)}" class="${extraClass} ${isActive ? "active-cell" : ""}">${content}</td>`;
}

export function makeRowHtml(cellsHtml, rowNum) {
  const isRowActive = pivotState.activeCell.row === rowNum;
  return `<tr><th class="row-hdr ${isRowActive ? "selected" : ""}">${rowNum}</th>${cellsHtml}</tr>`;
}