import React, { useMemo, useState } from "react";

const STATUS_BADGE_KEYS = new Set(["status", "priority", "hivResult", "hepatitisResult", "malariaResult"]);

function getBadgeTone(value) {
  const v = String(value ?? "").trim().toLowerCase();
  if (["done", "completed", "approved", "active", "negative", "registered", "scheduled", "healthy"].includes(v)) {
    return "ll-badge--positive";
  }
  if (["pending", "medium", "low"].includes(v)) {
    return "ll-badge--warning";
  }
  if (["high", "urgent", "critical", "rejected", "cancelled", "positive"].includes(v)) {
    return "ll-badge--danger";
  }
  return "ll-badge--neutral";
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Reusable, accessible data table with search, dynamic filters, sorting,
 * pagination, CSV export, inline avatars, status badges, and row actions.
 */
export default function DataTableShell({
  columns = [],
  rows = [],
  search = "",
  onSearchChange,
  searchPlaceholder = "Search records...",
  filterKeys = [],
  defaultPageSize = 10,
  emptyMessage = "No matching records found.",
  exportFilename = "lifeline-records.csv",
  onSelectRow,
  onEditRow,
  onDeleteRow,
  extraRowActions,
  showExport = true,
}) {
  const [localSearch, setLocalSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState({});
  const [sortKey, setSortKey] = useState(columns[0]?.key ?? "");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const effectiveSearch = onSearchChange ? search : localSearch;
  const handleSearch = (val) => {
    setPage(1);
    if (onSearchChange) onSearchChange(val);
    else setLocalSearch(val);
  };

  // Derive available filter options from loaded rows
  const filterOptions = useMemo(() => {
    const map = {};
    filterKeys.forEach((key) => {
      const col = columns.find((c) => c.key === key);
      if (!col) return;
      const values = Array.from(
        new Set(rows.map((r) => r[key]).filter((v) => v !== null && v !== undefined && String(v).trim() !== "")),
      ).sort((a, b) => String(a).localeCompare(String(b)));
      if (values.length > 0) {
        map[key] = { label: col.label, values };
      }
    });
    return map;
  }, [columns, filterKeys, rows]);

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const filteredRows = useMemo(() => {
    const q = effectiveSearch.trim().toLowerCase();
    return rows.filter((row) => {
      for (const [key, val] of Object.entries(filters)) {
        if (val && String(row[key] ?? "") !== String(val)) return false;
      }
      if (!q) return true;
      return columns.some((col) => String(row[col.key] ?? "").toLowerCase().includes(q));
    });
  }, [rows, columns, filters, effectiveSearch]);

  const sortedRows = useMemo(() => {
    if (!sortKey) return filteredRows;
    return [...filteredRows].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      const an = Number(av);
      const bn = Number(bv);
      const cmp = !Number.isNaN(an) && !Number.isNaN(bn) && av !== "" && bv !== ""
        ? an - bn
        : String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: "base" });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filteredRows, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, safePage, pageSize]);

  function toggleSort(key) {
    setPage(1);
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  function resetAll() {
    setFilters({});
    handleSearch("");
    setPage(1);
  }

  function exportCsv() {
    const header = columns.map((c) => escapeCsvCell(c.label)).join(",");
    const body = sortedRows.map((row) => columns.map((c) => escapeCsvCell(row[c.key])).join(",")).join("\n");
    const blob = new Blob([`${header}\n${body}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFilename;
    link.click();
    URL.revokeObjectURL(url);
  }

  const hasFilters = Object.keys(filterOptions).length > 0;
  const hasActions = Boolean(onSelectRow || onEditRow || onDeleteRow || extraRowActions);

  return (
    <div className="ll-table-shell">
      <div className="ll-table-toolbar">
        <div className="ll-table-search-wrap">
          <input
            type="search"
            className="ll-table-search"
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            value={effectiveSearch}
            onChange={(event) => handleSearch(event.target.value)}
          />
        </div>
        <div className="ll-table-tools">
          {hasFilters && (
            <button
              type="button"
              className="secondary-btn ll-tool-btn"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((open) => !open)}
            >
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </button>
          )}
          {(activeFilterCount > 0 || effectiveSearch) && (
            <button type="button" className="secondary-btn ll-tool-btn" onClick={resetAll}>
              Reset
            </button>
          )}
          {showExport && sortedRows.length > 0 && (
            <button type="button" className="secondary-btn ll-tool-btn" onClick={exportCsv}>
              Export CSV
            </button>
          )}
          <span className="record-count">
            {sortedRows.length} {sortedRows.length === 1 ? "record" : "records"}
          </span>
        </div>
      </div>

      {filtersOpen && hasFilters && (
        <div className="ll-filter-drawer" role="region" aria-label="Table filters">
          {Object.entries(filterOptions).map(([key, cfg]) => (
            <label className="ll-filter-field" key={key}>
              <span>{cfg.label}</span>
              <select
                value={filters[key] ?? ""}
                onChange={(event) => {
                  setPage(1);
                  setFilters((curr) => ({ ...curr, [key]: event.target.value }));
                }}
              >
                <option value="">All</option>
                {cfg.values.map((val) => (
                  <option key={String(val)} value={String(val)}>{String(val)}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}

      {pagedRows.length === 0 ? (
        <div className="empty-note">{emptyMessage}</div>
      ) : (
        <div className="table-wrap ll-responsive-table-wrap">
          <table className="ll-data-table">
            <thead>
              <tr>
                {columns.map((column) => {
                  const isSorted = sortKey === column.key;
                  return (
                    <th key={column.key}>
                      <button
                        type="button"
                        className={`ll-sort-btn${isSorted ? " is-sorted" : ""}`}
                        onClick={() => toggleSort(column.key)}
                      >
                        <span>{column.label}</span>
                        <span className="ll-sort-indicator" aria-hidden="true">
                          {isSorted ? (sortDir === "asc" ? "▲" : "▼") : "↕"}
                        </span>
                      </button>
                    </th>
                  );
                })}
                {hasActions && <th className="ll-actions-col">ACTIONS</th>}
              </tr>
            </thead>
            <tbody>
              {pagedRows.map((row, rowIndex) => (
                <tr
                  key={row.id ?? `${safePage}-${rowIndex}`}
                  className={onSelectRow ? "ll-clickable-row" : undefined}
                  onClick={onSelectRow ? () => onSelectRow(row) : undefined}
                >
                  {columns.map((column) => {
                    const value = row[column.key];
                    const isNameCell = column.key === "name" && value;
                    const isBloodGroup = column.key === "bloodGroup" && value;
                    const isBadge = STATUS_BADGE_KEYS.has(column.key) && value;
                    return (
                      <td key={column.key} data-label={column.label}>
                        {isNameCell ? (
                          <span className="person">
                            <span className="mini-avatar" aria-hidden="true">
                              {String(value).trim().charAt(0).toUpperCase()}
                            </span>
                            <span className="ll-person-name">{value}</span>
                          </span>
                        ) : isBloodGroup ? (
                          <span className="ll-blood-pill">{value}</span>
                        ) : isBadge ? (
                          <span className={`ll-badge ${getBadgeTone(value)}`}>{value}</span>
                        ) : (
                          value ?? "—"
                        )}
                      </td>
                    );
                  })}
                  {hasActions && (
                    <td className="local-record-actions ll-actions-cell" data-label="Actions" onClick={(event) => event.stopPropagation()}>
                      {onSelectRow && (
                        <button type="button" onClick={() => onSelectRow(row)}>View</button>
                      )}
                      {extraRowActions?.(row)}
                      {onEditRow && (
                        <button type="button" onClick={() => onEditRow(row)}>Edit</button>
                      )}
                      {onDeleteRow && (
                        <button type="button" className="ll-btn-danger" onClick={() => onDeleteRow(row)}>Delete</button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {sortedRows.length > 0 && (
        <div className="ll-pagination-bar">
          <div className="ll-page-size">
            <label htmlFor="ll-page-size-select">Rows</label>
            <select
              id="ll-page-size-select"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
            >
              {[5, 10, 25, 50].map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </div>
          <div className="ll-page-controls">
            <button
              type="button"
              className="secondary-btn ll-page-btn"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              ← Prev
            </button>
            <span className="ll-page-info">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              className="secondary-btn ll-page-btn"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
