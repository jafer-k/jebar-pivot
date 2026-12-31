/* =====================================================================
   APP STATE
   ===================================================================== */
import { DEFAULT_FIELDS } from "./config.js";

export const pivotState = {
  theme: "light",
  activeSheet: "Malaria_Pivot",
  filters: { period: "ALL", ownership: "ALL", type: "ALL" },
  sortDir: "asc",
  expanded: {},
  activeCell: { row: 3, col: "A", val: "zone / woreda / facility" },
  fields: DEFAULT_FIELDS(),
  pageSize: 20,
  pageIndex: 0,
  menuOpen: false
};

export function getField(id) {
  return pivotState.fields.find((f) => f.id === id);
}