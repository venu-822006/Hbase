/**
 * Shimmer skeleton placeholder for enterprise data tables while async HBase/API queries resolve.
 */
export default function TableSkeleton({ rows = 6, columns = 6 }) {
  return (
    <div className="table-skeleton-wrap" aria-busy="true" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div
          key={rIdx}
          className="skeleton-row"
          style={{ animationDelay: `${rIdx * 45}ms` }}
        >
          {Array.from({ length: columns }).map((__, cIdx) => {
            const widthPct = cIdx === 0 ? "14%" : cIdx === columns - 1 ? "9%" : `${14 + ((rIdx + cIdx) % 3) * 4}%`;
            return (
              <div
                key={cIdx}
                className="skeleton-line"
                style={{ width: widthPct }}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
