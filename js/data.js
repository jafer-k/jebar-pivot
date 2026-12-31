/* =====================================================================
   DATA SOURCE ADAPTER
   ===================================================================== */
import { SERVER_API_KEY, SERVER_SQL, SERVER_API_URL } from "./config.js";

const SAMPLE_ROWS = [
  { zone: "Kaffa", woreda: "Bonga", facility: "Gebretsadik Shawo Hospital", type: "hospital", ownership: "public", period: "2026-01", tested: 620, positive: 94 },
  { zone: "Kaffa", woreda: "Bonga", facility: "Bonga Health Center", type: "health center", ownership: "public", period: "2026-01", tested: 480, positive: 78 },
  { zone: "Kaffa", woreda: "Bonga", facility: "Gojeb Medium Clinic", type: "clinic", ownership: "private", period: "2026-01", tested: 190, positive: 29 },
  { zone: "Kaffa", woreda: "Gimbo", facility: "Gimbo Health Center", type: "health center", ownership: "public", period: "2026-01", tested: 340, positive: 67 },
  { zone: "Kaffa", woreda: "Gimbo", facility: "Wushwush Health Post", type: "health post", ownership: "public", period: "2026-02", tested: 145, positive: 31 },
  { zone: "Kaffa", woreda: "Chena", facility: "Chena Health Center", type: "health center", ownership: "public", period: "2026-02", tested: 390, positive: 82 },
  { zone: "Bench Sheko", woreda: "Mizan Aman", facility: "Mizan-Tepi Univ. Hospital", type: "hospital", ownership: "public", period: "2026-01", tested: 710, positive: 112 },
  { zone: "Bench Sheko", woreda: "Mizan Aman", facility: "Aman Primary Clinic", type: "clinic", ownership: "private", period: "2026-02", tested: 215, positive: 34 },
  { zone: "Bench Sheko", woreda: "Debub Bench", facility: "Siz Health Center", type: "health center", ownership: "public", period: "2026-01", tested: 295, positive: 58 },
  { zone: "Bench Sheko", woreda: "Debub Bench", facility: "Kite Health Post", type: "health post", ownership: "public", period: "2026-03", tested: 130, positive: 27 },
  { zone: "Bench Sheko", woreda: "Semen Bench", facility: "Fanoika Health Center", type: "health center", ownership: "public", period: "2026-02", tested: 260, positive: 49 },
  { zone: "Sheka", woreda: "Yeki", facility: "Tepi General Hospital", type: "hospital", ownership: "public", period: "2026-01", tested: 580, positive: 105 },
  { zone: "Sheka", woreda: "Yeki", facility: "Tepi Highland Clinic", type: "clinic", ownership: "private", period: "2026-02", tested: 175, positive: 33 },
  { zone: "Sheka", woreda: "Masha", facility: "Masha Health Center", type: "health center", ownership: "public", period: "2026-01", tested: 310, positive: 52 },
  { zone: "Sheka", woreda: "Masha", facility: "Gecho Health Post", type: "health post", ownership: "public", period: "2026-03", tested: 120, positive: 22 },
  { zone: "Sheka", woreda: "Anderacha", facility: "Anderacha Hospital", type: "hospital", ownership: "private", period: "2026-02", tested: 240, positive: 38 },
  { zone: "Kaffa", woreda: "Gimbo", facility: "Unclassified Field Unit", type: "unknown", ownership: "public", period: "2026-02", tested: 55, positive: 11 },
  { zone: "Sheka", woreda: "Yeki", facility: "NGO Mobile Outpost", type: "clinic", ownership: "other", period: "2026-03", tested: 80, positive: 14 }
];

let currentSource = "SAMPLE";
let currentRows = [...SAMPLE_ROWS];

const normalizeRow = (r) => ({
  zone: String(r.zone ?? "Unknown"),
  woreda: String(r.woreda ?? "Unknown"),
  facility: String(r.facility ?? "Unnamed Facility"),
  type: String(r.type ?? "unknown").trim().toLowerCase() || "unknown",
  ownership: String(r.ownership ?? "other").trim().toLowerCase() || "other",
  period: String(r.period ?? "").trim(),
  tested: Number(r.tested) || 0,
  positive: Number(r.positive) || 0
});

async function load(sourceType = "SERVER", endpointUrl = "") {
  currentSource = sourceType;
  if (sourceType === "SAMPLE") {
    currentRows = SAMPLE_ROWS.map(normalizeRow);
    return { ok: true, source: "SAMPLE", count: currentRows.length, message: `Loaded ${currentRows.length} rows from SAMPLE.` };
  }
  if (sourceType === "API") {
    if (!endpointUrl) return { ok: false, source: "API", count: currentRows.length, message: "Enter an API URL returning a JSON array." };
    try {
      const res = await fetch(endpointUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const list = Array.isArray(json) ? json : (Array.isArray(json.rows) ? json.rows : []);
      currentRows = list.map(normalizeRow);
      return { ok: true, source: "API", count: currentRows.length, message: `Loaded ${currentRows.length} rows from API.` };
    } catch (err) {
      return { ok: false, source: "API", count: currentRows.length, message: `API error (${err.message}).` };
    }
  }
  if (sourceType === "SERVER") {
    try {
      const res = await fetch(SERVER_API_URL, { headers: { "X-API-Key": SERVER_API_KEY } });
      let body = {};
      try { body = await res.json(); } catch (_) { /* non-JSON error body */ }
      if (!res.ok) throw new Error((body && body.error) || `HTTP ${res.status}`);
      const raw = Array.isArray(body) ? body : (Array.isArray(body.rows) ? body.rows : []);
      currentRows = raw.map(normalizeRow);
      return { ok: true, source: "SERVER", count: currentRows.length, message: `Loaded ${currentRows.length} rows from SERVER.` };
    } catch (err) {
      return { ok: false, source: "SERVER", count: currentRows.length, message: `Server error (${err.message}).` };
    }
  }
  return { ok: false, source: "SQLITE", count: currentRows.length, message: "SQLite adapter ready. Wire sql.js or D1 here." };
}

export const MalariaDataSource = {
  load,
  getRows: () => currentRows,
  getSource: () => currentSource,
  setRows(rows, label = "CUSTOM") {
    currentSource = label;
    currentRows = rows.map(normalizeRow);
  }
};