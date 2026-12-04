import { useMemo, useState } from 'react';
import SearchBar from './SearchBar';
import FilterPanel from './FilterPanel';
import LoadingState from './LoadingState';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';

export default function DataTable({
  title,
  columns = [],
  rows = [],
  rowKey = '_id',
  loading = false,
  error = '',
  onRetry,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters,
  emptyIcon = 'bi-inbox',
  emptyTitle = 'No records found',
  emptyMessage = 'Try adjusting your search or filter criteria.',
  emptyAction,
  pageSize = 10,
  headerActions,
}) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, currentPage, pageSize]);

  return (
    <div className="table-card card">
      <div className="card-header d-flex flex-wrap gap-2 justify-content-between align-items-center">
        <div className="d-flex align-items-center gap-2">
          <strong className="small">{title} ({rows.length})</strong>
        </div>
        <FilterPanel>
          {filters}
          {onSearchChange && (
            <SearchBar
              value={searchValue}
              onChange={(val) => {
                setPage(1);
                onSearchChange(val);
              }}
              placeholder={searchPlaceholder}
            />
          )}
          {headerActions}
        </FilterPanel>
      </div>

      {error && (
        <div className="p-3 pb-0">
          <ErrorState message={error} onRetry={onRetry} />
        </div>
      )}

      <div className="table-responsive">
        {loading ? (
          <LoadingState />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={emptyIcon}
            title={emptyTitle}
            message={emptyMessage}
            action={emptyAction}
          />
        ) : (
          <table className="table table-hover mb-0">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col.key || col.label} className={col.headerClassName || ''}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pagedRows.map((row, idx) => (
                <tr key={row[rowKey] || idx}>
                  {columns.map((col) => (
                    <td key={col.key || col.label} className={col.cellClassName || ''}>
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {!loading && rows.length > pageSize && (
        <div className="card-footer bg-transparent border-top d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-2">
          <span className="small text-muted">
            Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, rows.length)} of {rows.length}
          </span>
          <div className="btn-group btn-group-sm" role="group" aria-label="Pagination">
            <button
              type="button"
              className="btn btn-outline-secondary"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </button>
            <button type="button" className="btn btn-outline-secondary" disabled>
              {currentPage} / {totalPages}
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
