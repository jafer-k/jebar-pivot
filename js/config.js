/* =====================================================================
   CONFIG
   ===================================================================== */
export const SERVER_API_KEY = 3544;
export const SERVER_SQL =
  "SELECT zone, woreda, facility, type, ownership, period, tested, positive FROM facility_reports";
export const SERVER_API_URL =
  "https://idbx.vercel.app/api/db?sql=" + encodeURIComponent(SERVER_SQL);

export const PIVOT_MIN_ROWS = 28;
export const TABLE_MIN_ROWS = 23;
export const PIVOT_DEFAULT_EXPAND_DEPTH = 2;

export const PIVOT_AREAS = ["filters", "columns", "rows", "values", "groups"];

export const FILTER_SELECT_IDS = {
  period: "paneFilterPeriod",
  ownership: "paneFilterOwnership",
  type: "paneFilterType"
};

export const SHEET_BODY_CLASSES = ["sht-pivot", "sht-table", "sht-chart", "sht-debug"];

export const DEFAULT_FIELDS = () => [
  { id: "period", name: "period", area: "filters", defaultArea: "filters", checked: true },
  { id: "ownership", name: "ownership", area: "filters", defaultArea: "filters", checked: true },
  { id: "type", name: "type", area: "filters", defaultArea: "filters", checked: true },
  { id: "zone", name: "zone", area: "groups", defaultArea: "groups", checked: true },
  { id: "woreda", name: "woreda", area: "groups", defaultArea: "groups", checked: true },
  { id: "facility", name: "facility", area: "rows", defaultArea: "rows", checked: true },
  { id: "tested", name: "tested", area: "values", defaultArea: "values", checked: true },
  { id: "positive", name: "positive", area: "values", defaultArea: "values", checked: true }
];