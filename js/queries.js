/* =====================================================================
   FILTER + PIVOT TREE QUERIES
   ===================================================================== */
import { MalariaDataSource } from "./data.js";
import { pivotState, getField } from "./state.js";

export function getActivePivotConfig() {
  const hierarchyOrder = ["zone", "woreda", "facility"];
  const rowDims = hierarchyOrder.filter((id) => {
    const f = getField(id);
    return f && f.checked && (f.area === "groups" || f.area === "rows");
  });

  const activeFilters = {
    period: !!(getField("period")?.checked && getField("period")?.area === "filters"),
    ownership: !!(getField("ownership")?.checked && getField("ownership")?.area === "filters"),
    type: !!(getField("type")?.checked && getField("type")?.area === "filters")
  };

  const values = ["tested", "positive"].filter((id) => {
    const f = getField(id);
    return f && f.checked && f.area === "values";
  });

  return { rowDims, activeFilters, values };
}

export function getFilterOptions(rows = MalariaDataSource.getRows()) {
  const periods = Array.from(new Set(rows.map((r) => r.period).filter(Boolean))).sort();
  const baseTypes = ["health center", "health post", "hospital", "clinic", "other"];
  const baseOwnerships = ["public", "private", "unknown"];

  const types = Array.from(new Set([...baseTypes, ...rows.map((r) => r.type).filter(Boolean)]));
  const ownerships = Array.from(new Set([...baseOwnerships, ...rows.map((r) => r.ownership).filter(Boolean)]));

  return {
    periods: ["ALL", ...periods],
    types: ["ALL", ...types],
    ownerships: ["ALL", ...ownerships]
  };
}

export function clampFiltersToRows(rows = MalariaDataSource.getRows()) {
  const opts = getFilterOptions(rows);
  if (!opts.periods.includes(pivotState.filters.period)) pivotState.filters.period = "ALL";
  if (!opts.ownerships.includes(pivotState.filters.ownership)) pivotState.filters.ownership = "ALL";
  if (!opts.types.includes(pivotState.filters.type)) pivotState.filters.type = "ALL";
}

export function getFilteredRows(activeFilters = getActivePivotConfig().activeFilters) {
  clampFiltersToRows();
  return MalariaDataSource.getRows().filter((row) => {
    if (activeFilters.period && pivotState.filters.period !== "ALL" && row.period !== pivotState.filters.period) return false;
    if (activeFilters.ownership && pivotState.filters.ownership !== "ALL" && row.ownership !== pivotState.filters.ownership) return false;
    if (activeFilters.type && pivotState.filters.type !== "ALL" && row.type !== pivotState.filters.type) return false;
    return true;
  });
}

export function getActiveFilterSummary(activeFilters) {
  const parts = [];
  if (activeFilters.period && pivotState.filters.period !== "ALL") parts.push(`period=${pivotState.filters.period}`);
  if (activeFilters.ownership && pivotState.filters.ownership !== "ALL") parts.push(`ownership=${pivotState.filters.ownership}`);
  if (activeFilters.type && pivotState.filters.type !== "ALL") parts.push(`type=${pivotState.filters.type}`);
  return parts.length ? `Filtered: ${parts.join(" · ")}` : "All periods, ownerships & types (filter in Pivot panel)";
}

export function compareLabels(a, b) {
  const cmp = String(a).localeCompare(String(b), undefined, { sensitivity: "base", numeric: true });
  return pivotState.sortDir === "desc" ? -cmp : cmp;
}

export function buildDynamicTree(rows, rowDims) {
  const totals = { tested: 0, positive: 0, count: rows.length };
  for (const r of rows) {
    totals.tested += Number(r.tested) || 0;
    totals.positive += Number(r.positive) || 0;
  }
  if (!rowDims.length) return { nodes: [], totals };

  function groupLevel(subset, depth, pathPrefix) {
    const dim = rowDims[depth];
    const map = new Map();
    for (const r of subset) {
      const key = String(r[dim] ?? "Unknown");
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    }
    const sortedEntries = Array.from(map.entries()).sort(([a], [b]) => compareLabels(a, b));
    const nodes = [];
    for (const [label, items] of sortedEntries) {
      const keyPath = pathPrefix ? `${pathPrefix}::${label}` : label;
      let tested = 0, positive = 0;
      for (const it of items) {
        tested += Number(it.tested) || 0;
        positive += Number(it.positive) || 0;
      }
      const children = depth + 1 < rowDims.length ? groupLevel(items, depth + 1, keyPath) : [];
      nodes.push({ dim, label, keyPath, depth, tested, positive, count: items.length, children });
    }
    return nodes;
  }
  return { nodes: groupLevel(rows, 0, ""), totals };
}

export function collectExpandableKeyPaths(rows, rowDims) {
  const keys = [];
  if (rowDims.length < 2) return keys;
  function walk(subset, depth, prefix) {
    if (depth >= rowDims.length - 1) return;
    const dim = rowDims[depth];
    const map = new Map();
    for (const r of subset) {
      const key = String(r[dim] ?? "Unknown");
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    }
    for (const [label, items] of map.entries()) {
      const keyPath = prefix ? `${prefix}::${label}` : label;
      keys.push(keyPath);
      walk(items, depth + 1, keyPath);
    }
  }
  walk(rows, 0, "");
  return keys;
}