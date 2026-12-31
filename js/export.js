/* =====================================================================
   EXCEL EXPORT — download sheets as .xlsx via exceljs
   Requires global ExcelJS (CDN script tag in HTML).
   ===================================================================== */
import { setLoading } from "./ui.js";
import { pivotState } from "./state.js";
import { MalariaDataSource } from "./data.js";
import {
  getActivePivotConfig,
  getFilteredRows,
  buildDynamicTree,
  getActiveFilterSummary
} from "./queries.js";

/* ---- theme colors (ARGB) matching the on-screen CSS tokens ---- */
const C = {
  greenDark:       "FF107C41",
  greenDarker:     "FF0D6535",
  greenLight:      "FFE7F3EC",
  bandBg:          "FFF2F8F5",
  plainBg:         "FFFFFFFF",
  border:          "FFA6D1B8",
  pivotTitleBg:    "FFEBF3EE",
  pivotTitleFg:    "FF0D6535",
  pivotHdrFg:      "FF1F497D",
  pivotLvl0:       "FFF2F6FA",
  pivotLvl1:       "FFF9FBFD",
  pivotTotalBg:    "FFDCE6F1",
  pivotTotalFg:    "FF1F497D",
  white:           "FFFFFFFF",
  textPrimary:     "FF201F1E",
  textMuted:       "FF605E5C",
  debugWarnBg:     "FFFFF4CE",
  debugWarnFg:     "FF7A5800",
  debugWarnBorder: "FFD9B44A"
};

const dateStamp = () => new Date().toISOString().slice(0, 10);

function ensureExcelJS() {
  if (typeof ExcelJS === "undefined") {
    throw new Error("exceljs not loaded — add the CDN <script> tag to your HTML.");
  }
  return ExcelJS;
}

/* ---------------------------------------------------------------------
   Style helpers
   --------------------------------------------------------------------- */
const fill = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const bdr  = (style, argb) => ({ style, color: { argb } });

function styleHeaderCell(cell, align = "left") {
  cell.font = { bold: true, size: 10, color: { argb: C.white } };
  cell.fill = fill(C.greenDark);
  cell.alignment = { vertical: "middle", horizontal: align };
  cell.border = { bottom: bdr("medium", C.greenDarker) };
}

function styleTotalCell(cell, align = "left", numFmt = null) {
  cell.font = { bold: true, size: 10, color: { argb: C.greenDarker } };
  cell.fill = fill(C.greenLight);
  cell.alignment = { vertical: "middle", horizontal: align };
  cell.border = {
    top: bdr("medium", C.greenDark),
    bottom: bdr("double", C.greenDark)
  };
  if (numFmt) cell.numFmt = numFmt;
}

function styleBodyCell(cell, { align = "left", band = false, numFmt = null, bold = false } = {}) {
  cell.font = { bold, size: 10, color: { argb: C.textPrimary } };
  cell.fill = fill(band ? C.bandBg : C.plainBg);
  cell.alignment = { vertical: "middle", horizontal: align };
  cell.border = { bottom: bdr("thin", C.border) };
  if (numFmt) cell.numFmt = numFmt;
}

/* ---------------------------------------------------------------------
   Sheet builders
   --------------------------------------------------------------------- */

function buildPivotSheet(wb) {
  const config = getActivePivotConfig();
  const filtered = getFilteredRows(config.activeFilters);
  const { nodes, totals } = buildDynamicTree(filtered, config.rowDims);
  const metricCols = config.values.length ? config.values : ["count"];
  const val = (obj, m) => (m === "count" ? obj.count : obj[m]);
  const totalCols = 1 + metricCols.length;

  const ws = wb.addWorksheet("Pivot", {
    views: [{ state: "frozen", ySplit: 4 }]
  });

  ws.columns = [{ width: 44 }, ...metricCols.map(() => ({ width: 14 }))];

  // Row 1 — title (merged across all columns)
  ws.getCell(1, 1).value = "SW Ethiopia Malaria Pivot";
  ws.mergeCells(1, 1, 1, totalCols);
  const titleCell = ws.getCell(1, 1);
  titleCell.font = { bold: true, size: 14, color: { argb: C.pivotTitleFg } };
  titleCell.fill = fill(C.pivotTitleBg);
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(1).height = 26;

  // Row 2 — filter summary (merged)
  ws.getCell(2, 1).value = getActiveFilterSummary(config.activeFilters);
  ws.mergeCells(2, 1, 2, totalCols);
  const subCell = ws.getCell(2, 1);
  subCell.font = { italic: true, size: 10, color: { argb: C.textMuted } };
  subCell.fill = fill(C.pivotTitleBg);
  subCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(2).height = 18;

  // Row 3 — spacer
  ws.getRow(3).height = 6;

  // Row 4 — headers (frozen below this)
  ["Row Labels", ...metricCols].forEach((v, i) => {
    const cell = ws.getCell(4, i + 1);
    cell.value = v;
    styleHeaderCell(cell, i === 0 ? "left" : "right");
  });
  ws.getRow(4).height = 22;

  // Body
  let r = 5;
  function emit(list, level = 0) {
    for (const node of list) {
      ws.getCell(r, 1).value = "  ".repeat(level) + node.label;
      metricCols.forEach((m, i) => {
        ws.getCell(r, i + 2).value = val(node, m);
      });
      for (let c = 1; c <= totalCols; c++) {
        const cell = ws.getCell(r, c);
        const bg = level === 0 ? C.pivotLvl0 : (level === 1 ? C.pivotLvl1 : C.plainBg);
        cell.font = { bold: level < 2, size: 10, color: { argb: C.textPrimary } };
        cell.fill = fill(bg);
        cell.alignment = { vertical: "middle", horizontal: c === 1 ? "left" : "right" };
        if (c > 1) cell.numFmt = "#,##0";
      }
      r++;
      if (node.children.length) emit(node.children, level + 1);
    }
  }
  if (nodes.length) emit(nodes);
  else {
    ws.getCell(r, 1).value = "All Records";
    metricCols.forEach((m, i) => ws.getCell(r, i + 2).value = val(totals, m));
    for (let c = 1; c <= totalCols; c++) {
      const cell = ws.getCell(r, c);
      cell.font = { bold: true, size: 10, color: { argb: C.textPrimary } };
      cell.fill = fill(C.pivotLvl0);
      cell.alignment = { vertical: "middle", horizontal: c === 1 ? "left" : "right" };
      if (c > 1) cell.numFmt = "#,##0";
    }
    r++;
  }

  // Grand Total
  ws.getCell(r, 1).value = "Grand Total";
  metricCols.forEach((m, i) => ws.getCell(r, i + 2).value = val(totals, m));
  for (let c = 1; c <= totalCols; c++) {
    const cell = ws.getCell(r, c);
    cell.font = { bold: true, size: 10, color: { argb: C.pivotTotalFg } };
    cell.fill = fill(C.pivotTotalBg);
    cell.alignment = { vertical: "middle", horizontal: c === 1 ? "left" : "right" };
    cell.border = {
      top: bdr("medium", C.pivotHdrFg),
      bottom: bdr("double", C.pivotHdrFg)
    };
    if (c > 1) cell.numFmt = "#,##0";
  }
  ws.getRow(r).height = 22;

  return ws;
}

function buildTableSheet(wb) {
  const config = getActivePivotConfig();
  const rows = getFilteredRows(config.activeFilters);

  const ws = wb.addWorksheet("Facility_Data", {
    views: [{ state: "frozen", ySplit: 1 }]
  });

  ws.columns = [
    { width: 14 }, { width: 18 }, { width: 32 }, { width: 14 },
    { width: 12 }, { width: 10 }, { width: 10 }, { width: 10 }
  ];

  const headers = ["zone", "woreda", "facility", "type", "ownership", "period", "tested", "positive"];
  headers.forEach((h, i) => {
    const cell = ws.getCell(1, i + 1);
    cell.value = h;
    styleHeaderCell(cell, i >= 6 ? "right" : "left");
  });
  ws.getRow(1).height = 20;

  let r = 2;
  let totalTested = 0, totalPositive = 0;
  for (const row of rows) {
    const vals = [row.zone, row.woreda, row.facility, row.type, row.ownership, row.period, row.tested, row.positive];
    vals.forEach((v, i) => {
      const cell = ws.getCell(r, i + 1);
      cell.value = v;
      const isNum = i >= 6;
      styleBodyCell(cell, {
        align: isNum ? "right" : "left",
        band: r % 2 === 1,
        numFmt: isNum ? "#,##0" : null
      });
    });
    totalTested += row.tested;
    totalPositive += row.positive;
    r++;
  }

  ws.getCell(r, 1).value = "Grand Total";
  ws.getCell(r, 2).value = `${rows.length} rows`;
  ws.getCell(r, 7).value = totalTested;
  ws.getCell(r, 8).value = totalPositive;
  for (let c = 1; c <= 8; c++) {
    const cell = ws.getCell(r, c);
    styleTotalCell(cell, c >= 7 ? "right" : "left", c >= 7 ? "#,##0" : null);
  }
  ws.getRow(r).height = 20;

  return ws;
}

function buildDebugSheet(wb) {
  const all = MalariaDataSource.getRows();
  const unique = [...new Map(all.map((r) => [r.facility, r])).values()];
  const flagged = unique.filter((r) => r.type === "other" || r.ownership === "unknown");

  const ws = wb.addWorksheet("Debug", {
    views: [{ state: "frozen", ySplit: 1 }]
  });

  ws.columns = [{ width: 14 }, { width: 18 }, { width: 32 }, { width: 14 }, { width: 12 }];

  const headers = ["zone", "woreda", "facility", "type", "ownership"];
  headers.forEach((h, i) => {
    const cell = ws.getCell(1, i + 1);
    cell.value = h;
    cell.font = { bold: true, size: 10, color: { argb: C.debugWarnFg } };
    cell.fill = fill(C.debugWarnBg);
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = { bottom: bdr("medium", C.debugWarnBorder) };
  });
  ws.getRow(1).height = 20;

  let r = 2;
  for (const row of flagged) {
    const vals = [row.zone, row.woreda, row.facility, row.type, row.ownership];
    vals.forEach((v, i) => {
      const cell = ws.getCell(r, i + 1);
      cell.value = v;
      styleBodyCell(cell, { align: "left", band: r % 2 === 1 });
    });
    r++;
  }

  return ws;
}

/* ---------------------------------------------------------------------
   Download plumbing
   --------------------------------------------------------------------- */
async function downloadWorkbook(wb, filename) {
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

let __exportBusy = false;

async function withExportSpinner(fn) {
  if (__exportBusy) return;
  __exportBusy = true;
  setLoading(true, "Generating Excel file…");
  try {
    await fn();
  } catch (err) {
    console.error("Export failed:", err);
    alert(`Export failed: ${err.message}`);
  } finally {
    setLoading(false);
    __exportBusy = false;
  }
}

/* ---------------------------------------------------------------------
   Public API
   --------------------------------------------------------------------- */
export function exportWorkbook() {
  return withExportSpinner(async () => {
    const E = ensureExcelJS();
    const wb = new E.Workbook();
    wb.creator = "SW-Malaria Testing";
    buildPivotSheet(wb);
    buildTableSheet(wb);
    buildDebugSheet(wb);
    await downloadWorkbook(wb, `SW_Malaria_AllSheets_${dateStamp()}.xlsx`);
  });
}

export function exportPivotSheet() {
  return withExportSpinner(async () => {
    const E = ensureExcelJS();
    const wb = new E.Workbook();
    wb.creator = "SW-Malaria Testing";
    buildPivotSheet(wb);
    await downloadWorkbook(wb, `SW_Malaria_Pivot_${dateStamp()}.xlsx`);
  });
}

export function exportTableSheet() {
  return withExportSpinner(async () => {
    const E = ensureExcelJS();
    const wb = new E.Workbook();
    wb.creator = "SW-Malaria Testing";
    buildTableSheet(wb);
    await downloadWorkbook(wb, `SW_Malaria_Table_${dateStamp()}.xlsx`);
  });
}

export function exportDebugSheet() {
  return withExportSpinner(async () => {
    const E = ensureExcelJS();
    const wb = new E.Workbook();
    wb.creator = "SW-Malaria Testing";
    buildDebugSheet(wb);
    await downloadWorkbook(wb, `SW_Malaria_Debug_${dateStamp()}.xlsx`);
  });
}

export function exportAllSeparate() {
  exportPivotSheet();
  setTimeout(exportTableSheet, 500);
  setTimeout(exportDebugSheet, 1000);
}

export function exportActiveSheet() {
  if (pivotState.activeSheet === "Malaria_Pivot")  return exportPivotSheet();
  if (pivotState.activeSheet === "Facility_Data")  return exportTableSheet();
  if (pivotState.activeSheet === "Debug")          return exportDebugSheet();
  alert("This sheet has no data to export.");
}